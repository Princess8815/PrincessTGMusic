import {TV_SETS} from "./tv-sets.js";
import {isTravelDoor,travelDoorFrame,doorLocal} from "./house.js";
import {itemRequirement} from "./item-requirements.js";
import {characterSkillUnlocked,skillUnlockMessage,modeXpMultiplier,characterMode} from "./character-modes.js";
import {constructionReadout} from "./construction-materials-3d.js";
import {eligibleExteriorWall,exteriorWallSide,sharedRoomWall} from "./estate-walls.js";
import {MOONLIGHT_PRIZES,moonlightFurnitureKind} from "./moonlight-claw-catalog.js";
import {drawFurniture} from "./furniture-art.js";
import {ownedLand} from "./farm-land.js";
import {COMPUTER_FURNITURE} from "./computer-store.js";
import {levelForXp,parseXp,encodeXp,formatXp} from "./skills.js";
export const PLANS={
 room:{name:"Room",level:1,w:1,h:1,xp:180,materials:{plank:20,iron_nails:20,stone:8},room:true},
 kitchen:{name:"Kitchen",level:1,w:1,h:1,xp:300,materials:{plank:30,iron_nails:30,stone:12,iron_bar:4},room:true},
 kitchen_range:{name:"Range",level:1,w:2,h:1,xp:90,materials:{iron_bar:8,iron_nails:10,stone:12},fixture:true,requires:"kitchen"},
 kitchen_sink:{name:"Sink",level:1,w:1,h:1,xp:65,materials:{iron_bar:4,iron_nails:8,plank:6},fixture:true,requires:"kitchen"},
 kitchen_fridge:{name:"Fridge",level:1,w:1,h:1,xp:100,materials:{iron_bar:10,iron_nails:12,plank:8},fixture:true,requires:"kitchen"},
"trophy":{"name":"Trophy room","level":10,"w":6,"h":6,"xp":250,"materials":{"plank":40,"iron_nails":50,"stone":20,"iron_bar":2},"room":true},
"workshop":{"name":"Workshop","level":15,"w":6,"h":6,"xp":375,"materials":{"plank":50,"iron_nails":60,"stone":25,"iron_bar":3},"room":true},
"aquarium":{"name":"Aquarium room","level":20,"w":6,"h":6,"xp":500,"materials":{"plank":60,"iron_nails":70,"stone":30,"iron_bar":4},"room":true},
"study":{"name":"Study","level":25,"w":6,"h":6,"xp":625,"materials":{"plank":70,"iron_nails":80,"stone":35,"iron_bar":5},"room":true},
"garden":{"name":"Herb garden","level":30,"w":6,"h":6,"xp":750,"materials":{"plank":80,"iron_nails":90,"stone":40,"iron_bar":6},"room":true},
"secondfloor":{"name":"Second floor","level":35,"w":6,"h":6,"xp":875,"materials":{"plank":90,"iron_nails":100,"stone":45,"iron_bar":7},"room":true},
"greenhouse":{"name":"Magical greenhouse","level":40,"w":6,"h":6,"xp":1000,"materials":{"plank":100,"iron_nails":110,"stone":50,"iron_bar":8},"room":true},
"music":{"name":"Music room","level":45,"w":6,"h":6,"xp":1125,"materials":{"plank":110,"iron_nails":120,"stone":55,"iron_bar":9},"room":true},
"thirdfloor":{"name":"Third floor","level":50,"w":6,"h":6,"xp":1250,"materials":{"plank":120,"iron_nails":130,"stone":60,"iron_bar":10},"room":true},
"balcony":{"name":"Balcony","level":55,"w":6,"h":6,"xp":1375,"materials":{"plank":130,"iron_nails":140,"stone":65,"iron_bar":11},"room":true},
"dungeon":{"name":"Personal dungeon","level":60,"w":6,"h":6,"xp":1500,"materials":{"plank":140,"iron_nails":150,"stone":70,"iron_bar":12},"room":true},
"nexus":{"name":"Teleportation nexus","level":70,"w":6,"h":6,"xp":1750,"materials":{"plank":160,"iron_nails":170,"stone":80,"iron_bar":14},"room":true},
"trophy_display":{"name":"Trophy display","level":10,"w":2,"h":1,"xp":100,"materials":{"plank":20,"iron_nails":25,"stone":10},"fixture":true,"requires":"trophy"},
"workbench":{"name":"Workbench","level":15,"w":2,"h":1,"xp":150,"materials":{"plank":25,"iron_nails":30,"stone":12},"fixture":true,"requires":"workshop"},
"grinder":{"name":"Grinder","level":18,"w":2,"h":1,"xp":180,"materials":{"plank":28,"iron_nails":33,"stone":14},"fixture":true,"requires":"workshop"},
"tank_small":{"name":"Small aquarium","level":20,"w":2,"h":1,"xp":200,"materials":{"plank":30,"iron_nails":35,"stone":15},"fixture":true,"requires":"aquarium"},
"tank_medium":{"name":"Medium aquarium","level":25,"w":2,"h":1,"xp":250,"materials":{"plank":35,"iron_nails":40,"stone":17},"fixture":true,"requires":"aquarium"},
"tank_large":{"name":"Large aquarium","level":30,"w":2,"h":1,"xp":300,"materials":{"plank":40,"iron_nails":45,"stone":20},"fixture":true,"requires":"aquarium"},
"music_upgrade":{"name":"Worldwide music upgrade","level":55,"w":2,"h":1,"xp":550,"materials":{"plank":65,"iron_nails":70,"stone":32},"fixture":true,"requires":"music"},
"nexus_stone":{"name":"Personal lodestone","level":70,"w":2,"h":1,"xp":700,"materials":{"plank":80,"iron_nails":85,"stone":40},"fixture":true,"requires":"nexus"},
"nexus_portal":{"name":"Nexus portal","level":72,"w":2,"h":1,"xp":720,"materials":{"plank":82,"iron_nails":87,"stone":41},"fixture":true,"requires":"nexus"},

 seedmaker:{name:"Seed Maker",level:5,w:3,h:3,xp:320,materials:{plank:30,iron_nails:40,stone:15,iron_bar:5}},
 coop:{name:"Chicken Coop",level:1,w:3,h:3,xp:100,materials:{plank:12,iron_nails:12,stone:4}},
 barn:{name:"Barn",level:1,w:6,h:4,xp:240,materials:{plank:30,iron_nails:30,stone:12}},
 stable:{name:"Stable",level:1,w:5,h:3,xp:180,materials:{plank:24,iron_nails:24,stone:8}}
};
const rows=[
["Oak chair","🪑",18],["Pine chair","🪑",12],["Rocking chair","🪑",35],["Dining table","▤",45,2,1],["Coffee table","▤",28,2,1],["Writing desk","▤",48,2,1],["Bookcase","📚",55,2,1],["Small bookcase","📚",25],["Blue sofa","🛋️",65,2,1],["Rose sofa","🛋️",65,2,1],["Green armchair","🛋️",38],["Floor lamp","💡",24],["Table lamp","💡",14],["Potted fern","🪴",12],["Potted palm","🪴",20],["Flower pot","🌷",10],["Red rug","▧",22,2,2],["Blue rug","▧",22,2,2],["Kitchen counter","▤",48,2,1],["Kitchen sink","🚰",55],["Stove","♨",65],["Refrigerator","▣",80],["Cupboard","▣",42],["Sideboard","▤",35,2,1],["Garden bench","🪑",30,2,1],["Picnic table","▤",42,2,2],["Garden lantern","🏮",18],["Birdbath","⛲",36],["Stone fountain","⛲",90,2,2],["Flower planter","🌼",24,2,1],["Garden statue","🗿",50],["Barrel","🛢️",15],["Wooden crate","▣",10],["Decorative basket","🧺",12],["Coat rack","♜",18],["Mirror","▯",25],["Clock","🕰️",35],["Display cabinet","▣",65,2,1],["Tea trolley","▤",32],["Nightstand","▤",19],["Toy axolotl","🧸",16],["Painting","🖼️",30],["Outdoor umbrella","⛱️",40,2,2],["Hedge planter","🌿",20,2,1],["Stone seat","▰",25],["Storage chest","▣",35],["Vanity","▤",45,2,1],["Aquarium decoration","🐠",70,2,1],["Iron Sprinkler","💧",0],["Bed","🛏️",55,1,2]];
export const FURNITURE=Object.fromEntries(rows.map(([name,icon,price,w=1,h=1],i)=>["f"+i,{name,icon,price,w,h,walkable:/rug|painting|mirror|clock/.test(name.toLowerCase())}]));
const total=d=>Object.values(d.materials).reduce((a,b)=>a+b,0);
export const materialXp=b=>Math.floor(Object.values(b.used).reduce((a,n)=>a+n,0)*PLANS[b.kind].xp/total(PLANS[b.kind]));
export const percent=b=>Math.floor(Object.values(b.used).reduce((a,n)=>a+n,0)*100/total(PLANS[b.kind]));
export const stage=b=>percent(b)===100?3:percent(b)>=67?2:percent(b)>=34?1:0;
export const stageName=b=>["Plot","Partly built","Almost built","Built"][stage(b)];
Object.assign(FURNITURE,{dragon_statue:{name:"Dragon Statue",icon:"🐉",price:0,w:1,h:1,walkable:false},spinning_wheel:{name:"Spinning Wheel",icon:"🧶",price:0,w:1,h:1,walkable:false},tannery:{name:"Tannery",icon:"🪵",price:0,w:2,h:1,walkable:false}});
export const RADIO_FURNITURE=Object.freeze(["tabletop_radio","boombox_radio","console_radio", "pocket_radio"]);
const radioSet=new Set(RADIO_FURNITURE);
for(const [kind,name,price,w] of [["tabletop_radio","Tabletop Radio",28,1],["boombox_radio","Reef Boombox Radio",45,1],["console_radio","Starlight Console Radio",75,2]])FURNITURE[kind]={name,icon:"📻",price,w,h:1,walkable:false,radio:true};
FURNITURE.pocket_radio = { ...FURNITURE.tabletop_radio, name: "Willowfin Pocket Radio", price: 0 };
FURNITURE.willowfin_axolotl_statue={name:"Willowfin Axolotl Statue",icon:"🗿",price:65,w:1,h:1,walkable:false};
FURNITURE[COMPUTER_FURNITURE]={name:"Willowfin Desktop",icon:"🖥️",price:0,w:1,h:1,walkable:false};
for(const [kind,spec] of Object.entries(TV_SETS))FURNITURE[kind]={...spec,icon:"TV",walkable:false,television:true};
for(const prize of MOONLIGHT_PRIZES)FURNITURE[moonlightFurnitureKind(prize.id)]={name:prize.name+" Plush",icon:"🧸",price:0,w:1,h:1,walkable:false,moonlightPlush:prize};
export const AXKEA_TVS=Object.freeze(["reef_tv","starlight_tv"]);
export function axkeaFurniture(now=Date.now()){return [...dailyFurniture(now),...AXKEA_TVS];}
export function dailyFurniture(now=Date.now()){
 const day=Math.floor(now/86400000),ids=Object.keys(FURNITURE).filter(id=>FURNITURE[id].price>0&&!FURNITURE[id].television);let seed=(day^0x9e3779b9)>>>0;
 for(let i=ids.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}return ids.slice(0,10);
}
const isInt=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
// Keep a numeric compatibility mirror for existing Firestore monotonic XP
// checks. The exact decimal field takes precedence once the mirror saturates.
export function constructionXp(c){const exact=parseXp(c?.xpExact),legacy=parseXp(c?.xp)??0n;return exact!==null&&exact>legacy?exact:legacy;}
function setConstructionXp(c,xp){const encoded=encodeXp(xp);if(typeof encoded==="string"){c.xp=Number.MAX_SAFE_INTEGER;c.xpExact=encoded;}else{c.xp=encoded;delete c.xpExact;}return c;}
export function awardConstructionXp(g,amount){const gain=parseXp(amount),c=g.featureState.construction;if(gain===null||gain<=0n||!g.player.paidMembership||!characterSkillUnlocked(g,"construction"))return false;const units=gain*BigInt(modeXpMultiplier(characterMode(g))*2)+BigInt(g.featureState.constructionXpCarry===1?1:0);g.featureState.constructionXpCarry=Number(units%2n);setConstructionXp(c,constructionXp(c)+units/2n);return true;}
export function normalizeConstruction(raw){
 const c=setConstructionXp({buildings:[],furniture:[],stock:{}},constructionXp(raw));
 const ids=new Set();
 for(const b of Array.isArray(raw?.buildings)?raw.buildings.slice(0,150):[]){
  if(!b||!Object.hasOwn(PLANS,b.kind)||typeof b.id!=="string"||ids.has(b.id)||!isInt(b.x,0,3000)||!isInt(b.y,0,3000))continue;
  const used={};for(const [k,n] of Object.entries(PLANS[b.kind].materials))used[k]=isInt(b.used?.[k],0,n)?b.used[k]:0;
  if(["room","kitchen"].includes(b.kind)&&!b.roomScene&&c.buildings.some(x=>x.kind===b.kind&&!x.roomScene))continue;
  ids.add(b.id);c.buildings.push({id:b.id,kind:b.kind,x:b.x,y:b.y,used,tier:isInt(b.tier,1,3)?b.tier:1,...(b.modularV2===true?{modularV2:true}:{}),...(b.retiredLegacy===true&&["room","kitchen"].includes(b.kind)?{retiredLegacy:true}:{}),...(typeof b.roomScene==="string"&&/^estate-[a-z0-9-]{1,80}$/.test(b.roomScene)?{roomScene:b.roomScene}:{}),...(typeof b.parent==="string"?{parent:b.parent}:{}),...(isInt(b.side,0,3)?{side:b.side}:{}),...(isInt(b.rotation,0,3)?{rotation:b.rotation}:{}),...(isInt(b.floor,1,3)?{floor:b.floor}:{}),...(isInt(b.doorX,0,3000)&&isInt(b.doorY,0,3000)?{doorX:b.doorX,doorY:b.doorY}:{})});
 }
 for(const [id,n] of Object.entries(raw?.stock??{}))if(Object.hasOwn(FURNITURE,id)&&isInt(n,1,999))c.stock[id]=n;
 for(const f of Array.isArray(raw?.furniture)?raw.furniture.slice(0,200):[])if(f&&Object.hasOwn(FURNITURE,f.kind)&&(["house","outside"].includes(f.scene)||/^estate-[a-z0-9-]{1,80}$/.test(f.scene))&&isInt(f.x,0,3000)&&isInt(f.y,0,3000)&&typeof f.id==="string"&&!ids.has(f.id)){ids.add(f.id);c.furniture.push({id:f.id,kind:f.kind,scene:f.scene,x:f.x,y:f.y,rotation:isInt(f.rotation,0,3)?f.rotation:0});}
 return c;
}
export function nearbyConstruction(g){const sites=g.featureState?.construction?.buildings??[];return sites.find(b=>b.id===g.constructionTask?.id&&percent(b)<100&&nearby(g,b))??sites.find(b=>percent(b)<100&&nearby(g,b));}
export function nearbyConstructionReadout(g){const b=nearbyConstruction(g);return b?{...constructionReadout(b,PLANS[b.kind],g.world.items),active:g.constructionTask?.id===b.id}:null;}
export const constructionPrompt=g=>{const b=nearbyConstruction(g);return b?"E · "+(g.constructionTask?.id===b.id?"Pause ":"Build ")+PLANS[b.kind].name+" ("+percent(b)+"%)":null;};
export const effectiveLevel=g=>g.player.paidMembership?levelForXp(constructionXp(g.featureState.construction)):1;
const canBuild=(g,d)=>characterSkillUnlocked(g,"construction")&&effectiveLevel(g)>=d.level;
const isExpansion=b=>["room","kitchen"].includes(b.kind)||PLANS[b.kind]?.room||PLANS[b.kind]?.fixture;
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const footprint=(d,rotation=0)=>rotation%2?{...d,w:d.h,h:d.w}:{...d};
const rect=(b,d)=>({x:b.x,y:b.y,...((v)=>({w:v.w,h:v.h}))(footprint(d,b.rotation??0))});
const text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
function button(label,fn,disabled=false){const b=text("button",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;}
function owns(w,x,y){const a=w.areaAt?.(x,y);return !!a&&ownedLand(w,a.x,a.y);}
function siteClear(g,scene,x,y,d,ignore=null){
 const w=g.world,s=scene==="outside"?w:w.interiors[scene],r={x,y,w:d.w,h:d.h},c=g.featureState.construction;
 for(let yy=y;yy<y+d.h;yy++)for(let xx=x;xx<x+d.w;xx++){
  if(scene==="outside"){if(!owns(w,xx,yy)||!["G","L"].includes(w.visualTile?.(xx,yy)??w.tiles[yy]?.[xx])||w.farmPlots?.[xx+","+yy])return false;}
  else if(s.tiles[yy]?.[xx]!==".")return false;
  if((s.furniture??[]).some(f=>xx>=f.x&&xx<f.x+(f.width??1)&&yy>=f.y&&yy<f.y+(f.height??1))||(s.buildings??[]).some(f=>xx>=f.x&&xx<f.x+(f.width??1)&&yy>=f.y&&yy<f.y+(f.height??1)))return false;
  if(s.objects.some(o=>!o.collected&&Math.floor(o.x)===xx&&Math.floor(o.y)===yy)||s.portals.some(o=>Math.floor(o.x)===xx&&Math.floor(o.y)===yy))return false;
  if(!d.walkable&&s.portals.some(o=>o.estatePortal&&((o.y===0&&xx===o.x&&yy===1)||(o.y===s.height-1&&xx===o.x&&yy===s.height-2)||(o.x===0&&xx===1&&yy===o.y)||(o.x===s.width-1&&xx===s.width-2&&yy===o.y))))return false;
 }
 if(!d.walkable&&g.player.mapId===scene&&overlap(r,{x:Math.floor(g.player.x/w.tileSize),y:Math.floor(g.player.y/w.tileSize),w:1,h:1}))return false;
 if(scene!=="outside"&&c.buildings.some(b=>b.parent===scene&&!b.retiredLegacy&&b.id!==ignore&&(PLANS[b.kind]?.fixture?overlap(r,rect(b,PLANS[b.kind])):b.roomScene&&percent(b)<100&&overlap(r,{...approachPoint(s,b),w:1,h:1}))))return false;
 if(scene==="outside"&&c.buildings.some(b=>!isExpansion(b)&&b.id!==ignore&&overlap(r,rect(b,PLANS[b.kind]))))return false;
 if(c.furniture.some(f=>f.scene===scene&&f.id!==ignore&&!(d.walkable!==FURNITURE[f.kind].walkable&& (d.walkable||FURNITURE[f.kind].walkable))&&overlap(r,rect(f,FURNITURE[f.kind]))))return false;
 return true;
}
export function constructionBlocked(scene,x,y){return (scene.estateObjects??[]).some(b=>!b.walkable&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);}
export function syncConstruction(g){
 const w=g.world,c=g.featureState.construction;
 if(!w.house.baseEstateTiles)w.house.baseEstateTiles=[...w.house.tiles];
 const house=w.house,base=house.baseEstateTiles;
 const room=c.buildings.some(b=>b.kind==="room"&&!b.roomScene&&percent(b)===100),kitchen=c.buildings.some(b=>b.kind==="kitchen"&&!b.roomScene&&percent(b)===100);
 const width=10+(room?6:0)+(room&&kitchen?6:0);
 house.tiles=base.map((row,y)=>{let s=row;if(room){s+=(y===0||y===9)?"######":".....#";if(y===4||y===5)s=s.slice(0,9)+"."+s.slice(10);}if(room&&kitchen){s+=(y===0||y===9)?"######":".....#";if(y===4||y===5)s=s.slice(0,15)+"."+s.slice(16);}return s;});
 house.expansionSites=c.buildings.filter(b=>["room","kitchen"].includes(b.kind)&&!b.roomScene&&!b.retiredLegacy&&percent(b)<100&&(b.kind==="room"||room)).map(b=>({x:expansionWall(b.kind).x,y:3,w:5,h:4,building:b}));
 house.width=width;house.regions=[{name:"Your House",startY:0,endY:10}];
 w.estateObjects=c.buildings.filter(b=>!isExpansion(b)).map(b=>({...rect(b,PLANS[b.kind]),building:b})).concat(c.furniture.filter(f=>f.scene==="outside").map(f=>({...rect(f,FURNITURE[f.kind]),walkable:FURNITURE[f.kind].walkable,furniture:f})));
 house.estateObjects=c.furniture.filter(f=>f.scene==="house").map(f=>({...rect(f,FURNITURE[f.kind]),walkable:FURNITURE[f.kind].walkable,furniture:f}));
 syncModularRooms(g);
}
// Keep a retired record as a save-protection tombstone, not a usable project.
// Refund and retirement are captured together in the same character save.
export function retireLegacyExpansions(g){
 const c=g.featureState.construction;let count=0;for(const b of c.buildings){if(b.retiredLegacy||b.modularV2===true||!["room","kitchen"].includes(b.kind)||percent(b)===100)continue;
 const materials=Object.entries(b.used).filter(([,n])=>n>0);if(materials.some(([id,n])=>!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger((g.dungeonRewards?.[id]??0)+n)))continue;
 for(const [id,n] of materials){const amount=Math.min(n,g.inventory.capacityFor(id));const returned=amount&&g.inventory.add(id,amount)?amount:0;if(n>returned){g.dungeonRewards??={};g.dungeonRewards[id]=(g.dungeonRewards[id]??0)+n-returned;}}
 b.retiredLegacy=true;count++;}
 if(count){syncConstruction(g);g.notify("Retired "+count+" old house expansion reservation"+(count===1?"":"s")+". Materials returned to inventory or home reward chest.");}
}
export function initConstruction(g){g.featureState??={};g.featureState.construction=normalizeConstruction(g.featureState.construction);g.constructionTask=null;syncConstruction(g);}
export function expansionWall(kind){return {x:kind==="room"?9:15,y:4.5};}
function nearby(g,b){if(b.retiredLegacy)return false;const t=g.world.tileSize,p=g.player;if(b.roomScene||PLANS[b.kind]?.fixture)return modularNearby(g,b);if(isExpansion(b)){const wall=expansionWall(b.kind);return p.mapId==="house"&&(b.kind!=="kitchen"||g.featureState.construction.buildings.some(v=>v.kind==="room"&&percent(v)===100))&&Math.hypot(p.x/t-(wall.x-.5),p.y/t-(wall.y+.5))<=1.35;}if(p.mapId!=="outside")return false;const d=PLANS[b.kind],x=p.x/t,y=p.y/t;return Math.hypot(Math.max(b.x-x,0,x-b.x-d.w),Math.max(b.y-y,0,y-b.y-d.h))<=1.8;}
function stop(g,msg){if(!g.constructionTask)return;g.constructionTask=null;if(g.player.working==="construction")g.player.working=null;if(msg)g.notify(msg);}
export function startConstruction(g,b){if(!characterSkillUnlocked(g,"construction")){g.notify(skillUnlockMessage("construction"));return;}if(g.player.mount||!nearby(g,b)||!canBuild(g,PLANS[b.kind])||percent(b)===100)return;g.workQueue?.cancel("");const now=performance.now();g.constructionTask={id:b.id,next:now+3000,nextSound:now};g.player.working="construction";g.notify("Building "+PLANS[b.kind].name+" · up to 5 nails or 1 other material every 3 seconds.");}
export function interactConstruction(g){
 const b=nearbyConstruction(g);
 if(!b)return false;if(g.constructionTask?.id===b.id){stop(g,"Construction paused.");return true;}
 if(!canBuild(g,PLANS[b.kind])){g.notify("Construction level or membership required.");return true;}
 startConstruction(g,b);return true;
}
export function tickConstruction(g,now){
 const c=g.featureState?.construction;if(!c)return;

 const task=g.constructionTask;if(!task)return;
 const b=c.buildings.find(b=>b.id===task.id),d=b&&PLANS[b.kind];
 if(!b||!nearby(g,b)||g.player.moving||g.workQueue?.job||g.paused()||g.inventory.isBusy?.()||g.combat.hostile()||!canBuild(g,d)){stop(g,"Construction paused.");return;}
 const available=Object.keys(d.materials).some(k=>b.used[k]<d.materials[k]&&g.inventory.count(k)>0);if(!available){stop(g,"Bring more missing construction materials.");return;}
 if(now>= (task.nextSound??0)){g.audio?.playEffect("construction-hammer");task.nextSound=now+750;}
 if(now<task.next)return;task.next=now+3000;
 const id=Object.keys(d.materials).find(k=>b.used[k]<d.materials[k]&&g.inventory.count(k)>0);
 if(!id){stop(g,"Bring more missing construction materials.");return;}
 const quantity=Math.min(id==="iron_nails"?5:1,d.materials[id]-b.used[id],g.inventory.count(id));
 if(!g.inventory.exchange([{id,quantity}],[])){stop(g,"Construction paused.");return;}
 const previousStage=stage(b),previousXp=materialXp(b);b.used[id]+=quantity;
 const xp=g.player.paidMembership?materialXp(b)-previousXp:0,before=levelForXp(constructionXp(c));const totalBefore=constructionXp(c);if(xp)awardConstructionXp(g,xp);const applied=constructionXp(c)-totalBefore,after=levelForXp(constructionXp(c)),reward=applied?" · +"+applied+" Construction XP":"";if(after>before)g.notify("Level up! Construction reached level "+after+".");if(xp)g.skillsHUD?.render();
 if(percent(b)===100){syncConstruction(g);g.audio?.playEffect("construction-complete");stop(g,d.name+" completed!"+reward);}else{if(stage(b)!==previousStage)g.audio?.playEffect("construction-stage");g.notify(d.name+" · "+percent(b)+"% · "+stageName(b)+reward);}
}
function detail(g,d,b){return Object.entries(d.materials).map(([id,n])=>(g.world.items[id]?.name??id)+" "+(b?b.used[id]+"/":"")+n).join(" · ")+" · "+d.xp+" total XP";}
function grid(g,root,scene,origin,width,height,selected,onTile){
 const el=document.createElement("canvas");el.width=width*20;el.height=height*20;el.style.cssText="max-width:100%;height:auto;border:1px solid #b3ae85;touch-action:none;cursor:crosshair";el.setAttribute("aria-label","Top-down placement grid");el.tabIndex=0;const ctx=el.getContext("2d"),w=g.world,s=scene==="outside"?w:w.house;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const xx=x+origin.x,yy=y+origin.y,t=s.visualTile?.(xx,yy)??s.tiles[yy]?.[xx],occupied=constructionBlocked(s,xx,yy);ctx.fillStyle=occupied?"#ad8752":t==="W"?"#538cba":t==="F"?"#855a49":t==="P"?"#c7b58a":t==="."?"#c49d72":t==="G"||t==="L"?"#82ad75":"#454b43";if(scene==="outside"&&!owns(w,xx,yy))ctx.fillStyle="#38443e";ctx.fillRect(x*20,y*20,19,19);}
 for(const o of s.estateObjects??[]){const x=(o.x-origin.x)*20,y=(o.y-origin.y)*20;ctx.fillStyle="#fff2d0";ctx.font="10px sans-serif";ctx.fillText(o.building?PLANS[o.building.kind].name:FURNITURE[o.furniture.kind].icon,x+2,y+12);}
 if(selected){ctx.strokeStyle="#ffe68b";ctx.lineWidth=2;ctx.strokeRect((selected.x-origin.x)*20,(selected.y-origin.y)*20,selected.w*20,selected.h*20);}
 el.onclick=e=>{const r=el.getBoundingClientRect();onTile(origin.x+Math.floor((e.clientX-r.left)*width/r.width),origin.y+Math.floor((e.clientY-r.top)*height/r.height));};root.append(el);
}
export function renderBuildBench(g,content){
 if(!characterSkillUnlocked(g,"construction")){content.textContent=skillUnlockMessage("construction");return;}
 const c=g.featureState.construction;let chosen="coop",parcel=0,selected=null;
 function draw(){content.replaceChildren();content.append(text("p","Construction Lv "+effectiveLevel(g)+" · "+formatXp(constructionXp(c))+" stored XP"+(g.player.paidMembership?"":" · Members only XP; level 1 construction available")));
 content.append(text("p","Farm buildings only. Start house upgrades from Edit mode inside your house."));
 const wrap=document.createElement("div");wrap.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px";const left=document.createElement("div"),right=document.createElement("div");wrap.append(left,right);content.append(wrap);
 for(const [id,d] of Object.entries(PLANS)){if(isExpansion({kind:id}))continue;const locked=!canBuild(g,d),b=button(d.name+" · Lv "+d.level,()=>{chosen=id;selected=null;draw();},locked);if(locked)b.style.color="#ff8d8d";if(chosen===id)b.style.outline="2px solid gold";left.append(b,text("p",detail(g,d)));}
 const d=PLANS[chosen];
 {const parcels=["49,51",...g.world.farmLand],p=parcels[parcel]??parcels[0],[ax,az]=p.split(",").map(Number),origin={x:g.world.farmOrigin.x+(ax-49)*24,y:g.world.farmOrigin.y+(az-51)*24};right.append(button("Previous parcel",()=>{parcel--;selected=null;draw();},parcel===0),text("span"," Parcel "+p+" "),button("Next parcel",()=>{parcel++;selected=null;draw();},parcel>=parcels.length-1));grid(g,right,"outside",origin,24,24,selected,(x,y)=>{selected={x,y,w:d.w,h:d.h};draw();});right.append(button("Place free building plot",()=>{if(!selected||!siteClear(g,"outside",selected.x,selected.y,d))return;c.buildings.push({id:crypto.randomUUID(),kind:chosen,x:selected.x,y:selected.y,used:Object.fromEntries(Object.keys(d.materials).map(k=>[k,0]))});selected=null;syncConstruction(g);draw();},!selected||!canBuild(g,d)||c.buildings.length>=150||!siteClear(g,"outside",selected.x,selected.y,d)));}
 for(const b of c.buildings.filter(b=>!isExpansion(b)))content.append(text("p",PLANS[b.kind].name+" · "+stageName(b)+" "+percent(b)+"% · "+detail(g,PLANS[b.kind],b)));
 }draw();
}
export function renderFurnitureShop(g,content){const c=g.featureState.construction;function draw(){content.replaceChildren();content.append(text("p","10 rotating items plus TVs · Rotation changes daily at 00:00 UTC."));const remaining=Object.values(c.stock).reduce((a,b)=>a+b,0);if(remaining)content.append(button("Claim legacy furniture ("+remaining+")",()=>{const n=migrateFurnitureStock(g);g.notify(n?"Moved "+n+" furniture items into inventory.":"Free inventory space first.");draw();}));for(const id of axkeaFurniture()){const d=FURNITURE[id],item=furnitureItemId(id),row=document.createElement("div");row.className="production-row";const label=text("span",d.name+" · "+d.price+" coins · "+d.w+"×"+d.h),img=document.createElement("img");img.src=new URL("../assets/furniture-3d/"+id+".svg",import.meta.url).href;img.alt="";img.width=48;img.height=48;row.append(img,label,button("Buy",()=>{if(!axkeaFurniture().includes(id)||g.inventory.isBusy?.()||!g.inventory.exchange([{id:"coin",quantity:d.price}],[{id:item,quantity:1}]))return;draw();},g.inventory.count("coin")<d.price||g.inventory.capacityFor(item)<1));content.append(row);}}draw();}

export function openEstateEdit(g){
 retireLegacyExpansions(g);
 const scene=g.scene.id,c=g.featureState.construction,p=g.player,t=g.world.tileSize;if(p.mount||scene!=="house"&&!scene.startsWith("estate-")&&!(scene==="outside"&&owns(g.world,Math.floor(p.x/t),Math.floor(p.y/t))))return;
 const dialog=g.servicesHUD.dialog;let chosen=null,move=null,rotation=0,hover=null,paint=()=>{},roomChoice=null;
 const keydown=e=>{if(e.code==="Space"){e.preventDefault();e.stopImmediatePropagation();chosen=null;move=null;roomChoice=null;hover=null;draw();}};
 if(!g.servicesHUD.open({name:"Estate edit mode",heading:"Select furniture · move mouse to preview · right-click rotate · left-click place · Space cancel",empty:""},"estate-edit",()=>window.removeEventListener("keydown",keydown,true)))return;
 window.addEventListener("keydown",keydown,true);
 const root=g.servicesHUD.content,a=g.world.areaAt?.(Math.floor(p.x/t),Math.floor(p.y/t)),parcels=["49,51",...(g.world.farmLand??[])];let parcel=parcels.includes(a?.x+","+a?.y)?a.x+","+a.y:parcels[0];
 const width=scene!=="outside"?g.world.interiors[scene].width:24,height=scene!=="outside"?g.world.interiors[scene].height:24,cell=40;
 function draw(){
 root.replaceChildren();const [ax,az]=parcel.split(",").map(Number),origin=scene!=="outside"?{x:0,y:0}:{x:g.world.farmOrigin.x+(ax-49)*24,y:g.world.farmOrigin.y+(az-51)*24},w=g.world,world=scene==="outside"?w:w.interiors[scene];
 if(scene==="outside"){const nav=document.createElement("div"),select=document.createElement("select");for(const id of parcels){const o=document.createElement("option");o.value=id;o.textContent=id;select.append(o);}select.value=parcel;select.onchange=()=>{parcel=select.value;hover=null;draw();};const i=parcels.indexOf(parcel);nav.append(button("‹ Previous",()=>{parcel=parcels[i-1];hover=null;draw();},i===0),select,button("Next ›",()=>{parcel=parcels[i+1];hover=null;draw();},i>=parcels.length-1));root.append(nav);}
 const tray=document.createElement("div");tray.style.cssText="display:flex;flex-wrap:wrap;gap:6px;max-height:170px;overflow:auto";
 if(scene==="outside"&&g.inventory.count("sprinkler"))tray.append(button("Install sprinkler from inventory",()=>{if(g.inventory.exchange([{id:"sprinkler",quantity:1}],[])){c.stock.f48=(c.stock.f48??0)+1;chosen="f48";move=null;rotation=0;draw();}}));
 for(const [id,n] of Object.entries(c.stock))if(n>0){const d=FURNITURE[id],b=button(d.name+" ×"+n,()=>{chosen=id;move=null;roomChoice=null;rotation=0;hover=null;draw();});b.style.cssText="display:flex;align-items:center;gap:6px;"+(chosen===id&&!move?"outline:2px solid gold":"");const icon=document.createElement("canvas");icon.width=icon.height=40;const scale=36/Math.max(d.w,d.h);drawFurniture(icon.getContext("2d"),d,(40-d.w*scale)/2,(40-d.h*scale)/2,scale);b.prepend(icon);tray.append(b);}
 root.append(tray);if(scene!=="outside")renderRoomOptions(g,root,scene,draw,roomChoice,id=>{roomChoice=id;chosen=null;move=null;hover=null;draw();});
 const status=text("p",roomChoice?"Select the wall tile to knock out for "+PLANS[roomChoice].name:chosen?"Selected: "+FURNITURE[chosen].name:"Click an existing item or select one from storage.");root.append(status);
 const el=document.createElement("canvas");el.width=width*cell;el.height=height*cell;el.style.cssText="max-width:100%;height:auto;touch-action:none;cursor:crosshair;border:1px solid #b3ae85";el.tabIndex=0;root.append(el);const ctx=el.getContext("2d");
 const xy=e=>{const r=el.getBoundingClientRect();return {x:origin.x+Math.floor((e.clientX-r.left)*width/r.width),y:origin.y+Math.floor((e.clientY-r.top)*height/r.height)};};
 const valid=()=>{if(!chosen||!hover||chosen==="f48"&&scene!=="outside"||chosen==="spinning_wheel"&&scene==="outside")return false;const d=footprint(FURNITURE[chosen],rotation);return hover.x>=origin.x&&hover.y>=origin.y&&hover.x+d.w<=origin.x+width&&hover.y+d.h<=origin.y+height&&siteClear(g,scene,hover.x,hover.y,d,move?.id);};
 paint=()=>{
 ctx.clearRect(0,0,el.width,el.height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const xx=origin.x+x,yy=origin.y+y,tile=world.visualTile?.(xx,yy)??world.tiles[yy]?.[xx];ctx.fillStyle=tile==="."?((x+y)%2?"#d1aa80":"#c79d72"):tile==="W"?"#5895b4":tile==="P"?"#d6bd8d":tile==="G"||tile==="L"?"#8fb875":"#62665b";ctx.fillRect(x*cell,y*cell,cell,cell);ctx.strokeStyle="#342f2822";ctx.strokeRect(x*cell,y*cell,cell,cell);}
 ctx.save();ctx.translate(-origin.x*cell,-origin.y*cell);
 if(roomChoice&&PLANS[roomChoice].fixture){const d=PLANS[roomChoice];for(let yy=0;yy<height;yy++)for(let xx=0;xx<width;xx++)if(siteClear(g,scene,xx,yy,d)){ctx.fillStyle="#87ef9b55";ctx.fillRect(xx*cell,yy*cell,cell,cell);}if(hover){ctx.strokeStyle=siteClear(g,scene,hover.x,hover.y,d)?"#b9ff92":"#ff6060";ctx.lineWidth=3;ctx.strokeRect(hover.x*cell+1,hover.y*cell+1,d.w*cell-2,d.h*cell-2);}}
 if(roomChoice&&!PLANS[roomChoice].fixture){for(let yy=0;yy<height;yy++)for(let xx=0;xx<width;xx++){const q=wallCandidate(g,scene,xx,yy,roomChoice);if(q){ctx.fillStyle="#87ef9b55";ctx.fillRect(xx*cell,yy*cell,cell,cell);}}if(hover){const q=wallCandidate(g,scene,hover.x,hover.y,roomChoice);ctx.strokeStyle=q?"#b9ff92":"#ff6060";ctx.lineWidth=3;ctx.strokeRect(hover.x*cell+1,hover.y*cell+1,cell-2,cell-2);}}
 for(const o of (world.estateObjects??[]).filter(o=>o.fixture)){const d=PLANS[o.fixture.kind];ctx.fillStyle="#80654b";ctx.fillRect(o.x*cell,o.y*cell,o.w*cell,o.h*cell);ctx.fillStyle="#fff4d8";ctx.font="12px sans-serif";ctx.fillText(d.name,o.x*cell+4,o.y*cell+16);}
 for(const o of (world.modularConstructionSites??[])){ctx.fillStyle="#eac16c88";ctx.fillRect(o.x*cell,o.y*cell,cell,cell);}
 for(const o of (world.estateObjects??[]).filter(o=>o.building)){ctx.fillStyle="#98794e";ctx.fillRect(o.x*cell,o.y*cell,o.w*cell,o.h*cell);ctx.fillStyle="#fff4d8";ctx.font="12px sans-serif";ctx.fillText(PLANS[o.building.kind].name,o.x*cell+4,o.y*cell+16);}
 for(const f of c.furniture.filter(f=>f.scene===scene&&f.id!==move?.id).sort((a,b)=>Number(FURNITURE[b.kind].walkable)-Number(FURNITURE[a.kind].walkable)||a.y-b.y)){drawFurniture(ctx,FURNITURE[f.kind],f.x*cell,f.y*cell,cell,f.rotation??0);}
 if(chosen&&hover){const d=footprint(FURNITURE[chosen],rotation),ok=valid();ctx.save();ctx.globalAlpha=.65;drawFurniture(ctx,FURNITURE[chosen],hover.x*cell,hover.y*cell,cell,rotation);ctx.restore();ctx.strokeStyle=ok?"#b9ff92":"#ff6060";ctx.lineWidth=3;ctx.setLineDash([6,3]);ctx.strokeRect(hover.x*cell+1,hover.y*cell+1,d.w*cell-2,d.h*cell-2);ctx.setLineDash([]);}
 ctx.restore();status.textContent=roomChoice?"Select "+(PLANS[roomChoice].fixture?"a free floor tile for ":"a highlighted wall tile for ")+PLANS[roomChoice].name:chosen?FURNITURE[chosen].name+" · "+rotation*90+"°"+(hover?(valid()?" · Valid placement":" · Blocked"):""):"Click an existing item or select one from storage.";
 };
 el.onpointermove=e=>{hover=xy(e);paint();};el.onpointerleave=()=>{hover=null;paint();};
 el.oncontextmenu=e=>{e.preventDefault();if(chosen){rotation=(rotation+1)%4;hover=xy(e);paint();}};
 el.onclick=e=>{hover=xy(e);if(roomChoice){if(reserveRoomAt(g,scene,roomChoice,hover.x,hover.y)){roomChoice=null;syncConstruction(g);draw();}else g.notify("Choose an available "+(PLANS[roomChoice].fixture?"floor":"wall")+" tile.");return;}if(chosen){if(!valid())return;if(move){Object.assign(move,{x:hover.x,y:hover.y,rotation});}else{if(!c.stock[chosen]||c.furniture.length>=200)return;c.stock[chosen]--;c.furniture.push({id:crypto.randomUUID(),kind:chosen,scene,x:hover.x,y:hover.y,rotation});}chosen=null;move=null;syncConstruction(g);draw();return;}
 const f=c.furniture.filter(f=>f.scene===scene&&overlap({...hover,w:1,h:1},rect(f,FURNITURE[f.kind]))).sort((a,b)=>Number(FURNITURE[a.kind].walkable)-Number(FURNITURE[b.kind].walkable))[0];if(f){move=f;chosen=f.kind;rotation=f.rotation??0;draw();}};
 if(roomChoice)root.append(button("Cancel construction selection",()=>{roomChoice=null;hover=null;draw();}));
 if(chosen){root.append(button("Rotate 90°",()=>{rotation=(rotation+1)%4;paint();}),button("Deselect",()=>{chosen=null;move=null;hover=null;draw();}));}
 if(move)root.append(button("Return to furniture storage",()=>{if((c.stock[move.kind]??0)>=999)return;c.stock[move.kind]=(c.stock[move.kind]??0)+1;c.furniture=c.furniture.filter(f=>f.id!==move.id);move=null;chosen=null;syncConstruction(g);draw();}));
 for(const b of c.buildings.filter(b=>nearby(g,b)&&percent(b)<100))root.append(button("Build "+PLANS[b.kind].name+" · "+percent(b)+"%",()=>{g.servicesHUD.close();startConstruction(g,b);}));paint();
 }draw();
}
export function drawEstateObject(ctx,o,t,drawBuilding){
 const x=o.x*t,y=o.y*t,w=o.w*t,h=o.h*t;
 if(o.fixture){const appliance={kitchen_range:"f20",kitchen_sink:"f19",kitchen_fridge:"f21"}[o.fixture.kind];if(appliance){const d=PLANS[o.fixture.kind];drawFurniture(ctx,{...FURNITURE[appliance],w:d.w,h:d.h},x,y,t,0);return;}const d=PLANS[o.fixture.kind];ctx.save();ctx.fillStyle="#8d6947";ctx.beginPath();ctx.roundRect(x+3,y+3,w-6,h-6,5);ctx.fill();ctx.fillStyle="#fff0ce";ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(d.name,x+w/2,y+h/2,w-8);ctx.restore();return;}
 if(o.building){const b=o.building,d=PLANS[b.kind],s=stage(b);if(s===3){drawBuilding({x:o.x,y:o.y,width:o.w,height:o.h,type:b.kind,label:d.name});return;}
 ctx.save();ctx.fillStyle=o.indoor?"#d5ae6155":"#98794e";ctx.fillRect(x+4,y+4,w-8,h-8);ctx.strokeStyle="#e8c883";ctx.lineWidth=o.indoor?3:1;ctx.setLineDash([5,4]);ctx.strokeRect(x+4,y+4,w-8,h-8);ctx.setLineDash([]);if(s>=1){ctx.fillStyle="#b78d5e";for(let i=0;i<o.w;i++)ctx.fillRect(x+i*t+6,y+12,8,h-24);ctx.fillRect(x+8,y+12,w-16,9);}if(s>=2){ctx.fillStyle="#805d43";ctx.fillRect(x+8,y+8,w-16,h*.55);}ctx.fillStyle="#fef4d7";ctx.font="bold 13px system-ui";ctx.textAlign="center";const missing=Object.entries(d.materials).filter(([id,n])=>(b.used[id]??0)<n).map(([id,n])=>({label:({plank:"Wooden planks",iron_nails:"Iron nails",stone:"Stone",iron_bar:"Iron bars"})[id]??id.replaceAll("_"," "),count:n-(b.used[id]??0),used:b.used[id]??0,total:n}));
 const lineHeight=17,panelHeight=38+missing.length*lineHeight+4,panelWidth=o.indoor?224:Math.max(120,Math.min(w-16,240)),px=x+(w-panelWidth)/2,py=o.indoor?y-panelHeight-10:y+(h-panelHeight)/2;
 ctx.fillStyle="#29251fdd";ctx.beginPath();ctx.roundRect(px,py,panelWidth,panelHeight,7);ctx.fill();ctx.strokeStyle="#e8c88399";ctx.stroke();
 ctx.textBaseline="middle";ctx.fillStyle="#fff3d4";ctx.font="bold 13px system-ui";ctx.fillText(d.name+" · "+percent(b)+"%",x+w/2,py+13,panelWidth-12);
 ctx.font="10px system-ui";ctx.fillStyle="#e3d3b2";ctx.fillText("Materials still needed",x+w/2,py+29,panelWidth-12);
 ctx.font="12px system-ui";for(const [i,m] of missing.entries()){ctx.fillStyle="#ffd28e";ctx.textAlign="left";ctx.fillText(m.label,px+9,py+42+i*lineHeight,panelWidth-(o.indoor?100:44));ctx.textAlign="right";ctx.fillText(o.indoor?m.used+"/"+m.total+" (−"+m.count+")":"×"+m.count,px+panelWidth-9,py+42+i*lineHeight);}
 ctx.restore();
 }else{drawFurniture(ctx,FURNITURE[o.furniture.kind],x,y,t,o.furniture.rotation??0);}
}
export function addFurnitureStore(w,createHouse){
 const south=w.regions.find(r=>r.id==="south"),x=south.startX+12,y=south.startY+2,width=6,height=3;
 const rows=w.tiles.map(r=>r.split(""));for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+width;xx++)rows[yy][xx]="F";for(let xx=south.startX+8;xx<=x+3;xx++)rows[y+height][xx]="P";w.tiles=rows.map(r=>r.join(""));
 w.buildings.push({id:"ikea",type:"ikea",label:"AxKEA",x,y,width,height});const p={x:x+2.5,y:y+height};w.portals.push({id:"ikea-entry",target:"ikea",...p,label:"Enter AxKEA"});w.ikeaReturn=p;
 w.interiors.ikea=createHouse({id:"ikea",name:"AxKEA Furniture",width:10,height:10,tileSize:w.tileSize,tiles:["##########","#........#","#........#","#...JJJ..#","#........#","#........#","#........#","#........#","#........#","#####D####"],spawn:{x:5,y:8},furniture:[{type:"counter",x:4,y:3,width:3,height:1}],objects:[{id:"ikea-counter",type:"service",service:"ikea",label:"Browse daily furniture",x:5,y:3}],portals:[{x:5,y:9,target:"outside",label:"Leave AxKEA"}]},w);
 w.services.ikea={name:"AxKEA",heading:"Daily furniture selection",empty:""};
}

// Modular rooms use stable interior IDs instead of rebasing the existing house.
// Four wall sockets per room. Room records live in the existing construction namespace.
const sides=["North","East","South","West"];
// Keep each section and its furniture in its original save coordinate system.
export function balconyGroups(rooms){const groups=[];for(const b of rooms.filter(b=>b.kind==="balcony").sort((a,b)=>(a.floor??2)-(b.floor??2)||String(a.parent).localeCompare(String(b.parent))||(a.doorX??4)-(b.doorX??4))){const x=b.doorX??4,floor=b.floor??2,last=groups.at(-1);if(last&&last.floor===floor&&last.parent===b.parent&&x-last.end<=2){last.end=x;last.sections.push(b);}else groups.push({floor,parent:b.parent,start:x,end:x,sections:[b]});}return groups;}
function wallSocket(scene,side){return [{x:Math.floor(scene.width/2),y:0},{x:scene.width-1,y:Math.floor(scene.height/2)},{x:Math.floor(scene.width/2),y:scene.height-1},{x:0,y:Math.floor(scene.height/2)}][side];}
function innerSocket(scene,side){const p=wallSocket(scene,side),v=[[0,1],[-1,0],[0,-1],[1,0]][side];return {x:p.x+v[0],y:p.y+v[1]};}
function doorPoint(scene,b){return Number.isInteger(b.doorX)&&Number.isInteger(b.doorY)?{x:b.doorX,y:b.doorY}:wallSocket(scene,b.side??1);}
function approachPoint(scene,b){const q=doorPoint(scene,b),v=[[0,1],[-1,0],[0,-1],[1,0]][b.side??1];return {x:q.x+v[0],y:q.y+v[1]};}
function knockOut(scene,q){const row=scene.tiles[q.y];if(row?.[q.x]==="#")scene.tiles[q.y]=row.slice(0,q.x)+"D"+row.slice(q.x+1);}
function modularNearby(g,b){const scene=g.world.interiors[b.parent];if(!scene||g.player.mapId!==b.parent)return false;const q=PLANS[b.kind].fixture?{x:b.x,y:b.y}:approachPoint(scene,b),t=g.world.tileSize;return Math.hypot(g.player.x/t-q.x-.5,g.player.y/t-q.y-.5)<=1.7;}
function syncModularRooms(g){
 const w=g.world,c=g.featureState.construction,house=w.house;
 w.interiors??={house};w.buildings??=[];house.portals??=[];house.objects??=[];house.id??="house";
 house.portals=house.portals.filter(p=>!p.estatePortal);house.objects=house.objects.filter(o=>!o.estateFixture);
 for(const id of Object.keys(w.interiors))if(id.startsWith("estate-"))delete w.interiors[id];
 const rooms=c.buildings.filter(b=>b.roomScene&&PLANS[b.kind]&&!PLANS[b.kind].fixture&&percent(b)===100);
 const pending=[...rooms];for(let pass=0;pass<rooms.length+1&&pending.length;pass++){
 for(let i=pending.length-1;i>=0;i--){const b=pending[i],parent=w.interiors[b.parent];if(!parent)continue;const d=PLANS[b.kind],size=8,side=b.side??1,back=(side+2)%4;
 const scene={id:b.roomScene,name:d.name,tileSize:w.tileSize,width:size,height:size,tiles:Array.from({length:size},(_,y)=>y===0||y===size-1?"#".repeat(size):"#"+".".repeat(size-2)+"#"),objects:[],portals:[],buildings:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},items:w.items,regions:[{name:d.name,startY:0,endY:size}],estateRoom:b.kind,estateFloor:b.floor??1,...(b.kind==="balcony"?{balconyView:w,balconyOrigin:{x:w.houseReturn.x,y:w.houseReturn.y},elevation:(b.floor??2)-1}: {})};
 const from=approachPoint(parent,b),to=innerSocket(scene,back),door=doorPoint(parent,b),returnDoor=wallSocket(scene,back);knockOut(parent,door);knockOut(scene,returnDoor);scene.spawn=to;parent.portals.push({...door,target:scene.id,arrival:to,label:"Enter "+d.name,estatePortal:true});scene.portals.push({...returnDoor,target:parent.id,arrival:from,label:"Return to "+parent.name,estatePortal:true});w.interiors[scene.id]=scene;pending.splice(i,1);
 }}
 const groups=balconyGroups(rooms);for(const group of groups){const sections=group.sections.filter(b=>w.interiors[b.roomScene]);for(let i=0;i<sections.length;i++){const scene=w.interiors[sections[i].roomScene];scene.balconyConnected={left:i>0,right:i<sections.length-1};scene.balconyOrigin={x:w.houseReturn.x+(i-(sections.length-1)/2)*4,y:w.houseReturn.y};if(i>0){const other=w.interiors[sections[i-1].roomScene],from={x:0,y:Math.floor(scene.height/2)},to={x:other.width-1,y:Math.floor(other.height/2)};knockOut(scene,from);knockOut(other,to);scene.portals.push({...from,target:other.id,arrival:{x:to.x-1,y:to.y},label:"Walk left along balcony",estatePortal:true});other.portals.push({...to,target:scene.id,arrival:{x:1,y:from.y},label:"Walk right along balcony",estatePortal:true});}}}
 for(const scene of [house,...Object.values(w.interiors).filter(v=>v.estateRoom)]){
 scene.estateObjects=c.furniture.filter(f=>f.scene===scene.id).map(f=>({...rect(f,FURNITURE[f.kind]),walkable:FURNITURE[f.kind].walkable,furniture:f}));
 for(const b of c.buildings.filter(b=>b.parent===scene.id&&!b.retiredLegacy&&PLANS[b.kind]?.fixture)){scene.estateObjects.push(percent(b)===100?{...rect(b,PLANS[b.kind]),fixture:b}:{...rect(b,PLANS[b.kind]),building:b,indoor:true});}
 scene.modularConstructionSites=c.buildings.filter(b=>b.parent===scene.id&&b.roomScene&&!b.retiredLegacy&&percent(b)<100).map(b=>({...doorPoint(scene,b),w:1,h:1,building:b,indoor:true,entrance:true}));
 }
 w.estateExterior={floors:Math.max(1,...rooms.map(b=>b.floor??1)),rooms:rooms.length,balconies:groups.map(q=>({floor:q.floor,parent:q.parent,start:q.start,end:q.end,sections:q.sections.length,doorX:(q.start+q.end)/2,lit:q.sections.some(b=>c.furniture.some(f=>f.scene===b.roomScene&&/lamp|lantern/i.test(FURNITURE[f.kind]?.name??"")))}))};const exterior=w.buildings.find(b=>b.id==="player-house");if(exterior)exterior.estateExterior=w.estateExterior;
}
function wallCandidate(g,sceneId,x,y,kind=null){
 const scene=g.world.interiors[sceneId],c=g.featureState.construction;if(!scene||scene.tiles[y]?.[x]!=="#")return null;
 const side=eligibleExteriorWall(scene,sceneId,x,y,c.buildings);
 if(side<0||kind==="balcony"&&side!==2||scene.estateRoom==="balcony")return null;const v=[[0,1],[-1,0],[0,-1],[1,0]][side],p={x:x+v[0],y:y+v[1]};
 if(scene.tiles[p.y]?.[p.x]!=="."||constructionBlocked(scene,p.x,p.y)||scene.objects.some(o=>!o.collected&&Math.floor(o.x)===p.x&&Math.floor(o.y)===p.y)||scene.portals.some(o=>Math.hypot(o.x-x,o.y-y)<(kind==="balcony"?1:1.5)||Math.hypot(o.x-p.x,o.y-p.y)<1))return null;
 if(c.buildings.some(b=>b.parent===sceneId&&b.roomScene&&!b.retiredLegacy&&(()=>{const q=doorPoint(scene,b);return q.x===x&&q.y===y;})()))return null;
 return {side,p};
}
function reserveRoomAt(g,sceneId,id,x,y){
 const c=g.featureState.construction,d=PLANS[id],scene=g.world.interiors[sceneId],parent=c.buildings.find(b=>b.roomScene===sceneId),floor=parent?.floor??1;
 if(!d||!scene||!canBuild(g,d)||c.buildings.length>=150||(!d.room&&!d.fixture)||id==="balcony"&&floor<2||id==="secondfloor"&&floor!==1||id==="thirdfloor"&&floor!==2)return false;
 const used=Object.fromEntries(Object.keys(d.materials).map(k=>[k,0])),uid=crypto.randomUUID();
 if(d.fixture){if(d.requires!==parent?.kind||!siteClear(g,sceneId,x,y,d))return false;c.buildings.push({id:uid,kind:id,parent:sceneId,x,y,used});}
 else {const q=wallCandidate(g,sceneId,x,y,id);if(!q)return false;c.buildings.push({id:uid,kind:id,parent:sceneId,roomScene:"estate-"+uid,modularV2:true,side:q.side,rotation:q.side,floor:id==="secondfloor"?2:id==="thirdfloor"?3:floor,x:q.p.x,y:q.p.y,doorX:x,doorY:y,used});}
 return true;
}
function renderRoomOptions(g,root,sceneId,redraw,selected,choose){
 const c=g.featureState.construction,parent=c.buildings.find(b=>b.roomScene===sceneId),floor=parent?.floor??1;
 const details=document.createElement("details");details.open=!!selected;details.append(text("summary","Construct rooms and fixtures"));const select=document.createElement("select");
 for(const [id,d] of Object.entries(PLANS)){if(!d.room&&!d.fixture)continue;if(g.world.interiors[sceneId]?.estateRoom==="balcony"&&!d.fixture)continue;if(d.fixture&&d.requires!==parent?.kind)continue;if(id==="balcony"&&floor<2||id==="secondfloor"&&floor!==1||id==="thirdfloor"&&floor!==2)continue;const o=document.createElement("option");o.value=id;o.textContent=d.name+" · Lv "+d.level;select.append(o);}
 if(!select.options.length)return;
 if(selected)select.value=selected;
 const description=text("p",""),reserve=button("Choose entrance / placement",()=>choose(select.value));
 const update=()=>{const d=PLANS[select.value];if(!d)return;description.textContent=detail(g,d)+(select.value==="balcony"?" · Farm-facing south wall only":"");reserve.disabled=!canBuild(g,d);};select.onchange=update;details.append(select,description,reserve);update();root.append(details);
 for(const b of c.buildings.filter(b=>b.parent===sceneId&&!b.retiredLegacy&&percent(b)<100))root.append(text("p",PLANS[b.kind].name+" · "+percent(b)+"% · "+detail(g,PLANS[b.kind],b)));
}

// Inventory-backed furniture, with backwards-compatible migration of legacy storage.
export const HAMMER_ITEM="construction_hammer";
export function furnitureItemId(kind){return kind==="f48"?"sprinkler":"furniture_"+kind;}
export function furnitureKind(id){if(id==="sprinkler")return "f48";const k=String(id??"").replace(/^furniture_/,"");return String(id??"").startsWith("furniture_")&&Object.hasOwn(FURNITURE,k)&&k!=="f48"?k:null;}
export function registerFurnitureItems(items,stock){for(const [kind,d] of Object.entries(FURNITURE)){const id=furnitureItemId(kind);if(kind==="f48"&&items[id]){items[id]={...items[id],furnitureKind:kind,iconAsset:"assets/furniture-3d/"+kind+".svg"};continue;}items[id]={name:d.name,icon:d.icon,category:"Furniture",stackLimit:1,furnitureKind:kind,sellPrice:Math.max(0,Math.floor(d.price/2)),...(d.moonlightPlush?{moonlightPlush:d.moonlightPlush,tradeable:false,description:"Won from the Moonlight Claw Machine · "+d.moonlightPlush.collection+". Place it in your house or on owned farm ground."}:["spinning_wheel","tannery"].includes(kind)?{}:{iconAsset:"assets/furniture-3d/"+kind+".svg"})};}items[HAMMER_ITEM]={name:"Construction Hammer",icon:"🔨",category:"Tool",stackLimit:1,sellPrice:10,iconAsset:"assets/furniture-3d/hammer.svg"};stock[HAMMER_ITEM]={price:25,stock:10};stock[furnitureItemId("bargain_tv")]={price:TV_SETS.bargain_tv.price,stock:2};}
export function migrateFurnitureStock(g){const c=g.featureState?.construction;if(!c||!g.inventory||g.inventory.isBusy?.())return 0;let moved=0;for(const [kind,n] of Object.entries(c.stock)){const id=furnitureItemId(kind),qty=Math.min(n,g.inventory.capacityFor(id));if(qty>0&&g.inventory.add(id,qty)){c.stock[kind]-=qty;moved+=qty;}if(!c.stock[kind])delete c.stock[kind];}return moved;}
const faceSteps={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function estateScene(g){const id=g.player?.mapId;return id==="house"||id?.startsWith("estate-")||id==="outside";}
function placementAllowed(g,scene,x,y,d,ignore=null){const s=scene==="outside"?g.world:g.world.interiors[scene];if(!s||!siteClear(g,scene,x,y,d,ignore))return false;const q={x,y,w:d.w,h:d.h};
 if(!d.walkable&&((g.player?.mapId===scene&&furnitureHitsPlayer(q,g.player,g.world.tileSize))||blocksFurnitureDoorway(g.world,s,q)))return false;return !(s.furniture??[]).some(f=>overlap(q,{x:f.x,y:f.y,w:f.width??1,h:f.height??1}))&&!(s.buildings??[]).some(f=>overlap(q,{x:f.x,y:f.y,w:f.width??1,h:f.height??1}));}
export function furniturePreview(g){const p=g.player,kind=furnitureKind(g.inventory?.slots[g.inventory.selected]?.id);if(!p||!kind||p.mount||!estateScene(g)||!g.featureState?.construction)return null;const d=FURNITURE[kind],rotation=g.furnitureRotation??0,shape=footprint(d,rotation),t=g.world.tileSize,[dx,dy]=faceSteps[p.facing]??[0,1],cx=Math.floor(p.x/t),cy=Math.floor(p.y/t);const x=dx>0?cx+1:dx<0?cx-shape.w:cx-Math.floor((shape.w-1)/2),y=dy>0?cy+1:dy<0?cy-shape.h:cy-Math.floor((shape.h-1)/2);const valid=(kind!=="f48"||p.mapId==="outside")&&(kind!=="spinning_wheel"||p.mapId!=="outside")&&g.featureState.construction.furniture.length<200&&placementAllowed(g,p.mapId,x,y,shape);return {kind,name:d.name,x,y,w:shape.w,h:shape.h,baseW:d.w,baseH:d.h,rotation,valid};}
const playerFootprint=(p,t)=>{const r=(p.radius??11)/t;return {x:p.x/t-r,y:p.y/t-r,w:r*2,h:r*2};};
export function furnitureHitsPlayer(bounds,p,t){
 if(!p||!t)return false;
 const q=playerFootprint(p,t);
 // Include touching the leading edge, matching canOccupy's corner samples.
 return q.x+q.w>=bounds.x&&q.x<bounds.x+bounds.w&&q.y+q.h>=bounds.y&&q.y<bounds.y+bounds.h;
}
export function blocksFurnitureDoorway(world,scene,bounds){
 for(const portal of scene.portals??[]){
  // Fast reject remote doors on the overworld before resolving their frames.
  if(Math.abs(portal.x-bounds.x)>bounds.w+3||Math.abs(portal.y-bounds.y)>bounds.h+3||!isTravelDoor(scene,portal,world))continue;
  const f=travelDoorFrame(scene,portal);
  const corners=[bounds.x,bounds.x+bounds.w].flatMap(x=>[bounds.y,bounds.y+bounds.h].map(y=>doorLocal(f,x,y)));
  const side=corners.map(v=>v.side),depth=corners.map(v=>v.depth);
  if(Math.min(...side)<.60&&Math.max(...side)>-.60&&Math.min(...depth)<1.35&&Math.max(...depth)>-.08)return true;
 }
 return false;
}
export function stepOutOfPlacedFurniture(g,canStand){
 const p=g.player,scene=g.scene,t=scene?.tileSize;
 if(!p||!t||p.mount||p.jumpActive||p.climb||p.testFlight||p.swimY!=null||g.combat?.hostile?.())return false;
 const pieces=scene.estateObjects??[];
 const stuck=pieces.filter(o=>o.furniture&&!o.walkable&&furnitureHitsPlayer(o,p,t));
 if(!stuck.length||canStand(scene,p.x,p.y,p.radius??11))return false;
 // Only ignore objects overlapping the player at the start, and require an
 // unobstructed path and a safe final point. Furniture and saves stay intact.
 const pathScene={...scene,estateObjects:pieces.filter(o=>!stuck.includes(o))},r=p.radius??11;
 if(!canStand(pathScene,p.x,p.y,r))return false;
 for(let step=1;step<=10;step++){
  const distance=t*step*.08;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,dx=Math.cos(a)*distance,dy=Math.sin(a)*distance,x=p.x+dx,y=p.y+dy;
   if(!canStand(scene,x,y,r)||![.25,.5,.75].every(q=>canStand(pathScene,p.x+dx*q,p.y+dy*q,r)))continue;
   Object.assign(p,{x,y,motionX:x,motionY:y,moving:false,sliding:false,needsRecovery:false,recoveryAnchor:null,recoveryRoute:null});
   return true;
  }
 }
 return false;
}
export function nearbyRotatableFurniture(g){
 const p=g.player,slot=g.inventory?.slots[g.inventory.selected];
 if(!p||p.mount||!g.featureState?.construction||(slot&&slot.id!==HAMMER_ITEM)||!estateScene(g)||g.combat?.hostile?.())return null;
 return hammerTarget(g)?.item??null;
}
export function rotateFurnitureHotbar(g){
 if(g.combatLoadouts?.active)return false;
 if(furnitureKind(g.inventory?.slots[g.inventory.selected]?.id)){
  g.furnitureRotation=((g.furnitureRotation??0)+1)%4;g.notify("Furniture rotation: "+g.furnitureRotation*90+"°");return true;
 }
 const item=nearbyRotatableFurniture(g);
 if(!item)return false;
 if(g.inventory.isBusy?.())return true;
 const def=FURNITURE[item.kind],rotation=((item.rotation??0)+1)%4,shape=footprint(def,rotation),old=rect(item,def);
 if((shape.w!==old.w||shape.h!==old.h)&&!placementAllowed(g,item.scene,item.x,item.y,shape,item.id)){
  g.notify("Not enough clear space to turn "+def.name+".");return true;
 }
 item.rotation=rotation;syncConstruction(g);g.notify(def.name+" turned.");return true;
}
export function placeFurnitureHotbar(g){const slot=g.inventory?.slots[g.inventory.selected];if(!furnitureKind(slot?.id))return false;if(g.inventory.isBusy?.()||g.combat?.hostile?.())return true;const q=furniturePreview(g);if(!q?.valid){g.notify("Cannot place furniture here. Keep doorways and the space around your feet clear.");return true;}const id=crypto.randomUUID();if(!g.inventory.exchange([{id:slot.id,quantity:1}],[]))return true;g.featureState.construction.furniture.push({id,kind:q.kind,scene:g.player.mapId,x:q.x,y:q.y,rotation:q.rotation});syncConstruction(g);g.player.furniturePreview=null;g.audio?.playEffect("interact");g.notify(q.name+" placed.");if(FURNITURE[q.kind].moonlightPlush)void g.saves?.save();return true;}
export function nearbyComputer(g){
 const p=g.player,t=g.world?.tileSize,placed=g.featureState?.construction?.furniture;
 if(!p||!t||!placed||!estateScene(g)||p.mount)return null;
 const px=p.x/t,py=p.y/t,[dx,dy]=faceSteps[p.facing]??[0,1];
 let best=null,score=Infinity;
 for(const f of placed){
  if(f.kind!==COMPUTER_FURNITURE||f.scene!==p.mapId)continue;
  const x=f.x+.5-px,y=f.y+.5-py,dist=Math.hypot(x,y),forward=x*dx+y*dy;
  if(dist>1.65||forward<.22||forward<dist*.46)continue;
  if(dist<score){best=f;score=dist;}
 }
 return best;
}
export function nearbyRadio(g){
 const p=g.player,placed=g.featureState?.construction?.furniture;
 if(!p||!placed||!estateScene(g)||p.mount||!g.world?.tileSize)return null;
 const t=g.world.tileSize,[dx,dy]=faceSteps[p.facing]??[0,1],x=Math.floor(p.x/t)+dx,y=Math.floor(p.y/t)+dy;
 return placed.find(f=>f.scene===p.mapId&&radioSet.has(f.kind)&&overlap({x,y,w:1,h:1},rect(f,FURNITURE[f.kind])))??null;
}
function hammerTarget(g){if(!estateScene(g)||g.player.mount)return null;const p=g.player,t=g.world.tileSize,[dx,dy]=faceSteps[p.facing]??[0,1],cx=Math.floor(p.x/t),cy=Math.floor(p.y/t),x=cx+dx,y=cy+dy,scene=p.mapId,c=g.featureState.construction;
 const item=c.furniture.filter(f=>f.scene===scene&&overlap({x,y,w:1,h:1},rect(f,FURNITURE[f.kind]))).sort((a,b)=>Number(FURNITURE[a.kind].walkable)-Number(FURNITURE[b.kind].walkable))[0];if(item)return {item};if(scene==="outside")return null;
 if(wallCandidate(g,scene,x,y))return {x,y,scene,wall:true};const room=g.world.interiors[scene],tile=room?.tiles?.[y]?.[x];if(tile==="#"){const side=exteriorWallSide(room,x,y);if(side<0||sharedRoomWall(room,scene,side,c.buildings))return {blockedWall:true};return null;}if(tile!==".")return null;const parent=c.buildings.find(b=>b.roomScene===scene);if(parent&&Object.values(PLANS).some(d=>d.fixture&&d.requires===parent.kind&&placementAllowed(g,scene,x,y,d)))return {x,y,scene,fixture:true};return null;}
export function hammerPrompt(g){if(g.inventory?.slots[g.inventory.selected]?.id!==HAMMER_ITEM||!g.featureState?.construction)return null;const q=hammerTarget(g);return q?.item?"Pick up "+FURNITURE[q.item.kind].name:q?.wall?"Build room":q?.fixture?"Build fixture":q?.blockedWall?"Interior wall · cannot expand":null;}
export function useConstructionHammer(g){if(g.inventory?.slots[g.inventory.selected]?.id!==HAMMER_ITEM)return false;if(!characterSkillUnlocked(g,"construction")){g.notify(skillUnlockMessage("construction"));return true;}const blocked=itemRequirement(g.world?.items?.[HAMMER_ITEM],g.player?.skills);if(blocked){g.notify(blocked,true);return true;}if(g.player.mount||g.inventory.isBusy?.()||g.combat?.hostile?.())return true;const q=hammerTarget(g);if(q?.item){const item=q.item,id=furnitureItemId(item.kind);if(!g.inventory.add(id,1)){g.notify("No inventory room for "+FURNITURE[item.kind].name+".");return true;}g.featureState.construction.furniture=g.featureState.construction.furniture.filter(f=>f.id!==item.id);syncConstruction(g);g.notify("Picked up "+FURNITURE[item.kind].name+".");if(FURNITURE[item.kind].moonlightPlush)void g.saves?.save();return true;}if(interactConstruction(g))return true;if(q?.blockedWall){g.notify("You cannot build through a shared or interior wall. Choose an exterior wall.");return true;}if(!q){g.notify("Face an exterior room wall or placed furniture with the hammer.");return true;}const scene=g.world.interiors[q.scene],parent=g.featureState.construction.buildings.find(b=>b.roomScene===q.scene),floor=parent?.floor??1;const choices=Object.entries(PLANS).filter(([id,d])=>q.wall?d.room&&(id!=="balcony"||floor>=2)&&(id!=="secondfloor"||floor===1)&&(id!=="thirdfloor"||floor===2)&&wallCandidate(g,q.scene,q.x,q.y,id):d.fixture&&d.requires===parent?.kind&&placementAllowed(g,q.scene,q.x,q.y,d));if(!g.servicesHUD.open({name:q.wall?"Build a room":"Build a fixture",heading:"Choose a plan. Materials are consumed during construction.",empty:""},"hammer-construction"))return true;g.clearKeys?.();const root=g.servicesHUD.content;root.replaceChildren();for(const [id,d] of choices){const row=document.createElement("div");row.className="production-row";row.append(text("p",d.name+" · Lv "+d.level+" · "+detail(g,d)),button("Build "+d.name,()=>{if(g.inventory.isBusy?.()||g.player.mapId!==q.scene||!reserveRoomAt(g,q.scene,id,q.x,q.y)){g.notify("Cannot build at this location.");return;}const b=g.featureState.construction.buildings.at(-1);syncConstruction(g);g.servicesHUD.close();startConstruction(g,b);},!canBuild(g,d)));root.append(row);}if(!choices.length)root.append(text("p","No valid plans for this location."));return true;}
