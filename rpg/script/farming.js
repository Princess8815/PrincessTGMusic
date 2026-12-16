import {drawPlant2D} from "./plant-visuals.js";
import {EXTRA_CROPS} from "./crop-catalog.js";
import {constructionBlocked} from "./construction.js";
import {calendarAt} from "./calendar.js";
import {ownedLand,MAX_FARM_PLOTS} from "./farm-land.js";
import {nearbyWater,regionAtTile} from "./geography.js";
import {rainBetween} from "./weather.js";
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
  return {x,y,crop:p.crop??null,growth:p.growth,watered:p.watered,dead:p.dead===true};
 });
}
export function restoreFarm(game,pos){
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
  plots[key(x,y)]={crop,growth:Number.isInteger(v.growth)&&v.growth>=0?Math.min(v.growth,cropDefs(game.world)[crop]?.days??0):0,watered:Number.isSafeInteger(v.watered)?v.watered:-1,dead:!!crop&&v.dead===true};
 }
 game.world.farmPlots=plots;game.farmLastDay=Number.isSafeInteger(pos?.farmLastDay)?Math.min(farmDay(pos?.gameMinutes??360),Math.max(0,pos.farmLastDay)):farmDay(pos?.gameMinutes??360);
 game.waterSupply={};for(const [id,n] of Object.entries(pos?.waterSupply??{})){const item=game.world.items[id];if(item?.toolType==="watering_can"&&Number.isInteger(n)&&n>=0)game.waterSupply[id]=Math.min(n,item.capacity);}
 game.player.waterSupply=game.waterSupply;
 game.farmWeatherMinute=pos?.gameMinutes??360;
}
function farmWeatherRegion(world){
 const a=world.regions?.find(r=>r.id==="farm");
 return a?regionAtTile(world,a.startX,a.startY):null;
}
export function advanceFarm(g){
 const now=g.clock.minutes,day=farmDay(now),last=g.farmLastDay??day,plots=Object.values(g.world.farmPlots??{});
 const previous=Math.min(now,g.farmWeatherMinute??now);
 const sprinklers=(g.featureState?.construction?.furniture??[]).filter(f=>f.kind==="f48"&&f.scene==="outside");
 const irrigated=new Set();for(const f of sprinklers)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)irrigated.add(key(f.x+dx,f.y+dy));
 if(day<=last&&g.farmWeatherMinute===now)return;
 const region=farmWeatherRegion(g.world);
 // Process rain that actually occurred, even when the character was elsewhere
 // or a sleep skipped the rainy hours. Growth is still awarded at most once per day.
 for(let n=Math.max(last,day-366);n<day;n++){
  const rained=rainBetween(region,Math.max(previous,n*1440+360),(n+1)*1440+359);
  const season=calendarAt((n+1)*1440+360).season;
  for(const [k,p] of Object.entries(g.world.farmPlots??{})){
   if(!p.crop||p.dead)continue;const d=cropDefs(g.world)[p.crop];
   if(!d.seasons.includes(season)&&!g.tutorial?.protectsStarterCrop?.(p.crop,k)){p.dead=true;continue;}
   if((p.watered===n||rained||irrigated.has(k))&&p.growth<d.days)p.growth++;
  }
 }
 if(rainBetween(region,Math.max(previous,day*1440+360),now)){
  let watered=0;for(const p of plots){if(!p.dead&&p.watered!==day){p.watered=day;watered++;}}
  if(watered)g.notify?.("Rain watered your farm.");
 }
 for(const k of irrigated){const p=g.world.farmPlots?.[k];if(p&&!p.dead)p.watered=day;}
 g.farmLastDay=day;g.farmWeatherMinute=now;
}
function waterNewPlotsInRain(g){
 const now=g.clock.minutes;
 if(!rainBetween(farmWeatherRegion(g.world),now,now))return;
 const day=farmDay(now);for(const p of Object.values(g.world.farmPlots??{}))if(!p.dead)p.watered=day;
}
function nearbyPlot(g){
 if(g.scene.id!=="outside")return null;const p=g.player,t=g.world.tileSize,[dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[p.facing]??[0,1],x=Math.floor(p.x/t)+dx,y=Math.floor(p.y/t)+dy;
 return g.world.farmPlots?.[key(x,y)]?{x,y,plot:g.world.farmPlots[key(x,y)]}:null;
}
export function nearestPlantablePlots(world,p){
 const t=world.tileSize,[dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[p.facing]??[0,1];
 const frontX=Math.floor(p.x/t)+dx,frontY=Math.floor(p.y/t)+dy;
 const candidates=[];
 for(const [id,plot] of Object.entries(world.farmPlots??{})){
  if(plot.crop||plot.dead)continue;
  const [x,y]=id.split(",").map(Number);
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!farmTile(world,x,y))continue;
  const distance=((x+.5)*t-p.x)**2+((y+.5)*t-p.y)**2;
  candidates.push({plot,x,y,distance,front:x===frontX&&y===frontY});
 }
 return candidates.sort((a,b)=>a.distance-b.distance||Number(b.front)-Number(a.front)||a.y-b.y||a.x-b.x).map(c=>c.plot);
}
function plantMenu(g){
 const hud=g.servicesHUD;if(!hud.open({name:"Farm seeds",heading:"Plant nearest empty plots first",empty:""},"farm-seeds"))return;
 const content=hud.content,draw=()=>{
  content.replaceChildren();const plots=nearestPlantablePlots(g.world,g.player),season=calendarAt(g.clock.minutes).season;
  const heading=document.createElement("p");heading.textContent=plots.length+" empty tilled plots · "+season;content.append(heading);
  const eligible=Object.values(cropDefs(g.world)).filter(d=>d.seasons.includes(season));const wild=Math.min(plots.length,g.inventory.count("wild_seed"));if(wild&&eligible.length){const b=document.createElement("button");b.textContent="Plant "+wild+" wild seeds · any seasonal crop";b.onclick=()=>{if(!g.inventory.exchange([{id:"wild_seed",quantity:wild}],[]))return;for(const p of plots.slice(0,wild)){const d=eligible[Math.floor(Math.random()*eligible.length)];Object.assign(p,{crop:d.id,growth:0,dead:false});}waterNewPlotsInRain(g);g.tutorial?.planted?.(plots.slice(0,wild));draw();};content.append(b);}
  for(const d of Object.values(cropDefs(g.world))){
   const id=d.id+"_seed",count=g.inventory.count(id);if(!count)continue;
   const eligible=g.player.skills.farming.level>=d.level&&d.seasons.includes(season),starter=g.tutorial?.starterPlantAllowance?.(d.id)??0;
   const n=Math.min(count,plots.length,eligible?Infinity:starter),b=document.createElement("button");b.type="button";b.className="farm-seed-choice";
   b.textContent=d.name+" · "+(!eligible&&starter?"Tutorial seeds":"Lv "+d.level+" · "+d.days+" watered days · "+d.seasons.join(", "))+" · "+count+" seeds · Plant "+n;
   b.disabled=!n;
   b.onclick=()=>{if(b.disabled||!g.inventory.exchange([{id,quantity:n}],[]))return;for(const p of plots.slice(0,n)){p.crop=d.id;p.growth=0;p.dead=false;}waterNewPlotsInRain(g);g.audio.playEffect("pickup");g.notify("Planted "+n+" "+d.name+" seeds.");g.tutorial?.planted?.(plots.slice(0,n));draw();};content.append(b);
  }
 };draw();
}
export function cropReady(world,plot){return !!plot?.crop&&!plot.dead&&plot.growth>=cropDefs(world)[plot.crop]?.days;}
export function readyFarmPlot(g){const near=nearbyPlot(g);return cropReady(g.world,near?.plot)?near:null;}
export function priorityFarmPlot(g){const near=nearbyPlot(g);return near&&(cropReady(g.world,near.plot)||near.plot.dead||!near.plot.crop)?near:null;}
export function farmPrompt(g){
 const p=g.player,near=nearbyPlot(g),type=p.tool?.toolType;
 if(cropReady(g.world,near?.plot))return "E · Harvest "+cropDefs(g.world)[near.plot.crop].name;
 if(near?.plot.dead)return "E · Clear dead crop";
 if(near&&!near.plot.crop)return "E · Plant seeds";
 if(type==="watering_can"&&nearbyWater(g.scene,p))return "E · Refill watering can";
 if(type==="watering_can"&&farmTargets(g.scene,p).some(t=>{const plot=g.world.farmPlots?.[key(t.x,t.y)];return plot?.crop&&!plot.dead&&!cropReady(g.world,plot);}))return "E · Water plots ("+(g.waterSupply?.[g.tools.currentId]??0)+"/"+p.tool.capacity+")";

 if(type==="hoe"&&farmTargets(g.scene,p).some(t=>!g.world.farmPlots?.[key(t.x,t.y)]))return "E · Till soil";
 return null;
}
export function priorityWateringCan(g){if(g.player?.tool?.toolType!=="watering_can")return false;const prompt=farmPrompt(g);return !!prompt&&(prompt.startsWith("E · Refill watering can")||prompt.startsWith("E · Water plots"));}
export function interactFarm(g){
 const prompt=farmPrompt(g);if(!prompt)return false;
 const p=g.player,type=p.tool?.toolType,plots=g.world.farmPlots??={},near=nearbyPlot(g);
 if(cropReady(g.world,near?.plot)){const d=cropDefs(g.world)[near.plot.crop];if(!g.inventory.add(d.id,1)){g.notify("Inventory full.");return true;}Object.assign(near.plot,{crop:null,growth:0,dead:false,watered:-1});g.gainXp("farming",d.xp);g.skillsHUD.render();g.audio.playEffect("pickup");g.notify("Harvested "+d.name+".");return true;}
 if(near?.plot.dead){Object.assign(near.plot,{crop:null,growth:0,dead:false,watered:-1});g.notify("Cleared dead crop.");return true;}
 if(near&&!near.plot.crop){plantMenu(g);return true;}
 if(type==="watering_can"&&nearbyWater(g.scene,p)){g.waterSupply[g.tools.currentId]=p.tool.capacity;g.notify("Watering can refilled.");g.audio.playEffect("pickup");return true;}
 if(type==="watering_can"&&prompt.startsWith("E · Water plots")){
  const day=farmDay(g.clock.minutes),id=g.tools.currentId,targets=farmTargets(g.scene,p).map(t=>key(t.x,t.y)).filter(k=>{const v=plots[k];return v?.crop&&!v.dead&&!cropReady(g.world,v)&&(v.watered!==day||g.tutorial?.needsPracticeWater?.(k));});
  targets.sort((a,b)=>Number(!!g.tutorial?.needsPracticeWater?.(b))-Number(!!g.tutorial?.needsPracticeWater?.(a)));
  const n=Math.min(g.waterSupply[id]??0,targets.length),selected=targets.slice(0,n);
  for(const k of selected)plots[k].watered=day;g.waterSupply[id]=(g.waterSupply[id]??0)-n;g.notify(n?"Watered "+n+" plots.":targets.length?"Refill your watering can at a water source.":"These plots are already watered.");if(n){g.audio.playEffect("interact");g.tutorial?.wateredPlots?.(selected);}return true;
 }
 if(type==="hoe"){const tiles=farmTargets(g.scene,p).filter(t=>!plots[key(t.x,t.y)]).slice(0,Math.max(0,MAX_FARM_PLOTS-Object.keys(plots).length));if(!tiles.length){g.notify("Farm plot limit reached.");return true;}for(const t of tiles)plots[key(t.x,t.y)]={crop:null,growth:0,watered:-1,dead:false};waterNewPlotsInRain(g);g.notify("Tilled "+tiles.length+" plots.");if(tiles.length){g.audio.playEffect("mine");g.tutorial?.event("till");}return true;}
 return false;
}
export function drawFarmTile(c,world,x,y,t){
 const p=world.farmPlots?.[key(x,y)];if(!p)return;
 c.fillStyle=p.watered===world.currentFarmDay?"#654632":"#9b6c42";c.fillRect(x*t+3,y*t+3,t-6,t-6);
 c.strokeStyle="#593b2a";c.lineWidth=1;for(let i=1;i<=3;i++){c.beginPath();c.moveTo(x*t+5,y*t+i*t/4);c.lineTo((x+1)*t-5,y*t+i*t/4);c.stroke();}
 if(!p.crop)return;const d=cropDefs(world)[p.crop],cx=(x+.5)*t,cy=(y+.5)*t;
 const ready=cropReady(world,p);
 drawPlant2D(c,p.crop,Math.min(1,p.growth/(d?.days??3)),cx,cy,t,p.dead);
 if(ready){c.save();c.fillStyle="#ffe49b";c.strokeStyle="#503d27";c.lineWidth=1.5;c.beginPath();c.moveTo(cx,cy-20);c.lineTo(cx+5,cy-15);c.lineTo(cx,cy-10);c.lineTo(cx-5,cy-15);c.closePath();c.fill();c.stroke();c.restore();}
}
