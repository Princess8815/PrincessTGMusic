import {railPorts,railEdge} from "./railway.js";
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function drawRail(add,a,ground,sign){
 const x=a.x+.5,z=a.y+.5,h=a.height,ports=railPorts(a);
 const beam=(col,x1,y1,z1,x2,y2,z2,width,depth)=>{const dx=x2-x1,dy=y2-y1,dz=z2-z1,len=Math.hypot(dx,dy,dz);add("box",col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,width,depth,len,Math.atan2(dx,dz),0,-Math.atan2(dy,Math.hypot(dx,dz)));};
 for(const d of ports){const [dx,dz]=dirs[d],end=railEdge(a,d);
  for(const side of [-1,1])beam(0xaebac5,x-dz*side*.19,h+.09,z+dx*side*.19,x+dx*.5-dz*side*.19,end+.09,z+dz*.5+dx*side*.19,.045,.055);
  for(const t of [.13,.38])add("box",0x614633,x+dx*t,h+(end-h)*t*2+.025,z+dz*t,.56,.065,.09,d*Math.PI/2);
  if(h-ground(x,z)>.35||a.id==="rail-bridge"){beam(0x616b78,x,h-.07,z,x+dx*.5,end-.07,z+dz*.5,.72,.13);}
 }
 const base=ground(x,z);if(h-base>.35){for(const side of [-1,1])add("box",0x626b71,x+side*.24,(h+base)/2,z,.13,h-base,.13);}
 if(a.id==="rail-tunnel"||base>h+.55){for(const side of [-1,1])add("box",0x6d7076,x+side*.43,h+.65,z,.12,1.3,1);add("box",0x6d7076,x,h+1.31,z,.98,.15,1);}
 if(a.id==="rail-station"){
  const r=a.rotation*Math.PI/2,dx=Math.cos(r)*.66,dz=Math.sin(r)*.66;
  add("box",0xa3a099,x+dx,h-.02,z+dz,.62,.12,1.05,r);
  for(const t of [-.4,.4])add("box",0x46505a,x+dx-Math.sin(r)*t,h+.62,z+dz+Math.cos(r)*t,.07,1.2,.07);
  add("box",0x356071,x+dx,h+1.25,z+dz,.78,.12,1.12,r);
  sign(a.stationName,x+dx,h+1.46,z+dz,1.1,.2,true);
 }
}
export function drawTrainInterior(add,w,sign){
 const zc=w.height/2;
 for(let z=1;z<w.height-1;z++){
  for(const x of [1, w.width-1]){
   add("box",0x30465b,x,.35,z+.5,.12,.70,1);
   add("box",0xd4c3a0,x,2.30,z+.5,.12,.65,1);
   add("box",0x414e59,x,1.36,z+.05,.13,1.32,.10);
  }
  if(z%3===1&&z<w.height-2)for(const x of [1.65,w.width-1.65]){
   add("box",0x25546b,x,.31,z+.5,.8,.42,.65);
   add("box",0x3c7b8f,x,.78,z+.78,.8,.75,.15);
  }
 }
 for(const z of [1,w.height-1])add("box",0x465360,w.width/2,1.25,z,w.width-2,2.5,.12);
 add("box",0xd4c3a0,w.width/2,2.65,zc,w.width-2,.10,w.height-2);
 sign("PASSENGER EXPRESS",w.width/2,1.8,1.09,2,.23,false);
}
