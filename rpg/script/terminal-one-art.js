import {drawCentralTrainHalls} from "./terminal-train-halls.js?v=station-sweep-1-full-size-1-level-boarding-1";
import {drawCentralConcourse} from "./terminal-public-art.js";
// Terminal 1 art only: the rail service owns boarding, travel and collision.
const C={sand:0xcabfa8,concrete:0xa9aaa0,dark:0x233d4b,teal:0x437e83,pale:0x9ac2c3,gold:0xc99c51,
 basalt:0x575b66,steel:0xb6c4c9,sleeper:0x6d4e3c,cream:0xf0e2c2,ruby:0xa04e57,dot:0x355d71,lamp:0xffe4ac};
export const TERMINAL_TRACK_OFFSETS=Object.freeze([0,-3.5,-7,-10.5]);
export function terminalArtFrame(terminal){
 const {x,z,rotation=0}=terminal,a=rotation*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
 return {r:rotation,toWorld:(u,v)=>[x+u*c-v*s,z+u*s+v*c]};
}
export function drawTerminalOne(add,terminal,ground=()=>0,near=()=>true,sign=()=>{},screen=()=>{},ribbon=null){
 if(!terminal)return false;
 const frame=terminalArtFrame(terminal), pos=(u,v)=>frame.toWorld(u,v);
 if(!near(terminal.x,terminal.z,terminal.publicConcourse?46:25))return false;
 const y=terminal.height??ground(terminal.x,terminal.z),railDrop=terminal.railDrop??0,len=terminal.length??16,half=len/2;
 const tracks=terminal.trackOffsets??TERMINAL_TRACK_OFFSETS;
 const box=(c,u,h,v,w,t,d,ry=0,rz=0,rx=0,mesh="box")=>{
  const [x,z]=pos(u,v);add(mesh,c,x,y+h,z,w,t,d,ry-frame.r*Math.PI/2,rz,rx);
 };
 if(terminal.publicConcourse){
  drawCentralConcourse(add,terminal,ground,sign,frame);
  drawCentralTrainHalls(add,terminal,ground,sign,frame,screen,ribbon);
  return true;
 }
 // A sign perpendicular to the platform and visible from the entry plaza.
 const label=(s,u,h,v,w,d,facePlaza=false)=>{
  const signFrame=facePlaza?{r:frame.r-1,toWorld:(x,z)=>pos(u+z,v-x)}
   :{r:frame.r,toWorld:(x,z)=>pos(u+x,v+z)};
  sign(s,0,y+h,0,w,d,false,signFrame,true);
 };
 const sup=(u,v)=>{const [x,z]=pos(u,v),g=ground(x,z),h=y-g;if(h>.22)box(C.basalt,u,-h/2,v,.35,h,.35);};
 for(let k=0;k<tracks.length;k++){
  const track=tracks[k],side=terminal.activeReturn&&k>0?-1:1,platform=track+side*1.52;
  // Track 1 is usually drawn by the live rail graph. The reserved lines
  // remain visible even with no simulated service on them yet.
  if((k||terminal.drawActiveTrack)&&!(k===1&&terminal.activeReturn)){
   box(C.basalt,track,-.07-railDrop,0,1.1,.12,len);
   for(const offset of [-.19,.19])box(C.steel,track+offset,.09-railDrop,0,.048,.055,len);
   for(let z=-half+.22;z<half;z+=.46)box(C.sleeper,track,.021-railDrop,z,.63,.075,.12);
   if(k)for(const z of [-half+.4,half-.4]){
    for(const x of [-.31,.31])box(C.ruby,track+x,.37,z,.13,.75,.13);
    box(C.cream,track,.53,z,.78,.16,.18);
   }
  }
  // Seamless elevated paving, yellow tactile edge, ribbed canopy and benches.
  box(C.concrete,platform,-.060,0,1.75,.16,len);
  box(C.gold,track+side*.70,.026,0,.11,.021,len);
  for(let z=-half+.4;z<half-.3;z+=.36)box(C.cream,track+side*.76,.028,z,.057,.023,.045);
  for(let z=-half+1.7;z<=half-1;z+=3.6){
   sup(platform+side*.55,z);
   box(C.sleeper,platform+side*.37,.43,z+.40,.48,.12,1.30);
   box(C.sleeper,platform+side*.56,.67,z+.40,.11,.39,1.30);
   box(C.dark,platform+side*.56,1.33,z-1.2,.10,2.65,.10);
   box(C.lamp,platform+side*.47,2.63,z-1.2,.30,.16,.23,0,0,0,"glow-box");
  }
  label(k?(k===1&&terminal.activeReturn?"PLATFORM 2 · WILLOWFIN":"PLATFORM "+(k+1)+" · RESERVED"):"PLATFORM 1 · BOARDING",platform,2.16,half-1.8,1.35,.22);
 }
 // End passage lets players move along the platform shoulders without
 // requiring an invisible path across the railheads.
 const edge=tracks.at(-1)-(terminal.activeReturn?2.5:.6), passageMid=(edge+5.6)/2;
 for(const side of [-1,1]){
  box(C.sand,passageMid,-.043,side*(half+1),5.6-edge,.12,1.8);
  for(let u=edge+.3;u<5.6;u+=2)sup(u,side*(half+1));
 }
 // Enclosed station house: glazed brick walls, matching entry doors,
 // an actual public hall, and a deep roof that never projects over track 1.
 const brick=0xa16e56,mortar=0xcabd9f,stone=0x827b70,timber=0x57453e,roof=0x34434e;
 box(C.sand,5.5,-.018,0,6.15,.19,11.35);
 box(stone,5.5,-.25,0,5.8,.46,11);
 for(const u of [2.98,8.02]){
  box(brick,u,2.92,0,.28,.78,10.25);
  for(const v of [-3.15,3.15]){
   box(stone,u,.37,v,.33,.73,3.72);
   box(brick,u,1.43,v-Math.sign(v)*1.53,.28,1.42,.65);
   box(brick,u,1.43,v+Math.sign(v)*1.53,.28,1.42,.65);
   box(C.pale,u,1.48,v,.16,1.45,2.36);
   for(const k of [-.79,0,.79])box(timber,u,1.52,v+k,.21,1.53,.075);
   box(timber,u,1.52,v,.22,.085,2.42);
   box(mortar,u,.76,v,.37,.14,2.49);
   box(mortar,u,2.23,v,.36,.19,2.49);
  }
  for(const v of [-1.20,1.20]){
   box(stone,u,1.12,v,.37,2.25,.39);
   // Glazed doors folded back along the arch jambs; the aisle remains open.
   box(timber,u+(u<5?.30:-.30),.99,v*.88,.66,1.98,.10);
   box(C.pale,u+(u<5?.30:-.30),1.48,v*.88,.49,.69,.115);
  }
  box(mortar,u,2.40,0,.40,.26,2.8);
 }
 for(const v of [-5.13,5.13]){
  box(brick,5.5,1.59,v,5.10,3.18,.32);
  box(stone,5.5,.31,v,5.10,.62,.39);
  for(const a of [3.12,7.88])box(mortar,a,1.80,v,.32,3.11,.42);
 }
 for(const u of [2.92,8.08])box(stone,u,3.32,0,.23,.19,10.8);
 // Balanced pitched slate roof, with end pediments and raised ridge cap.
 for(const side of [-1,1]){
  box(roof,5.5+side*1.43,3.88,0,3.30,.20,11.42,0,-side*.32);
  box(timber,5.5+side*2.97,3.36,0,.15,.28,11.55);
 }
 box(0x566775,5.5,4.36,0,.25,.14,11.55);
 for(const v of [-5.14,5.14])for(let i=0;i<5;i++){
  box(brick,5.5,3.33+i*.19,v,5.06-i*.94,.21,.29);
 }
 box(C.dark,8.23,2.88,0,.15,.46,3.64);
 label(terminal.name??"TERMINAL 1",8.37,2.88,0,3.45,.33,true);
 label("TICKETS · DEPARTURES",4.87,2.49,-4.72,2.2,.24,true);
 box(C.dark,5.9,.49,-3.55,1.18,.99,1.72);
 box(C.sand,5.9,1.02,-3.55,1.37,.105,1.90);
 box(C.teal,6.10,1.13,-3.55,.31,.22,.44);
 for(const v of [-2.72,0,2.72])box(C.lamp,5.5,2.89,v,1.36,.105,.17,0,0,0,"glow-box");
 // Flush plaza apron at the public doorway; leave the plaza walkable.
 box(C.sand,8.91,-.067,0,1.26,.10,3.02);
 return true;
}

// Preserve the existing real-time side windows; mesh components around the
// window apertures never cover their .88 × 1.22 camera-texture planes.
export function drawTerminalCarriage(add,w,sign=()=>{}){
 const width=w.width,height=w.height,mid=width/2,span=height-2,center=height/2;
 const b=(c,x,y,z,dx,dy,dz)=>add("box",c,x,y,z,dx,dy,dz);
 b(C.dark,mid,-.03,center,width-2,.085,span);
 b(C.ruby,mid,.018,center,1.32,.025,span);
 for(const i of [-1,1])b(C.gold,mid+i*.65,.031,center,.04,.015,span);
 b(C.cream,mid,2.74,center,width-2,.14,span);
 for(const x of [1.16,width-1.16]){
  b(C.teal,x,.31,1.98,.24,.62,1.96);
  b(C.teal,x,.31,(4.03+height-1)/2,.24,.62,height-1-4.03);
  b(C.dark,x,.016,3.5,.38,.029,1.02);
  for(const dz of [-.52,.52])b(C.gold,x,.91,3.5+dz,.25,1.82,.07);
  b(C.dark,x,1.94,3.5,.26,.20,1.06);
  b(C.pale,x,.99,3.5,.105,1.80,.91);
  b(C.sand,x,2.27,center,.24,.66,span);
  b(C.gold,x,.67,center,.27,.08,span);
  const inside=x<mid?1:-1;
  b(C.dark,x+inside*.31,2.28,center,.61,.083,span-.8);
  b(C.gold,x+inside*.59,2.33,center,.034,.135,span-.8);
  for(let z=1;z<height-1;z++){
   b(C.dark,x-inside*.035,1.33,z+.024,.16,1.24,.102);
   if(z%3!==1||z>=height-2)continue;
   const xx=x+inside*.62;
   b(C.dark,xx,.20,z+.48,.68,.40,.49);
   b(C.teal,xx,.48,z+.46,.78,.17,.69);
   b(C.ruby,xx,.79,z+.76,.78,.67,.15);
   b(C.cream,xx,.985,z+.665,.43,.22,.055);
   for(const s of [-1,1])b(C.sand,xx+s*.38,.64,z+.46,.087,.08,.52);
  }
 }
 for(let z=2;z<height-1;z+=3){add("glow-box",C.lamp,mid,2.63,z,.51,.052,1.16);b(C.gold,mid,2.66,z,.67,.06,1.27);}
 for(const z of [1,height-1]){
  b(C.dark,mid,1.28,z,width-2,2.56,.13);
  b(C.teal,mid,1.03,z+(z===1?.081:-.081),.87,2.06,.08);
  b(C.pale,mid,1.58,z+(z===1?.13:-.13),.57,.44,.04);
  b(C.gold,mid+.28,.74,z+(z===1?.14:-.14),.055,.22,.065);
 }
 sign("STARLIGHT EXPRESS",mid,2.31,1.12,2.22,.24,false);
 sign("PASSENGER COACH",mid,2.31,height-1.12,2.18,.24,false,null,true);
}
