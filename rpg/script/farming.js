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
export const farmDay=minutes=>Math.max(0,Math.floor((minutes-360)/1440));
const key=(x,y)=>x+","+y;
export function rectangleForRadius(radius){
 const n=Math.max(1,Math.min(30,Math.floor(radius)||1));
 let width=Math.floor(Math.sqrt(n));while(n%width!==0)width--;
 return {width,length:n/width};
}
export function inFarmableArea(world,p){if(world?.id!=="outside"||!p)return false;const t=world.tileSize,x=Math.floor(p.x/t),y=Math.floor(p.y/t),area=world.areaAt?.(x,y);return !!area&&ownedLand(world,area.x,area.y);}
export function farmOnlyItem(item,id){return !!item&&(["hoe","watering_can"].includes(item.toolType)||String(id??item.id??"").endsWith("_seed"));}
export function farmTile(world,x,y){
 const area=world.areaAt?.(x,y);
 return !!area&&ownedLand(world,area.x,area.y)&&!constructionBlocked(world,x,y)&&["G","L"].includes(world.visualTile?.(x,y)??world.tiles[y]?.[x])&&!world.objects.some(o=>!o.collected&&Math.floor(o.x)===x&&Math.floor(o.y)===y);
}
export function farmTargets(world,p){
 if(world.id!=="outside"||!["hoe","watering_can"].includes(p.tool?.toolType))return [];
 const {width,length}=rectangleForRadius(p.tool.radius),t=world.tileSize;
 const [dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[p.facing]??[0,1];
 const x=Math.floor(p.x/t),y=Math.floor(p.y/t),out=[];
 for(let d=1;d<=length;d++)for(let i=0;i<width;i++){
  const side=i-Math.floor((width-1)/2),tx=x+dx*d-dy*side,ty=y+dy*d+dx*side;
  if(farmTile(world,tx,ty))out.push({x:tx,y:ty});
 }
 return out;
}
// Store plots as ordinary records with numeric coordinates rather than dynamic
// coordinate field names. Read both formats for older characters.
export function captureFarmPlots(world){
 return Object.entries(world.farmPlots??{}).map(([k,p])=>{
  const [x,y]=k.split(",").map(Number);
  return {x,y,crop:p.crop??null,growth:p.growth,watered:p.watered,dead:p.dead===true,...(hasCropTiming(p)?{timedAtMs:p.timedAtMs,growthMs:p.growthMs,wetUntilMs:p.wetUntilMs}:{})};
 });
}
export function restoreFarm(game,pos,now=farmWallNow()){
 const stored=Array.isArray(pos?.farmTiles)?pos.farmTiles.filter(v=>v&&Number.isSafeInteger(v.x)&&Number.isSafeInteger(v.y)).map(v=>[key(v.x,v.y),v]):Object.entries(pos?.farmPlots??{});
 const plots={};let migrated=0;for(const [k,v] of stored){
  if(!/^\d+,\d+$/.test(k)||!v||typeof v!=="object")continue;
  let [x,y]=k.split(",").map(Number);const w=game.world;
  if(!pos?.farmEstateVersion&&w.oldFarm&&x>=w.oldFarm.startX&&x<w.oldFarm.endX&&y>=w.oldFarm.startY&&y<w.oldFarm.endY){
   const {x:ox,y:oy}=w.farmOrigin;let found=false;while(migrated<576){const n=migrated++;x=ox+n%24;y=oy+Math.floor(n/24);if(farmTile(w,x,y)&&!plots[key(x,y)]){found=true;break;}}if(!found){ // Preserve overflow by unlocking the adjacent free migration parcel.
    if(!w.farmLand.includes("49,52"))w.farmLand.push("49,52");const extra=migrated++-576;x=ox+extra%24;y=oy+24+Math.floor(extra/24);
    while(!farmTile(w,x,y)&&migrated<1152){const n=migrated++-576;x=ox+n%24;y=oy+24+Math.floor(n/24);}
   }
  }
  if(!farmTile(w,x,y))continue;
  const crop=typeof v.crop==="string"&&Object.hasOwn(cropDefs(game.world),v.crop)?v.crop:null;
  plots[key(x,y)]={crop,growth:Number.isInteger(v.growth)&&v.growth>=0?Math.min(v.growth,cropDefs(game.world)[crop]?.days??0):0,watered:Number.isSafeInteger(v.watered)?v.watered:-1,dead:!!crop&&v.dead===true,...readCropTiming(v,cropDefs(game.world)[crop],now)};
 }
 game.world.farmPlots=plots;game.farmLastDay=Number.isSafeInteger(pos?.farmLastDay)?Math.min(farmDay(pos?.gameMinutes??360),Math.max(0,pos.farmLastDay)):farmDay(pos?.gameMinutes??360);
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
 g.farmLastDay=day;
 if(g.farmTick===tick&&last<=now)return;
 g.farmTick=tick;g.world.farmWallMs=now;
 const legacyDay=g.farmMigrationDay??day;
 const sprinklers=(g.featureState?.construction?.furniture??[]).filter(f=>f.kind==="f48"&&f.scene==="outside");
 const irrigated=new Set();for(const f of sprinklers)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)irrigated.add(key(f.x+dx,f.y+dy));
 const plots=g.world.farmPlots??{},raining=rainingOnFarm(g,worldMinutes);
 if(raining&&!g.farmRaining&&Object.values(plots).some(p=>!p.dead&&soilMoisture(p,now,legacyDay)<100))g.notify?.("Rain watered your farm.");
 g.farmRaining=raining;
 for(const [k,p] of Object.entries(plots)){
  advanceCropTiming(p,cropDefs(g.world)[p.crop],now,{legacyDay,irrigated:irrigated.has(k),raining});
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
function plantMenu(g){
 const hud=g.servicesHUD;if(!hud.open({name:"Farm seeds",heading:"Plant all available tilled plots",empty:""},"farm-seeds"))return;
 const content=hud.content,draw=()=>{
  content.replaceChildren();const plots=Object.values(g.world.farmPlots).filter(p=>!p.crop),season=calendarAt(g.clock.minutes).season;
  const heading=document.createElement("p");heading.textContent=plots.length+" empty tilled plots · Farm season: "+season;content.append(heading);
  const eligible=Object.values(cropDefs(g.world)).filter(d=>d.seasons.includes(season));const wild=Math.min(plots.length,g.inventory.count("wild_seed"));if(wild&&eligible.length){const b=document.createElement("button");b.textContent="Plant "+wild+" wild seeds · any seasonal crop";b.onclick=()=>{if(!g.inventory.exchange([{id:"wild_seed",quantity:wild}],[]))return;const now=farmWallNow(),day=farmDay(g.clock.minutes);for(const p of plots.slice(0,wild)){const d=eligible[Math.floor(Math.random()*eligible.length)];seedCropPlot(p,d,now,day);}waterNewPlotsInRain(g,now);draw();};content.append(b);}
  for(const d of Object.values(cropDefs(g.world))){
   const id=d.id+"_seed",count=g.inventory.count(id),n=Math.min(count,plots.length);if(!count)continue;const b=document.createElement("button");b.type="button";b.className="farm-seed-choice";b.textContent=d.name+" · Lv "+d.level+" · "+cropDurationLabel(cropDurationMs(d))+" to grow while moist · "+d.seasons.join(", ")+" · "+count+" seeds · Plant "+n;
   b.disabled=!n||g.player.skills.farming.level<d.level||!d.seasons.includes(season);
   b.onclick=()=>{if(b.disabled||!g.inventory.exchange([{id,quantity:n}],[]))return;const now=farmWallNow(),day=farmDay(g.clock.minutes);for(const p of plots.slice(0,n))seedCropPlot(p,d,now,day);waterNewPlotsInRain(g,now);g.audio.playEffect("pickup");g.notify("Planted "+n+" "+d.name+" seeds.");draw();};content.append(b);
  }
 };draw();
}
export function cropReady(world,plot){const d=cropDefs(world)[plot?.crop];return !!d&&!plot.dead&&(hasCropTiming(plot)?plot.growthMs>=cropDurationMs(d):plot.growth>=d.days);}
function plotMoisture(g,p){return soilMoisture(p,g.world.farmWallMs??farmWallNow(),farmDay(g.clock.minutes));}
export function readyFarmPlot(g){const near=nearbyPlot(g);return cropReady(g.world,near?.plot)?near:null;}
export function priorityFarmPlot(g){const near=nearbyPlot(g);return near&&(cropReady(g.world,near.plot)||near.plot.dead||!near.plot.crop)?near:null;}
export function farmPrompt(g){
 const p=g.player,near=nearbyPlot(g),type=p.tool?.toolType;
 if(cropReady(g.world,near?.plot))return "E · Harvest "+cropDefs(g.world)[near.plot.crop].name;
 if(near?.plot.dead)return "E · Clear dead crop";
 if(near&&!near.plot.crop)return "E · Plant seeds";
 if(type==="watering_can"&&nearbyWater(g.scene,p))return "E · Refill watering can";
 if(type==="watering_can"&&farmTargets(g.scene,p).some(t=>{const plot=g.world.farmPlots?.[key(t.x,t.y)];return plot?.crop&&!plot.dead&&!cropReady(g.world,plot);}))return "E · Water plots ("+(g.waterSupply?.[g.tools.currentId]??0)+"/"+p.tool.capacity+")"+(near?.plot.crop?" · Soil moisture "+plotMoisture(g,near.plot)+"%":"");

 if(type==="hoe"&&farmTargets(g.scene,p).some(t=>!g.world.farmPlots?.[key(t.x,t.y)]))return "E · Till soil";
 if(near?.plot.crop&&!near.plot.dead){const d=cropDefs(g.world)[near.plot.crop],moist=plotMoisture(g,near.plot),left=cropDurationMs(d)-(near.plot.growthMs??0);return d.name+" · Soil moisture "+moist+"%"+(moist?" · "+cropDurationLabel(left)+" left":" · growth paused");}
 return null;
}
export function priorityWateringCan(g){if(g.player?.tool?.toolType!=="watering_can")return false;const prompt=farmPrompt(g);return !!prompt&&(prompt.startsWith("E · Refill watering can")||prompt.startsWith("E · Water plots"));}
export function interactFarm(g){
 const prompt=farmPrompt(g);if(!prompt)return false;
 const p=g.player,type=p.tool?.toolType,plots=g.world.farmPlots??={},near=nearbyPlot(g);
 if(cropReady(g.world,near?.plot)){const d=cropDefs(g.world)[near.plot.crop];if(!g.inventory.add(d.id,1)){g.notify("Inventory full.");return true;}clearCropPlot(near.plot,farmWallNow());g.gainXp("farming",d.xp);g.skillsHUD.render();g.audio.playEffect("pickup");g.notify("Harvested "+d.name+".");return true;}
 if(near?.plot.dead){clearCropPlot(near.plot,farmWallNow());g.notify("Cleared dead crop.");return true;}
 if(near&&!near.plot.crop){plantMenu(g);return true;}
 if(type==="watering_can"&&nearbyWater(g.scene,p)){g.waterSupply[g.tools.currentId]=p.tool.capacity;g.notify("Watering can refilled.");g.audio.playEffect("pickup");return true;}
 if(type==="watering_can"&&prompt.startsWith("E · Water plots")){
  const day=farmDay(g.clock.minutes),now=farmWallNow(),id=g.tools.currentId,targets=farmTargets(g.scene,p).map(t=>plots[key(t.x,t.y)]).filter(v=>v?.crop&&!v.dead&&!cropReady(g.world,v)&&soilMoisture(v,now,day)<100),n=Math.min(g.waterSupply[id]??0,targets.length);
  for(const v of targets.slice(0,n)){wetCropPlot(v,cropDefs(g.world)[v.crop],now,day);v.watered=day;}g.waterSupply[id]=(g.waterSupply[id]??0)-n;g.notify(n?"Watered "+n+" plots.":targets.length?"Refill your watering can at a water source.":"These plots are already watered.");if(n){g.audio.playEffect("interact");}return true;
 }
 if(type==="hoe"&&prompt==="E · Till soil"){const tiles=farmTargets(g.scene,p).filter(t=>!plots[key(t.x,t.y)]).slice(0,Math.max(0,MAX_FARM_PLOTS-Object.keys(plots).length));if(!tiles.length){g.notify("Farm plot limit reached.");return true;}for(const t of tiles)plots[key(t.x,t.y)]={crop:null,growth:0,watered:-1,dead:false};waterNewPlotsInRain(g);g.notify("Tilled "+tiles.length+" plots.");if(tiles.length){g.audio.playEffect("mine");}return true;}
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
