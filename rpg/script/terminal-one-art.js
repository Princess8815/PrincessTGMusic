import {COACH,coachLayout,COACH_GANGWAY,coachNeighborIndex} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1-coach-display-1-all-coach-doors-1";
import {drawCentralTrainHalls} from "./terminal-train-halls.js?v=station-sweep-1-full-size-1-level-boarding-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-guards-1";
import {drawCentralConcourse} from "./terminal-public-art.js?v=station-approach-1-all-coach-doors-1-boardwalk-guards-1";
import {BOARDWALK_WALK,boardwalkBridgeProfile,boardwalkGuardRuns,ROUTE_PLATFORM_TOP} from "./terminal-public-layout.js?v=all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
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
 if(!near(terminal.x,terminal.z,terminal.publicConcourse||terminal.style==="starlight-boardwalk"?46:25))return false;
 const y=terminal.height??ground(terminal.x,terminal.z),railDrop=terminal.railDrop??0,len=terminal.length??16,half=len/2;
 const tracks=terminal.trackOffsets??TERMINAL_TRACK_OFFSETS;
 const park=terminal.style==="starlight-boardwalk",B=BOARDWALK_WALK;
 const rawBox=(c,u,h,v,w,t,d,ry=0,rz=0,rx=0,mesh="box")=>{
  const [x,z]=pos(u,v);add(mesh,c,x,y+h,z,w,t,d,ry-frame.r*Math.PI/2,rz,rx);
 };
 let box=rawBox;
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
  const lo=B.platformLip,hi=B.platformEdge,n=park?B.platformNorth:-half,s=park?B.platformSouth:half;
  box(C.concrete,park?(lo+hi)/2:platform,-.060,(n+s)/2,park?hi-lo:1.75,.16,s-n);
  box(C.gold,park?lo+.11:track+side*.70,.026,(n+s)/2,.11,.021,s-n);
  for(let z=n+.20;z<s-.15;z+=.36)box(C.cream,park?lo+.17:track+side*.76,.028,z,.057,.023,.045);
  for(let z=-half+1.7;z<=half-1;z+=3.6){
   if(park||terminal.style==="terminal-one-intermediate"&&z>0)continue;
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
 if(!park)for(const side of [-1,1]){
  box(C.sand,passageMid,-.043,side*(half+1),5.6-edge,.12,1.8);
  for(let u=edge+.3;u<5.6;u+=2)sup(u,side*(half+1));
 }
 // Enclosed station house: glazed brick walls, matching entry doors,
 // an actual public hall, and a deep roof that never projects over track 1.
 const bay=terminal.style==="terminal-one-coast",woods=terminal.style==="terminal-one-intermediate";
 const brick=park?0x68a3a2:bay?0xc7c2ae:woods?0x80634c:0xa16e56,mortar=park?0xffe1ad:0xcabd9f,stone=bay?0x8c99a2:0x827b70,timber=woods?0x4f3a31:0x57453e,roof=park?0x33596b:bay?0x415c71:woods?0x36524a:0x34434e;
 if(park){
  const floor=ROUTE_PLATFORM_TOP,pts=boardwalkBridgeProfile(y+floor);
  rawBox(C.sand,(10.42+B.u+B.half)/2,floor-.08,(1.68+B.south)/2,B.u+B.half-10.42,.16,1.68-B.south);
  for(const [x,a,z,b] of boardwalkGuardRuns()){
   const dx=z-x,dz=b-a,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
   for(const h of [.36,.91])rawBox(C.teal,(x+z)/2,h,(a+b)/2,.084,.084,len+.04,yaw);
   const n=Math.max(1,Math.ceil(len/.62));
   for(let i=0;i<=n;i++)rawBox(C.dark,x+dx*i/n,.48,a+dz*i/n,.088,.97,.088);
  }
  for(const v of [-4.6,4.6]){
   rawBox(C.dark,3.55,1.34,v,.09,2.68,.09);
   rawBox(C.lamp,3.55,2.61,v,.26,.15,.24,0,0,0,"glow-box");
   label("PARK EXIT - THROUGH STATION",4.72,2.33,v,2.4,.23,true);
  }
  label("PARK EXIT - FOOTBRIDGE",4.76,2.50,0,2.66,.32,true);
  label("PARK EXIT",B.u,2.23,B.south+.10,2.10,.33);
  label("TRAINS",B.u,pts.at(-1)[1]-y+2.1,B.north-.42,1.5,.29);
  for(let i=1;i<pts.length;i++){
   const [a,h]=pts[i-1],[b,k]=pts[i],len=Math.hypot(a-b,k-h),v=(a+b)/2,m=(h+k)/2-y,pitch=Math.atan2(k-h,a-b);
   rawBox(0xc8a676,B.u,m-.125,v,B.half*2,.245,len+.045,0,0,pitch);
   rawBox(0xf6ce71,B.u,m+.002,v,.070,.014,len,0,0,pitch);
   for(const e of [-1,1]){
    const u=B.u+e*B.half;
    for(const height of [.37,.92])rawBox(C.teal,u,m+height,v,.09,.074,len+.035,0,0,pitch);
    for(let z=b+.40;z<a-.22;z+=.88)rawBox(C.dark,u,(k+(h-k)*(z-b)/(a-b))-y+.45,z,.09,.92,.09);
   }
  }
  for(const v of B.piers){
   const a=pts.findIndex(([z],i)=>i+1<pts.length&&v<=z&&v>=pts[i+1][0]);if(a<0)continue;
   const [q,h]=pts[a],[r,k]=pts[a+1],top=h+(k-h)*(v-q)/(r-q)-.13;
   for(const e of [-1,1]){
    const u=B.u+e*1.07,[x,z]=pos(u,v),g=ground(x,z);
    if(top>g+.15)rawBox(C.basalt,u,(top+g)/2-y,v,.36,top-g,.42);
   }
  }
  box=(c,u,...args)=>rawBox(c,u+B.houseShift,...args);
  box(C.teal,5.46,.30,-4.15,2.00,.16,.54);
  box(C.teal,5.46,.58,-4.40,2.00,.56,.10);
 }
 box(C.sand,5.5,park?-.075:-.018,0,6.15,.19,11.35);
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
 if(park){
  // Boardwalk: an amusement-park pavilion with a wide scalloped marquee.
  box(roof,5.5,3.61,0,6.6,.23,11.35);box(0xe3ad7a,5.5,3.80,0,6.7,.17,11.46);
  box(0x4b7786,5.5,4.08,0,4.9,.45,8.32);box(roof,5.5,4.36,0,5.23,.14,8.65);
  box(C.teal,8.80,2.77,0,1.46,.17,3.6);for(let i=-4;i<=4;i++)box(C.lamp,9.48,2.69,i*.37,.045,.066,.20,0,0,0,"glow-box");
 }else if(bay){
  // Saltglass: a low seafront shed with blue standing seams and broad eaves.
  box(roof,5.5,3.76,0,6.75,.23,11.60,0,.16);
  for(let i=-5;i<=5;i++)box(0x748c9c,5.5,3.888,i*.91,6.70,.036,.055,0,.16);
  for(const v of [-3.66,3.66])box(0x3e788a,8.20,1.45,v,.12,1.15,1.25);
 }else{
 // Balanced pitched slate roof, with end pediments and raised ridge cap.
 for(const side of [-1,1]){
  box(roof,5.5+side*1.43,3.88,0,3.30,.20,11.42,0,-side*.32);
  box(timber,5.5+side*2.97,3.36,0,.15,.28,11.55);
 }
 box(0x566775,5.5,4.36,0,.25,.14,11.55);
 for(const v of [-5.14,5.14])for(let i=0;i<5;i++){
  box(brick,5.5,3.33+i*.19,v,5.06-i*.94,.21,.29);
 }
 }
 if(woods)for(const v of [-4.7,-3.1,3.1,4.7])box(0x4f3a31,8.15,1.66,v,.13,3.28,.16);
 box(C.dark,8.23,2.88,0,.15,.46,3.64);
 label(terminal.name??"TERMINAL 1",8.37+(park?B.houseShift:0),2.88,0,3.45,.33,true);
 label("TICKETS · DEPARTURES",4.87+(park?B.houseShift:0),2.49,-4.72,2.2,.24,true);
 box(C.dark,5.9,.49,-3.55,1.18,.99,1.72);
 box(C.sand,5.9,1.02,-3.55,1.37,.105,1.90);
 box(C.teal,6.10,1.13,-3.55,.31,.22,.44);
 for(const v of [-2.72,0,2.72])box(C.lamp,5.5,2.89,v,1.36,.105,.17,0,0,0,"glow-box");
 // Flush plaza apron at the public doorway; leave the plaza walkable.
 box(C.sand,8.91,-.067,0,1.26,.10,3.02);
 return true;
}

export function coachStationDisplay(coach,world){
 if(!coach?.terminalCar)return null;
 const pose=coach.railPosition;
 const stop=pose?.waiting?pose.station:world?.terminalOne?.stops?.get(pose?.schedule?.to);
 return stop?.stationName?{heading:pose.waiting?"CURRENT STATION":"NEXT STOP",name:stop.stationName}:{heading:"ROUTE 1",name:"Starlight Express"};
}
export function paintCoachStationDisplay(canvas,{heading,name}){
 const ctx=canvas.getContext("2d"),{width:w,height:h}=canvas;
 ctx.fillStyle="#090d0e";ctx.fillRect(0,0,w,h);
 ctx.strokeStyle="#71552d";ctx.lineWidth=3;ctx.strokeRect(3,3,w-6,h-6);
 ctx.fillStyle="#e8bb72";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.font="700 29px system-ui";ctx.fillText(heading,w/2,h*.24,w-42);
 ctx.fillStyle="#ffcf75";ctx.font="700 61px monospace";ctx.fillText(name,w/2,h*.66,w-45);
}

// Windows, walk bounds and seat hitboxes use the same carriage plan.
 export function drawTerminalCarriage(add,w,sign=()=>{},display=null,sideDoor=null){
  const {width,height}=w,{center,seats,windows}=coachLayout(width,height),span=height-2,mid=height/2;
  const b=(c,x,y,z,dx,dy,dz)=>add("box",c,x,y,z,dx,dy,dz);
  b(C.dark,center,-.036,mid,width-1.78,.075,span);
  b(C.ruby,center,.016,mid,COACH.aisleHalf*2,.025,span);
  for(const i of [-1,1])b(C.gold,center+i*(COACH.aisleHalf-.02),.029,mid,.033,.012,span);
  b(C.cream,center,COACH.ceiling+.07,mid,width-1.74,.14,span);
  if(!w.sharedBody)for(const x of [COACH.wall,width-COACH.wall]){
   const i=x<center?1:-1,entry=w.openVestibuleSide===-i,working=!!(w.terminalCar&&sideDoor),doorHalf=COACH.doorWidth/2,doorA=COACH.doorZ-doorHalf,doorB=COACH.doorZ+doorHalf;
   const strip=(color,a,d,bottom,top,thick=COACH.wallDepth)=>{if(d>a&&top>bottom)b(color,x,(bottom+top)/2,(a+d)/2,thick,top-bottom,d-a);};
   if(entry||working){strip(C.teal,1,doorA,0,COACH.windowLow);strip(C.teal,doorB,height-1,0,COACH.windowLow);}
   else strip(C.teal,1,height-1,0,COACH.windowLow);
   strip(C.sand,1,height-1,COACH.windowHigh,COACH.ceiling);
   let last=1;
   for(const q of windows){
    if(q.door&&(entry||working)){strip(C.dark,last,doorA,COACH.windowLow,COACH.windowHigh);last=doorB;if(working)sideDoor(x,-i);continue;}
    strip(C.dark,last,q.start,COACH.windowLow,COACH.windowHigh);
    if(q.door){
     strip(0x5b7d80,q.start,q.end,COACH.windowLow,q.low);
     strip(0x5b7d80,q.start,q.end,q.high,COACH.windowHigh);
     b(C.dark,x+i*.115,.522,COACH.doorZ,.021,1.044,COACH.doorWidth);
     for(const z of [q.start-.043,q.end+.043])b(C.gold,x+i*.095,1.20,z,.13,.94,.052);
    }
    b(C.gold,x+i*.106,COACH.windowLow-.026,(q.start+q.end)/2,.041,.049,q.end-q.start);
    last=q.end;
   }
   strip(C.dark,last,height-1,COACH.windowLow,COACH.windowHigh);
   b(C.dark,x+i*.213,COACH.ceiling-.39,mid,.42,.065,span-.48);
   b(C.gold,x+i*.415,COACH.ceiling-.37,mid,.029,.090,span-.48);
  }
  for(const {x,z} of seats){
   b(C.dark,x,.194,z,.56,.388,.53);
   b(C.teal,x,COACH.seatHeight-.065,z,.76,.130,.70);
   b(C.ruby,x,COACH.seatBackTop-.17,z+.304,.76,.34,.122);
   b(C.cream,x,COACH.seatBackTop-.055,z+.233,.43,.088,.022);
   for(const i of [-1,1])b(C.sand,x+i*.365,.582,z,.072,.086,.55);
  }
  for(let z=2;z<height-1;z+=3){
   add("glow-box",C.lamp,center,COACH.ceiling-.071,z,.50,.054,1.21);
   b(C.gold,center,COACH.ceiling-.020,z,.63,.067,1.32);
  }
  for(const z of [1,height-1]){
   const direction=z===1?-1:1;
   if(coachNeighborIndex(w,direction)!==null){
    const gap=COACH_GANGWAY.halfWidth*2,sideWidth=(width-1.78-gap)/2,doorHeight=1.98;
    for(const side of [-1,1]){
     b(C.dark,center+side*(gap+sideWidth)/2,COACH.ceiling/2,z,sideWidth,COACH.ceiling,.16);
     b(0x717b79,center+side*(gap/2+.055),doorHeight/2,z,.11,doorHeight,.24);
     b(0x21292b,center+side*(gap/2+.07),doorHeight/2,z+direction, .14,doorHeight,2.10);
     for(let d=.20;d<1.94;d+=.26)b(0x3b4545,center+side*(gap/2+.012),doorHeight/2,z+direction*d,.042,doorHeight,.045);
    }
    b(C.dark,center,(COACH.ceiling+doorHeight)/2,z,gap,COACH.ceiling-doorHeight,.16);
    b(0x445050,center,-.035,z+direction,gap,.077,2.12);
    b(0x28262b,center,.012,z+direction,gap-.17,.022,2.12);
    b(0x283334,center,doorHeight+.065,z+direction,gap+.20,.13,2.12);
    b(C.gold,center,.016,z+direction*.09,gap,.027,.085);
    add("glow-box",C.lamp,center,doorHeight-.027,z+direction*.72,.46,.040,.27);
    // Let passengers see into the next vestibule before crossing the joint.
    const cabin=4.6,near=2.02,far=8.2,run=far-near,vestibuleZ=z+direction*(near+run/2);
    b(C.dark,center,-.036,vestibuleZ,cabin,.075,run);
    b(C.ruby,center,.016,vestibuleZ,gap+.85,.025,run);
    b(C.cream,center,COACH.ceiling+.03,vestibuleZ,cabin,.09,run);
    for(const side of [-1,1]){
     const x=center+side*(cabin/2-.07);
     b(C.teal,x,.37,vestibuleZ,.14,.74,run);b(C.sand,x,2.13,vestibuleZ,.14,.96,run);
     for(let d=2.15;d<far;d+=.88)b(C.dark,x,1.23,z+direction*d,.16,.98,.10);
     for(const d of [3.7,5.7,7.5]){
      const sx=center+side*1.42,sz=z+direction*d;
      b(C.teal,sx,.43,sz,.73,.20,.6);b(C.ruby,sx,.65,sz+direction*.19,.73,.34,.12);
     }
    }
    for(const d of [3.45,5.85,7.6])add("glow-box",C.lamp,center,COACH.ceiling-.07,z+direction*d,.42,.054,.8);
    b(C.dark,center,1.31,z+direction*far,cabin,2.62,.08);
   }else{
    b(C.dark,center,COACH.ceiling/2,z,width-1.78,COACH.ceiling,.16);
    b(C.teal,center,.98,z-direction*.094,.87,1.96,.077);
    b(C.pale,center,1.50,z-direction*.141,.52,.39,.026);
    b(C.gold,center+.274,.71,z-direction*.143,.021,.069,.020);
   }
  }
  if(w.terminalCar&&display){
   for(const [z,side] of [[1,1],[height-1,-1]]){
    b(0x272d30,center,2.22,z+side*.11,2.59,.43,.14);
    display(center,2.22,z+side*.185,2.47,.35,side<0);
   }
  }else{
   sign(w.terminalCar===false?"PASSENGER EXPRESS":"STARLIGHT EXPRESS",center,2.18,1.14,2.22,.21,false);
   sign("PASSENGER COACH",center,2.18,height-1.14,2.18,.21,false,null,true);
  }
 }
