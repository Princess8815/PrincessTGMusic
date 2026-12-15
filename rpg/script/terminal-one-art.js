// Terminal 1 art only: the rail service owns boarding, travel and collision.
const C={sand:0xcabfa8,concrete:0xa9aaa0,dark:0x233d4b,teal:0x437e83,pale:0x9ac2c3,gold:0xc99c51,
 basalt:0x575b66,steel:0xb6c4c9,sleeper:0x6d4e3c,cream:0xf0e2c2,ruby:0xa04e57,dot:0x355d71,lamp:0xffe4ac};
export const TERMINAL_TRACK_OFFSETS=Object.freeze([0,-3.5,-7,-10.5]);
export function terminalArtFrame(terminal){
 const {x,z,rotation=0}=terminal,a=rotation*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
 return {r:rotation,toWorld:(u,v)=>[x+u*c-v*s,z+u*s+v*c]};
}
export function drawTerminalOne(add,terminal,ground=()=>0,near=()=>true,sign=()=>{}){
 if(!terminal)return false;
 const frame=terminalArtFrame(terminal), pos=(u,v)=>frame.toWorld(u,v);
 if(!near(terminal.x,terminal.z,25))return false;
 const y=terminal.height??ground(terminal.x,terminal.z),len=terminal.length??16,half=len/2;
 const tracks=terminal.trackOffsets??TERMINAL_TRACK_OFFSETS;
 const box=(c,u,h,v,w,t,d,ry=0,rz=0,rx=0,mesh="box")=>{
  const [x,z]=pos(u,v);add(mesh,c,x,y+h,z,w,t,d,ry-frame.r*Math.PI/2,rz,rx);
 };
 // A sign perpendicular to the platform and visible from the entry plaza.
 const label=(s,u,h,v,w,d,facePlaza=false)=>{
  const signFrame=facePlaza?{r:frame.r-1,toWorld:(x,z)=>pos(u+z,v-x)}
   :{r:frame.r,toWorld:(x,z)=>pos(u+x,v+z)};
  sign(s,0,y+h,0,w,d,false,signFrame,true);
 };
 const sup=(u,v)=>{const [x,z]=pos(u,v),g=ground(x,z),h=y-g;if(h>.22)box(C.basalt,u,-h/2,v,.35,h,.35);};
 for(let k=0;k<tracks.length;k++){
  const track=tracks[k],platform=track+1.52;
  // Track 1 is usually drawn by the live rail graph. The reserved lines
  // remain visible even with no simulated service on them yet.
  if(k||terminal.drawActiveTrack){
   box(C.basalt,track,-.07,0,1.1,.12,len);
   for(const offset of [-.19,.19])box(C.steel,track+offset,.09,0,.048,.055,len);
   for(let z=-half+.22;z<half;z+=.46)box(C.sleeper,track,.021,z,.63,.075,.12);
   if(k)for(const z of [-half+.4,half-.4]){
    for(const x of [-.31,.31])box(C.ruby,track+x,.37,z,.13,.75,.13);
    box(C.cream,track,.53,z,.78,.16,.18);
   }
  }
  // Seamless elevated paving, yellow tactile edge, ribbed canopy and benches.
  box(C.concrete,platform,-.065,0,1.75,.16,len);
  box(C.gold,track+.70,.026,0,.11,.021,len);
  for(let z=-half+.4;z<half-.3;z+=.36)box(C.cream,track+.76,.028,z,.057,.023,.045);
  box(C.dark,platform,2.75,0,1.92,.19,len-2);
  box(C.teal,platform-.90,2.70,0,.12,.34,len-2);
  for(let z=-half+1.8;z<=half-1;z+=3.6){
   sup(platform+.55,z);
   box(C.dark,platform+.58,1.40,z,.12,2.75,.13);
   box(C.gold,platform+.58,.14,z,.22,.25,.23);
   box(C.steel,platform+.18,2.61,z,1.50,.09,.16);
   box(C.lamp,platform+.09,2.53,z,.80,.09,.14,0,0,0,"glow-box");
   box(C.sleeper,platform+.37,.43,z+.80,.48,.12,1.30);
   box(C.sleeper,platform+.56,.67,z+.80,.11,.39,1.30);
   for(const v of [-.43,.43])box(C.dark,platform+.42,.20,z+.80+v,.13,.40,.10);
  }
  label(k?"PLATFORM "+(k+1)+" · RESERVED":"PLATFORM 1 · BOARDING",platform,2.16,half-1.8,1.35,.22);
 }
 // End passage lets players move along the platform shoulders without
 // requiring an invisible path across the railheads.
 const edge=tracks.at(-1)-.6, passageMid=(edge+5.6)/2;
 for(const side of [-1,1]){
  box(C.sand,passageMid,-.043,side*(half+1),5.6-edge,.12,1.8);
  for(let u=edge+.3;u<5.6;u+=2)sup(u,side*(half+1));
 }
 // Public approach and ticket canopy. Keep the central portal oversize and
 // visually unobstructed; the structure is not a dungeon or indoor map.
 box(C.sand,5.75,-.067,0,6.70,.16,len+3);
 for(let z=-half;z<=half;z+=2.5){
  for(const u of [3.5,7.2])sup(u,z);
  box(C.cream,5.6,.018,z,5.85,.025,.045);
 }
 box(C.dark,5.38,3.64,0,5.70,.28,len+1.2);
 box(C.teal,5.38,3.87,0,5.98,.24,len+1.5);
 box(C.gold,8.18,3.47,0,.14,.08,len+1.05);
 for(const side of [-1,1]){
  const v=side*(half-2)/2+side*2;
  box(C.sand,7.89,1.7,v,.26,3.44,half-2);
  for(let z=side*3;Math.abs(z)<half-.5;z+=side*1.9){
   box(C.dark,8.05,1.81,z,.12,1.92,1.56);
   box(C.pale,8.13,1.87,z,.065,1.68,1.36);
   box(C.gold,8.175,1.87,z,.07,1.73,.09);
   box(C.gold,8.175,1.87,z,.07,.065,1.38);
  }
  for(const z of [side*1.64,side*(half-.45)]){
   box(C.basalt,8.18,.21,z,.64,.39,.66);
   box(C.sand,8.18,1.73,z,.47,3.07,.49);
   box(C.gold,8.18,3.28,z,.63,.13,.65);
   box(C.lamp,8.45,2.44,z,.19,.27,.20,0,0,0,"glow-box");
  }
  box(C.dark,3.75,.48,side*4.9,1.06,.96,1.28);
  box(C.sand,3.75,.99,side*4.9,1.28,.12,1.52);
  box(C.teal,3.45,1.13,side*4.9,.22,.19,.48);
 }
 box(C.dark,8.16,2.77,0,.18,.53,3.68);
 label(terminal.name??"TERMINAL 1",8.28,2.78,0,3.36,.38,true);
 label("TICKETS · DEPARTURES",5.65,2.40,-4.92,2.30,.24,true);
 label("PLATFORMS 1–4",5.65,2.40,4.92,2.30,.24,true);
 for(const z of [-8,-4,0,4,8])box(C.lamp,5.15,3.45,z,2.28,.087,.13,0,0,0,"glow-box");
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
  b(C.teal,x,.31,center,.24,.62,span);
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
