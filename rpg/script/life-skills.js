import {EXTRA_FISH,MEAL_RECIPES,BASIC_COOKING,SEASONING_RECIPES,cookingQuantity,cookingIngredients,cookingOutputs} from "./food-catalog.js";
import {createCampfire,burnOutCampfires} from "./campfire.js";
import {calendarAt} from "./calendar.js";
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
export async function lifeDefaults(){const r=await fetch(new URL("../json/life-skills.json",import.meta.url));if(!r.ok)throw Error("Life skill settings unavailable");const data=await r.json();data.fish=Object.fromEntries(Object.entries({...data.fish,...EXTRA_FISH}).map(([id,d])=>[id,fishBalance(d)]));data.crop=structuredClone(CROPS);data.meals=MEAL_RECIPES;data.basicCooking=BASIC_COOKING;data.seasonings=SEASONING_RECIPES;return data;}
export async function loadLife(items){const [base,docs]=await Promise.all([lifeDefaults(),optionalRpgCollection("rpgLifeSkills")]);for(const [id,d] of Object.entries(docs)){if(d.kind==="fish"&&validFish(migrateFish(d.data),items))base.fish[id]=fishBalance(migrateFish(d.data));else if(d.kind==="fire"&&validFire(d.data,items))base.fire[id]=d.data;else if(d.kind==="crop"&&validCrop(id,d.data))base.crop[id]={...CROPS[id],...d.data};}return base;}
export function eligibleFish(world,p,minutes){const water=nearbyWater(world,p);if(!water)return [];const weather=regionalWeather(water.region,minutes).condition,season=calendarAt(minutes).season,period=periodAt(minutes);return Object.values(world.life.fish).filter(d=>p.skills.fishing.level>=d.level&&d.climates.includes(water.region.climate)&&d.waterTypes.includes(water.type)&&d.weather.includes(weather)&&d.seasons.includes(season)&&d.periods.includes(period));}
export function riverNear(scene,p){return Boolean(nearbyWater(scene,p));}
export function nearbyFire(scene,p,time){return scene.objects.find(o=>o.type==="fire"&&o.expiresAt>time&&Math.hypot((o.x+.5)*scene.tileSize-p.x,(o.y+.5)*scene.tileSize-p.y)<65);}
export class LifeSkills{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("fishing-dialog");this.status=document.getElementById("fishing-status");this.meter=document.getElementById("fishing-meter");this.zone=document.getElementById("fishing-zone");this.marker=document.getElementById("fishing-marker");this.progress=document.getElementById("fishing-progress");this.keys=new Set();
  const direction=k=>k==="ArrowLeft"||k==="ArrowDown"?-1:k==="ArrowRight"||k==="ArrowUp"?1:0;
  this.dialog.addEventListener("keydown",e=>{const d=direction(e.key);if(d){e.preventDefault();e.stopPropagation();this.keys.add(e.key);}});
  window.addEventListener("keyup",e=>this.keys.delete(e.key));window.addEventListener("blur",()=>this.keys.clear());
  for(const [id,key] of [["fishing-left","ArrowLeft"],["fishing-right","ArrowRight"]]){
   const b=document.getElementById(id);b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.keys.add(key);});for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>this.keys.delete(key));
  }
  document.getElementById("fishing-close").onclick=()=>this.dialog.close();this.dialog.addEventListener("close",()=>{cancelAnimationFrame(this.frame);this.catch=null;game.player.fishingTool=null;this.keys.clear();game.clearKeys();game.canvas.focus();});
 }
 startDungeonFishing(spot){
  const g=this.game,p=g.player,rod=p.equipment.item("fishing_rod");if(!g.scene.deepMineFloor||!spot.remaining||this.dialog.open)return false;if(g.inventory.capacityFor("dungeon_fish")<1){g.notify("Inventory full.");return true;}
  if(g.combat.hostile()){g.notify("Escape combat before fishing.");return false;}if(!rod||!p.completedQuests?.includes("fishermens_lost_rod")){g.notify("Unlock fishing and equip a fishing rod first.");return false;}if(p.skills.fishing.level<(rod.fishingLevel??1)){g.notify("Fishing level "+rod.fishingLevel+" required.");return false;}
  const level=p.skills.fishing.level,floor=g.scene.deepMineFloor,difficulty=Math.max(1,Math.min(10,1+Math.floor(floor/15)-Math.floor(level/20)));
  this.catch={raw:"dungeon_fish",dungeonSpot:spot,dungeonScene:g.scene,xp:8+Math.floor(floor/4),difficulty,speed:20+difficulty*7,catchSeconds:3+Math.floor(difficulty/3),escapeSeconds:5};this.center=.5;this.width=Math.max(.05,Math.min(.9,(rod.zoneWidth??24)/100));this.position=.5;this.velocity=0;this.target=.2+Math.random()*.6;this.turnAt=0;this.progressValue=.3;this.last=performance.now();this.keys.clear();p.fishingTool={...rod,id:p.equipment.get("fishing_rod")?.id??rod.id};g.clearKeys();this.status.textContent="Cave pool · "+spot.remaining+" fish remaining. Keep the fish inside the green zone.";this.marker.textContent="🐟";this.progress.value=this.progressValue;this.dialog.showModal();this.dialog.focus();this.animate(this.last);return true;
 }
 startFishing(){
  const g=this.game,p=g.player,rod=p.equipment.item("fishing_rod");
  if(p.tool?.toolType==="watering_can"||g.combat.hostile()||!riverNear(g.scene,p)||!p.completedQuests?.includes("fishermens_lost_rod"))return false;
  if(!rod){g.notify("Equip a fishing rod first.");return true;}
  if(p.skills.fishing.level<(rod.fishingLevel??1)){g.notify("Fishing level "+rod.fishingLevel+" required.");return true;}
  const water=nearbyWater(g.world,p),weather=regionalWeather(water.region,g.clock.minutes).condition,eligible=eligibleFish(g.world,p,g.clock.minutes),fish=eligible.filter(d=>g.inventory.capacityFor(d.raw)>0);if(!eligible.length){g.notify("No fish biting here in these conditions.");return true;}if(!fish.length){g.notify("Inventory full.");return true;}
  let r=Math.random()*fish.reduce((n,d)=>n+d.weight,0);const selected=fishBalance(fish.find(d=>(r-=d.weight)<0)??fish.at(-1)),difficulty=Math.max(1,Math.min(10,selected.difficulty+(FISH_WEATHER_DIFFICULTY[weather]??0)));
  this.catch={...selected,difficulty};this.center=.5;this.width=Math.max(.05,Math.min(.9,(rod.zoneWidth??24)/100));this.position=.5;this.velocity=0;this.target=.2+Math.random()*.6;this.turnAt=0;this.progressValue=.3;this.last=performance.now();this.keys.clear();
  this.status.textContent=water.type+" · "+weather+" · Use arrow keys to keep the fish inside the green zone. Fill the catch meter.";
  p.fishingTool={...rod,id:p.equipment.get("fishing_rod")?.id??rod.id};g.clearKeys();this.marker.textContent="🐟";this.progress.value=this.progressValue;this.dialog.showModal();this.dialog.focus();this.animate(this.last);return true;
 }
 animate(now){
  if(!this.dialog.open||!this.catch)return;
  const dt=Math.min(.05,Math.max(0,(now-this.last)/1000));this.last=now;const d=this.catch;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const input=Number(this.keys.has("ArrowRight")||this.keys.has("ArrowUp"))-Number(this.keys.has("ArrowLeft")||this.keys.has("ArrowDown"));
  this.center=clamp(this.center+input*.72*dt,this.width/2,1-this.width/2);
  if(now>=this.turnAt||Math.abs(this.position-this.target)<.03){this.target=.04+Math.random()*.92;this.turnAt=now+550+Math.random()*950;}
  const speed=(d.speed/100)*(1+(d.difficulty-1)*.055),delta=this.target-this.position;
  this.position=clamp(this.position+Math.sign(delta)*Math.min(Math.abs(delta),speed*dt),.025,.975);
  this.zone.style.width=this.width*100+"%";this.zone.style.left=(this.center-this.width/2)*100+"%";this.marker.style.left=this.position*100+"%";
  const inside=Math.abs(this.position-this.center)<=this.width/2;this.progressValue=clamp(this.progressValue+dt*(inside?1/d.catchSeconds:-1/d.escapeSeconds),0,1);this.progress.value=this.progressValue;
  if(this.progressValue>=1){const g=this.game,ok=d.dungeonSpot?g.scene===d.dungeonScene&&d.dungeonSpot.remaining>0&&g.inventory.add(d.raw,1):g.inventory.add(d.raw,1);if(ok){if(d.dungeonSpot){d.dungeonSpot.remaining--;g.scene.assetRevision++;}g.gainXp("fishing",d.xp);g.skillsHUD.render();g.audio.playEffect("pickup");}g.notify(ok?"Caught "+g.world.items[d.raw].name+(d.dungeonSpot?" · "+d.dungeonSpot.remaining+" fish left. Added to inventory.":"!"):"Fish released.");this.dialog.close();return;}
  if(this.progressValue<=0){this.game.notify("The fish escaped.");this.dialog.close();return;}
  this.frame=requestAnimationFrame(t=>this.animate(t));
 }
 light(index){const g=this.game,p=g.player,s=g.inventory.slots[index],d=Object.values(g.world.life.fire).find(d=>d.wood===s?.id);if(!d)return false;if(g.scene.id!=="outside"||g.combat.hostile()){g.notify("Light fires safely outdoors, away from combat.");return true;}if(!g.inventory.count("tinderbox")){g.notify("You need a tinderbox.");return true;}if(p.skills.firemaking.level<d.level){g.notify("Firemaking level "+d.level+" required.");return true;}const t=g.scene.tileSize,x=Math.floor(p.x/t),y=Math.floor(p.y/t);if(!["G","L"].includes(g.scene.visualTile?.(x,y)??g.scene.tiles[y]?.[x])||g.scene.waterModel?.sample(x+.5,y+.5)?.edge>=0||nearbyFire(g.scene,p,performance.now())){g.notify("Choose a clear grass tile away from another fire.");return true;}if(!g.inventory.exchange([{id:s.id,quantity:1}],[]))return true;g.scene.objects.push(createCampfire("fire-"+crypto.randomUUID(),x,y,d,performance.now()));g.gainXp("firemaking",d.xp);g.skillsHUD.render();g.notify("Fire lit for "+d.seconds+" seconds. Interact to cook.");return true;}
 cook(fire){
  const g=this.game;if(g.combat.hostile())return;
  if(!g.servicesHUD.open({name:"Campfire",heading:"Cooking recipe book",empty:""}, "cooking"))return;
  const content=g.servicesHUD.content;content.replaceChildren();content.classList.add("production-content");
  const element=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const button=(text,fn)=>{const b=element("button",text);b.type="button";b.onclick=fn;return b;};
  const controls=element("section"),tabs=element("div"),filter=element("label","Show "),select=element("select"),rows=element("div"),nav=element("div"),info=element("p");
  tabs.className=nav.className="recorder-actions";rows.className="cooking-recipe-list";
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
    section.className="production-row";ingredients.className="cooking-ingredients";
    stats.textContent=d.preparation?d.preparation+" · Makes "+(d.quantity??1):"+"+(item.heal??0)+" HP · +"+(item.restoreStamina??0)+" SP · "+Math.min(100,Math.max(0,d.burn-Math.max(0,level-d.cookLevel)*2))+"% burn";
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
