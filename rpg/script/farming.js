import {characterSkillUnlocked,skillUnlockMessage} from "./character-modes.js";
import {drawPlant2D} from "./plant-visuals.js";
import {EXTRA_CROPS} from "./crop-catalog.js";
import {constructionBlocked} from "./construction.js";
import {calendarAt} from "./calendar.js";
import {worldTimestamp} from "./central-world-clock.js?v=central-1";
const farmWallNow=()=>Math.floor(worldTimestamp());
import {ownedLand,MAX_FARM_PLOTS} from "./farm-land.js";
import {nearbyWater,regionAtTile} from "./geography.js";
import {regionalWeather,watersCrops} from "./weather.js";
import {advanceCropTiming,clearCropPlot,cropDurationLabel,cropDurationMs,hasCropTiming,readCropTiming,seedCropPlot,soilMoisture,wetCropPlot} from "./crop-timing.js";
export const CROPS={...EXTRA_CROPS,"turnip":{"id":"turnip","name":"Turnip","icon":"🌱","days":3,"level":1,"seasons":["Spring","Autumn"],"seedPrice":2,"sell":5,"xp":12},"carrot":{"id":"carrot","name":"Carrot","icon":"🥕","days":4,"level":3,"seasons":["Spring","Summer"],"seedPrice":3,"sell":8,"xp":20},"tomato":{"id":"tomato","name":"Tomato","icon":"🍅","days":5,"level":5,"seasons":["Summer"],"seedPrice":5,"sell":13,"xp":32},"pumpkin":{"id":"pumpkin","name":"Pumpkin","icon":"🎃","days":7,"level":8,"seasons":["Autumn"],"seedPrice":8,"sell":22,"xp":50}};
export function validCrop(id,d){return Object.hasOwn(CROPS,id)&&!!d&&Number.isInteger(d.days)&&d.days>=1&&d.days<=60&&Number.isInteger(d.level)&&d.level>=1&&d.level<=1000&&Number.isInteger(d.seedPrice)&&d.seedPrice>=1&&d.seedPrice<=10000&&Number.isInteger(d.sell)&&d.sell>=1&&d.sell<=10000&&Number.isInteger(d.xp)&&d.xp>=0&&d.xp<=100000&&Array.isArray(d.seasons)&&d.seasons.length>0&&d.seasons.every(s=>["Spring","Summer","Autumn","Winter"].includes(s));}
export const cropDefs=world=>world.life?.crop??CROPS;
export const EMPTY_PLOT_DAILY_DECAY=.10;
export function emptyPlotReverts(plotKey,day){
 const [x,y]=plotKey.split(",").map(Number);
 let n=Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca6b)^Math.imul(day,0xc2b2ae35);
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/0x100000000<EMPTY_PLOT_DAILY_DECAY;
}
export const farmDay=minutes=>Math.max(0,Math.floor((minutes-360)/1440));
export const soilDay=minutes=>Math.max(0,Math.floor(minutes/1440));
const key=(x,y)=>x+","+y;
export function rectangleForRadius(radius){
 const n=Math.max(1,Math.min(30,Math.floor(radius)||1));
 let width=Math.floor(Math.sqrt(n));while(n%width!==0)width--;
 return {width,length:n/width};
}
export function inFarmableArea(world,p){if(world?.id!=="outside"||!p)return false;const t=world.tileSize,x=Math.floor(p.x/t),y=Math.floor(p.y/t),area=world.areaAt?.(x,y);return !!area&&ownedLand(world,area.x,area.y);}
export function farmOnlyItem(item,id){return !!item&&(["hoe","seed_bag","watering_can"].includes(item.toolType)||String(id??item.id??"").endsWith("_seed"));}
function farmGroundAllows(world,x,y){
 const area=world.areaAt?.(x,y);
 return !!area&&ownedLand(world,area.x,area.y)&&!constructionBlocked(world,x,y)&&["G","L"].includes(world.visualTile?.(x,y)??world.tiles[y]?.[x]);
}
const farmObjectAt=(world,x,y)=>world.objects.some(o=>!o.collected&&Math.floor(o.x)===x&&Math.floor(o.y)===y);
export function farmTile(world,x,y){return farmGroundAllows(world,x,y)&&!farmObjectAt(world,x,y);}
export function farmTargets(world,p){
 if(world.id!=="outside"||!["hoe","seed_bag","watering_can"].includes(p.tool?.toolType))return [];
 const {width,length}=rectangleForRadius(p.tool.radius),t=world.tileSize;
 const [dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[p.facing]??[0,1];
 const x=Math.floor(p.x/t),y=Math.floor(p.y/t),out=[];
 for(let d=1;d<=length;d++)for(let i=0;i<width;i++){
  const side=i-Math.floor((width-1)/2),tx=x+dx*d-dy*side,ty=y+dy*d+dx*side;
  if(!farmGroundAllows(world,tx,ty))continue;
  const plot=world.farmPlots?.[key(tx,ty)];
  if(p.tool.toolType==="seed_bag"&&(!plot||plot.crop||plot.dead))continue;
  out.push({x:tx,y:ty});
 }
 if(!out.length||!world.objects.length)return out;
 if(out.length===1)return farmObjectAt(world,out[0].x,out[0].y)?[]:out;
 // The render loop checks these targets before it can reuse the previous
 // marker mesh. Inspect live objects once for the whole rectangle, rather
 // than rescan the world for every tile in an upgraded tool's footprint.
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const {x,y} of out){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 let blocked;
 for(const object of world.objects){
  if(object.collected)continue;
  const x=Math.floor(object.x);if(!(x>=minX&&x<=maxX))continue;
  const y=Math.floor(object.y);
  if(y>=minY&&y<=maxY)(blocked??=new Set()).add(key(x,y));
 }
 return blocked?out.filter(({x,y})=>!blocked.has(key(x,y))):out;
}
// Store plots as ordinary records with numeric coordinates rather than dynamic
// coordinate field names. Read both formats for older characters.
export function captureFarmPlots(world){
 const active=Object.entries(world.farmPlots??{}).map(([k,p])=>{
  const [x,y]=k.split(",").map(Number);
  return {x,y,crop:p.crop??null,growth:p.growth,watered:p.watered,dead:p.dead===true,...(hasCropTiming(p)?{timedAtMs:p.timedAtMs,growthMs:p.growthMs,wetUntilMs:p.wetUntilMs}:{})};
 });
 // Keep fallow records for the existing nonshrinking farm save contract.
 const available=Math.max(0,MAX_FARM_PLOTS-active.length);
 const fallow=available?[...(world.farmFallow??[])].filter(k=>!world.farmPlots?.[k]).slice(-available):[];
 return active.concat(fallow.map(k=>{const [x,y]=k.split(",").map(Number);return {x,y,crop:null,growth:0,watered:-1,dead:false,fallow:true};}));
}
export function restoreFarm(game,pos,now=farmWallNow()){
 const stored=Array.isArray(pos?.farmTiles)?pos.farmTiles.filter(v=>v&&Number.isSafeInteger(v.x)&&Number.isSafeInteger(v.y)).map(v=>[key(v.x,v.y),v]):Object.entries(pos?.farmPlots??{});
 const plots={},fallow=new Set();let migrated=0;for(const [k,v] of stored){
  if(!/^\d+,\d+$/.test(k)||!v||typeof v!=="object")continue;
  let [x,y]=k.split(",").map(Number);const w=game.world;
  if(!pos?.farmEstateVersion&&w.oldFarm&&x>=w.oldFarm.startX&&x<w.oldFarm.endX&&y>=w.oldFarm.startY&&y<w.oldFarm.endY){
   const {x:ox,y:oy}=w.farmOrigin;let found=false;while(migrated<576){const n=migrated++;x=ox+n%24;y=oy+Math.floor(n/24);if(farmTile(w,x,y)&&!plots[key(x,y)]){found=true;break;}}if(!found){ // Preserve overflow by unlocking the adjacent free migration parcel.
    if(!w.farmLand.includes("49,52"))w.farmLand.push("49,52");const extra=migrated++-576;x=ox+extra%24;y=oy+24+Math.floor(extra/24);
    while(!farmTile(w,x,y)&&migrated<1152){const n=migrated++-576;x=ox+n%24;y=oy+24+Math.floor(n/24);}
   }
  }
  if(!farmTile(w,x,y))continue;
  if(v.fallow===true&&!v.crop&&!v.dead){fallow.add(key(x,y));continue;}
  const crop=typeof v.crop==="string"&&Object.hasOwn(cropDefs(game.world),v.crop)?v.crop:null;
  plots[key(x,y)]={crop,growth:Number.isInteger(v.growth)&&v.growth>=0?Math.min(v.growth,cropDefs(game.world)[crop]?.days??0):0,watered:Number.isSafeInteger(v.watered)?v.watered:-1,dead:!!crop&&v.dead===true,...readCropTiming(v,cropDefs(game.world)[crop],now)};
 }
 game.world.farmPlots=plots;game.world.farmFallow=fallow;game.farmLastDay=Number.isSafeInteger(pos?.farmLastDay)?Math.min(soilDay(pos?.gameMinutes??360),Math.max(0,pos.farmLastDay)):soilDay(pos?.gameMinutes??360);
 game.waterSupply={};for(const [id,n] of Object.entries(pos?.waterSupply??{})){const item=game.world.items[id];if(item?.toolType==="watering_can"&&Number.isInteger(n)&&n>=0)game.waterSupply[id]=Math.min(n,item.capacity);}
 game.player.waterSupply=game.waterSupply;
 game.farmMigrationDay=farmDay(pos?.gameMinutes??360);
}
function farmWeatherRegion(world){
 const a=world.regions?.find(r=>r.id==="farm");
 return a?regionAtTile(world,a.startX,a.startY):null;
}
function rainingOnFarm(g,minutes){
 const region=farmWeatherRegion(g.world);
 return !!region&&watersCrops(regionalWeather(region,minutes).condition);
}
export function advanceFarm(g,now=farmWallNow(),worldMinutes=g.worldMinute?.()??g.clock.minutes){
 const day=farmDay(g.clock.minutes),tick=Math.floor(now/1000),last=g.world.farmWallMs;
 const lastDay=g.farmLastDay??day;
 for(let dawn=Math.max(lastDay+1,day-365);dawn<=day;dawn++){
  for(const [k,p] of Object.entries(g.world.farmPlots??{}))if(!p.crop&&!p.dead&&emptyPlotReverts(k,dawn)){
   delete g.world.farmPlots[k];const fallow=g.world.farmFallow??=new Set();fallow.add(k);if(fallow.size>MAX_FARM_PLOTS)fallow.delete(fallow.values().next().value);
  }
 }
 g.farmLastDay=day;
 if(g.farmTick===tick&&last<=now)return;
 g.farmTick=tick;g.world.farmWallMs=now;
 const legacyDay=g.farmMigrationDay??day;
 const sprinklers=(g.featureState?.construction?.furniture??[]).filter(f=>f.kind==="f48"&&f.scene==="outside");
 const irrigated=new Set();for(const f of sprinklers)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)irrigated.add(key(f.x+dx,f.y+dy));
 const plots=g.world.farmPlots??{},raining=rainingOnFarm(g,worldMinutes),crops=cropDefs(g.world);
 if(raining&&!g.farmRaining&&Object.values(plots).some(p=>!p.dead&&soilMoisture(p,now,legacyDay)<100))g.notify?.("Rain watered your farm.");
 g.farmRaining=raining;
 for(const [k,p] of Object.entries(plots)){
  advanceCropTiming(p,crops[p.crop],now,{legacyDay,irrigated:irrigated.has(k),raining});
  p.watered=soilMoisture(p,now,legacyDay)>0?day:-1;
 }
 g.farmMigrationDay=undefined;
}
function waterNewPlotsInRain(g,now=farmWallNow()){
 if(!rainingOnFarm(g,g.worldMinute?.()??g.clock.minutes))return;
 const day=farmDay(g.clock.minutes);
 for(const p of Object.values(g.world.farmPlots??{}))if(!p.dead){wetCropPlot(p,cropDefs(g.world)[p.crop],now,day);p.watered=day;}
}
function nearbyPlot(g){
 if(g.scene.id!=="outside")return null;const p=g.player,t=g.world.tileSize,[dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[p.facing]??[0,1],x=Math.floor(p.x/t)+dx,y=Math.floor(p.y/t)+dy;
 return g.world.farmPlots?.[key(x,y)]?{x,y,plot:g.world.farmPlots[key(x,y)]}:null;
}
function seedBagPlotKeys(world,player){
 return player.tool?.toolType==="seed_bag"?farmTargets(world,player).map(({x,y})=>key(x,y)):[];
}
export function seedBagPlots(world,player){
 return seedBagPlotKeys(world,player).map(k=>world.farmPlots[k]);
}
function seedOptions(g){
 const season=calendarAt(g.worldMinute?.()??g.clock.minutes).season,defs=Object.values(cropDefs(g.world));
 const list=defs.map(d=>{
  const normal=g.player.skills.farming.level>=d.level&&d.seasons.includes(season);
  return {id:d.id+"_seed",label:d.name,limit:normal?Infinity:(g.tutorial?.starterPlantAllowance?.(d.id)??0),crop:()=>d.id,detail:normal?"":" · Lv "+d.level+" / "+d.seasons.join(", ")};
 });
 const seasonal=defs.filter(d=>d.seasons.includes(season));
 list.unshift({id:"wild_seed",label:"Wild Seeds",limit:seasonal.length?Infinity:0,crop:()=>seasonal[Math.floor(Math.random()*seasonal.length)].id,detail:" · random seasonal crops"});
 return list;
}
function selectedSeedLabel(g){
 const id=g.player.seedChoice;
 return id==="wild_seed"?"Wild Seeds":cropDefs(g.world)[id?.slice(0,-5)]?.name;
}
export function chooseFarmSeed(g){
 if(g.player.tool?.toolType!=="seed_bag")return false;
 const hud=g.servicesHUD;if(!hud.open({name:"Seed Bag",heading:"Choose what to plant",empty:""},"farm-seeds"))return false;
 const options=seedOptions(g).filter(o=>g.inventory.count(o.id)>0);
 hud.content.replaceChildren();
 if(!options.length){const p=document.createElement("p");p.textContent="You don’t have any seeds in your inventory.";hud.content.append(p);}
 for(const o of options){
  const b=document.createElement("button");b.type="button";b.className="farm-seed-choice";b.textContent=o.label+o.detail+" · "+g.inventory.count(o.id)+" seeds";
  b.disabled=!o.limit;b.setAttribute("aria-pressed",String(g.player.seedChoice===o.id));
  b.onclick=()=>{if(b.disabled||g.player.tool?.toolType!=="seed_bag")return;g.player.seedChoice=o.id;hud.close();g.notify(o.label+" selected. Interact to plant in the highlighted area.");};
  hud.content.append(b);
 }
 return true;
}
export function clearFarmSeedUnlessBag(player,nextTool){
 if(nextTool?.toolType!=="seed_bag")delete player.seedChoice;
}
function tutorialSeedTargets(g){
 const targets=seedBagPlotKeys(g.world,g.player);
 const inLesson=g.tutorial?.needsTutorialPlanting?.()===true;
 return {targets:inLesson?targets.filter(k=>g.tutorial.tutorialTilled(k)):targets,unprepared:inLesson&&targets.length>0};
}
function tutorialHoeTargets(g){
 const plots=g.world.farmPlots??{},inLesson=g.tutorial?.needsTutorialPlanting?.()===true;
 return farmTargets(g.scene,g.player).map(({x,y})=>key(x,y)).filter(k=>!plots[k]||inLesson&&!plots[k].crop&&!plots[k].dead&&!g.tutorial.tutorialTilled(k));
}
function plantSelectedSeed(g){
 const {targets:plots,unprepared}=tutorialSeedTargets(g);
 if(!plots.length&&unprepared){g.notify("Use your hoe here first so this soil counts for Coralie.");return true;}
 if(!g.player.seedChoice)return chooseFarmSeed(g);
 const o=seedOptions(g).find(o=>o.id===g.player.seedChoice);
 if(!o?.limit){g.notify("That seed can’t be planted right now. Use the Seed Bag to choose another.");return true;}
 const n=Math.min(plots.length,g.inventory.count(o.id),o.limit);
 if(!n){g.notify("You’re out of "+o.label+" seeds. Use the Seed Bag to choose another.");return true;}
 if(!g.inventory.exchange([{id:o.id,quantity:n}],[]))return true;
 const planted=plots.slice(0,n);
 const now=farmWallNow(),day=farmDay(g.clock.minutes);for(const k of planted)seedCropPlot(g.world.farmPlots[k],cropDefs(g.world)[o.crop()],now,day);
 waterNewPlotsInRain(g,now);g.audio.playEffect("pickup");g.notify("Planted "+n+" "+o.label+" seeds.");g.tutorial?.planted?.(planted);return true;
}
export function cropReady(world,plot){const d=cropDefs(world)[plot?.crop];return !!d&&!plot.dead&&(hasCropTiming(plot)?plot.growthMs>=cropDurationMs(d):plot.growth>=d.days);}
function plotMoisture(g,p){return soilMoisture(p,g.world.farmWallMs??farmWallNow(),farmDay(g.clock.minutes));}
export function readyFarmPlot(g){const near=nearbyPlot(g);return cropReady(g.world,near?.plot)?near:null;}
export function priorityFarmPlot(g){if(seedBagPlots(g.scene,g.player).length)return true;const near=nearbyPlot(g);return near&&(cropReady(g.world,near.plot)||near.plot.dead||!near.plot.crop&&!["hoe","watering_can"].includes(g.player.tool?.toolType))?near:null;}
function wateringAction(g){
 const p=g.player;if(p.tool?.toolType!=="watering_can")return null;
 const day=farmDay(g.clock.minutes),now=farmWallNow(),id=g.tools.currentId,amount=g.waterSupply?.[id]??0;
 const targets=farmTargets(g.scene,p).map(t=>key(t.x,t.y));
 const lesson=targets.filter(k=>g.tutorial?.needsManualWater?.(k));
 const dry=[...new Set([...lesson,...targets.filter(k=>{
  const plot=g.world.farmPlots?.[k];return plot&&!plot.dead&&soilMoisture(plot,now,day)<100;
 })])];
 if((!dry.length||!amount)&&nearbyWater(g.scene,p)&&amount<p.tool.capacity)return {refill:true,id,amount,day,dry};
 return dry.length?{refill:false,id,amount,day,dry,lesson:lesson.length>0}:null;
}
export function farmPrompt(g,watering=wateringAction(g)){
 const p=g.player,near=nearbyPlot(g),type=p.tool?.toolType;
 if(watering)return watering.refill?"E · Refill watering can":"E · Water "+(watering.lesson?"tutorial plots":"dry plots")+" ("+watering.amount+"/"+p.tool.capacity+")";
 if(type==="seed_bag"&&seedBagPlots(g.scene,p).length){const {targets,unprepared}=tutorialSeedTargets(g);if(unprepared&&!targets.length)return "Hoe this soil for Coralie first";return "E · "+(p.seedChoice?"Plant "+(selectedSeedLabel(g)??"seeds"):"Choose seeds");}
 if(cropReady(g.world,near?.plot))return "E · Harvest "+cropDefs(g.world)[near.plot.crop].name;
 if(near?.plot.dead)return "E · Clear dead crop";
 if(near&&!near.plot.crop&&!["seed_bag","hoe","watering_can"].includes(type))return "Equip the Seed Bag to plant";
 if(type==="hoe"&&tutorialHoeTargets(g).length)return "E · Till soil";
 if(near?.plot.crop&&!near.plot.dead){const d=cropDefs(g.world)[near.plot.crop],moist=plotMoisture(g,near.plot),left=cropDurationMs(d)-(near.plot.growthMs??0);return d.name+" · Soil moisture "+moist+"%"+(moist?" · "+cropDurationLabel(left)+" left":" · growth paused");}
 return null;
}
export function priorityWateringCan(g){return Boolean(wateringAction(g));}
export function interactFarm(g){
 const watering=wateringAction(g);
 if(!farmPrompt(g,watering)||!watering&&!readyFarmPlot(g)&&nearbyPlot(g)?.plot.crop&&!nearbyPlot(g)?.plot.dead&&g.player.tool?.toolType!=='hoe')return false;
 if(!characterSkillUnlocked(g,"farming")){g.notify(skillUnlockMessage("farming"));return true;}
 const p=g.player,type=p.tool?.toolType,plots=g.world.farmPlots??={},near=nearbyPlot(g);
 if(watering){
  const {refill,id,amount,day,dry}=watering;
  if(refill){g.waterSupply[id]=p.tool.capacity;g.notify("Watering can refilled.");g.audio.playEffect("pickup");return true;}
  const selected=dry.slice(0,amount);
  if(!selected.length){g.notify("Refill your watering can at a water source.");return true;}
  const now=farmWallNow();for(const k of selected){const plot=plots[k];wetCropPlot(plot,cropDefs(g.world)[plot.crop],now,day);plot.watered=day;}
  g.waterSupply[id]=amount-selected.length;g.notify("Watered "+selected.length+" plots.");g.audio.playEffect("interact");g.tutorial?.wateredPlots?.(selected);return true;
 }
 if(type==="seed_bag"&&seedBagPlots(g.scene,p).length)return plantSelectedSeed(g);
 if(cropReady(g.world,near?.plot)){const d=cropDefs(g.world)[near.plot.crop];if(!g.inventory.add(d.id,1)){g.notify("Inventory full.");return true;}clearCropPlot(near.plot,farmWallNow());g.gainXp("farming",d.xp);g.skillsHUD.render();g.audio.playEffect("pickup");g.notify("Harvested "+d.name+".");return true;}
 if(near?.plot.dead){clearCropPlot(near.plot,farmWallNow());g.notify("Cleared dead crop.");return true;}
 if(near&&!near.plot.crop){
  if(!["seed_bag","hoe","watering_can"].includes(type)){g.notify("Select the Seed Bag in your farming tools to plant.");return true;}
 }
 if(type==="hoe"){
  const targets=tutorialHoeTargets(g),available=Math.max(0,MAX_FARM_PLOTS-Object.keys(plots).length);
  let created=0;const tilled=[];
  for(const k of targets){
   if(!plots[k]){
    if(created>=available)continue;
    g.world.farmFallow?.delete(k);plots[k]={crop:null,growth:0,watered:-1,dead:false};created++;
   }
   tilled.push(k);
  }
  if(!tilled.length){g.notify("Farm plot limit reached.");return true;}
  waterNewPlotsInRain(g);g.notify("Tilled "+tilled.length+" plots.");g.audio.playEffect("mine");g.tutorial?.tilledPlots?.(tilled);return true;
 }
 return false;
}
export function drawFarmTile(c,world,x,y,t){
 const p=world.farmPlots?.[key(x,y)];if(!p)return;
 c.fillStyle=soilMoisture(p,world.farmWallMs??farmWallNow(),world.currentFarmDay)>0?"#654632":"#9b6c42";c.fillRect(x*t+3,y*t+3,t-6,t-6);
 c.strokeStyle="#593b2a";c.lineWidth=1;for(let i=1;i<=3;i++){c.beginPath();c.moveTo(x*t+5,y*t+i*t/4);c.lineTo((x+1)*t-5,y*t+i*t/4);c.stroke();}
 if(!p.crop)return;const d=cropDefs(world)[p.crop],cx=(x+.5)*t,cy=(y+.5)*t;
 const ready=cropReady(world,p);
 drawPlant2D(c,p.crop,Math.min(1,p.growth/(d?.days??3)),cx,cy,t,p.dead);
 if(ready){c.save();c.fillStyle="#ffe49b";c.strokeStyle="#503d27";c.lineWidth=1.5;c.beginPath();c.moveTo(cx,cy-20);c.lineTo(cx+5,cy-15);c.lineTo(cx,cy-10);c.lineTo(cx-5,cy-15);c.closePath();c.fill();c.stroke();c.restore();}
}
