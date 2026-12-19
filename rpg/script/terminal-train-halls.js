import {PLATFORM_GATE,platformBarrierRuns} from "./terminal-platform-gates.js?v=fleet-1-full-size-1-extra-trains-1-all-coach-doors-1";
import {TRAIN_HALLS,TERMINAL_LOWER as B,TERMINAL_STAIRS,TERMINAL_RAIL_PORTAL_HALF_WIDTH as railGap,centralRampDrop} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-guards-1";

import {trackRibbonSections} from "./railway-models.js?v=graded-ribbon-1-station-sweep-1";

const steel=0x344d53,roof=0x39515e,brick=0xab8067,stone=0xdac4a1,paving=0xb5aea2,glass=0x93bac8;
const lamp=0xffe9bd,dark=0x23383e,gold=0xd5a652;
const mid=(a,b)=>(a+b)/2;
const name=["Starlight Express","North Hall","Cedar Hall","West Hall"];

export function drawCentralTrainHalls(add,terminal,ground,sign,frame,screen,ribbon){
 const y=terminal.height??ground(terminal.x,terminal.z),railDrop=terminal.railDrop??0,pos=frame.toWorld;
 const box=(c,u,h,v,w,t,d,rx=0,rz=0,shape="box")=>{
  if(w<=0||t<=0||d<=0)return;
  const [x,z]=pos(u,v);
  add(shape,c,x,y+h,z,w,t,d,0,rz,rx,-frame.r*Math.PI/2);
 };
 const plate=(text,u,h,v,width=.027+text.length*.09,rotate=false,reverse=false,height=.30)=>{
  const f=rotate?{r:frame.r-1,toWorld:(a,b)=>pos(u+b,v-a)}:{r:frame.r,toWorld:(a,b)=>pos(u+a,v+b)};
  sign(text,0,y+h,0,width,height,false,f,reverse);
 };
 const slab=(u0,u1,v0,v1,y,t,c=paving)=>box(c,mid(u0,u1),y,mid(v0,v1),u1-u0,t,v1-v0);
 for(const h of TRAIN_HALLS){
  const {track:q,u0,u1,v0,v1,ramp,color,id}=h,v=mid(v0,v1),m=mid(u0,u1),d=v1-v0,w=u1-u0;
  // Two roof pitches and a raised ventilated clerestory. End portals
  // frame the tracks, rather than running a train through a station wall.
  for(const side of [-1,1]){
   const u=m+side*w*.244;
   box(roof,u,5.25,v,w*.54,.18,d+.55,0,-side*.28);
   box(0x93a39d,u,5.13,v,w*.54,.052,d+.13,0,-side*.28,"ceiling-box");
   box(steel,m+side*.60,5.82,v,.13,.30,d+.50);
   box(glass,m+side*.34,5.99,v,.78,.11,d+.48,0,-side*.21,"station-glass");
   box(stone,m+side*w*.499,4.65,v,.25,.20,d+.44);
  }
  box(steel,m,6.10,v,.15,.16,d+.60);
  for(let at=v0+.15;at<=v1+.1;at+=3.25){
   for(const side of [-1,1]){
    box(steel,side<0?u0+.20:u1-.20,2.35,at,.18,4.70,.24);
    box(steel,m+side*w*.225,5.03,at,w*.53,.106,.14,0,-side*.28);
   }
   box(steel,m,4.62,at,w-.14,.09,.12);
   box(0x7c9290,q+1.29,4.48,at,.72,.065,.27);
   box(lamp,q+1.29,4.43,at,.67,.055,.20,0,0,"glow-box");
  }
  for(const end of [v0,v1]){
   const lower=end===v1;
   for(const [lo,hi] of [[u0,q-railGap],[q+railGap,lower?ramp-B.width/2:u1],...(lower?[[ramp+B.width/2,u1]]:[])]){
    slab(lo,hi,end-.13,end+.13,2.33,4.66,brick);
   }
   slab(u0,u1,end-.14,end+.14,4.45,.60,brick);
   for(const side of [-1,1])box(stone,q+side*(railGap+.11),2.17,end,.15,4.34,.32);
   box(stone,q,4.17,end,(railGap+.07)*2,.17,.32);
   box(color,q,4.50,end+.17,1.83,.32,.14);
   plate("TRACK "+id,q,4.50,end+.257,1.66);
  }
  for(const u of [u0,u1]){
   const spans=id===1&&u===u1?[[v0,-7.75],[18,v1]]:[[v0,v1]];
   for(const [first,last] of spans)for(let at=first;at<last-.02;){
    const end=Math.min(last,at+3),l=end-at+.012,c=mid(at,end);
    box(brick,u,.85,c,.25,1.70,l);
    box(stone,u,1.68,c,.35,.15,l);
    if(l> .20)box(glass,u,2.76,c,.105,2.03,l-.11,0,0,"station-glass");
    box(steel,u,2.76,c,.15,.09,l);
    box(steel,u,2.76,c,.18,2.06,.11);
    box(brick,u,4.28,c,.25,1.0,l);at=end;
   }
  }
  if(id===1){
   // Close the change in wall thickness without laying one doorway over another.
   for(const end of [-7.75,18])box(brick,mid(2.82,u1),2.13,end,u1-2.82+.12,4.26,.23);
   box(brick,mid(2.82,u1),4.42,mid(-7.75,18),u1-2.82+.22,.34,25.75);
  }
  const edge=q+(id===1?.82:.65);
  // Ballasted track well and maintenance ledge instead of a lawn indoors.
  slab(u0+.12,q-.54,v0,v1,-.13,.19,0x77756c);
  slab(q-.55,q+.63,v0,v1,-.17-railDrop,.15,0x5d6460);
  slab(u0+.30,u0+.74,v0+.19,v1-.19,-.027,.065,0xaaa894);
  for(let p=v0+.45;p<v1-.4;p+=2.6)box(steel,u0+.47,.013,p,.29,.022,.20);
  // Full platform outside the stairwell; a continuous track-side shoulder
  // remains alongside the open stairs. No walkway ever touches a rail.
  slab(edge,u1,v0,B.start,-.09,.22);
  slab(edge,ramp-B.width/2,B.start,v1,-.09,.22);
  slab(ramp+B.width/2,u1,B.start,v1,-.09,.22);
  slab(q+1.28,q+1.42,v0+.25,B.start-.10,.028,.026,gold);
  // Low, visibly solid platform fencing and a sliding opening on Track 1.
  const fence=q+PLATFORM_GATE.edge;
  for(const [a,b] of platformBarrierRuns(h)){
   box(steel,fence,1.02,mid(a,b),.10,.095,b-a);
   box(steel,fence,.22,mid(a,b),.070,.106,b-a);
   const posts=Math.ceil((b-a)/.47);
   for(let j=0;j<=posts;j++)box(steel,fence,.61,a+j*(b-a)/posts,.095,1.20,.052,0,0,"rail-detail-box");
  }
  if(id===1)for(const vGate of [-PLATFORM_GATE.halfOpening,PLATFORM_GATE.halfOpening]){
   box(0x516763,fence,.68,vGate,.19,1.32,.17);
   box(gold,fence+.055,1.29,vGate,.195,.105,.18);
  }
  for(let p=v0+.35;p<B.start-.18;p+=.32)box(0xedd094,q+.93,.040,p,.105,.022,.081);
  if(id!==1)for(const at of [v0-1.02,v1+1.05]){
   box(steel,q,.26,at,.73,.54,.22);
   box(gold,q,.54,at,.82,.14,.27);
  }
  if(id!==1){
   slab(q-.55,q+.55,v0-1,v1+1,-.09-railDrop,.18,0x64605b);
   if(ribbon){
    const ends=[v0-1,v1+1].map(v=>{const [x,z]=pos(q,v);return {x,y:y-railDrop,z};});
    const [a,b]=trackRibbonSections(ends,()=>y-.13);
    for(let j=0;j<3;j++)for(let k=0;k<2;k++)ribbon([0x667478,0xa6b0b2,0x68767a][j],a.rails[k][j],a.rails[k][j+1],b.rails[k][j+1],b.rails[k][j]);
   }else for(const side of [-1,1])box(0xa7afaf,q+side*.19,.09-railDrop,v,.047,.055,d+2);
   for(let p=v0-.8;p<v1+1;p+=.48)box(0x67594b,q,.020-railDrop,p,.655,.072,.111,0,0,"rail-detail-box");
  }
  for(const at of id===1?[10.3]:[v0+3.85,12.5,16.95]){
   const face=id===1?2.82:u1;
   box(steel,face-.11,2.29,at,.13,.44,2.23);
   box(color,face-.18,2.25,at,.15,.39,2.16);
   plate("PLATFORM "+id,face-.270,2.25,at,2.02,true,true);
   if(id>1){
    box(stone,u1-.38,.53,at,.67,.13,1.85);
    box(steel,u1-.19,.77,at,.12,.46,1.85);
    for(const dv of [-.65,.65])box(steel,u1-.38,.24,at+dv,.12,.48,.10);
   }
  }
  // Digital screens are mounted against the shed walls, never across the stairs.
  const x=id===1?2.82:u1,vBoard=id===1?2.5:10.0;
  box(dark,x-.115,2.20,vBoard,.17,1.12,2.65);
  const signFrame={r:frame.r-1,toWorld:(a,b)=>pos(x-.225+b,vBoard-a)};
  screen?.(id,0,y+2.2,0,2.56,1.04,signFrame,true);

 }
 // Four ascending branches and a fifth ramp back to the main ticket hall.
 // The walking slope is continuous; expansion joints give it scale.
 for(const [i,u] of TERMINAL_STAIRS.entries()){
  const run=B.v0-B.start,angle=Math.atan2(B.depth,run),length=Math.hypot(run,B.depth);
  const a=u-B.width/2,b=u+B.width/2;
  box(stone,u,.02-B.depth/2-.11,mid(B.start,B.v0),B.width,.21,length,angle);
  // The enclosed stair flight drops into the common underground ceiling.
  // Wide, shallow treads follow the same slope used by movement/collision.
  const count=30,step=run/count;
  for(let j=0;j<count;j++){
   const at=B.start+(j+.5)*step,h=.02-centralRampDrop(at);
   box(j%5===0?0xbeaf97:0xa99c88,u,h-.092,at,B.width,.184,step+.020);
   box(0x6c736c,u,h+.003,at+step*.43,B.width-.10,.012,.038);

  }
  box(0x7d8c88,u,2.92-B.depth/2,mid(B.start,B.v0),B.width+.20,.20,length,angle);
  for(const edge of [a,b]){
   box(brick,edge,-B.depth/2+.76,mid(B.start,B.v0),.39,1.56+B.depth,run);
   box(steel,edge,.92,mid(B.start,B.v0),.21,.095,run);
   box(0x546867,edge+(edge===a?.206:-.206),.69-B.depth/2,mid(B.start,B.v0),.105,.087,length,angle);
   box(brick,edge,2.47-B.depth/2,mid(B.start,B.v0),.18,1.13,length,angle);
   for(let p=B.start+.22;p<B.v0;p+=1.05){
    const hh=.02-centralRampDrop(p);
    box(0x7c6b52,edge+(edge===a?.13:-.13),hh+.70,p,.22,.08,.11);
    if(p>B.start+2)box(lamp,edge+(edge===a?.12:-.12),hh+1.57,p,.21,.07,.48,0,0,"glow-box");
   }
  }
  box(dark,u,.038,18.81,B.width,.026,.23);
  box(gold,u,.055,18.87,B.width,.016,.12);
  for(const edge of [a-.08,b+.08])box(steel,edge,1.48,18.86,.18,2.96,.22);
  box(steel,u,3.10,18.86,B.width+.48,.26,.29);
  box(dark,u,2.91,18.74,B.width+.32,.43,.16);
  plate(i===0?"PLATFORMS 1–4  ↓":"LOWER CONCOURSE  ↓",u,2.91,18.64,B.width+.15, false,true,.30);
  box(dark,u,-B.depth+2.47,28.00,B.width+.31,.36,.16);
  plate(i===0?"MAIN STATION  ↑":name[i-1].toUpperCase()+"  ↑",u,-B.depth+2.47,28.12,B.width+.24);
 }
 const {u0,u1,v0,v1,depth}=B,fl=.02-depth,span=u1-u0;
 slab(u0,u1,v0,v1,fl-.08,.16,0xb8ad98);
 slab(u0-.16,u1+.16,v0,v1+.12,fl+2.98,.22,0x627575);
 slab(u0-.12,u1+.12,v1-.03,v1+.17,fl+1.44,2.88,0xbbc8c5);
 slab(u0+.12,u1-.12,v1-.145,v1-.13,fl+.54,.61,0x617b79);
 slab(u0,u0+.20,v0,v1,fl+1.44,2.88,0x9aaaab);
 slab(u1-.20,u1,v0,v1,fl+1.44,2.88,0x9aaaab);
 let x=u0;
 for(const u of TERMINAL_STAIRS.toReversed()){
  slab(x,u-B.width/2,v0-.13,v0+.10,fl+1.44,2.88,0xbbc8c5);
  x=u+B.width/2;
 }
 slab(x,u1,v0-.13,v0+.10,fl+1.44,2.88,0xbbc8c5);
 for(let j=0;j<Math.ceil(span/2.15);j++){
  const u=u0+.8+j*2.15;if(u>u1-.35)break;
  box(0x5b7371,u,fl+.56,v1-.12,1.92,.16,.051);
  box(0x7b8d87,u,fl+2.78,mid(v0,v1),.078,.21,v1-v0);
  box(lamp,u-.33,fl+2.80,mid(v0,v1),.48,.085,1.10,0,0,"glow-box");
  box(0xad9d84,u,fl+.006,mid(v0,v1),.026,.014,v1-v0-.14);
 }
 for(const [i,u] of TERMINAL_STAIRS.entries()){
  box(i?TRAIN_HALLS[i-1].color:dark,u,fl+1.97,v1-.14,2.06,.57,.12);
  plate(i?"PLATFORM "+i:"TICKETS  ·  EXIT",u,fl+1.97,v1-.228,1.87,false,true,.36);
 }
}
