import {groundHeight} from "./landscape-3d.js";
import {railKey} from "./railway.js";
import {TERMINAL_ONE,terminalOneServiceAt} from "./terminal-one-schedule.js";
import {PARK_STATION_APPROACH} from "./theme-park-world.js";
import {SALTGLASS_STATION} from "./saltglass-bay.js";
const {x:parkX,y:parkY}=PARK_STATION_APPROACH;
const points=Object.freeze([[39,19],[39,15],[39,4],[-550,4],[parkX,4],[parkX,parkY],[parkX,parkY-7],[SALTGLASS_STATION.x,parkY-7],[SALTGLASS_STATION.x,SALTGLASS_STATION.y],[SALTGLASS_STATION.x,SALTGLASS_STATION.y-4]].map(Object.freeze));
const stopTiles=[points[1],points[3],points[5],points[8]];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const dir=(a,b)=>dirs.findIndex(([dx,dy])=>a.x+dx===b.x&&a.y+dy===b.y);
const GRADE=.11;
export function terminalOneTiles(){
 const tiles=[{x:points[0][0],y:points[0][1]}];
 for(const [endX,endY] of points.slice(1)){
  let {x,y}=tiles.at(-1);
  while(x!==endX||y!==endY){x+=Math.sign(endX-x);y+=Math.sign(endY-y);tiles.push({x,y});}
 }
 return tiles;
}
export function installTerminalOne(w){
 if(w.terminalOne)return w.terminalOne;
 const tiles=terminalOneTiles(), heights=tiles.map(({x,y})=>{
  const water=w.waterModel?.sample(x+.5,y+.5),floor=groundHeight(w,x+.5,y+.5);
  return Math.max(floor,water?.edge>=0?water.height+.55:floor)+.13;
 });
 for(let i=1;i<heights.length;i++)heights[i]=Math.max(heights[i],heights[i-1]-GRADE);
 for(let i=heights.length-2;i>=0;i--)heights[i]=Math.max(heights[i],heights[i+1]-GRADE);
 const rail=w.railway??=new Map(),stops=new Map(),indexes=[];
 const keys=new Set(tiles.map(({x,y})=>railKey(x,y))),cleared=new Set(keys);
 for(let i=0;i<tiles.length;i++){
  const {x,y}=tiles[i],s=stopTiles.findIndex(([a,b])=>a===x&&b===y),adjacent=[i-1,i+1].filter(j=>tiles[j]),ports=adjacent.map(j=>dir(tiles[i],tiles[j]));
  const edges=Object.fromEntries(adjacent.map(j=>[dir(tiles[i],tiles[j]),(heights[j]+heights[i])/2]));
  const row={...tiles[i],id:s>=0?"rail-station":"rail-straight",height:heights[i],grade:0,rotation:s===1?1:0,terminalTrack:true,ports,edges};
  if(s>=0){
   Object.assign(row,{terminal:"terminal-1",stationId:TERMINAL_ONE.stationIds[s],stationName:s===0?"Willowfin Central":s===2?"Starlight Boardwalk":w.areaAt(x,y).name,route:"",fare:0,trainCount:1,stationSize:s===0||s===2?4:2});
   indexes[s]=i;stops.set(row.stationId,row);
  }
  tiles[i]=row;
 }
 for(const row of tiles)rail.set(railKey(row.x,row.y),row);
 // Terminals 2–4 are short rail sidings, physically separate and unscheduled.
 for(const station of [stops.get(TERMINAL_ONE.stationIds[0]),stops.get(TERMINAL_ONE.stationIds[2])])
 for(const offset of [-3.5,-7,-10.5])for(let y=station.y-7;y<=station.y+7;y++){
  const x=station.x+Math.round(offset),k=railKey(x,y);if(keys.has(k)||rail.has(k))continue;
  keys.add(k);
  rail.set(k,{id:"rail-straight",x,y,height:station.height,grade:0,rotation:0,terminalTrack:true,reserved:true});
 }
 for(const station of stops.values()){
  const eastWest=station.rotation===1;
  for(let z=-9;z<=9;z++)for(let x=station.stationSize===4?-11:-1;x<=9;x++)
   cleared.add(railKey(station.x+(eastWest?-z:x),station.y+(eastWest?x:z)));
 }
 w.assetRevision=(w.assetRevision??0)+1;w.railTerrainRevision=(w.railTerrainRevision??0)+1;
 return w.terminalOne={tiles,stops,indexes,keys,cleared};
}
const byStop=(route,id)=>route.indexes[TERMINAL_ONE.stationIds.indexOf(id)];
function atIndex(tiles,n){
 const a=tiles[Math.max(0,Math.min(tiles.length-1,Math.floor(n)))];
 const b=tiles[Math.min(tiles.length-1,Math.floor(n)+1)],f=n-Math.floor(n);
 return {x:a.x+.5+(b.x-a.x)*f,z:a.y+.5+(b.y-a.y)*f,y:a.height+(b.height-a.height)*f};
}
export function terminalOnePose(w,minutes=w.terminalOneClock){
 const route=w.terminalOne,at=terminalOneServiceAt(minutes);if(!route||!at)return null;
 const from=byStop(route,at.from),to=byStop(route,at.to),n=from+(to-from)*at.progress,p=atIndex(route.tiles,n);
 const lo=atIndex(route.tiles,Math.max(0,n-.8)),hi=atIndex(route.tiles,Math.min(route.tiles.length-1,n+.8));
 return {...p,id:TERMINAL_ONE.id,name:"Starlight Express",terminal:true,schedule:at,waiting:at.phase!=="moving",
  station:at.phase!=="moving"?route.stops.get(at.from):null,remaining:at.minutesRemaining,
  dx:(hi.x-lo.x)*at.direction,dz:(hi.z-lo.z)*at.direction};
}
