// Local-only ride simulations. A ride pose is in scene tile units; none of this
// state belongs in the account save. Terrain/UI/renderer consumers share this
// catalogue instead of inventing their own tracks or station coordinates.
const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
const defs=[
 ["star-coaster","Starlight Comet Coaster","coaster",23000,6,24,22],
 ["moon-wheel","Moonlight Observation Wheel","wheel",23000,4,14,10],
 ["lily-carousel","Lily Lantern Carousel","carousel",16000,6,13,13],
 ["willow-log-flume","Willow Falls Log Flume","flume",22000,4,20,18],
 ["rapids-rafts","Willowfin Rapids","rapids",24000,5,20,18],
 ["serpent-wheel-slide","Axolotl Spinning Wheel Slide","slide",29000,4,16,18],
];
export const PARK_RIDES=Object.freeze(Object.fromEntries(defs.map(([id,name,kind,durationMs,seats,width,depth])=>
 [id,Object.freeze({id,name,kind,durationMs,seats,footprint:Object.freeze({width,depth})})])));
export const PARK_GUEST_COLORS=Object.freeze([
 ["#f3a8c7","#e478ab"],["#f1cc81","#ed8a6e"],["#acd5ee","#7c99db"],["#bbabe6","#da8ace"],["#98d5bf","#63c6c8"],["#e9baa3","#9f7dba"],["#dfb4e0","#bf72c5"],["#b1e3bc","#f4c776"],["#f6cdb7","#e791aa"],["#9ec8f0","#f6a2c5"],
].map(Object.freeze));

function toWorld(s,p){
 const a=s.yaw??0,c=Math.cos(a),n=Math.sin(a),baseY=s.baseY??0;
 return {...p,x:s.x+p.x*c+p.z*n,z:s.z+p.z*c-p.x*n,y:baseY+(p.y??0),yaw:(p.yaw??0)+a,pitch:p.pitch??0,roll:p.roll??0};
}
const local=(x,y,z,yaw=0,pitch=0,roll=0)=>({x,y,z,yaw,pitch,roll});
const track={
 // A chain lift, big banked drop, double camelback, and gentle station brakes.
 "star-coaster":[[0,.55,9.5],[.9,.60,8.2],[4.8,1.04,6.2],[8.4,3.7,2.1],[8.5,6.9,-3.9],[5.7,7.8,-8.0],[1.0,6.2,-8.4],[-4.2,2.2,-6.7],[-7.9,.65,-4.2],[-9.3,2.3,.1],[-7.4,3.9,3.5],[-5.7,1.14,2.8],[-2.9,2.3,-1.9],[.9,2.0,-2.3],[3.1,.63,.8],[2.5,.59,4.5],[-2.5,.58,6.45],[-2.8,.57,9.3],[0,.55,9.5]],
 // A slow creek, belt lift, splashdown and downstream S-curve.
 "willow-log-flume":[[0,.45,7.5],[2.6,.48,7],[5.7,.55,4.6],[7.6,.73,.6],[7.0,2.0,-3.1],[5.2,4.8,-6.35],[1.9,5.4,-7.3],[-2.4,4.55,-6.5],[-6.6,.47,-4.1],[-7.9,.41,-.6],[-6.35,.47,3.4],[-4.7,.47,6.4],[-2.0,.43,7.5],[0,.45,7.5]],
 "rapids-rafts":[[0,.36,7.5],[3.2,.38,7.2],[6.9,.52,5.4],[8.0,.42,1.9],[6.45,.54,-1.5],[4.3,.43,-5.3],[1.2,.52,-7.3],[-2.2,.43,-6.7],[-5.7,.50,-4.8],[-5.3,.45,-1.0],[-7.8,.49,1.9],[-6.4,.39,5.3],[-3.3,.41,7.2],[0,.36,7.5]],
};
function spline(points,progress){
 const end=points.length-1,p=clamp(progress)*end,i=Math.min(end-1,Math.floor(p)),u=p-i;
 const a=points[Math.max(i-1,0)],b=points[i],c=points[i+1],d=points[Math.min(i+2,end)];
 return b.map((v,j)=>.5*(2*v+(-a[j]+c[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(-a[j]+3*v-3*c[j]+d[j])*u*u*u));
}
// A single wheel-space route winds into a crisscross of tube runs in
// different depth bands. The mesh and moving raft both sample this curve.
export const AXOLOTL_SLIDE=Object.freeze({id:"serpent-wheel-slide",liftEnd:.18,landingStart:.76,hubY:6.12,hubZ:-2.05,radius:4.35,tubeRadius:1.43,raftDrop:.32});
const wheelTube=[
 [0,-4.35,3.18],[-2.85,-3.28,3.44],[-4.35,-.70,3.2],[-3.3,2.8,2.9],[-.7,4.48,1.75],[2.5,3.95,.5],
 [4.3,1.2,-.65],[3.95,-2.3,-1.42],[1.55,-3.02,-1.8],[-1.35,-1.6,-2.2],[-2.45,.95,-2.66],[-1.35,3.3,-3.28],
 [1.3,4.18,-3.4],[3.65,2.7,-3.58],[4.38,.04,-3.43],[3.18,-3.1,-3.44],[0,-4.35,-3.18]
];
export function axolotlSlideTube(progress){
 const [x,y,z]=spline(wheelTube,progress);
 return {x,y,z};
}
const slide={...AXOLOTL_SLIDE,mouthY:AXOLOTL_SLIDE.hubY-AXOLOTL_SLIDE.radius-AXOLOTL_SLIDE.raftDrop,
 mouthIn:AXOLOTL_SLIDE.hubZ+wheelTube[0][2],mouthOut:AXOLOTL_SLIDE.hubZ+wheelTube.at(-1)[2]};
const slideApproach=[[0,.36,7.5],[1.75,.51,6.22],[2.65,.87,4.34],[2.25,1.09,2.38],[1.25,1.14,1.03],[0,slide.mouthY,slide.mouthIn]];
const slideRunout=[[0,slide.mouthY,slide.mouthOut],[-2.2,1.05,-5.45],[-5.2,.79,-4.4],[-5.85,.55,-1.45],[-5.2,.42,2.6],[-2.8,.30,6.1],[0,.36,7.5]];
function slideTurn(p){return TAU*sm(clamp((p-slide.liftEnd)/(slide.landingStart-slide.liftEnd)));}
function slideCenter(p){
 if(p<=slide.liftEnd)return spline(slideApproach,sm(p/slide.liftEnd));
 if(p>=slide.landingStart)return spline(slideRunout,sm((p-slide.landingStart)/(1-slide.landingStart)));
 const t=(p-slide.liftEnd)/(slide.landingStart-slide.liftEnd);
 // Smooth stops at the stationary transfers, with an eased speeding-up and
 // slowing-down between them rather than a gondola stuck to one spoke.
 const a=slideTurn(p),q=sm(t)+.011*Math.sin(TAU*3*t)*Math.sin(Math.PI*t);
 const pt=axolotlSlideTube(q),ca=Math.cos(a),sa=Math.sin(a);
 return [ca*pt.x-sa*pt.y,slide.hubY+sa*pt.x+ca*pt.y-slide.raftDrop,slide.hubZ+pt.z];
}
function slidePose(p){
 const [x,y,z]=slideCenter(p),d0=slideCenter(clamp(p-.004)),d1=slideCenter(clamp(p+.004));
 const dx=d1[0]-d0[0],dy=d1[1]-d0[1],dz=d1[2]-d0[2];
 const inside=p>slide.liftEnd&&p<slide.landingStart;
 return {...local(x,y,z,Math.atan2(dx,-dz),-Math.atan2(dy,Math.hypot(dx,dz)),inside?Math.sin(slideTurn(p))* .22:0),insideTube:inside?1:0};
}
export function axolotlSlideFlumes(s){
 const section=points=>Array.from({length:33},(_,i)=>toWorld(s,local(...spline(points,i/32))));
 return {entry:section(slideApproach),exit:section(slideRunout)};
}
function curve(points,progress,kind){
 const p=clamp(progress),[x,y,z]=spline(points,p),[ax,ay,az]=spline(points,p-.001),[bx,by,bz]=spline(points,p+.001);
 const dx=bx-ax,dz=bz-az;
 const yaw=Math.atan2(dx,-dz),pitch=-Math.atan2(by-ay,Math.hypot(dx,dz));
 const roll=kind==="coaster"?Math.sin(p*TAU*4)*.31*Math.sin(p*Math.PI):kind==="rapids"?Math.sin(p*TAU*9)*.13:kind==="slide"?Math.sin(p*TAU*2)*.14:0;
 return local(x,y,z,yaw,pitch,roll);
}
export function parkRideMechanism(id,s,progress){
 const p=clamp(progress),kind=PARK_RIDES[id]?.kind;
 if(kind==="wheel")return {...toWorld(s,local(0,5.88,0)),angle:TAU*sm(p),radius:5.2};
 if(kind==="carousel")return {...toWorld(s,local(0,0,0)),angle:TAU*3*p,radius:4.3};
 if(kind==="slide")return {...toWorld(s,local(0,slide.hubY,slide.hubZ)),angle:slideTurn(p),radius:slide.radius};
 return null;
}
function localRidePose(id,p,seat){
 const kind=PARK_RIDES[id].kind;
 if(kind==="wheel"){
  const a=TAU*sm(p),dx=seat<0?0:((seat%2)-.5)*.40,dz=seat<0?0:(Math.floor(seat/2)-.5)*.34;
  return local(Math.sin(a)*5.2+dx,5.88-Math.cos(a)*5.2,dz,Math.PI,0,.05*Math.sin(a));
 }
 if(kind==="carousel"){
  const a=TAU*3*p+(seat<0?0:seat*TAU/PARK_RIDES[id].seats);
  return local(Math.sin(a)*4.3,.73+.14*Math.sin(a*2+seat*.75),Math.cos(a)*4.3,a+Math.PI/2,0,.03*Math.sin(a));
 }
 let c;
 if(kind==="slide")c=slidePose(p);
 else{
  // Favor time on the ascent; carry momentum downhill and slow again at the dock.
  const timing=kind==="coaster"?[[0,0],[.38,.28],[.58,.61],[.84,.86],[1,1]]:kind==="flume"?[[0,0],[.64,.56],[.79,.78],[1,1]]:[[0,0],[.25,.19],[.8,.84],[1,1]];
  let q=p;for(let i=1;i<timing.length;i++)if(p<=timing[i][0]){const [a,b]=timing[i-1],[d,e]=timing[i];q=mix(b,e,(p-a)/(d-a));break;}
  c=curve(track[id],q,kind);
  if(kind==="rapids"){c.y+=Math.sin(p*TAU*7)*.07*Math.sin(Math.PI*p);c.yaw+=Math.sin(p*TAU*2.5)*1.3;}
 }
 if(seat<0)return c;
 const r=kind==="rapids"?.37:0;
 const h=r?seat*TAU/PARK_RIDES[id].seats:0;
 const cross=r*Math.sin(h)+(r?0:((seat%2)-.5)*.42),row=r*Math.cos(h)+(r?0:(Math.floor(seat/2)-(PARK_RIDES[id].seats<=4?.5:1))*.42);
 return {...c,x:c.x+Math.cos(c.yaw)*cross+Math.sin(c.yaw)*row,z:c.z-Math.sin(c.yaw)*cross+Math.cos(c.yaw)*row};
}
export function parkRidePose(id,station,progress,seat=0){
 if(!Object.hasOwn(PARK_RIDES,id)||!station)return null;
 return toWorld(station,localRidePose(id,clamp(Number.isFinite(progress)?progress:0),seat));
}
export function parkRideTrack(id,station,samples=100){
 if(!Object.hasOwn(PARK_RIDES,id))return [];
 const n=clamp(Math.floor(samples)||100,2,400);
 return Array.from({length:n+1},(_,i)=>parkRidePose(id,station,i/n,-1));
}
export function parkRideDock(id,station){
 const def=PARK_RIDES[id];if(!def)return null;
 const front=def.footprint.depth/2,q=.80;
 // The line doubles back around a paved corral. The open west rail provides
 // access when the player needs to walk to a marker further up the queue.
 const queue=[[ -.5,.6],[-.5,1.7],[-.5,2.8],[-.5,3.9],[-1.65,3.9],[-2.85,3.9],[-2.85,4.85],[-2.85,5.75]].map(([x,z])=>toWorld(station,local(x,0,front+z)));
 return {board:toWorld(station,local(0,0,front-q)),exit:toWorld(station,local(2.4,0,front+1.1,Math.PI)),entry:toWorld(station,local(-3.0,0,front+5.95)),queue};
}

const BOARD_MS=2600,UNLOAD_MS=1800,DWELL_MS=1300,MAX_LINE=8,PLAYER="player";
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const yawToward=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const placement=(a,b,t)=>({...a,x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),yaw:t>=1?b.yaw:yawToward(a,b),pitch:mix(a.pitch??0,b.pitch??0,t),roll:mix(a.roll??0,b.roll??0,t)});
function walkGuest(guest,target,dt){
 const d=distance(guest,target);
 if(d<.024){guest.moving=false;guest.yaw=target.yaw;return true;}
 const pose=placement(guest,target,clamp(dt/1000*2.4/d));
 Object.assign(guest,pose,{moving:true});return dt/1000*2.4>=d;
}
function easeRange(r,start,end){return clamp((r-start)/(end-start));}
function boardingPose(st,from,seat,p){
 const dock=st.dock.board,end=parkRidePose(st.rideId,st.station,0,seat);
 if(p<.47)return placement(from,dock,sm(easeRange(p,0,.47)));
 return placement(dock,end,sm(easeRange(p,.47,1)));
}
function unloadingPose(st,seat,p){
 const start=parkRidePose(st.rideId,st.station,1,seat),dock=st.dock.board,exit=st.dock.exit;
 if(p<.52)return placement(start,dock,sm(easeRange(p,0,.52)));
 return placement(dock,exit,sm(easeRange(p,.52,1)));
}

export function createParkRideRuntime(stations,nowMs=0){
 const runtime={rides:new Map(),player:null,lastNow:Number.isFinite(nowMs)?nowMs:0};
 for(const [i,raw] of Array.from(stations??[]).entries()){
  const rideId=raw.rideId??raw.id;
  if(!Object.hasOwn(PARK_RIDES,rideId)||!finitePoint(raw)||runtime.rides.has(rideId))continue;
  const station={id:rideId,x:raw.x,z:raw.z,baseY:Number.isFinite(raw.baseY)?raw.baseY:0,yaw:Number.isFinite(raw.yaw)?raw.yaw:0};
  const dock=parkRideDock(rideId,station),key=id=>rideId+"-guest-"+id;
  const line=Array.from({length:6+i%2},(_,j)=>key(j)),guests=new Map();
  for(let j=0;j<10;j++){
   const id=key(j),[skin,gills]=PARK_GUEST_COLORS[(i*3+j)%PARK_GUEST_COLORS.length],queued=line.includes(id);
   const far=station.x+3.4+(j%2)*.66,front=PARK_RIDES[rideId].footprint.depth/2+3.5;
   const start=queued?dock.queue[j]:toWorld(station,local(far-station.x,0,front+(j%3)*.55));
   guests.set(id,{...start,id,rideId,skin,gills,moving:false,state:queued?"queue":"walking",route:[],readyAt:nowMs+2000+j*450,sway:j,queueAt:queued?j:null});
  }
  runtime.rides.set(rideId,{station,rideId,dock,guests,line,riders:[],phase:"idle",phaseAt:runtime.lastNow,readyAt:runtime.lastNow+8000+i*575,started:false});
 }
 return runtime;
}
const playerLineIndex=(rt,st)=>rt.player?.rideId!==st.rideId?-1:st.line.indexOf(PLAYER);
function removePlayer(rt){
 const st=rt.rides.get(rt.player?.rideId);if(st){st.line=st.line.filter(id=>id!==PLAYER);st.riders=st.riders.filter(r=>r.id!==PLAYER);}
 rt.player=null;
}
export function parkRidePlayerTarget(rt){
 const st=rt.rides.get(rt.player?.rideId);if(!st||rt.player.phase!=="queue")return null;
 const position=playerLineIndex(rt,st);if(position<0)return null;
 return {rideId:st.rideId,target:st.dock.queue[position],position,seatsAhead:position};
}
export function parkRidePrompt(rt,id,point){
 const st=rt.rides.get(id);if(!st||!finitePoint(point))return null;
 if(rt.player?.rideId===id){
  if(rt.player.phase!=="queue")return null;
  const q=parkRidePlayerTarget(rt);if(!q)return null;
  return (q.position===0?"You’re next":"Queue #"+(q.position+1))+" · Follow your gold marker · Interact to leave";
 }
 if(distance(st.dock.entry,point)>1.85)return null;
 return st.line.length>=MAX_LINE?"Line full · "+PARK_RIDES[id].name:"Enter queue · "+PARK_RIDES[id].name;
}
export function parkRideInteract(rt,id,{now=rt.lastNow,x,z}={}){
 const st=rt.rides.get(id);if(!st)return {handled:false};
 if(rt.player){
  if(rt.player.phase==="queue"&&rt.player.rideId===id){removePlayer(rt);return {handled:true,message:"You left the ride queue."};}
  return {handled:true,message:rt.player.phase==="queue"?"Leave your current line before joining another.":"Please remain seated until the ride stops."};
 }
 if(!finitePoint({x,z})||distance(st.dock.entry,{x,z})>1.85)return {handled:false};
 if(st.line.length>=MAX_LINE)return {handled:true,message:"The line is full. A spot will open when the next group boards."};
 st.line.push(PLAYER);rt.player={rideId:id,phase:"queue",joinedAt:now};
 return {handled:true,message:"Joined "+PARK_RIDES[id].name+" · Follow the gold marker as the line moves.",...parkRidePlayerTarget(rt)};
}
function queueWalk(st,now,dt){
 const front=PARK_RIDES[st.rideId].footprint.depth/2;
 for(const guest of st.guests.values()){
  if(guest.state==="riding"||guest.state==="boarding"||guest.state==="unloading")continue;
  if(guest.state==="queue"){
   const i=st.line.indexOf(guest.id);
   if(i<0){guest.state="walking";continue;}
   const next=guest.queueAt===null?i:Math.max(i,guest.queueAt-1);
   if(walkGuest(guest,st.dock.queue[next],dt))guest.queueAt=next;
   continue;
  }
  if(guest.route.length){
   if(walkGuest(guest,guest.route[0],dt))guest.route.shift();
   continue;
  }
  if(now<guest.readyAt){guest.moving=false;continue;}
  // Preserve one position when there is no human currently waiting. Guests
  // who can't join yet gather beside the queue sign and leave the aisle open.
  const free=st.line.includes(PLAYER)?MAX_LINE:MAX_LINE-1;
  if(st.line.length>=free){guest.state="walking";const a=guest.sway*.82;walkGuest(guest,toWorld(st.station,local(-4.2+Math.sin(a)*.60,0,front+6.1+Math.cos(a)*.64)),dt);continue;}
  if(distance(guest,st.dock.entry)>.1){walkGuest(guest,st.dock.entry,dt);continue;}
  guest.queueAt=MAX_LINE-1;st.line.push(guest.id);guest.state="queue";
 }
}
function kickOff(st,rt,now,playerPoint){
 const seats=PARK_RIDES[st.rideId].seats,riders=[];
 for(let i=0;i<seats&&i<st.line.length;i++){
  const id=st.line[i],spot=st.dock.queue[i];
  if(id===PLAYER){
   if(!finitePoint(playerPoint)||distance(spot,playerPoint)>1.12)break;
   riders.push({id,seat:i,start:{...spot,...playerPoint}});
  }else{
   const guest=st.guests.get(id);if(!guest||distance(spot,guest)>1.2)break;
   riders.push({id,seat:i,start:{...guest}});
  }
 }
 if(!riders.length)return;
 st.line.splice(0,riders.length);st.phase="boarding";st.phaseAt=now;st.riders=riders;st.started=true;
 for(const rider of riders){
  if(rider.id===PLAYER){rt.player.phase="boarding";rt.player.seat=rider.seat;rt.player.start=rider.start;}
  else st.guests.get(rider.id).state="boarding";
 }
}
function moveRideGroup(st,rt,now,playerPoint){
 const duration=PARK_RIDES[st.rideId].durationMs;
 if(st.phase==="idle"){
  if(now>=st.readyAt)kickOff(st,rt,now,playerPoint);
  if(st.phase==="idle")return null;
 }
 let completed=null;
 if(st.phase==="boarding"&&now>=st.phaseAt+BOARD_MS){st.phaseAt+=BOARD_MS;st.phase="riding";}
 if(st.phase==="riding"&&now>=st.phaseAt+duration){st.phaseAt+=duration;st.phase="unloading";}
 if(st.phase==="unloading"&&now>=st.phaseAt+UNLOAD_MS){
  for(const rider of st.riders){
   if(rider.id===PLAYER){rt.player=null;completed={phase:"idle",rideId:st.rideId,completedRideId:st.rideId,pose:st.dock.exit,safeExit:st.dock.exit,message:"You rode "+PARK_RIDES[st.rideId].name+"!"};continue;}
   const guest=st.guests.get(rider.id),front=PARK_RIDES[st.rideId].footprint.depth/2;
   // Continue down the exit path and loop via the public plaza, not through
   // the line or through the footprint of the next ride.
   Object.assign(guest,st.dock.exit,{state:"walking",readyAt:now+1900+rider.seat*270,route:[
    toWorld(st.station,local(3.1,0,front+3.2)),toWorld(st.station,local(1.5,0,front+6.4)),toWorld(st.station,local(-1.8,0,front+6.7)),st.dock.entry,
   ]});
  }
  st.riders=[];st.phase="idle";st.readyAt=now+DWELL_MS;return completed;
 }
 const p=clamp((now-st.phaseAt)/(st.phase==="boarding"?BOARD_MS:st.phase==="riding"?duration:UNLOAD_MS));
 for(const rider of st.riders){
  const pose=st.phase==="boarding"?boardingPose(st,rider.start,rider.seat,p):st.phase==="riding"?parkRidePose(st.rideId,st.station,p,rider.seat):unloadingPose(st,rider.seat,p);
  if(rider.id===PLAYER){rt.player.phase=st.phase;completed={phase:st.phase,rideId:st.rideId,seat:rider.seat,pose,safeExit:st.dock.exit};}
  else Object.assign(st.guests.get(rider.id),pose,{state:st.phase,moving:st.phase!=="riding"});
 }
 return completed;
}
export function tickParkRides(rt,{now=rt.lastNow,x,z,active=true}={}){
 if(!Number.isFinite(now))now=rt.lastNow;
 now=Math.max(rt.lastNow,now);const dt=Math.min(125,now-rt.lastNow);rt.lastNow=now;
 const playerPoint={x,z};let out=null;
 if(!active){
  const st=rt.rides.get(rt.player?.rideId),wasRiding=rt.player&&rt.player.phase!=="queue";removePlayer(rt);
  return wasRiding?{phase:"idle",rideId:st.rideId,pose:st.dock.exit,safeExit:st.dock.exit}:{phase:"idle"};
 }
 const waiting=parkRidePlayerTarget(rt);
 if(waiting&&finitePoint(playerPoint)){
  const state=rt.rides.get(waiting.rideId),entry=state.dock.entry;
  if(Math.min(distance(playerPoint,waiting.target),distance(playerPoint,entry),distance(playerPoint,state.dock.board))>7.2){removePlayer(rt);out={phase:"idle",message:"You walked away from the ride queue."};}
 }
 for(const st of rt.rides.values()){
  queueWalk(st,now,dt);
  const p=moveRideGroup(st,rt,now,playerPoint);
  if(p)out=p;
 }
 return out??(rt.player?.phase==="queue"?{phase:"queue",...parkRidePlayerTarget(rt)}:{phase:"idle"});
}
export function parkRideGuests(rt){return [...rt.rides.values()].flatMap(st=>[...st.guests.values()]);}
export function parkRideVehicles(rt){
 return [...rt.rides.values()].map(st=>{
  const progress=st.phase==="riding"?clamp((rt.lastNow-st.phaseAt)/PARK_RIDES[st.rideId].durationMs):st.phase==="unloading"?1:0;
  return {id:st.rideId,rideId:st.rideId,station:st.station,phase:st.phase,progress,pose:parkRidePose(st.rideId,st.station,progress,-1)};
 });
}
