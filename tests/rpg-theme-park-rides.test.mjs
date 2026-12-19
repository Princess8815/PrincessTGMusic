import test from "node:test";
import assert from "node:assert/strict";
import {PARK_RIDES,parkRidePose,parkRideTrack,parkRideMechanism,parkRideDock,createParkRideRuntime,tickParkRides,parkRideInteract,parkRidePrompt,parkRideVehicles,parkRideGuests,parkRidePlayerTarget} from "../rpg/script/theme-park-rides.js";
const station=id=>({id,x:45,z:32,baseY:1.25,yaw:0}),at=p=>({x:p.x,z:p.z}),key=id=>station(id);
const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),supported=Object.keys(PARK_RIDES);
test("six distinct scenic trajectories stay bounded and support translated, rotated stations",()=>{
 assert.equal(supported.length,6);assert.equal(new Set(Object.values(PARK_RIDES).map(r=>r.kind)).size,supported.length);
 for(const id of supported){
  const s=station(id),d=PARK_RIDES[id],path=parkRideTrack(id,s,200),peak=Math.max(...path.map(q=>q.y));
  assert.ok(path.every(p=>Object.values(p).every(Number.isFinite)));
  assert.ok(path.every(p=>Math.abs(s.x-p.x)<d.footprint.width/2&&Math.abs(p.z-s.z)<d.footprint.depth/2));
  assert.ok(peak-s.baseY>(d.kind==="rapids"?.2:d.kind==="carousel"?.6:3));
  assert.ok(new Set(path.map(p=>p.x.toFixed(2)+","+p.z.toFixed(2))).size>5);
  assert.ok(parkRideDock(id,s).queue.length>=8);
  const p=parkRidePose(id,s,.33,0),r=parkRidePose(id,{...s,yaw:Math.PI/2},.33,0);
  assert.ok(Math.abs((r.x-s.x)-(p.z-s.z))<1e-9);assert.ok(Math.abs((r.z-s.z)+(p.x-s.x))<1e-9);
  assert.notDeepEqual(parkRidePose(id,s,.36,0),parkRidePose(id,s,.36,1));
 }
 assert.deepEqual(parkRideTrack("made up",station("made up")),[]);
});
test("serpent wheel motion and track agree; the front-running gondola stays inside the ring",()=>{
 const s=station("serpent-wheel-slide");
 for(const p of [.14,.24,.35,.45,.56]){
  const a=parkRideMechanism(s.id,s,p),b=parkRidePose(s.id,s,p,-1);
  assert.ok(Math.abs(b.x-(a.x+Math.sin(a.angle)*a.radius))<1e-7);
  assert.ok(Math.abs(b.y-(a.y-Math.cos(a.angle)*a.radius))<1e-7);
  assert.ok(Math.abs(b.z-a.z)<1e-7);
 }
 const top=parkRidePose(s.id,s,.35,-1),exit=parkRidePose(s.id,s,1,-1);
 assert.ok(top.y>exit.y+10);assert.ok(exit.z>s.z+6);
});
test("all six rides admit FIFO guests, move the player through boarding, and return them to a safe distinct exit",()=>{
 for(const id of supported){
  const st=key(id),rt=createParkRideRuntime([st],0),dock=parkRideDock(id,st);let pp=at(dock.entry),last=null;
  assert.match(parkRidePrompt(rt,id,pp),/Enter queue/);
  assert.equal(parkRideInteract(rt,id,{now:1,...pp}).position,6);
  let state,boards,rides,unloads,steps=0;
  for(let now=0;now<=175000;now+=50){
   const a=parkRidePlayerTarget(rt);
   if(a){last=a.position;pp=at(a.target);}
   state=tickParkRides(rt,{now,...pp,active:true});
   if(state.pose){pp=at(state.pose);steps++;}
   if(state.phase==="boarding")boards=state;
   if(state.phase==="riding"&&!rides)rides=state;
   if(state.phase==="unloading")unloads=state;
   if(state.completedRideId)break;
  }
  assert.ok(boards&&rides&&unloads,id);assert.ok(last<6,id);assert.ok(steps>80,id);
  assert.equal(state.completedRideId,id);assert.equal(state.phase,"idle");assert.deepEqual(state.pose,dock.exit);
  assert.ok(delta(boards.pose,dock.exit)>1);
 }
});
test("NPCs join and traverse real queues, board and ride, disembark, and cycle back with stable identities",()=>{
 const id=supported[0],s=station(id),rt=createParkRideRuntime([s],0),first=parkRideGuests(rt).map(g=>({...g})),p=parkRideDock(id,s).entry;
 const seen=new Set(),moved=new Set();
 for(let t=0;t<95000;t+=60){
  tickParkRides(rt,{now:t,...at(p)});
  const vehicles=parkRideVehicles(rt);assert.equal(vehicles.length,1);assert.equal(vehicles[0].rideId,id);
  for(const [i,g] of parkRideGuests(rt).entries()){
   seen.add(g.state);if(delta(g,first[i])>1)moved.add(g.id);assert.equal(g.id,first[i].id);
  }
 }
 for(const phase of ["queue","boarding","riding","unloading","walking"])assert.ok(seen.has(phase));
 assert.equal(moved.size,10);
});
test("walking away leaves your spot, ignoring interactions mid-ride cannot skip or teleport, and out-of-scene clears ride state",()=>{
 const s=station(supported[2]),rt=createParkRideRuntime([s],0),id=s.id,p=parkRideDock(id,s).entry;
 assert.equal(parkRideInteract(rt,id,{now:0,x:0,z:0}).handled,false);
 assert.ok(parkRideInteract(rt,id,{now:0,...at(p)}).handled);
 assert.match(tickParkRides(rt,{now:3,x:0,z:0}).message,/walked away/);assert.equal(parkRidePlayerTarget(rt),null);
 assert.ok(parkRideInteract(rt,id,{now:3,...at(p)}).handled);
 let state;
 for(let now=3;now<90000;now+=60){
  state=tickParkRides(rt,{now,...at(parkRidePlayerTarget(rt)?.target??p)});
  if(state.phase==="boarding")break;
 }
 assert.equal(state.phase,"boarding");assert.match(parkRideInteract(rt,id,{now:rt.lastNow,...at(p)}).message,/remain seated/);
 const e=tickParkRides(rt,{now:rt.lastNow+1,active:false});
 assert.equal(e.phase,"idle");assert.deepEqual(e.safeExit,parkRideDock(id,s).exit);assert.equal(rt.player,null);
});
