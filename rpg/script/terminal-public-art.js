import {CENTRAL_HALL as H,CENTRAL_BRIDGE as B,CENTRAL_RAMPS as RAMPS,CENTRAL_TRACKS as TRACKS,centralRampLift} from "./terminal-public-layout.js";
const brick=0x9b6752, trim=0xd1bf9e, plinth=0x79766e, beam=0x304657, roof=0x29485a, glass=0x88b3c5, light=0xffe4b0;
export function drawCentralConcourse(add,terminal,ground,sign,frame){
 const y=terminal.height??ground(terminal.x,terminal.z),pos=frame.toWorld;
 const box=(c,u,h,v,w,t,d,rz=0,rx=0,kind="box")=>{const [x,z]=pos(u,v);add(kind,c,x,y+h,z,w,t,d,-frame.r*Math.PI/2,rz,rx);};
 const label=(text,u,h,v,w,t,across=false)=>sign(text,0,y+h,0,w,t,false,across?{r:frame.r-1,toWorld:(a,b)=>pos(u+b,v-a)}:{r:frame.r,toWorld:(a,b)=>pos(u+a,v+b)},!across);
 const mid=(H.west+H.east)/2,len=H.half*2;
 box(trim,mid,-.055,0,H.east-H.west+.3,.16,len+.27);
 box(plinth,mid,-.29,0,H.east-H.west+.16,.41,len+.17);
 box(trim,H.east+.46,-.055,0,1,.14,3.45);
 for(const u of [H.west,H.east]){
  box(brick,u,3.28,0,.25,.66,len);
  if(u===H.west){
   const edge=H.platformDoor+.96,midway=(edge+H.half)/2,size=H.half-edge;
   box(plinth,u,.40,midway,.31,.80,size);
   box(brick,u,1.06,midway,.26,.60,size);
   box(glass,u,2.06,midway,.15,1.39,size);
   box(trim,u,1.41,midway,.36,.12,size);
   box(trim,u,2.76,midway,.36,.14,size);
   for(let v=edge;v<H.half+.1;v+=1.27)box(beam,u,2.08,v,.23,1.61,.115);
   box(trim,u,2.50,H.platformDoor,.37,.25,1.94);
   for(const d of [-1,1])box(trim,u,1.22,H.platformDoor+d*.97,.33,2.42,.18);
   continue;
  }
  for(const side of [-1,1]){
   const v=side*4.43;
   box(plinth,u,.35,v,.31,.70,6.35);
   box(brick,u,1.03,v,.26,.66,6.35);
   box(glass,u,2.05,v,.15,1.42,6.18);
   for(let j=0;j<=5;j++)box(beam,u,2.06,side*(1.29+j*1.24),.25,1.58,.095);
   box(beam,u,2.67,v,.28,.088,6.26);
   box(trim,u,1.39,v,.36,.12,6.37);
   box(trim,u,2.77,v,.37,.14,6.37);
  }
  box(trim,u,2.52,0,.36,.26,2.68);
  for(const v of [-1.22,1.22]){
   box(trim,u,1.27,v,.36,2.55,.25);
   box(beam,u+(u<H.east?.32:-.32),1.03,v*.86,.64,2.04,.11);
   box(glass,u+(u<H.east?.32:-.32),1.46,v*.86,.46,.77,.12);
  }
 }
 for(const v of [-H.half,H.half]){
  box(brick,mid,1.78,v,H.east-H.west+.2,3.56,.26);
  box(trim,mid,.33,v,H.east-H.west+.28,.66,.27);
  box(plinth,mid,3.34,v,H.east-H.west+.2,.15,.30);
  for(const u of [H.west+.42,H.east-.42])box(trim,u,1.76,v,.18,3.53,.34);
  for(let j=0;j<5;j++)box(brick,mid,3.59+j*.20,v,5.68-j*1,.24,.28);
 }
 for(const d of [-1,1]){
  box(roof,mid+d*1.49,4.09,0,3.52,.23,len+.94,-d*.33);
  box(beam,mid+d*3.19,3.53,0,.20,.31,len+1.03);
  for(const v of [-5.4,-2.7,0,2.7,5.4])box(beam,H.west+(H.east-H.west)/2,3.43,v,5.47,.16,.17);
 }
 box(0x718998,mid,4.63,0,.29,.14,len+.95);
 for(const v of [-5.6,-2.8,0,2.8,5.6])box(light,mid,3.16,v,1.10,.085,.17,0,0,"glow-box");
 label("WILLOWFIN CENTRAL",H.east+.24,3.22,0,3.94,.37,true);
 label("PLATFORMS 1–4  ·  VIA FOOTBRIDGE",H.west+.24,2.83,-5.24,3.77,.30,true);
 // Two full restroom rooms, each entered off the concourse, not trackside.
 for(const u of [5.08,7.33]){
  for(const side of [-1,1])box(0xb6cbc9,u+side*.78,1.34,5.1,.34,2.65,.12);
  box(0xb6cbc9,u,2.47,5.1,1.60,.40,.12);
  box(beam,u+.53,1.08,5.60,.088,2.14,1.05);
  box(glass,u+.53,1.50,5.60,.093,.59,.55);
  box(0xd1d8cf,u,.46,7.20,.55,.34,.47);
  box(0xe2e5dd,u,.68,7.49,.50,.55,.16);
  box(0xe4eee9,u,.93,6.44,.70,.15,.43);
  box(glass,u,1.46,6.64,.50,.54,.05);
 }
 box(0xb6cbc9,6.27,1.29,6.42,.16,2.58,2.56);
 label("RESTROOMS",6.22,2.80,4.99,2.33,.28);
 // Fences beside the railway discourage track access; the platform doors
 // face the train and boarding is by interaction, not by stepping down.
 for(const [i,u] of TRACKS.entries()){
  for(const side of [-1,1]){
   const a=u+side*.68;
   for(const v of [-8,-6,-4,-2,2,4,6,8])box(beam,a,.57,v,.11,1.16,.10);
   for(const v of [-5,5])box(beam,a,.92,v,.070,.09,7.7);
  }
  label(`PLATFORM ${i+1}`,RAMPS[i],2.35,-6.52,1.38,.26);
 }
 // Track overbridge is glazed all the way across, with its deck safely
 // above the coach roof. Four long, shallow access ramps land on platforms.
 const lo=RAMPS.at(-1)-B.width/2,hi=RAMPS[0]+B.width/2,width=hi-lo,v=(B.landing+B.end)/2;
 box(beam,(lo+hi)/2,B.rise-.10,v,width,.25,B.end-B.landing);
 box(trim,(lo+hi)/2,B.rise+.02,v,width,.07,B.end-B.landing-.10);
 box(roof,(lo+hi)/2,B.rise+2.24,v,width+.17,.17,B.end-B.landing+.22);
 for(let u=lo+.18;u<hi;u+=1.06)for(const edge of [B.end-.075,B.landing+.075]){
  box(beam,u,B.rise+1.06,edge,.076,2.14,.11);
  if(edge>B.landing+.2||!RAMPS.some(r=>Math.abs(u-r)<1))box(glass,u+.49,B.rise+1.27,edge,.97,1.30,.055);
 }
 for(const [i,u] of RAMPS.entries()){
  const span=B.landing-B.start,angle=Math.atan2(B.rise,span),distance=Math.hypot(span,B.rise);
  box(beam,u,B.rise/2-.07,(B.landing+B.start)/2,B.width,.24,distance,0,-angle);
  box(trim,u,B.rise/2+.045,(B.landing+B.start)/2,B.width-.15,.08,distance,0,-angle);
  for(let z=B.start+.4;z<B.landing;z+=1.14){
   const h=centralRampLift(z);
   for(const side of [-1,1])box(beam,u+side*(B.width/2-.05),h+.52,z,.08,1.06,.08);
  }
  for(const side of [-1,1])box(beam,u+side*(B.width/2-.05),B.rise/2+1.04,(B.landing+B.start)/2,.105,.10,distance,0,-angle);
  label(i===0?"FOOTBRIDGE":"P"+(i+1)+"  ·  RAMP",u,B.rise+1.90,B.landing-.07,1.42,.25);
 }
}
