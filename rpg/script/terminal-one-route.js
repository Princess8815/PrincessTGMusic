import {EXPRESS_SPACING} from "./starlight-train-exterior.js?v=coach-1";
import {TRAIN_HALLS,terminalStationClearing} from "./terminal-public-layout.js";
import {willowfinTurnbackLine} from "./terminal-one-turnback.js";
import {groundHeight} from "./landscape-3d.js";
import {railKey} from "./railway.js";
import {TERMINAL_ONE,TERMINAL_HEADWAY,TERMINAL_FLEET_SIZE,terminalOneServiceAt} from "./terminal-one-schedule.js?v=fleet-1";
import {PARK_STATION_APPROACH} from "./theme-park-world.js";
import {SALTGLASS_STATION} from "./saltglass-bay.js";
const {x:parkX,y:parkY}=PARK_STATION_APPROACH;
// The old Boardwalk approach is by global tile 12,-38. The depot sits
// beside it, facing south, with the open platforms on the north side.
export const WILLOWFIN_CENTRAL=Object.freeze({x:7,y:-46});
const {x:homeX,y:homeY}=WILLOWFIN_CENTRAL;
const points=Object.freeze([[homeX+10,homeY],[homeX,homeY],[-401,homeY],[-401,4],[-550,4],[parkX,4],[parkX,parkY],[parkX,parkY-10],[SALTGLASS_STATION.x,parkY-10],[SALTGLASS_STATION.x,SALTGLASS_STATION.y],[SALTGLASS_STATION.x,SALTGLASS_STATION.y-8]].map(Object.freeze));
const stopTiles=[points[1],points[4],points[6],points[9]];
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
// Keep the cardinal graph for minimap/editing, but replace each corner with a
// tangent circular arc. Both the train and physical railheads follow this alignment.
function alignment(tiles){
 const result=tiles.map(p=>({x:p.x+.5,z:p.y+.5}));
 for(let i=1;i<tiles.length-1;i++){
  const a=tiles[i-1],b=tiles[i],c=tiles[i+1],u=[b.x-a.x,b.y-a.y],v=[c.x-b.x,c.y-b.y];
  if(u[0]===v[0]&&u[1]===v[1])continue;
  const radius=6,p=[b.x+.5-u[0]*radius+v[0]*radius,b.y+.5-u[1]*radius+v[1]*radius];
  const angle=Math.atan2(-v[1],-v[0]),sign=u[0]*v[1]-u[1]*v[0];
  for(let j=-radius;j<=radius;j++){const th=angle+sign*Math.PI/2*(j+radius)/(2*radius);result[i+j]={x:p[0]+radius*Math.cos(th),z:p[1]+radius*Math.sin(th)};}
 }
 return result;
}
function sampleLine(line,n){
 n=Math.max(0,Math.min(line.length-1,n));const i=Math.floor(n),a=line[i],b=line[Math.min(i+1,line.length-1)],f=n-i;
 return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f};
}
function indexAtDistance(metrics,d){
 let a=0,b=metrics.length-1;
 while(b-a>1){const m=(a+b)>>1;if(metrics[m]<=d)a=m;else b=m;}
 return a+(d-metrics[a])/(metrics[b]-metrics[a]);
}
function trackSlice(line,n){
 const p=sampleLine(line,n),a=sampleLine(line,n-.24),b=sampleLine(line,n+.24);
 return {...p,chain:n,tangentX:b.x-a.x,tangentZ:b.z-a.z,tangentY:b.y-a.y};
}
const isAcross=row=>row.rotation===1;
const stationTile=(s,u,v)=>({x:s.x+(isAcross(s)?-v:u),y:s.y+(isAcross(s)?u:v)});
function stationSolid(stops,x,y){
 for(const s of stops){
  if(s.stationId==="willowfin-central")continue; // Public concourse owns its own collision.
  const u=isAcross(s)?y-s.y:x-s.x,v=isAcross(s)?s.x-x:y-s.y;
  // Walls of the separate passenger building. Doors face the platform and plaza.
  if((u===3||u===8)&&Math.abs(v)>=1&&Math.abs(v)<=5||Math.abs(v)===5&&u>=3&&u<=8)return true;
 }
 return false;
}
export function installTerminalOne(w){
 if(w.terminalOne)return w.terminalOne;
 const tiles=terminalOneTiles(),line=alignment(tiles), heights=line.map(({x,z})=>{
  const water=w.waterModel?.sample(x,z),floor=groundHeight(w,x,z);
  return Math.max(floor,water?.edge>=0?water.height+.55:floor)+.13;
 });
 for(let i=1;i<heights.length;i++)heights[i]=Math.max(heights[i],heights[i-1]-GRADE);
 for(let i=heights.length-2;i>=0;i--)heights[i]=Math.max(heights[i],heights[i+1]-GRADE);
 const metric=[0];for(let i=0;i<line.length;i++){line[i].y=heights[i];if(i)metric.push(metric[i-1]+Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z));}
 const rail=w.railway??=new Map(),stops=new Map(),indexes=[];
 const keys=new Set(tiles.map(({x,y})=>railKey(x,y))),cleared=new Set(keys);
 for(let i=0;i<tiles.length;i++){
  const {x,y}=tiles[i],s=stopTiles.findIndex(([a,b])=>a===x&&b===y),adjacent=[i-1,i+1].filter(j=>tiles[j]),ports=adjacent.map(j=>dir(tiles[i],tiles[j]));
  const edges=Object.fromEntries(adjacent.map(j=>[dir(tiles[i],tiles[j]),(heights[j]+heights[i])/2]));
  const row={...tiles[i],id:s>=0?"rail-station":"rail-straight",height:heights[i],grade:0,rotation:s===0||s===1?1:0,terminalTrack:true,ports,edges,alignment:Array.from({length:5},(_,j)=>trackSlice(line,i-.5+j*.25))};
  if(s>=0){
   Object.assign(row,{terminal:"terminal-1",stationId:TERMINAL_ONE.stationIds[s],stationName:s===0?"Willowfin Central":s===2?"Starlight Boardwalk":w.areaAt(x,y).name,route:"",fare:0,trainCount:TERMINAL_FLEET_SIZE,stationSize:s===0||s===2?4:2});
   indexes[s]=i;stops.set(row.stationId,row);
  }
  tiles[i]=row;
  const {x:cx,z:cz}=line[i];for(let z=Math.floor(cz)-1;z<=Math.floor(cz)+1;z++)for(let x=Math.floor(cx)-1;x<=Math.floor(cx)+1;x++)cleared.add(railKey(x,z));
 }
 for(const row of tiles)rail.set(railKey(row.x,row.y),row);
 // Terminals 2–4 are short rail sidings, physically separate and unscheduled.
 for(const station of [stops.get(TERMINAL_ONE.stationIds[0]),stops.get(TERMINAL_ONE.stationIds[2])])
 for(const {track:offset,v0,v1} of station.stationId==="willowfin-central"?TRAIN_HALLS.slice(1).map(h=>({...h,v0:h.v0-1,v1:h.v1+1})):[-3.5,-7,-10.5].map(track=>({track,v0:-7,v1:7})))for(let v=v0;v<=v1;v++){
  const {x,y}=stationTile(station,Math.round(offset),v),k=railKey(x,y);if(keys.has(k)||rail.has(k))continue;
  keys.add(k);
  rail.set(k,{id:"rail-straight",x,y,height:station.height,grade:0,rotation:station.rotation,terminalTrack:true,reserved:true});
 }
 for(const station of stops.values()){
  for(let v=-9;v<=9;v++)for(let u=station.stationSize===4?-12:-1;u<=10;u++){
   const {x,y}=stationTile(station,u,v);cleared.add(railKey(x,y));
  }
 }
 const returnLine=returnAlignment(w,line,indexes,metric);
 for(let i=indexes[0];i<indexes[3]-1;i+=2){
  if(Math.hypot(returnLine[i+1].x-line[i+1].x,returnLine[i+1].z-line[i+1].z)<.24)continue;
  registerReturnSegment(rail,keys,cleared,returnLine,i);
 }
 for(const [i,id] of TERMINAL_ONE.stationIds.entries())stops.get(id).returnHeight=returnLine[indexes[i]].y;
 const central=stops.get("willowfin-central");
 for(let u=-37;u<=21;u++)for(let v=-10;v<=33;v++)if(terminalStationClearing(u,v)){
  const {x,y}=stationTile(central,u,v);cleared.add(railKey(x,y));
 }
 if(w.accessTile){const previous=w.accessTile;w.accessTile=(x,y,p)=>previous(x,y,p)&&!stationSolid(stops.values(),x,y);}
 const loop=willowfinTurnbackLine(line[0],(x,z)=>groundHeight(w,x,z)+.13,GRADE);
 registerTurnback(rail,keys,cleared,loop);
 const approach=line.slice(1,indexes[0]+1),approachLoop=[...approach.toReversed(),...loop.line,...approach];
 const turnback={line:approachLoop,metric:distances(approachLoop),loop};
 w.assetRevision=(w.assetRevision??0)+1;w.railTerrainRevision=(w.railTerrainRevision??0)+1;
 return w.terminalOne={tiles,stops,indexes,keys,cleared,line,metric,turnback,returnLine,returnMetric:distances(returnLine)};
}
const distances=line=>line.reduce((m,p,i)=>(m.push(i?m[i-1]+Math.hypot(p.x-line[i-1].x,p.z-line[i-1].z):0),m),[]);
function registerTurnback(rail,keys,cleared,loop){
 for(let i=0;i<loop.line.length-1;i+=2){
  const segment=Array.from({length:5},(_,j)=>trackSlice(loop.line,i+j*.5));
  const p=i===0||i===loop.line.length-3?loop.line[0]:segment[2],x=Math.floor(p.x),y=Math.floor(p.z),k=railKey(x,y);
  let row=rail.get(k);
  if(!row?.terminalTrack){row={id:"rail-straight",x,y,height:p.y,grade:0,rotation:0,terminalTrack:true,ports:[]};rail.set(k,row);}
  (row.turnoutPieces??=[]).push(segment);keys.add(k);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)cleared.add(railKey(x+dx,y+dz));
 }
}
export const TERMINAL_RETURN_OFFSET=3.5;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function returnAlignment(w,line,indexes,metric){
 const [home,west,park,coast]=indexes;
 const normal=i=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)||1;
  return [-dz/n,dx/n];
 };
 const westSign=normal(west)[1]>0?-1:1,parkSign=normal(park)[0]>0?-1:1;
 const crossing=(metric[west]+metric[park])/2;
 const returnLine=line.map((p,i)=>{
  if(i<=home||i>=coast)return {...p};
  const at=metric[i],shift=westSign+(parkSign-westSign)*smooth((at-crossing+12)/24);
  const taper=smooth((at-metric[home]-3)/9)*smooth((metric[coast]-at-3)/9);
  const [nx,nz]=normal(i),x=p.x+nx*shift*taper*TERMINAL_RETURN_OFFSET,z=p.z+nz*shift*taper*TERMINAL_RETURN_OFFSET;
  const water=w.waterModel?.sample(x,z),ground=groundHeight(w,x,z);
  const bridge=westSign!==parkSign?3.6*smooth(1-Math.abs(at-crossing)/45):0;
  return {x,z,y:Math.max(p.y+bridge,ground+.13,water?.edge>=0?water.height+.68:-Infinity)};
 });
 // Build a smooth grade without lifting the existing common endpoint rails.
 for(let i=home+1;i<coast;i++)returnLine[i].y=Math.max(returnLine[i].y,returnLine[i-1].y-GRADE);
 for(let i=coast-1;i>home;i--)returnLine[i].y=Math.max(returnLine[i].y,returnLine[i+1].y-GRADE);
 for(let i=home+1;i<coast;i++){
  const maxY=Math.min(line[home].y+(metric[i]-metric[home])*GRADE,line[coast].y+(metric[coast]-metric[i])*GRADE);
  returnLine[i].y=Math.min(returnLine[i].y,maxY);
 }
 return returnLine;
}
function registerReturnSegment(rail,keys,cleared,line,i){
 const sample=Array.from({length:5},(_,j)=>trackSlice(line,i+j*.5));
 const p=sample[2],x=Math.floor(p.x),y=Math.floor(p.z),key=railKey(x,y);
 let row=rail.get(key);
 if(!row?.terminalTrack||row.reserved){
  const old=row?.turnoutPieces??[];
  row={id:"rail-straight",x,y,height:p.y,grade:0,rotation:0,terminalTrack:true,ports:[],turnoutPieces:old};
  rail.set(key,row);
 }
 (row.turnoutPieces??=[]).push(sample);keys.add(key);
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)cleared.add(railKey(x+j,y+k));
}
const byStop=(route,id)=>route.indexes[TERMINAL_ONE.stationIds.indexOf(id)];
// Saltglass is push-pull, but the Willowfin loop turns the physical consist.
const facing=(at,side)=>side*(Math.round((at.cycleStart-at.fleetIndex*TERMINAL_HEADWAY-TERMINAL_ONE.origins[0])/TERMINAL_ONE.cycle)%2?-1:1);
export function terminalOnePose(w,minutes=w.terminalOneClock,fleetIndex=0){
 const route=w.terminalOne,at=terminalOneServiceAt(minutes,TERMINAL_ONE,fleetIndex);if(!route||!at)return null;
 const id=TERMINAL_ONE.id+":"+(fleetIndex+1);
 if(at.turnback==="turning"){
  const {line,metric}=route.turnback,d=metric.at(-1)*at.turnbackProgress,n=indexAtDistance(metric,d),p=sampleLine(line,n);
  const lo=sampleLine(line,n-.55),hi=sampleLine(line,n+.55);
  return {...p,id,fleetIndex,name:"Route 1",terminal:true,schedule:at,waiting:false,
   station:null,remaining:at.minutesRemaining,expressTrack:{line,metric,d,heading:facing(at,-1)},dx:hi.x-lo.x,dz:hi.z-lo.z,physicalFacing:facing(at,-1)};
 }
 const returning=at.direction<0&&!(at.phase==="turnaround"&&at.from===TERMINAL_ONE.stationIds.at(-1)),line=returning?route.returnLine:route.line,metric=returning?route.returnMetric:route.metric;
 const from=byStop(route,at.from),to=byStop(route,at.to),d=metric[from]+(metric[to]-metric[from])*at.progress;
 const n=indexAtDistance(metric,d),p=sampleLine(line,n);
 const lo=sampleLine(line,n-.55),hi=sampleLine(line,n+.55),physicalFacing=facing(at,at.turnback?-1:at.direction);
 const movement=at.turnback?-1:at.direction;
 return {...p,id,fleetIndex,name:"Route 1",terminal:true,schedule:at,waiting:at.phase!=="moving",expressTrack:{line,metric,d,heading:movement*physicalFacing},
  station:at.phase!=="moving"?route.stops.get(at.from):null,remaining:at.minutesRemaining,
  dx:(hi.x-lo.x)*movement,dz:(hi.z-lo.z)*movement,physicalFacing};
}

const fleetCache=new WeakMap();
export function terminalOneFleet(w,minute=w.terminalOneClock){
 if(!w.terminalOne||!Number.isFinite(minute))return [];
 const cached=fleetCache.get(w);
 if(cached?.minute===minute)return cached.poses;
 const poses=Array.from({length:TERMINAL_FLEET_SIZE},(_,i)=>terminalOnePose(w,minute,i));
 fleetCache.set(w,{minute,poses});
 return poses;
}

function extendedSample(line,metric,d){
 const max=metric.at(-1);
 if(d>=0&&d<=max)return sampleLine(line,indexAtDistance(metric,d));
 const edge=d<0?0:line.length-1,near=d<0?1:edge-1,a=line[edge],b=line[near],delta=d<0?-d:d-max;
 const k=delta/(Math.hypot(a.x-b.x,a.z-b.z)||1);
 return {x:a.x+(a.x-b.x)*k,y:a.y+(a.y-b.y)*k,z:a.z+(a.z-b.z)*k};
}
// Match two bogie positions to the rail on curves and crests rather than
// moving the cars as one long straight rigid box.
export function terminalExpressCarAt(train,index){
 const section=train.expressTrack;if(!section)return null;
 const {line,metric,d,heading}=section,center=d-(index-1)*EXPRESS_SPACING*heading;
 const front=extendedSample(line,metric,center+heading*.80),rear=extendedSample(line,metric,center-heading*.80);
 return {x:(front.x+rear.x)/2,y:(front.y+rear.y)/2,z:(front.z+rear.z)/2,
  dx:front.x-rear.x,dy:front.y-rear.y,dz:front.z-rear.z};
}
