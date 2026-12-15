import {railPorts,railEdge} from "./railway.js";
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function drawRail(add,a,ground,sign){
 if(a.turnoutPieces){
  for(const alignment of a.turnoutPieces)drawRail(add,{...a,alignment,turnoutPieces:null},ground,sign);
  if(!a.alignment)return;
 }
 const x=a.x+.5,z=a.y+.5,h=a.height,ports=railPorts(a);
 const beam=(col,x1,y1,z1,x2,y2,z2,width,depth)=>{const dx=x2-x1,dy=y2-y1,dz=z2-z1,len=Math.hypot(dx,dy,dz);add("box",col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,width,depth,len,Math.atan2(dx,dz),0,-Math.atan2(dy,Math.hypot(dx,dz)));};
 if(a.alignment){
  const normal=i=>{const p=a.alignment[Math.max(0,i-1)],q=a.alignment[Math.min(a.alignment.length-1,i+1)],dx=q.x-p.x,dz=q.z-p.z,k=Math.hypot(dx,dz)||1;return [-dz/k,dx/k];};
  for(let i=1;i<a.alignment.length;i++){
   const p=a.alignment[i-1],q=a.alignment[i];if(Math.hypot(q.x-p.x,q.z-p.z)<.001)continue;
   const [nx,nz]=normal(i-1),[mx,mz]=normal(i);
   for(const offset of [-.19,.19])beam(0xaebac5,p.x+nx*offset,p.y+.09,p.z+nz*offset,q.x+mx*offset,q.y+.09,q.z+mz*offset,.046,.055);
   beam(0x706b64,p.x,p.y-.015,p.z,q.x,q.y-.015,q.z,.91,.11);
   if(i===1||i===3)add("box",0x614633,q.x,q.y+.025,q.z,.63,.07,.115,Math.atan2(q.x-p.x,q.z-p.z));
  }
  const p=a.alignment[2],base=ground(p.x,p.z);
  if(p.y-base>.25)add("box",0x68645e,p.x,(p.y+base)/2-.04,p.z,.68,p.y-base,.74,Math.atan2(a.alignment[3].x-a.alignment[1].x,a.alignment[3].z-a.alignment[1].z));
  return;
 }
 for(const d of ports){const [dx,dz]=dirs[d],end=railEdge(a,d);
  for(const side of [-1,1])beam(0xaebac5,x-dz*side*.19,h+.09,z+dx*side*.19,x+dx*.5-dz*side*.19,end+.09,z+dz*.5+dx*side*.19,.045,.055);
  for(const t of [.13,.38])add("box",0x614633,x+dx*t,h+(end-h)*t*2+.025,z+dz*t,.56,.065,.09,d*Math.PI/2);
  if(h-ground(x,z)>.35||a.id==="rail-bridge"){beam(0x616b78,x,h-.07,z,x+dx*.5,end-.07,z+dz*.5,.72,.13);}
 }
 const base=ground(x,z);if(h-base>.35){for(const side of [-1,1])add("box",0x626b71,x+side*.24,(h+base)/2,z,.13,h-base,.13);}
 if(a.id==="rail-tunnel"||base>h+.55){for(const side of [-1,1])add("box",0x6d7076,x+side*.43,h+.65,z,.12,1.3,1);add("box",0x6d7076,x,h+1.31,z,.98,.15,1);}
 if(a.id==="rail-station"){
  const r=a.rotation*Math.PI/2,n=a.stationSize??2,L=4+n*3,W=3+n;
  const b=(col,u,v,y,ww,hh,dd)=>add("box",col,x+Math.cos(r)*u-Math.sin(r)*v,h+y,z+Math.sin(r)*u+Math.cos(r)*v,ww,hh,dd,-r);
  b(0xb4b1a5,1.45,0,-.03,2.1,.18,L);
  for(const d of ports){const [dx,dz]=dirs[d];for(let k=0;k<3;k++){const t=.8+k*.55;add("box",0x50f1b0,x+dx*t,h+.16,z+dz*t,.07,.025,.42,d*Math.PI/2+Math.PI/4);add("box",0x50f1b0,x+dx*t,h+.16,z+dz*t,.07,.025,.42,d*Math.PI/2-Math.PI/4);}sign(d===ports[0]?"EXIT A":"EXIT B",x+dx*2,h+1.5,z+dz*2,.8,.18,true);}
  b(0xf1d369,.48,0,.08,.07,.025,L);
  b(0xddd0b8,2.5+W/2,0,-.03,W,.18,L);
  b(0xb9a586,2.5+W/2,0,2.9,W+.25,.22,L+.25);
  b(0x426577,2.5+W/2,0,3.09,W+.5,.18,L+.5);
  b(0xb9a586,2.5+W-.12,0,1.45,.24,2.9,L);
  for(let v=-L/2+.5;v<L/2;v+=1.5){b(0x6c8290,2.5,v,1.45,.14,2.9,.14);b(0x8bb8cc,2.5,v+.5,1.85,.07,1.2,.8);}
  for(const v of [-L/2+.1,L/2-.1]){b(0xb9a586,2.5+W/2,v,1.5,W,3,.18);}
  b(0x365e70,1.45,0,1.95,2.2,.14,L);for(let v=-L/2+.5;v<L/2;v+=2){b(0x46505a,1.98,v,.96,.11,1.92,.11);b(0x8a6547,1.7,v,.36,.4,.17,1);}
  sign(a.stationName,x+Math.cos(r)*1.4,h+2.22,z+Math.sin(r)*1.4,Math.min(3,L*.6),.28,true);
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

export function drawStationInterior(add,w,sign){
 const W=w.width,H=w.height,n=w.stationSize;
 const b=(c,x,y,z,ww,hh,dd)=>add("box",c,x,y,z,ww,hh,dd);
 b(0xc7bca5,W/2,.015,H/2,W-2,.045,H-2);
 b(0x335567,W/2,2.7,H/2,W-2,.12,H-2);
 for(let z=2;z<H-2;z+=3){for(const x of [1.55,W-1.55]){b(0x866747,x,.36,z,.65,.16,1.8);b(0x426577,x,.7,z,.13,.65,1.8);}b(0xf7df9e,W/2,2.56,z,1.5,.09,.3);}
 for(let i=0;i<n;i++){const z=3+i*3;b(0x365567,3,.48,z,1.4,.96,1.4);b(0xe5cda2,3,.99,z,1.6,.1,1.6);b(0x26384b,3,1.13,z,.45,.25,.35);sign("TICKETS "+(i+1),3,1.85,z+.75,1.35,.2,false);}
 sign("DEPARTURES",W/2,2.1,1.12,Math.min(4,W-3),.4,false);
 sign("PLATFORMS",W/2,2.1,H-1.12,Math.min(4,W-3),.32,false);
 for(let x=5;x<W-2;x+=3)for(let z=4;z<H-3;z+=4){b(0x426577,x,.36,z,1.7,.16,.65);b(0x426577,x,.70,z-.27,1.7,.6,.13);}
}
