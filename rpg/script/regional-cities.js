// Permanent outdoor settlements in global tile coordinates, outside the original
// Willowfin footprint. No portals, services, signs, or player-save changes.
export const REGIONAL_CITIES=[
 {id:"bramblegate",name:"Bramblegate",x:-108,y:-60,rx:15,ry:12,paving:"brick",layout:0},
 {id:"cloudwillow",name:"Cloudwillow",x:-252,y:-156,rx:14,ry:13,paving:"cobble",layout:1},
 {id:"larkspur",name:"Larkspur Heights",x:42,y:-228,rx:15,ry:12,paving:"gravel",layout:2},
 {id:"westbridge",name:"Westbridge",x:-252,y:34,rx:16,ry:13,paving:"cobble",layout:0},
 {id:"fernwharf",name:"Fernwharf",x:-132,y:272,rx:15,ry:12,paving:"wood",layout:1},
 {id:"sunmeadow",name:"Sunmeadow",x:264,y:-156,rx:15,ry:14,paving:"sand",layout:2,memberOnly:true},
 {id:"greenreach",name:"Greenreach",x:408,y:-108,rx:16,ry:14,paving:"brick",layout:0,memberOnly:true},
 {id:"copperleaf",name:"Copperleaf",x:528,y:-12,rx:15,ry:13,paving:"gravel",layout:1,memberOnly:true}
];
const cities=new Map(REGIONAL_CITIES.map(c=>[c.id,[c.x,c.y]]));
cities.set("silverfin",[42,-46]);
const route=(from,to,via,memberOnly=false)=>({from,to,memberOnly,waypoints:[cities.get(from),...via,cities.get(to)]});
// Rural roads connect actual city plazas across the free atlas, keeping the
// Boardwalk/Air Altar approach and Willowfin farm out of the construction area.
export const REGIONAL_ROUTES=[
 route("silverfin","bramblegate",[[42,-54],[25,-67],[-27,-72],[-81,-60],[-92,-60]]),
 route("silverfin","larkspur",[[42,-71],[31,-99],[46,-139],[36,-185]]),
 route("bramblegate","cloudwillow",[[-108,-76],[-142,-91],[-171,-100],[-216,-156],[-236,-156]]),
 route("cloudwillow","westbridge",[[-252,-139],[-259,-125],[-257,-91],[-268,-46],[-257,-7]]),
 route("westbridge","fernwharf",[[-252,49],[-217,56],[-173,46],[-130,44],[-113,62],[-123,110],[-153,155],[-120,175],[-105,217],[-132,247]]),
 route("silverfin","sunmeadow",[[42,-59],[54,-72],[78,-84],[128,-93],[175,-116],[220,-152],[245,-156]],true),
 route("sunmeadow","greenreach",[[283,-156],[318,-153],[360,-119],[388,-108]],true),
 route("greenreach","copperleaf",[[429,-108],[457,-96],[492,-59],[524,-52],[528,-29]],true)
];
const key=(x,z)=>x+","+z;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const outerPlots=[[-13,-8,3,3,"farmhouse"],[10,-7,3,3,"farmhouse"],[-13,5,3,3,"farmhouse"],[10,5,3,3,"farmhouse"]];
const plots=[
 [[-9,-8,5,4,"townhall"],[4,-8,5,4,"farmhouse"],[-9,4,4,4,"farmhouse"],[5,4,4,3,"farmhouse"],[5,-4,4,2,"farmhouse"]],
 [[-8,-9,4,4,"farmhouse"],[4,-9,5,4,"townhall"],[-7,4,4,4,"farmhouse"],[4,3,4,5,"farmhouse"],[-7,-6,3,3,"farmhouse"]],
 [[-8,-7,5,4,"farmhouse"],[4,-7,4,4,"farmhouse"],[-9,4,5,4,"townhall"],[5,4,4,4,"farmhouse"],[-12,3,3,3,"farmhouse"]]
];
export function regionalRouteCenters(r){
 const points=[];
 for(let i=1;i<r.waypoints.length;i++){
  const [x,z]=r.waypoints[i-1],[a,b]=r.waypoints[i],n=Math.max(Math.abs(a-x),Math.abs(b-z));
  for(let j=0;j<n;j++)points.push([Math.round(lerp(x,a,j/n)),Math.round(lerp(z,b,j/n))]);
 }
 return [...points,r.waypoints.at(-1)];
}
export function regionalCityPath(w,x,z){
 return w.regionalRoadStyles?.get(key(x,z))??null;
}
export function regionalCityGrade(w,x,z,raw){
 const g=w.regionalRoadGrades?.get(key(x,z));
 return g?lerp(raw,g.h,g.weight):raw;
}
export function addRegionalCities(w,nativeHeight,nativeTile){
 const styles=new Map(),grades=new Map(),terrain=w.combatTerrain??=new Map(),laid=new Set();
 const stamp=(x,z,tile,style)=>{
  const k=key(x,z);
  if((terrain.has(k)&&!laid.has(k))||w.farmTerrain?.has(k))return;
  terrain.set(k,tile);laid.add(k);
  if(style)styles.set(k,style);else styles.delete(k);
 };
 const shoulder=(x,z,h,dist,full,fade)=>{
  const weight=1-smooth(clamp((dist-full)/fade,0,1));
  if(!weight)return;
  const k=key(x,z),before=grades.get(k);
  if(!before||dist<before.dist)grades.set(k,{dist,weight,h});
 };
 const cityPads=new Map(REGIONAL_CITIES.map(c=>[c.id,nativeHeight(c.x,c.y)]));
 for(const route of REGIONAL_ROUTES){
  const path=regionalRouteCenters(route);
  const raw=path.map(([x,z])=>nativeHeight(x,z));
  const grade=path.map(([x,z],i)=>{
   const start=Math.max(0,i-7),end=Math.min(raw.length-1,i+7);
   let h=0,sum=0;
   for(let j=start;j<=end;j++){const q=8-Math.abs(i-j);h+=raw[j]*q;sum+=q;}
   return h/sum;
  });
  for(const [id,s] of [[route.from,0],[route.to,path.length-1]]){
   if(!cityPads.has(id))continue;
   const h=cityPads.get(id);
   for(let j=0;j<Math.min(25,path.length);j++){
    const i=s===0?j:path.length-1-j;
    grade[i]=lerp(h,grade[i],smooth(clamp((j-9)/16,0,1)));
   }
  }
  for(let i=1;i<path.length;i++)grade[i]=clamp(grade[i],grade[i-1]-.56,grade[i-1]+.56);
  for(let i=path.length-2;i>=0;i--)grade[i]=clamp(grade[i],grade[i+1]-.56,grade[i+1]+.56);
  for(const [[x,z],i] of path.map((p,i)=>[p,i])){
   // Silverfin has its own authored terrain and Boardwalk at the west edge.
   // Leave the city itself intact and meet it at the open north boundary.
   if(Math.abs(x-42)<=11&&Math.abs(z+36)<=10)continue;
   for(let dz=-7;dz<=7;dz++)for(let dx=-7;dx<=7;dx++){
    const d=Math.hypot(dx,dz),tx=x+dx,tz=z+dz;
    if(d<=7&&!(Math.abs(tx-42)<=11&&Math.abs(tz+36)<=10))shoulder(tx,tz,grade[i],d,1.6,5.5);
    if(d<=1.45){
     const tile=nativeTile(tx,tz)==="W"?"B":"P";
     stamp(tx,tz,tile,{id:tile==="B"?"wood":"dirt",rotation:0});
    }
   }
  }
 }
 for(const c of REGIONAL_CITIES){
  const {id,name,x,y,rx,ry,paving,layout}=c;
  for(let dz=-ry-6;dz<=ry+6;dz++)for(let dx=-rx-6;dx<=rx+6;dx++){
   const d=Math.hypot(Math.max(0,Math.abs(dx)-rx),Math.max(0,Math.abs(dz)-ry));
   if(d>=6)continue;
   const k=key(x+dx,y+dz),weight=1-smooth(d/6),old=grades.get(k);
   if(!old||old.weight<=weight)grades.set(k,{dist:d,weight,h:cityPads.get(id)});
   if(d>0)continue;
   const square=(Math.abs(dx)<=3&&Math.abs(dz)<=3);
   const street=Math.abs(dx)<=1||Math.abs(dz)<=1||Math.abs(dz-6)<=1&&Math.abs(dx)<=8;
   const courtyard=(layout===1&&dx<=-4&&dz>=3)||(layout===2&&dx>=4&&dz>=3);
   const roadside=styles.has(k);
   if(street||square||courtyard||roadside)stamp(x+dx,y+dz,"P",{id:square||street?paving:courtyard?"gravel":"dirt",rotation:0});
   else stamp(x+dx,y+dz,"G");
  }
  for(const [i,[dx,dz,width,height,type]] of [...plots[layout],...outerPlots].entries()){
   const bx=x+dx,bz=y+dz;
   w.buildings.push({id:id+"-facade-"+i,type,x:bx,y:bz,width,height});
   for(let z=bz;z<bz+height;z++)for(let xx=bx;xx<bx+width;xx++)stamp(xx,z,"F");
  }
  w.regions.unshift({id,name,memberOnly:c.memberOnly===true,startX:x-rx,endX:x+rx+1,startY:y-ry,endY:y+ry+1});
 }
 w.regionalCities=REGIONAL_CITIES;w.regionalRoadStyles=styles;w.regionalRoadGrades=grades;
}
