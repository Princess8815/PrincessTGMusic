import {buildingFrame,rotatedAdder} from "./asset-rotation.js";
// Shared, tile-coordinate exterior entrance geometry. Ground meshes remain
// unchanged; the walking surface follows the staircase/porch above them.
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const caches=new WeakMap();
export function exteriorDoor(world,b){
 const f=buildingFrame(b),x=f.cx,z=f.local.y+f.local.height;
 return (world.portals??[]).find(p=>{const [a,d]=f.toLocal(p.x+.5,p.y+.5);return !p.estatePortal&&(!p.devBuilding||p.devBuilding===b.assetId)&&Math.abs(a-x)<.65&&Math.abs(d-.5-z)<.51;})??null;
}
export function buildingDoorApproach(b,x,z){
 const f=buildingFrame(b),[a,d]=f.toLocal(x,z),front=f.local.y+f.local.height;
 return {allowed:d>=front-.05&&Math.abs(a-f.cx)<=.93,point:f.toWorld(f.cx,front+.10)};
}
export function doorBuilding(world,portal){
 if(world.id!=="outside")return null;
 return (world.buildings??[]).find(b=>exteriorDoor(world,b)===portal)??null;
}
function localExteriorLayout(world,b,ground){
 const width=b.width??1,depth=b.height??1,x=b.x+width/2,z=b.y+depth/2,front=b.y+depth,base=ground(x,z),door=exteriorDoor(world,b);
 const supports=[];
 for(const dx of width>=4?[-.42,0,.42]:[-.42,.42])for(const dz of [-.40,.40]){
  const a=x+dx*width,c=z+dz*depth,bottom=ground(a,c)-.08;
  if(base-bottom>.12)supports.push({x:a,z:c,bottom,top:base+.10});
 }
 if(!door)return {x,z,base,supports,door:null};
 const half=Math.min(.78,Math.max(.48,width*.23)),landingStart=front-.04,landingEnd=front+.68;
 // A porch is a local entrance, not a route to the foot of a hill.
 // End the steps on the hillside immediately in front of the building.
 const raised=Math.max(base-ground(x,landingEnd),base-ground(x,front+.1))>.10;
 if(!raised)return {x,z,base,supports,door,porch:null};
 let approach=null;
 const clear=(a,c)=>{const tx=Math.floor(a),tz=Math.floor(c),t=world.visualTile?.(tx,tz)??world.tiles?.[tz]?.[tx];return t!=null&&!["W","#","H","F","|","!","J","b"].includes(t)&&!world.farmPlots?.[tx+","+tz]&&!(world.buildings??[]).some(o=>o!==b&&a>=o.x&&a<o.x+(o.width??1)&&c>=o.y&&c<o.y+(o.height??1));};
 // Never chase a gentle grade farther down the mountain. A maximum
 // one-tile flight and six treads keep the entrance compact.
 for(let i=1;i<=6;i++){
  const run=i*.15,end=landingEnd+run;
  if(![x-half*.85,x,x+half*.85].every(a=>clear(a,end)))break;
  const endHeight=ground(x,end),rise=base-endHeight;
  if(rise<=.10){break;}
  if(i<2)continue;
  const steps=Math.min(6,Math.max(2,Math.ceil(rise/.20)));
  approach={end,endHeight,rise,steps};
  if(run/steps>=.14)break;
 }
 const stairs=!!approach;
 return {x,z,base,supports,door,porch:{x,half,front:landingStart,landingEnd,end:stairs?approach.end:landingEnd,base,endHeight:stairs?approach.endHeight:base,stairs,steps:stairs?approach.steps:0}};
}
export function exteriorLayout(world,b,ground){
 const f=buildingFrame(b);
 if(!f.r)return localExteriorLayout(world,b,ground);
 const localGround=(x,z)=>ground(...f.toWorld(x,z));
 const localWorld={...world,buildings:[f.local],portals:(world.portals??[]).map(p=>{const [x,z]=f.toLocal(p.x+.5,p.y+.5);return {...p,x:x-.5,y:z-.5};}),visualTile:(x,z)=>{const [a,d]=f.toWorld(x+.5,z+.5);return world.visualTile?.(Math.floor(a),Math.floor(d))??world.tiles?.[Math.floor(d)]?.[Math.floor(a)];}};
 const layout=localExteriorLayout(localWorld,f.local,localGround);
 return {...layout,door:exteriorDoor(world,b),frame:f};
}
export function exteriorLayouts(world,ground){
 if(world.id!=="outside")return [];
 const old=caches.get(world),buildings=world.buildings,portals=world.portals;
 const stamp=(buildings??[]).map(b=>[b.x,b.y,b.width,b.height,b.rotation??0].join(",")).join(";");
 if(old&&old.buildings===buildings&&old.portals===portals&&old.tiles===world.tiles&&old.elevation===world.elevationAt&&old.stamp===stamp)return old.layouts;
 const layouts=(buildings??[]).map(b=>({building:b,...exteriorLayout(world,b,ground)}));
 caches.set(world,{buildings,portals,tiles:world.tiles,elevation:world.elevationAt,stamp,layouts});return layouts;
}
export function entranceSurface(world,x,z,ground){
 if(world.id!=="outside")return ground(x,z);
 const h=ground(x,z);
 // Fast rejection before computing/caching plans for a scene.
 if(!(world.buildings??[]).some(b=>{const f=buildingFrame(b),[a,d]=f.toLocal(x,z),front=f.local.y+f.local.height;return Math.abs(a-f.cx)<=1.05&&d>=front-.06&&d<=front+2;}))return h;
 for(const layout of exteriorLayouts(world,ground)){
  const p=layout.porch,[a,d]=layout.frame?layout.frame.toLocal(x,z):[x,z];if(!p||Math.abs(a-p.x)>p.half||d<p.front||d>p.end)continue;
  const y=d<=p.landingEnd?p.base:mix(p.base,p.endHeight,clamp((d-p.landingEnd)/(p.end-p.landingEnd)));
  return Math.max(h,y);
 }
 return h;
}
// Only the interior of a real staircase receives assisted climbing.
export function stairGrade(world,x,z,ground){
 if(world.id!=="outside"||!(world.buildings??[]).some(b=>{const f=buildingFrame(b),[a,d]=f.toLocal(x,z),front=f.local.y+f.local.height;return Math.abs(a-f.cx)<1&&d>=front-.06&&d<=front+2;}))return null;
 for(const {porch:p,frame} of exteriorLayouts(world,ground)){
  const [a,d]=frame?frame.toLocal(x,z):[x,z];if(p?.stairs&&Math.abs(a-p.x)<=Math.max(.20,p.half-.24)&&d>=p.landingEnd-.18&&d<=p.end+.18)return (p.base-p.endHeight)/(p.end-p.landingEnd);
 }
 return null;
}
export function drawExteriorFoundation(add,layout,ground){
 if(layout.frame){const f=layout.frame,original=ground;add=rotatedAdder(add,f);ground=(x,z)=>original(...f.toWorld(x,z));}
 const stone=0x77766e,wood=0x79563f,plank=0xa88056;
 const post=(x,z,top,thick=.19)=>{const bottom=ground(x,z)-.09;if(top-bottom>.10){add("box",stone,x,bottom+.12,z,thick*1.45,.24,thick*1.45);add("box",wood,x,(bottom+top)/2,z,thick,top-bottom,thick);}};
 for(const s of layout.supports){post(s.x,s.z,s.top,.28);}
 const p=layout.porch;if(!p)return;
 const depth=p.landingEnd-p.front,mid=(p.front+p.landingEnd)/2;
 add("box",wood,p.x,p.base-.10,mid,p.half*2+.10,.19,depth+.08);
 const boards=Math.ceil(depth/.16);for(let i=0;i<boards;i++)add("box",plank,p.x,p.base-.025,p.front+(i+.5)*depth/boards,p.half*2,.05,depth/boards-.012);
 for(const side of [-1,1]){
  const x=p.x+side*(p.half-.055);
  for(const z of [p.front+.12,p.landingEnd-.07]){post(x,z,p.base,.15);add("box",wood,x,p.base+.32,z,.10,.68,.10);}
  add("box",wood,x,p.base+.60,mid,.105,.10,depth);
 }
 if(!p.stairs)return;
 const run=p.end-p.landingEnd,step=run/p.steps;
 for(let i=0;i<p.steps;i++){
  const a=p.landingEnd+i*step,b=a+step,z=(a+b)/2,top=mix(p.base,p.endHeight,(i+1)/p.steps);
  const riser=(p.base-p.endHeight)/p.steps,thickness=Math.max(.13,riser+.035);
  add("box",plank,p.x,top-thickness/2,z,p.half*2,thickness,step+.025);
  for(const side of [-1,1]){const x=p.x+side*(p.half-.09);post(x,z,top-.09,.12);}
 }
 for(const side of [-1,1]){
  const x=p.x+side*(p.half-.055),rise=p.base-p.endHeight,len=Math.hypot(run,rise);
  add("box",wood,x,(p.base+p.endHeight)/2+.60,(p.landingEnd+p.end)/2,.085,.085,len,0,0,Math.atan2(rise,run));
  add("box",wood,x,p.endHeight+.31,p.end-.05,.10,.62,.10);
 }
}
