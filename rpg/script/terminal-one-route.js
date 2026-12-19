import {EXPRESS_SPACING,EXPRESS_AXLE_SPAN,EXPRESS_DOOR} from "./starlight-train-exterior.js?v=coach-1-full-size-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";
import {TRAIN_HALLS,terminalStationClearing,ROUTE_PLATFORM_TOP,BOARDWALK_WALK,boardwalkBridgeTile} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {willowfinTurnbackLine} from "./terminal-one-turnback.js";
import {groundHeight} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1";
import {railKey} from "./railway.js";
import {TERMINAL_ONE,ACTIVE_TERMINAL,terminalFleetSize,terminalOneServiceAt} from "./terminal-one-schedule.js?v=fleet-1-east-loop-1-extra-trains-1-all-coach-doors-1";
import {PARK_STATION_APPROACH} from "./theme-park-world.js?v=boardwalk-access-1";
import {SALTGLASS_STATION} from "./saltglass-bay.js";
const {x:parkX,y:parkY}=PARK_STATION_APPROACH;
// The old Boardwalk approach is by global tile 12,-38. The depot sits
// beside it, facing south, with the open platforms on the north side.
export const WILLOWFIN_CENTRAL=Object.freeze({x:7,y:-46});
const {x:homeX,y:homeY}=WILLOWFIN_CENTRAL;
const points=Object.freeze([[homeX+10,homeY],[homeX,homeY],[-401,homeY],[-401,4],[-550,4],[parkX,4],[parkX,parkY],[parkX,parkY-11],[SALTGLASS_STATION.x,parkY-11],[SALTGLASS_STATION.x,SALTGLASS_STATION.y],[SALTGLASS_STATION.x,SALTGLASS_STATION.y-8]].map(Object.freeze));
const stopTiles=[points[1],points[4],points[6],points[9]];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const dir=(a,b)=>dirs.findIndex(([dx,dy])=>a.x+dx===b.x&&a.y+dy===b.y);
const GRADE=.11;
// Extra level rail at each end keeps the whole train and platform lip aligned.
const PLATFORM_LEVEL_SPANS=[[-10,29],[-8,8],[-7,7],[-8,7]];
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
  const radius=b.x===parkX&&b.y===parkY-11?4:6,p=[b.x+.5-u[0]*radius+v[0]*radius,b.y+.5-u[1]*radius+v[1]*radius];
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
  const u=(isAcross(s)?y-s.y:x-s.x)-(s.stationId==="starlight-boardwalk"?BOARDWALK_WALK.houseShift:0),v=isAcross(s)?s.x-x:y-s.y;
  // Walls of the separate passenger building. Doors face the platform and plaza.
  if((u===3||u===8)&&Math.abs(v)>=1&&Math.abs(v)<=5||Math.abs(v)===5&&u>=3&&u<=8)return true;
 }
 return false;
}
// Set back whole crowns from the actual swept route, including the reversing loop.
export const RAIL_TREE_SETBACK=5;
export function railTreeClearance(...lines){
 const result=new Set(),r=RAIL_TREE_SETBACK;
 const extend=(a,b)=>{const span=EXPRESS_SPACING+EXPRESS_AXLE_SPAN+1,dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||1;return {x:a.x+dx*span/d,z:a.z+dz*span/d};};
 for(const line of lines){
  const path=[extend(line[0],line[1]),...line,extend(line.at(-1),line.at(-2))];
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz||1;
   for(let y=Math.floor(Math.min(a.z,b.z)-r);y<=Math.floor(Math.max(a.z,b.z)+r);y++)for(let x=Math.floor(Math.min(a.x,b.x)-r);x<=Math.floor(Math.max(a.x,b.x)+r);x++){
    const u=Math.max(0,Math.min(1,((x+.5-a.x)*dx+(y+.5-a.z)*dz)/d2));
    if((x+.5-a.x-u*dx)**2+(y+.5-a.z-u*dz)**2<=r*r)result.add(railKey(x,y));
   }
  }
 }
 return result;
}
export function installTerminalOne(w){
 if(w.terminalOne)return w.terminalOne;
 const tiles=terminalOneTiles(),line=alignment(tiles),indexes=stopTiles.map(([x,y])=>tiles.findIndex(p=>p.x===x&&p.y===y));
 const metric=distances(line),returnLine=returnAlignment(line,indexes,metric),required=({x,z})=>{
  const water=w.waterModel?.sample(x,z),floor=groundHeight(w,x,z);
  return Math.max(floor,water?.edge>=0?water.height+.55:floor)+.13;
 };
 const heights=line.map(required),returnFloor=returnLine.map(required);
 // A level platform is a constraint on the height profile, not a cosmetic slab
 // laid over the grade. Both directions use the same exact boarding elevation.
 for(const [k,n] of indexes.entries()){
  const [left,right]=PLATFORM_LEVEL_SPANS[k],a=n+left,b=n+right;
  let deck=-Infinity;
  for(let j=0;j<line.length;j++){
   const d=j<a?a-j:j>b?j-b:0;
   deck=Math.max(deck,Math.max(heights[j],returnFloor[j]+returnLine[j].lift)-GRADE*d);
  }
  for(let j=a;j<=b;j++){heights[j]=deck;returnFloor[j]=deck;}
 }
 for(let i=1;i<heights.length;i++)heights[i]=Math.max(heights[i],heights[i-1]-GRADE);
 for(let i=heights.length-2;i>=0;i--)heights[i]=Math.max(heights[i],heights[i+1]-GRADE);
 for(let i=0;i<line.length;i++){line[i].y=heights[i];returnLine[i].y=Math.max(heights[i],returnFloor[i])+returnLine[i].lift;}
 const [home,,,coast]=indexes;
 // Fair the crossover at the same grade limit; the single-track ends share
 // the same points, not two ribbon meshes laid on top of one another.
 for(let i=home+1;i<coast;i++)returnLine[i].y=Math.max(returnLine[i].y,returnLine[i-1].y-GRADE);
 for(let i=coast-1;i>home;i--)returnLine[i].y=Math.max(returnLine[i].y,returnLine[i+1].y-GRADE);
 for(let i=0;i<line.length;i++)if(returnLine[i].shared)returnLine[i].y=line[i].y;
 // Preserve the finished station elevations. Lower the rails, train pose,
 // and ballast together, with a graded approach instead of a vertical step.
 const deckHeights=indexes.map(n=>line[n].y),drop=EXPRESS_DOOR.sill-ROUTE_PLATFORM_TOP,trackWells=new Map();
 const outCuts=lowerThroughPlatforms(line,metric,indexes,deckHeights,drop);
 const returnCuts=lowerThroughPlatforms(returnLine,metric,indexes,deckHeights,drop);
 for(let i=0;i<line.length;i++)if(returnLine[i].shared)returnLine[i].y=line[i].y;
 registerTrackWells(trackWells,line,outCuts);
 registerTrackWells(trackWells,returnLine,returnCuts);
 const rail=w.railway??=new Map(),stops=new Map();
 const keys=new Set(tiles.map(({x,y})=>railKey(x,y))),cleared=new Set(keys);
 for(let i=0;i<tiles.length;i++){
  const {x,y}=tiles[i],s=stopTiles.findIndex(([a,b])=>a===x&&b===y),adjacent=[i-1,i+1].filter(j=>tiles[j]),ports=adjacent.map(j=>dir(tiles[i],tiles[j]));
  const edges=Object.fromEntries(adjacent.map(j=>[dir(tiles[i],tiles[j]),(line[j].y+line[i].y)/2]));
  const row={...tiles[i],id:s>=0?"rail-station":"rail-straight",height:line[i].y,grade:0,rotation:s===0||s===1?1:0,terminalTrack:true,ports,edges,alignment:Array.from({length:5},(_,j)=>trackSlice(line,i-.5+j*.25))};
  if(s>=0){
   Object.assign(row,{railHeight:row.height,height:deckHeights[s],platformRailDrop:drop,terminal:"terminal-1",stationId:TERMINAL_ONE.stationIds[s],stationName:s===0?"Willowfin Central":s===2?"Starlight Boardwalk":w.areaAt(x,y).name,route:"",fare:0,trainCount:terminalFleetSize(),stationSize:s===0?4:2,stationTracks:[4,2,1,2][s]});
   stops.set(row.stationId,row);
  }
  tiles[i]=row;
  const {x:cx,z:cz}=line[i];for(let z=Math.floor(cz)-1;z<=Math.floor(cz)+1;z++)for(let x=Math.floor(cx)-1;x<=Math.floor(cx)+1;x++)cleared.add(railKey(x,z));
 }
 for(const row of tiles)rail.set(railKey(row.x,row.y),row);
 // Terminals 2–4 are short rail sidings, physically separate and unscheduled.
 for(const station of [stops.get(TERMINAL_ONE.stationIds[0]),stops.get(TERMINAL_ONE.stationIds[3])])
 for(const {track:offset,v0,v1} of station.stationId==="willowfin-central"?TRAIN_HALLS.slice(1).map(h=>({...h,v0:h.v0-1,v1:h.v1+1})):[{track:-3.5,v0:-7,v1:7}])for(let v=v0;v<=v1;v++){
  const {x,y}=stationTile(station,Math.round(offset),v),k=railKey(x,y);if(keys.has(k)||rail.has(k))continue;
  keys.add(k);
  rail.set(k,{id:"rail-straight",x,y,height:station.railHeight,grade:0,rotation:station.rotation,terminalTrack:true,reserved:true});
 }
 for(const station of stops.values()){
  for(let v=-9;v<=9;v++)for(let u=station.stationSize===4?-12:station.stationId==="terminal-one-intermediate"?-7:-1;u<=10;u++){
   const {x,y}=stationTile(station,u,v);cleared.add(railKey(x,y));
  }
 }
 const start=Math.max(0,returnLine.findIndex(p=>!p.shared)-1),end=returnLine.findLastIndex(p=>!p.shared)+1;
 for(let i=start;i<end;i+=2){const j=Math.min(i+2,end);if(returnLine.slice(i,j+1).some(p=>!p.shared))registerReturnSegment(rail,keys,cleared,returnLine,i,j);}
 for(const [i,id] of TERMINAL_ONE.stationIds.entries())stops.get(id).returnHeight=returnLine[indexes[i]].y;
 const central=stops.get("willowfin-central");
 for(let u=-37;u<=21;u++)for(let v=-17;v<=33;v++)if(terminalStationClearing(u,v)){
  const {x,y}=stationTile(central,u,v);cleared.add(railKey(x,y));
 }
 const park=stops.get("starlight-boardwalk"),boardwalkBanks=new Map(),B=BOARDWALK_WALK;
 for(let y=Math.floor(park.y+B.north)-1;y<=park.y+8;y++)for(let x=park.x+10;x<=park.x+14;x++)cleared.add(railKey(x,y));
 for(let y=park.y-8;y<=park.y+8;y++)for(let x=park.x+1;x<=park.x+14;x++)cleared.add(railKey(x,y));
 for(const path of [line,returnLine])for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
  if(a.x<park.x-7||a.x>park.x+24||a.z<park.y-16||a.z>park.y+11||d2<1e-8)continue;
  const seg={a,b,dx,dz,d2};
  for(let z=Math.floor(Math.min(a.z,b.z)-3.6);z<=Math.floor(Math.max(a.z,b.z)+3.6);z++)for(let x=Math.floor(Math.min(a.x,b.x)-3.6);x<=Math.floor(Math.max(a.x,b.x)+3.6);x++){
   const k=railKey(x,z);if(!boardwalkBanks.has(k))boardwalkBanks.set(k,[]);boardwalkBanks.get(k).push(seg);
  }
 }
 if(w.outdoorBoardwalk){const p=w.outdoorBoardwalk;for(let x=p.x+40;x<=p.x+46;x++)p.blocked.add(railKey(x,p.y+p.height-1));}
 w.regions?.unshift({id:"boardwalk-station",name:"Starlight Boardwalk Station",startX:park.x,endX:park.x+15,startY:park.y-11,endY:park.y+8});
 if(w.accessTile){const previous=w.accessTile;w.accessTile=(x,y,p)=>(previous(x,y,p)||boardwalkBridgeTile(w,x,y))&&!stationSolid(stops.values(),x,y);}
 const loop=willowfinTurnbackLine(returnLine[0],line[0],(x,z)=>groundHeight(w,x,z)+.13,GRADE);
 registerTrackWells(trackWells,loop.line,loop.line.map(()=>true));
 registerTurnback(rail,keys,cleared,loop);
 const bypass=returnLine.slice(0,indexes[1]+1).reverse(),approachLoop=[...bypass,...loop.line.slice(1),...line.slice(1,indexes[0]+12)],inboundMetric=distances(approachLoop);
 const turnback={line:approachLoop,metric:inboundMetric,stopDistance:inboundMetric[bypass.length+loop.line.length+indexes[0]-2],loop};
 w.assetRevision=(w.assetRevision??0)+1;w.railTerrainRevision=(w.railTerrainRevision??0)+1;
 return w.terminalOne={tiles,stops,platforms:[...stops.values()].slice(1),trackWells,boardwalkBanks,indexes,keys,cleared,treeClearance:railTreeClearance(line,returnLine,turnback.line),line,metric,turnback,returnLine,returnMetric:distances(returnLine)};
}
function lowerThroughPlatforms(line,metric,indexes,decks,drop){
  return line.map((p,i)=>{
   let max=Infinity;
   for(let k=0;k<indexes.length;k++){
    const [left,right]=PLATFORM_LEVEL_SPANS[k],a=indexes[k]+left,b=indexes[k]+right;
    const d=i<a?metric[a]-metric[i]:i>b?metric[i]-metric[b]:0;
    const cap=decks[k]-drop+GRADE*(d-1+Math.exp(-d));
    max=Math.min(max,cap);
   }
   const cut=p.y-max>1e-8;
   if(cut)p.y=max;
   return cut;
  });
 }
 function registerTrackWells(index,line,cuts){
  for(let i=1;i<line.length;i++){
   if(!cuts[i]&&!cuts[i-1])continue;
   const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
   if(d2<1e-8)continue;
   const data={a,b,dx,dz,d2};
   for(let z=Math.floor(Math.min(a.z,b.z)-.66);z<=Math.floor(Math.max(a.z,b.z)+.66);z++)
   for(let x=Math.floor(Math.min(a.x,b.x)-.66);x<=Math.floor(Math.max(a.x,b.x)+.66);x++){
    const key=railKey(x,z);let bucket=index.get(key);
    if(!bucket)index.set(key,bucket=[]);
    bucket.push(data);
   }
  }
 }
const distances=line=>line.reduce((m,p,i)=>(m.push(i?m[i-1]+Math.hypot(p.x-line[i-1].x,p.z-line[i-1].z):0),m),[]);
function registerTurnback(rail,keys,cleared,loop){
 for(let i=0;i<loop.line.length-1;i+=2){
  const segment=Array.from({length:5},(_,j)=>trackSlice(loop.line,i+j*.5));
  const p=segment[2],x=Math.floor(p.x),y=Math.floor(p.z),k=railKey(x,y);
  let row=rail.get(k);
  if(!row?.terminalTrack){row={id:"rail-straight",x,y,height:p.y,grade:0,rotation:0,terminalTrack:true,ports:[]};rail.set(k,row);}
  (row.turnoutPieces??=[]).push(segment);keys.add(k);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)cleared.add(railKey(x+dx,y+dz));
 }
}
export const TERMINAL_RETURN_OFFSET=3.5;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function returnAlignment(line,indexes,metric){
 const [home,west,park,coast]=indexes;
 const normal=i=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)||1;
  return [-dz/n,dx/n];
 };
 const westSign=normal(west)[1]>0?-1:1,parkSign=normal(park)[0]>0?-1:1;
 const crossing=(metric[west]+metric[park])/2;
 return line.map((p,i)=>{
  const at=metric[i],prior=westSign+(parkSign-westSign)*smooth((at-crossing+12)/24);
  const outside=smooth((at-metric[park]-4.9)/2.4),shift=prior+(1-prior)*outside;
  const boardwalk=smooth((Math.abs(at-metric[park])-7.4)/6.5);
  const taper=boardwalk*smooth((metric[coast+PLATFORM_LEVEL_SPANS[3][0]]-at)/13);
  const [nx,nz]=normal(i),x=p.x+nx*shift*taper*TERMINAL_RETURN_OFFSET,z=p.z+nz*shift*taper*TERMINAL_RETURN_OFFSET-1.4*(1-smooth((at-metric[home+34])/28));
  const lift=westSign!==parkSign?3.6*smooth(1-Math.abs(at-crossing)/45):0;
  return {x,z,lift,shared:taper===0};
 });
}
function registerReturnSegment(rail,keys,cleared,line,i,end){
 const sample=Array.from({length:5},(_,j)=>trackSlice(line,i+(end-i)*j/4));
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
const facing=(at,side)=>side*(Math.round((at.cycleStart-at.fleetIndex*at.headway-TERMINAL_ONE.origins[0])/at.cycle)%2?-1:1);
export function terminalOnePose(w,minutes=w.terminalOneClock,fleetIndex=0,timetable=ACTIVE_TERMINAL){
 const route=w.terminalOne,at=terminalOneServiceAt(minutes,timetable,fleetIndex);if(!route||!at)return null;
 const id=TERMINAL_ONE.id+":"+(fleetIndex+1);
 if(at.to===TERMINAL_ONE.stationIds[0]){
  const {line,metric,stopDistance}=route.turnback,d=at.turnback?stopDistance:stopDistance*at.progress,n=indexAtDistance(metric,d),p=sampleLine(line,n);
  const lo=sampleLine(line,n-.55),hi=sampleLine(line,n+.55),physicalFacing=facing(at,-1);
  return {...p,id,fleetIndex,name:"Route 1",terminal:true,schedule:at,waiting:!!at.turnback,
   station:at.turnback?route.stops.get(at.to):null,remaining:at.minutesRemaining,expressTrack:{line,metric,d,heading:physicalFacing},dx:hi.x-lo.x,dz:hi.z-lo.z,physicalFacing};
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
export function terminalOneFleet(w,minute=w.terminalOneClock,timetable=ACTIVE_TERMINAL){
 if(!w.terminalOne||!Number.isFinite(minute))return [];
 const cached=fleetCache.get(w);
 if(cached?.minute===minute&&cached.timetable===timetable)return cached.poses;
 const poses=Array.from({length:terminalFleetSize(timetable)},(_,i)=>terminalOnePose(w,minute,i,timetable));
 fleetCache.set(w,{minute,poses,timetable});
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
 const front=extendedSample(line,metric,center+heading*EXPRESS_AXLE_SPAN),rear=extendedSample(line,metric,center-heading*EXPRESS_AXLE_SPAN);
 return {x:(front.x+rear.x)/2,y:(front.y+rear.y)/2,z:(front.z+rear.z)/2,
  dx:front.x-rear.x,dy:front.y-rear.y,dz:front.z-rear.z};
}
