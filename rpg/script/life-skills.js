import {characterSkillUnlocked,skillUnlockMessage} from "./character-modes.js";
import {fishingLessonNeedsRod,deliverInventoryReward,rewardOverflowHint} from "./willowfin-onboarding.js?v=reward-safety-1";
import {fishingInput} from "./guides.js";
import {achievementEvent} from "./achievements.js";
import {fishItemIcon} from "./fish-visuals.js";
import {createNetRound,stepNetRound,drawNetRound,NET_WIDTH,NET_HEIGHT} from "./net-fishing.js";
import {FISH_ADDONS,EXTRA_FISH,SEASONAL_FISH,MEAL_RECIPES,BASIC_COOKING,SEASONING_RECIPES,cookingQuantity,cookingIngredients,cookingOutputs} from "./food-catalog.js";
import {createCampfire,burnOutCampfires} from "./campfire.js";
import {calendarAt} from "./calendar.js";
import {worldMinute} from "./central-world-clock.js?v=central-1";
import {CLIMATES,WATER_TYPES,PERIODS,nearbyWater,periodAt} from "./geography.js";
import {WEATHER,regionalWeather,FISH_WEATHER_DIFFICULTY} from "./weather.js";
export {WEATHER,CLIMATES,WATER_TYPES,PERIODS};
import {optionalRpgCollection} from "./monster-config.js";
import {CROPS,validCrop} from "./farming.js";
export const SEASONS=["Spring","Summer","Autumn","Winter"];
export function migrateFish(d){if(!d||d.climates)return d;const {regions,start,end,...rest}=d;const periods=PERIODS.filter(period=>{if(start===end)return true;for(let n=0;n<1440;n+=30)if(periodAt(n)===period&&(start<end?n>=start&&n<end:n>=start||n<end))return true;return false;});return {...rest,climates:["Moderate"],waterTypes:["River","Pond","Lake","Stream"],periods:periods.length?periods:PERIODS,weather:[...new Set([...(d.weather??[]),...(d.weather?.includes("Clear")?["Cloudy"]:[])])]};}
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,subset=(a,allowed)=>Array.isArray(a)&&a.length>0&&a.every(v=>allowed.includes(v));
export function fishBalance(d){return {...d,speed:Number.isInteger(d.speed)?d.speed:20+(d.difficulty??1)*7,catchSeconds:Number.isInteger(d.catchSeconds)?d.catchSeconds:3+Math.floor((d.difficulty??1)/3),escapeSeconds:Number.isInteger(d.escapeSeconds)?d.escapeSeconds:5};}
export function validFish(d,items){return !!d&&Object.hasOwn(items,d.raw)&&Object.hasOwn(items,d.cooked)&&d.raw!==d.cooked&&items[d.cooked].heal>0&&int(d.level,1,1000)&&int(d.xp,0,100000)&&int(d.weight,1,1000000)&&int(d.difficulty,1,10)&&int(d.speed??20+d.difficulty*7,5,250)&&int(d.catchSeconds??3,1,30)&&int(d.escapeSeconds??5,1,30)&&subset(d.climates,CLIMATES)&&subset(d.waterTypes,WATER_TYPES)&&subset(d.periods,PERIODS)&&subset(d.weather,WEATHER)&&subset(d.seasons,SEASONS)&&int(d.cookLevel,1,1000)&&int(d.cookXp,0,100000)&&int(d.burn,0,100);}
export function validFire(d,items){return !!d&&Object.hasOwn(items,d.wood)&&int(d.level,1,1000)&&int(d.xp,0,100000)&&int(d.seconds,10,600);}
export async function lifeDefaults(){const r=await fetch(new URL("../json/life-skills.json",import.meta.url));if(!r.ok)throw Error("Life skill settings unavailable");const data=await r.json();data.fish=Object.fromEntries(Object.entries({...data.fish,...EXTRA_FISH}).map(([id,d])=>[id,fishBalance({...d,...(id==="shrimp"?{method:"net",level:5,small:true,waterTypes:["River","Pond","Lake","Stream","Ocean"]}:id==="trout"?{method:"fly",level:15}:id==="salmon"?{method:"fly",level:20}: {})})]));data.crop=structuredClone(CROPS);data.meals=MEAL_RECIPES;data.basicCooking=BASIC_COOKING;data.seasonings=SEASONING_RECIPES;return data;}
export function mergeFishOverride(id,base,override){
 const fish={...base,...override,...(base?.method?{method:base.method,level:Math.max(base.level,override.level),setup:base.setup,small:base.small}:{})};
 if(id==="pond_minnow"){
  // Old admin settings must never remove the year-round level-1 catch or its level-1 recipe.
  const starter=fishBalance(EXTRA_FISH.pond_minnow);
  for(const key of ["raw","cooked","level","cookLevel","climates","waterTypes","periods","weather","seasons","method","setup","weight","difficulty","speed","catchSeconds","escapeSeconds"])fish[key]=starter[key];
 }else if(Object.hasOwn(SEASONAL_FISH,id)){
  // Retain the curated season roster even when a previous override listed every season.
  fish.seasons=[SEASONAL_FISH[id]];
 }
 return fishBalance(fish);
}
export async function loadLife(items){const [base,docs]=await Promise.all([lifeDefaults(),optionalRpgCollection("rpgLifeSkills")]);for(const [id,d] of Object.entries(docs)){if(d.kind==="fish"&&validFish(migrateFish(d.data),items))base.fish[id]=mergeFishOverride(id,base.fish[id],migrateFish(d.data));else if(d.kind==="fire"&&validFire(d.data,items))base.fire[id]=d.data;else if(d.kind==="crop"&&validCrop(id,d.data))base.crop[id]={...CROPS[id],...d.data};}return base;}
function fishConditions(water,minutes){return {weather:regionalWeather(water.region,minutes).condition,season:calendarAt(minutes).season,period:periodAt(minutes)};}
function fishAtWater(catalog,p,water,{weather,season,period},setup){
 return Object.values(catalog).filter(d=>(!setup||((d.method??"rod")===setup.method||setup.method==="net"&&d.small||setup.method==="rod"&&d.raw==="raw_pond_minnow")&&(!d.setup||d.setup.every(id=>setup.ids.includes(id))))&&p.skills.fishing.level>=d.level&&d.climates.includes(water.region.climate)&&d.waterTypes.includes(water.type)&&d.weather.includes(weather)&&d.seasons.includes(season)&&d.periods.includes(period));
}
export function eligibleFish(world,p,minutes,setup=null){const water=nearbyWater(world,p);return water?fishAtWater(world.life.fish,p,water,fishConditions(water,minutes),setup):[];}
export function riverNear(scene,p){return Boolean(nearbyWater(scene,p));}
export function nearbyFire(scene,p,time){return scene.objects.find(o=>o.type==="fire"&&o.expiresAt>time&&Math.hypot((o.x+.5)*scene.tileSize-p.x,(o.y+.5)*scene.tileSize-p.y)<65);}
const ROD_LESSON_NOTICE="Equip a Fishing Rod for Coralie's lesson.";
const rodLessonBlocks=(game,gear)=>fishingLessonNeedsRod(game.tutorial?.stage)&&(gear?.fishingMethod??(gear?"rod":null))!=="rod";
export class LifeSkills{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("fishing-dialog");this.status=document.getElementById("fishing-status");this.inputHint=document.createElement("small");this.inputHint.className="fishing-input-hint";this.status.after(this.inputHint);this.meter=document.getElementById("fishing-meter");this.zone=document.getElementById("fishing-zone");this.marker=document.getElementById("fishing-marker");this.progress=document.getElementById("fishing-progress");this.keys=new Set();this.netCanvas=document.getElementById("net-fishing-canvas");this.netHud=document.getElementById("net-fishing-hud");this.netPad={x:0,y:0};this.netTouch=null;this.netRound=null;
  const aim=e=>{const r=this.netCanvas.getBoundingClientRect();this.netTouch={x:(e.clientX-r.left)/r.width*NET_WIDTH,y:(e.clientY-r.top)/r.height*NET_HEIGHT};};
  this.netCanvas.addEventListener("pointerdown",e=>{e.preventDefault();this.netCanvas.setPointerCapture(e.pointerId);aim(e);});this.netCanvas.addEventListener("pointermove",e=>{if(this.netCanvas.hasPointerCapture(e.pointerId))aim(e);});for(const event of ["pointerup","pointercancel","lostpointercapture"])this.netCanvas.addEventListener(event,()=>{this.netTouch=null;});
  this.castButton=document.createElement("button");this.castButton.type="button";this.castButton.textContent="Cast / Strike";this.castButton.hidden=true;this.dialog.querySelector(".fishing-controls").append(this.castButton);this.castButton.onclick=()=>this.strike();
  this.dialog.addEventListener("keydown",e=>{if((e.code==="Space"||e.code==="Enter")&&!e.repeat&&this.castButton&&!this.castButton.hidden){e.preventDefault();e.stopPropagation();this.strike();}});
  const direction=k=>k==="ArrowLeft"||k==="ArrowDown"?-1:k==="ArrowRight"||k==="ArrowUp"?1:0;
  this.dialog.addEventListener("keydown",e=>{const key=e.key.length===1?e.key.toLowerCase():e.key,d=direction(key);if(d||this.method==="net"&&["w","a","s","d"].includes(key)){e.preventDefault();e.stopPropagation();this.keys.add(key); }});
  window.addEventListener("keyup",e=>this.keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener("blur",()=>{this.keys.clear();this.netTouch=null;this.netPad={x:0,y:0};});
  for(const [id,key] of [["fishing-left","ArrowLeft"],["fishing-right","ArrowRight"]]){
   const b=document.getElementById(id);b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.keys.add(key);});for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>this.keys.delete(key));
  }
  document.getElementById("fishing-close").onclick=()=>this.dialog.close();this.dialog.addEventListener("close",()=>{cancelAnimationFrame(this.frame);this.catch=null;this.netRound=null;this.netTouch=null;this.netPad={x:0,y:0};game.player.fishingTool=null;this.keys.clear();game.clearKeys();game.canvas.focus();});
 }
 chooseSetup(rod){
  const p=this.game.player,method=rod.fishingMethod??"rod",ids=method==="rod"?["fishing_bait","fishing_hook","fishing_addon"].map(slot=>p.equipment.get(slot)?.id).filter(id=>FISH_ADDONS[id]):[];
  return this.cast(rod,{method,ids});
 }
 startFishing(){
  const g=this.game,p=g.player,rod=p.equipment.item("fishing_rod");
  if(p.tool?.toolType==="watering_can"||g.combat.hostile()||!riverNear(g.scene,p)||!p.completedQuests?.includes("fishermens_lost_rod"))return false;
  if(!characterSkillUnlocked(g,"fishing")){g.notify(skillUnlockMessage("fishing"));return true;}
  if(rodLessonBlocks(g,rod)){g.notify(ROD_LESSON_NOTICE);return true;}
  if(!rod){g.notify("Equip fishing gear first.");return true;}
  if(p.skills.fishing.level<(rod.fishingLevel??1)){g.notify("Fishing level "+rod.fishingLevel+" required.");return true;}
  return this.chooseSetup(rod);
 }
 cast(rod,setup){
  if(!characterSkillUnlocked(this.game,"fishing")){this.game.notify(skillUnlockMessage("fishing"));return true;}
  const g=this.game,p=g.player,method=setup.method,level=p.skills.fishing.level;
  const water=nearbyWater(g.scene,p);
  if(g.combat.hostile()||!water||p.equipment.item("fishing_rod")!==rod)return true;
  if((rod.fishingMethod??"rod")!==method)return true;
  if(rodLessonBlocks(g,rod)){g.notify(ROD_LESSON_NOTICE);return true;}
  if(setup.ids.some(id=>!FISH_ADDONS[id]||level<FISH_ADDONS[id].level||p.equipment.get("fishing_"+FISH_ADDONS[id].kind)?.id!==id||p.equipment.get("fishing_"+FISH_ADDONS[id].kind)?.quantity<1)){g.notify("Your fishing setup is unavailable.");return true;}
  if(method==="fly"&&(p.equipment.get("fishing_bait")?.id!=="feather"||p.equipment.get("fishing_bait").quantity<1)){g.notify("Equip feathers in the Bait slot for fly fishing.");return true;}
  const conditions=fishConditions(water,worldMinute(g)),{weather}=conditions,eligible=fishAtWater(g.world.life.fish,p,water,conditions,setup),fish=eligible.filter(d=>g.inventory.capacityFor(d.raw)>0);if(!eligible.length){g.notify("No fish biting here in these conditions.");return true;}if(!fish.length){g.notify("Inventory full.");return true;}
  if(!g.guidesSeen?.includes("fishing")&&g.guides?.open("fishing",true)){
   g.guides.dialog.addEventListener("close",()=>{if(g.active&&g.player===p&&!document.querySelector("dialog[open]"))this.cast(rod,setup);},{once:true});
   return true;
  }
  let r=Math.random()*fish.reduce((n,d)=>n+d.weight,0);const selected=fishBalance(fish.find(d=>(r-=d.weight)<0)??fish.at(-1)),difficulty=Math.max(1,Math.min(10,selected.difficulty+(FISH_WEATHER_DIFFICULTY[weather]??0)));
  const bait=setup.ids.find(id=>FISH_ADDONS[id]?.kind==="bait"),cost=method==="fly"?"feather":bait;
  if(cost){const entry=p.equipment.get("fishing_bait");if(entry?.id!==cost||entry.quantity<1)return true;if(--entry.quantity===0)p.equipment.slots.fishing_bait=null;g.equipmentHUD.render();}
  const mods=setup.ids.map(id=>FISH_ADDONS[id]);
  this.method=method;this.pool=fish;this.attempts=0;this.strikes=0;this.netDeadline=0;this.nextStrike=0;this.shot=null;
  this.catch={...selected,difficulty,speed:Math.max(5,selected.speed*(1-mods.reduce((n,d)=>n+(d.slow??0),0))),catchSeconds:Math.max(1,selected.catchSeconds*(1-mods.reduce((n,d)=>n+(d.catchBoost??0),0)))};this.center=.5;this.width=Math.max(.05,Math.min(.9,((rod.zoneWidth??24)+mods.reduce((n,d)=>n+(d.width??0),0))/100));this.position=method==="rod"?.5:(Math.random()<.5?.12:.88);this.velocity=0;this.target=.2+Math.random()*.6;this.turnAt=0;this.progressValue=method==="rod"?.3:0;this.last=performance.now();this.keys.clear();
  this.dialog.dataset.fishingMethod=method;this.dialog.querySelector("h2").textContent=({rod:"Rod Fishing",net:"Net Fishing",fly:"Fly Fishing",harpoon:"Harpoon Fishing"})[method];this.castButton.hidden=method==="rod"||method==="net";this.castButton.textContent=method==="fly"?"Set the hook":"Throw harpoon";this.castButton.disabled=false;this.status.textContent=water.type+" · "+weather+" · "+({rod:"Keep the fish inside the green zone.",net:"Main catch: "+g.world.items[selected.raw].name+". Scoop fish and avoid obstacles.",fly:"Move your fly into the fish path, then set the hook when it passes through the zone.",harpoon:"Aim ahead of the moving fish and throw the harpoon. Three attempts."}[method]);
  p.fishingTool={...rod,id:p.equipment.get("fishing_rod")?.id??rod.id};g.clearKeys();const fishIcon=fishItemIcon(selected.raw);if(fishIcon)this.marker.replaceChildren(fishIcon);else this.marker.textContent="🐟";this.zone.style.backgroundColor=method==="net"?"#287d9e88":method==="fly"?"#e5bf5688":method==="harpoon"?"#d96d5c88":"";this.progress.value=this.progressValue;this.netRound=method==="net"?createNetRound(this.catch,fish,level,rod):null;this.netPad={x:0,y:0};this.netTouch=null;this.dialog.showModal();this.dialog.focus();this.animate(this.last);return true;
 }
 rewardFish(catches){
  const g=this.game,counts={},deliveries=[],method=this.method??"net";
  try{
   for(const d of catches){
    deliveries.push(deliverInventoryReward(g,d.raw,1));
    counts[d.raw]=(counts[d.raw]??0)+1;
    g.tutorial?.caughtFish?.(d.raw,method);
    g.gainXp("fishing",d.xp);achievementEvent(g,"fish");achievementEvent(g,"fishSpecies",d.raw);
   }
   const result=Object.entries(counts).map(([id,n])=>n+" x "+g.world.items[id].name).join(", ");
   if(result){g.skillsHUD.render();g.audio.playEffect("pickup");}
   g.notify(result?"Caught "+result+"!"+rewardOverflowHint(deliveries):"No fish caught.");
  }catch(err){console.error("Fishing catch finalization failed",err);g.notify("Couldn’t finish updating the catch. Check your inventory before trying again.",true);}
  finally{this.dialog.close();}
 }
 strike(){
  if(!this.catch||!this.dialog.open||!["fly","harpoon"].includes(this.method))return;
  const now=performance.now(),d=this.catch;
  if(now<this.nextStrike||this.shot)return;
  this.nextStrike=now+500;this.attempts++;
  if(this.method==="harpoon"){this.shot={x:this.center,at:now+220};this.castButton.disabled=true;return;}
  if(Math.abs(this.position-this.center)<=this.width/2){this.strikes++;this.progressValue=this.strikes/2;if(this.strikes>=2){this.rewardFish([d]);return;}this.target=this.position<.5?.9:.1;this.turnAt=now+700;}
  else this.progressValue=Math.max(0,this.progressValue-.22);
  if(this.attempts>=3){this.game.notify("The fish escaped.");this.dialog.close();return;}
  this.status.textContent="Fly fishing · "+this.strikes+"/2 successful hook sets · "+(3-this.attempts)+" attempts left. Move the fly, then set the hook .";
 }
 animateNet(dt){
  const s=this.netRound;if(!s)return;
  const x=Number(this.keys.has("ArrowRight")||this.keys.has("d"))-Number(this.keys.has("ArrowLeft")||this.keys.has("a")),y=Number(this.keys.has("ArrowDown")||this.keys.has("s"))-Number(this.keys.has("ArrowUp")||this.keys.has("w"));
  const before=s.hp,count=s.caught.length,result=stepNetRound(s,dt,{x:x||this.netPad.x,y:y||this.netPad.y,target:this.netTouch});
  drawNetRound(this.netCanvas.getContext("2d"),s);
  const hp=document.getElementById("net-fishing-health"),healthText=document.getElementById("net-fishing-health-text"),timer=document.getElementById("net-fishing-time"),caught=document.getElementById("net-fishing-count");
  hp.max=s.profile.health;hp.value=s.hp;healthText.textContent=s.hp+" / "+s.profile.health;timer.textContent=Math.ceil(s.time)+"s";caught.textContent=s.caught.length+" / "+s.fish.length;
  if(s.hp<before)this.game.audio.playEffect("hit");if(s.caught.length>count)this.game.audio.playEffect("pickup");
  if(result){
   const message=result==="broken"?"Your net tore!":result==="timeout"?"The shoal moved on.":"All fish scooped!";
   if(s.caught.length){this.game.notify(message);this.rewardFish(s.caught);return;}
   this.game.notify(message+" No fish caught.");this.dialog.close();return;
  }
  this.frame=requestAnimationFrame(t=>this.animate(t));
 }
 animate(now){
  if(!this.dialog.open||!this.catch)return;
  const hint=fishingInput(this.game.mobile?.inputKind,this.method);if(this.inputHint.textContent!==hint)this.inputHint.textContent=hint;
  const dt=Math.min(.05,Math.max(0,(now-this.last)/1000));this.last=now;const d=this.catch;
  if(this.method==="net"){this.animateNet(dt);return;}
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const input=Number(this.keys.has("ArrowRight")||this.keys.has("ArrowUp"))-Number(this.keys.has("ArrowLeft")||this.keys.has("ArrowDown"));
  this.center=clamp(this.center+input*.72*dt,this.width/2,1-this.width/2);
  if(now>=this.turnAt||Math.abs(this.position-this.target)<.03){this.target=.04+Math.random()*.92;this.turnAt=now+550+Math.random()*950;}
  const speed=(d.speed/100)*(1+(d.difficulty-1)*.055),delta=this.target-this.position;
  this.position=clamp(this.position+Math.sign(delta)*Math.min(Math.abs(delta),speed*dt),.025,.975);
  this.zone.style.width=this.width*100+"%";this.zone.style.left=((this.shot?.x??this.center)-this.width/2)*100+"%";this.marker.style.left=this.position*100+"%";
  const inside=Math.abs(this.position-this.center)<=this.width/2;
  if(this.method==="harpoon"&&this.shot&&now>=this.shot.at){
   const hit=Math.abs(this.position-this.shot.x)<=this.width/2;this.shot=null;this.castButton.disabled=false;
   if(hit){this.rewardFish([d]);return;}
   this.progressValue=this.attempts/3;
   if(this.attempts>=3){this.game.notify("The fish escaped.");this.dialog.close();return;}
   this.status.textContent="Missed! Lead the moving fish · "+(3-this.attempts)+" throws left .";
  }
  if(this.method==="fly"||this.method==="harpoon"){if(!this.netDeadline)this.netDeadline=now+14000;if(now>=this.netDeadline){this.game.notify("The fish escaped.");this.dialog.close();return;}this.progress.value=this.progressValue;this.frame=requestAnimationFrame(t=>this.animate(t));return;}
  this.progressValue=clamp(this.progressValue+dt*(inside?1/d.catchSeconds:-1/d.escapeSeconds),0,1);this.progress.value=this.progressValue;
  if(this.progressValue>=1){this.rewardFish([d]);return;}
  if(this.progressValue<=0){this.game.notify("The fish escaped.");this.dialog.close();return;}
  this.frame=requestAnimationFrame(t=>this.animate(t));
 }
 light(index){const g=this.game,p=g.player,s=g.inventory.slots[index],d=Object.values(g.world.life.fire).find(d=>d.wood===s?.id);if(!d)return false;if(!characterSkillUnlocked(g,"firemaking")){g.notify(skillUnlockMessage("firemaking"));return true;}if(g.scene.id!=="outside"||g.combat.hostile()){g.notify("Light fires safely outdoors, away from combat.");return true;}if(!g.inventory.count("tinderbox")){g.notify("You need a tinderbox.");return true;}if(p.skills.firemaking.level<d.level){g.notify("Firemaking level "+d.level+" required.");return true;}const t=g.scene.tileSize,x=Math.floor(p.x/t),y=Math.floor(p.y/t);if(!["G","L"].includes(g.scene.visualTile?.(x,y)??g.scene.tiles[y]?.[x])||g.scene.waterModel?.sample(x+.5,y+.5)?.edge>=0||nearbyFire(g.scene,p,performance.now())){g.notify("Choose a clear grass tile away from another fire.");return true;}if(!g.inventory.exchange([{id:s.id,quantity:1}],[]))return true;g.scene.objects.push(createCampfire("fire-"+crypto.randomUUID(),x,y,d,performance.now()));g.gainXp("firemaking",d.xp);g.skillsHUD.render();g.notify("Fire lit for "+d.seconds+" seconds. Interact to cook.");return true;}
 cook(fire){
  if(!characterSkillUnlocked(this.game,"cooking")){this.game.notify(skillUnlockMessage("cooking"));return true;}
  const g=this.game;if(g.combat.hostile())return;
  if(!g.servicesHUD.open({name:"Campfire",heading:"Cooking recipe book",empty:""}, "cooking"))return;
  const content=g.servicesHUD.content;content.replaceChildren();content.classList.add("production-content");
  const element=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const button=(text,fn)=>{const b=element("button",text);b.type="button";b.onclick=fn;return b;};
  const controls=element("section"),tabs=element("div"),filter=element("label","Show "),select=element("select"),rows=element("div"),nav=element("div"),info=element("p");
  tabs.className=nav.className="recorder-actions";tabs.dataset.rpgSubmenus="cooking";rows.className="cooking-recipe-list";
  const categories=[["meals","Recipes",g.world.life.meals??[]],["fish","Fish",Object.values(g.world.life.fish)],["basic","Plain meat",g.world.life.basicCooking??[]],["seasonings","Seasonings",g.world.life.seasonings??[]]];
  let category="meals",page=0;const pageSize=12;
  for(const [value,name] of [["all","All recipes"],["available","Can make now"],["unlocked","Level unlocked"]]){const o=element("option",name);o.value=value;select.append(o);}
  filter.append(select);controls.append(tabs,filter,info);content.append(controls,rows,nav);
  const level=g.player.skills.cooking.level;
  const draw=()=>{
   tabs.replaceChildren(...categories.map(([id,label,entries])=>{const b=button(label+" ("+entries.length+")",()=>{category=id;page=0;draw();});b.setAttribute("aria-pressed",String(category===id));return b;}));
   const entries=categories.find(c=>c[0]===category)[2].slice().sort((a,b)=>a.cookLevel-b.cookLevel||g.world.items[a.cooked].name.localeCompare(g.world.items[b.cooked].name));
   const visible=entries.filter(d=>select.value==="all"||level>=d.cookLevel&&(select.value==="unlocked"||cookingQuantity(g.inventory,d)>0));
   const pages=Math.max(1,Math.ceil(visible.length/pageSize));page=Math.min(page,pages-1);info.textContent="Cooking Lv "+level+" · "+visible.length+" entries · Select a category to browse. Missing ingredients are shown below.";
   rows.replaceChildren();nav.replaceChildren();
   if(!visible.length)rows.append(element("p","No matches. Choose All recipes to see the full catalogue."));
   for(const d of visible.slice(page*pageSize,(page+1)*pageSize)){
    const item=g.world.items[d.cooked],n=cookingQuantity(g.inventory,d),locked=level<d.cookLevel,section=element("section"),title=element("h4",item.name+" · Lv "+d.cookLevel),stats=element("p"),ingredients=element("div");
    section.className="production-row";ingredients.className="cooking-ingredients";const preview=fishItemIcon(d.cooked);if(preview)title.prepend(preview);
    stats.textContent=d.preparation?d.preparation+" · Makes "+(d.quantity??1):"+"+(item.heal??0)+(item.healOverTime?" HP/sec for "+item.healOverTime+"s":item.bites?" HP per bite · "+item.bites+" bites":" HP")+" · +"+(item.restoreStamina??0)+" SP · "+Math.min(100,Math.max(0,d.burn-Math.max(0,level-d.cookLevel)*2))+"% burn";
    for(const i of cookingIngredients(d)){const have=g.inventory.count(i.id),line=element("p",(have>=i.quantity?"✓ ":"Missing: ")+g.world.items[i.id].name+" · "+have+" / "+i.quantity);line.className=have>=i.quantity?"cooking-ingredient-ready":"cooking-ingredient-missing";ingredients.append(line);}
    if(d.returns?.length)ingredients.append(element("p","Returns: "+d.returns.map(o=>g.world.items[o.id].name+" ×"+o.quantity).join(", ")));
    const label=element("label","Quantity "),slider=element("input"),amount=element("output");slider.type="range";slider.min="1";slider.max=String(Math.max(1,n));slider.step="1";slider.value="1";slider.disabled=locked||!n;slider.setAttribute("aria-label","Quantity of "+item.name);label.append(slider,amount);
    const update=()=>{amount.textContent=n?slider.value+" / "+n+" · "+Number(slider.value)*2+" seconds":"0 available";};slider.addEventListener("input",update);update();
    const make=button(locked?"Requires Cooking Lv "+d.cookLevel:!n?"Missing ingredients":d.preparation?"Prepare":"Start cooking",()=>{const error=g.workQueue.startCooking(d,fire,slider.valueAsNumber);if(error){g.notify(error);return;}g.servicesHUD.close();g.clearKeys();g.canvas.focus();});make.disabled=locked||!n;
    section.append(title,stats,ingredients,label,make);rows.append(section);
   }
   const prev=button("Previous page",()=>{page--;draw();}),next=button("Next page",()=>{page++;draw();});prev.disabled=page===0;next.disabled=page>=pages-1;nav.append(prev,element("span","Page "+(page+1)+" / "+pages),next);
  };
  select.onchange=()=>{page=0;draw();};draw();
 }

 tick(now=performance.now()){const g=this.game;if(now<(this.nextFireTick??0))return;this.nextFireTick=now+150;for(const s of [g.world,...Object.values(g.world.interiors)])burnOutCampfires(s,now);}
}
