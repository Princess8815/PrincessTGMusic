import {meetsTier} from "../../script/membership-tiers.mjs";
import {initializeTrees} from "./tree-system.js";
import {initializeRocks,removeRock} from "./rock-system.js";

export const SECRET_GROVE="moonfern-hollow";
export const SECRET_TIER="aqualily";
export const SECRET_ENTRY={x:53,y:18};
const ENTRY_BACK={x:53,y:19}, EXIT={x:12,y:15}, SPAWN={x:12,y:13};
const WIDTH=25, HEIGHT=17;
const TREES={regular:[[5,7],[5,10],[16,3],[21,8]],oak:[[7,5],[8,12],[19,13]],willow:[[8,7],[11,3],[16,10]],maple:[[6,4],[19,5]]};
const ROCKS={copper:[[17,5],[19,7],[20,10]],tin:[[18,4],[20,7]],iron:[[21,6],[22,9]]};
export const secretSkillingAllowed=(player,required=SECRET_TIER)=>meetsTier(player?.membershipTier,required);

export function installSecretSkilling(world){
 if(world.interiors[SECRET_GROVE])return world.interiors[SECRET_GROVE];
 const grid=Array.from({length:HEIGHT},(_,y)=>Array.from({length:WIDTH},(_,x)=>{
  if(x===0||x===WIDTH-1||y===0||y===HEIGHT-1)return "T";
  if(Math.pow((x-11.5)/3.8,2)+Math.pow((y-6.6)/3.05,2)<1+.11*Math.sin(x*2+y))return "W";
  if((x===12&&y>=10)||(y===11&&x>=12&&x<=19)||(x===7&&y>=8&&y<=11))return "P";
  return (x*7+y*11)%6===2?"L":"G";
 }));
 for(const [id,tiles] of Object.entries(TREES))for(const [x,y] of tiles)if(world.treeTypes[id])grid[y][x]=world.treeTypes[id].tile;
 for(const [id,tiles] of Object.entries(ROCKS))for(const [x,y] of tiles)if(world.rockTypes[id])grid[y][x]=world.rockTypes[id].tile;
 const scene={id:SECRET_GROVE,name:"Moonfern Hollow",secretSkilling:true,minimumTier:SECRET_TIER,tileSize:world.tileSize,width:WIDTH,height:HEIGHT,tiles:grid.map(row=>row.join("")),
  spawn:SPAWN,items:world.items,portals:[{...EXIT,target:"outside",secretSkilling:true,secretExit:true,arrival:ENTRY_BACK,label:"Part the ferns to leave"}],
  regions:[{id:SECRET_GROVE,name:"Moonfern Hollow",startX:0,startY:0,endX:WIDTH,endY:HEIGHT}],
  objects:[],buildings:[],furniture:[],enemySpawns:[],geography:{regions:{willowfin:world.geography?.regions?.willowfin??{name:"Willowfin Region",climate:"Moderate"}},areas:{[SECRET_GROVE]:{region:"willowfin",water:"Pond"}},waterTiles:{}}};
 initializeTrees(scene,world.treeTypes);initializeRocks(scene,world.rockTypes);
 scene.resourceOriginal={tiles:[...scene.tiles],trees:new Map([...scene.trees].map(([k,v])=>[k,{...v}])),rocks:new Map([...scene.rocks].map(([k,v])=>[k,{...v}]))};
 world.interiors[SECRET_GROVE]=scene;
 world.portals.push({...SECRET_ENTRY,target:SECRET_GROVE,minimumTier:SECRET_TIER,secretSkilling:true,hideMapPin:true,label:"Part the ferns"});
 world.returnPoints[SECRET_GROVE]=ENTRY_BACK;
 return scene;
}

// This is checked on save restore and during play. Returning to the normal spawn
// is deliberate: shared terrain edits might have blocked the hidden entrance.
export function ejectFromSecretSkilling(world,p){
 const area=world.interiors?.[p.mapId];
 if(!area?.secretSkilling||secretSkillingAllowed(p,area.minimumTier))return false;
 p.mapId="outside";p.x=(world.spawn.x+.5)*world.tileSize;p.y=(world.spawn.y+.5)*world.tileSize;
 p.moving=false;p.sprinting=false;p.jumpHeight=0;p.jumpActive=false;p.recoveryRoute=null;p.recoveryAnchor=null;p.needsRecovery=false;
 return true;
}

export function drawSecretSkillingEntrance(add,portal,ground){
 const x=portal.x+.5,z=portal.y+.5,y=ground(x,z);
 const foliage=[0x3b7c53,0x599455,0x275f45,0x7d9b5f];
 for(const [dx,dz,a] of [[-.43,0,.2],[.45,-.10,-.33],[-.50,-.38,-.4],[.41,-.50,.2]]){
  add("rock",0x526359,x+dx,y+.19,z+dz,.38,.44,.39,a);
  for(let i=0;i<5;i++)add("leaf",foliage[i%4],x+dx+(i-2)*.052,y+.26+i*.102,z+dz+.065*i,.25,.22,.46,a+i*.86);
 }
}

const sceneForGrove=w=>w.interiors?.[SECRET_GROVE];
const group=[["trees","tree-drop-"],["rocks","rock-drop-"]];
export function regenerateSecretSkilling(w){
 const s=sceneForGrove(w);if(!s)return;
 s.tiles=[...s.resourceOriginal.tiles];s.objects=s.objects.filter(o=>!group.some(([,prefix])=>o.id.startsWith(prefix)));
 for(const [type] of group)s[type]=new Map([...s.resourceOriginal[type]].map(([k,r])=>[k,{...r}]));
}
export function captureGroveResources(w){
 const s=sceneForGrove(w);if(!s)return null;
 return Object.fromEntries(group.map(([type,prefix])=>[type,[...s.resourceOriginal[type]].flatMap(([k,r])=>{
  const left=s[type].get(k)?.remaining??0;
  if(r.protected||left===r.maxHardness)return [];
  return [{x:r.x,y:r.y,left,collected:s.objects.some(o=>o.id===prefix+r.x+"-"+r.y&&o.collected)}];
 })]));
}
export function restoreGroveResources(w,data){
 const s=sceneForGrove(w);if(!s)return;
 for(const [type,prefix] of group)for(const e of (Array.isArray(data?.[type])?data[type].slice(0,s.resourceOriginal[type].size):[])){
  if(!Number.isInteger(e?.x)||!Number.isInteger(e.y)||!Number.isInteger(e.left)||e.left<0)continue;
  const k=e.x+","+e.y,r=s[type].get(k);if(!r||r.protected)continue;
  if(e.left){r.remaining=Math.min(e.left,r.maxHardness);continue;}
  if(type==="rocks"){removeRock(s,r,e.collected===true);continue;}
  const row=s.tiles[r.y];s.tiles[r.y]=row.slice(0,r.x)+"G"+row.slice(r.x+1);s.trees.delete(k);
  s.objects.push({id:prefix+r.x+"-"+r.y,type:"pickup",item:r.dropItem,quantity:1,x:r.x,y:r.y,collected:e.collected===true});
 }
}

// Reeds and lilies hug the pond; violet flowers lead away from the ore ledge.
// These meshes sit clear of walking space and are not interaction points.
export function drawSecretSkillingDetails(add,ground,near){
 for(const [x,z] of [[8.44,5.32],[10.25,3.65],[13.73,4.15],[14.63,7.63],[12.94,9.28],[9.15,8.62]]){
  if(!near(x,z))continue;
  const y=ground(x,z);
  for(let i=0;i<5;i++)add("leaf",i%2?0x7b9551:0x4c733d,x+(i-2)*.06,y+.14+i*.017,z+(i%2)*.09,.055,.25+i*.035,.035,.44*i);
 }
 for(const [x,z] of [[9.79,5.28],[12.44,6.46],[12.04,8.18],[13.55,7.9]]){
  if(!near(x,z))continue;
  const y=ground(x,z)+.035;
  add("leaf",0x508f5a,x,y,z,.32,.032,.24,z);
  add("leaf",0xd2a4c4,x+.04,y+.034,z+.02,.11,.055,.09,x);
 }
 for(const [x,z] of [[6.2,8.8],[7.83,10.3],[14.62,12.3],[15.89,10.82],[18.53,12.15],[5.78,12.7]]){
  if(!near(x,z))continue;
  const y=ground(x,z);
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2+x,dx=Math.cos(angle)*.11,dz=Math.sin(angle)*.11,h=.09+(i%3)*.03;
   add("leaf",0x557642,x+dx,y+h/2,z+dz,.025,h,.025,angle);
   add("leaf",i%2?0xdcc0dd:0x9973a8,x+dx,y+h,z+dz,.09,.044,.08,angle);
  }
 }
}
