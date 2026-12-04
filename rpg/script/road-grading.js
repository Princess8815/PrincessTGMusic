// Grade continuous road corridors, independent of chunk loading and cliff classification.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const offsets=[];for(let z=-8;z<=8;z++)for(let x=-8;x<=8;x++){const d=Math.hypot(x,z);if(d<8)offsets.push({x,z,d});}offsets.sort((a,b)=>a.d-b.d);
export function createRoadGrader(tile,raw,authored=()=>0,shape=(x,z,h)=>h){
 const tiles=new Map(),nodes=new Map(),weights=new Map(),step=100;
 const memo=(map,key,fn)=>{if(map.has(key))return map.get(key);if(map.size>=90000)map.clear();const value=fn();map.set(key,value);return value;};
 const isRoad=(x,z)=>memo(tiles,x+","+z,()=>["P","B"].includes(tile(x,z)));
 const node=(x,z)=>memo(nodes,x+","+z,()=>clamp(raw(x*step,z*step),0,55));
 const target=(x,z)=>{const i=Math.floor(x/step),j=Math.floor(z/step),u=x/step-i,v=z/step-j;return shape(x,z,mix(mix(node(i,j),node(i+1,j),u),mix(node(i,j+1),node(i+1,j+1),u),v));};
 const weight=(x,z)=>memo(weights,x+","+z,()=>{for(const p of offsets)if(isRoad(x+p.x,z+p.z))return 1-smooth((p.d-2.5)/5.5);return 0;});
 return {target,weight,height(x,z,h){const q=weight(x,z)*(1-clamp(authored(x,z)));return q===1?target(x,z):mix(h,target(x,z),q);}};
}
export function estateRoadLimit(x,z,h,b){if(!b)return h;const dist=Math.max(b.x0-x,x-b.x1,b.z0-z,z-b.z1,0);return Math.min(h,4+1.22*dist);}

// The original road grader made thin high plateaus separated by deep dry
// troughs. Extend the common grade across the affected inhabited districts.
// Broad transitions retain natural relief outside these zones. Never alter
// the northern Grove mine basin or the authored reservoir itself.
const districtGrades=[
 {x0:43,x1:56,z0:-13,z1:9,margin:12},
 {x0:79,x1:96,z0:15,z1:32,margin:12},
 {x0:60,x1:72,z0:35,z1:45,margin:10},
 {x0:60,x1:72,z0:58,z1:64,margin:9}
];
function districtWeight(x,z,r){
 const d=Math.hypot(Math.max(r.x0-x,x-r.x1,0),Math.max(r.z0-z,z-r.z1,0));
 return 1-smooth(d/r.margin);
}
export function inhabitedGroundGrade(x,z,h,roadTarget,tile){
 // Keep the entire original mine slope intact.
 const mine=smooth((z-6)/8)+(1-smooth((x-64)/8));
 const reservoir=Math.max(smooth((x-64)/5),1-smooth((z-44)/5),smooth((z-55)/5));
 const weight=Math.max(...districtGrades.map(r=>districtWeight(x,z,r)))*clamp(mine)*clamp(reservoir);
 if(!weight||["W","B","^","H","F","|","#","J","b"].includes(tile))return h;
 // Raw elevations are converted to world units later. Keep a small amount
 // of rolling relief below the nearby road without leaving a deep trench.
 const floor=roadTarget(x,z)-.8;
 return mix(h,Math.max(h,floor),weight);
}
