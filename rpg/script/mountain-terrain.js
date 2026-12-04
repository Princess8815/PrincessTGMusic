// Authored summit trail and waterfalls use stable outdoor tile coordinates.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export const MOLE_SUMMIT={x:-17,y:53};
export const MOLE_TRAIL=[[-13,65,12],[-13,62,17],[-18,62,24],[-18,59,29],[-11,59,37],[-11,56,42],[-17,56,49],[-17,53,55]];
export const WATERFALLS=[{id:"west-cascade",x:-22,top:58,bottom:62,high:47,low:17},{id:"east-cascade",x:-5,top:49,bottom:53,high:38,low:12}];
export function trailProfile(x,z){
 let nearest=null;
 for(let i=1;i<MOLE_TRAIL.length;i++){const [ax,az,ah]=MOLE_TRAIL[i-1],[bx,bz,bh]=MOLE_TRAIL[i],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)),distance=Math.hypot(x-ax-t*dx,z-az-t*dz);if(!nearest||distance<nearest.distance)nearest={distance,height:mix(ah,bh,t)};}
 return nearest;
}
export function waterfallTile(x,z){
 for(const f of WATERFALLS){const dx=Math.abs(x-f.x);if(dx<=1&&(z===f.top-1||z===f.top||z===f.bottom||z===f.bottom+1))return {fall:f,kind:"pool"};if(dx===0&&z>f.top&&z<f.bottom)return {fall:f,kind:"cascade"};}return null;
}
export function waterfallProfile(x,z,base){
 let h=base;
 for(const f of WATERFALLS){const d=Math.max(Math.abs(x-f.x)-.5,0,f.top-1-z,z-(f.bottom+1));if(d>=3)continue;const t=smooth((z-f.top)/(f.bottom-f.top));h=mix(h,mix(f.high,f.low,t),1-smooth(d/3));}
 return h;
}
export function installSummitTerrain(w){
 w.combatTerrain??=new Map();const set=(x,z,t)=>w.combatTerrain.set(x+","+z,t);
 // One-tile switchbacks with neighboring cliff faces. Keep the existing cross-mountain road open.
 for(let z=53;z<=65;z++)for(let x=-20;x<=-9;x++){const p=trailProfile(x,z);if(p.distance<.51)set(x,z,"P");else if(p.distance<1.35&&z!==56)set(x,z,"^");}
 for(let z=52;z<=66;z++)for(let x=-23;x<=-3;x++){if(waterfallTile(x,z))set(x,z,"W");}
 for(const f of WATERFALLS)for(let z=f.top-1;z<=f.bottom+1;z++)for(let x=f.x-1;x<=f.x+1;x++)if(waterfallTile(x,z))set(x,z,"W");
 set(MOLE_SUMMIT.x,MOLE_SUMMIT.y,"P");set(MOLE_SUMMIT.x,MOLE_SUMMIT.y-1,"^");set(MOLE_SUMMIT.x,MOLE_SUMMIT.y+1,"P");
}
export function mountainHeight(x,z,base,tile){
 const p=trailProfile(x,z);let h=base;
 if(p.distance<4.0){const rise=tile==="^"?12:0;h=mix(base,p.height+rise,1-smooth(Math.max(0,p.distance-.5)/3.5));}
 else if(tile==="^")h+=10+5*(.5+.5*Math.sin(x*.71+z*.49))*Math.max(.35,Math.sin(x*.22-z*.19)**2);
 return waterfallProfile(x,z,h);
}
export function flatEstateHeight(x,z,h,bounds){
 if(!bounds)return h;const d=Math.max(bounds.x0-x,x-bounds.x1,bounds.z0-z,z-bounds.z1,0);return mix(4,h,smooth(d/9));
}
export function slimeJiggle(time,phase=0,moving=false,airborne=false){
 const wave=Math.sin(time*(moving?10:4.5)+phase),ripple=Math.sin(time*15+phase)*.035,a=airborne?.14:moving?.15:.065;
 const sy=1+a*wave+ripple+(airborne?.08:0),sx=1-(sy-1)*.48+Math.sin(time*7+phase)*.025;
 return {x:sx,y:sy,z:1-(sy-1)*.48-Math.sin(time*7+phase)*.025};
}
