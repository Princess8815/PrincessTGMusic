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
