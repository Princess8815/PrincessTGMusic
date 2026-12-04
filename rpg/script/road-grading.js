const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export function createRoadGrader(tile,raw,authored=()=>0){
 const tiles=new Map(),nodes=new Map(),weights=new Map(),step=100;
 const memo=(map,key,fn)=>{if(map.has(key))return map.get(key);if(map.size>=90000)map.clear();const value=fn();map.set(key,value);return value;};
 const isRoad=(x,z)=>memo(tiles,x+","+z,()=>["P","B"].includes(tile(x,z)));
 const node=(x,z)=>memo(nodes,x+","+z,()=>clamp(raw(x*step,z*step),0,55));
 const target=(x,z)=>{const i=Math.floor(x/step),j=Math.floor(z/step),u=x/step-i,v=z/step-j;return mix(mix(node(i,j),node(i+1,j),u),mix(node(i,j+1),node(i+1,j+1),u),v);};
 const weight=(x,z)=>memo(weights,x+","+z,()=>{if(isRoad(x,z))return 1;let best=7;for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){const d=Math.hypot(dx,dz);if(d<best&&isRoad(x+dx,z+dz))best=d;}return 1-smooth((best-2)/5);});
 return {target,height(x,z,h){return mix(h,target(x,z),weight(x,z)*(1-clamp(authored(x,z))));}};
}