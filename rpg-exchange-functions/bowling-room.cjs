"use strict";
const {randomBytes,randomUUID}=require("node:crypto");
const {scoreGame}=require("./bowling-score.cjs");
module.exports=function({db,onCall,FieldValue,fail}){
 const core=import("./bowling-core.mjs"),modes=import("./bowling-modes.mjs");
 const blank=()=>Array.from({length:10},()=>({rolls:[]}));
 const validCode=s=>typeof s==="string"&&/^[A-F0-9]{8}$/.test(s);
 return onCall({region:"us-central1",maxInstances:10},async req=>{
 const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in to play online.");
 const {action,code,pins,seq,shot,environment}=req.data??{};
 const c=action==="create"?randomBytes(4).toString("hex").toUpperCase():code;
 if(!validCode(c))fail("invalid-argument","Invalid room code.");
 const ref=db.doc("bowlingRooms/"+c),user=db.doc("users/"+uid),M=await core;
 return db.runTransaction(async tx=>{
 const [u,snap,career]=await Promise.all([tx.get(user),tx.get(ref),tx.get(user.collection("bowlingCareer").doc("progress"))]);
 const a=u.data();if(!a||(a.status??"active")!=="active"||a.role==="banned")fail("permission-denied","Active account required.");
 const player=()=>({uid,gameId:randomUUID(),name:String(a.auth?.displayName||req.auth.token.name||"Bowler").slice(0,60),frames:blank(),frame:0,standing:10,mask:1023,gear:career.data()?.equipped??"classic",accessories:career.data()?.accessories??{shoes:"shoes-house",glove:"glove-none"},done:false});
 if(action==="create"){if(snap.exists)fail("aborted","Room collision; retry.");const G=await modes;const env={city:environment?.city??0,lane:environment?.lane??"classic",oil:environment?.oil??"house"};if(!Number.isInteger(env.city)||env.city<0||env.city>=G.CITIES.length||!G.LANE_STYLES.some(x=>x[0]===env.lane)||!G.OIL_PATTERNS.some(x=>x[0]===env.oil))fail("invalid-argument","Invalid bowling environment.");const room={code:c,host:uid,environment:env,phase:"lobby",players:[player()],active:0,seq:0,events:[],expires:Date.now()+6*3600000};tx.create(ref,room);return room;}
 if(!snap.exists||snap.data().expires<Date.now())fail("not-found","Room missing or expired.");
 const room=snap.data(),idx=room.players.findIndex(p=>p.uid===uid);
 if(action==="join"){if(idx>=0)return room;if(room.phase!=="lobby"||room.players.length>=4)fail("failed-precondition","Room is full or has started.");room.players.push(player());}
 else{if(idx<0)fail("permission-denied","Join the room first.");
 if(action==="get")return room;
 if(action==="leave"){if(room.phase==="lobby"){room.players.splice(idx,1);if(!room.players.length){tx.delete(ref);return {phase:"closed"};}if(room.host===uid)room.host=room.players[0].uid;}else room.phase="closed";}
 else if(action==="start"){if(room.host!==uid||room.phase!=="lobby"||room.players.length<2)fail("failed-precondition","Host needs at least two players.");room.phase="playing";}
 else if(action==="roll"){
  if(!Number.isInteger(seq)||seq<0)fail("invalid-argument","Invalid sequence.");
  if(seq<room.seq&&room.events[seq]?.uid===uid)return room;
  if(room.phase!=="playing")fail("failed-precondition","Room not playing.");
  if(room.seq!==seq||room.active!==idx)fail("failed-precondition","Not your turn or stale roll.");
  const p=room.players[idx];if(!Number.isInteger(pins)||pins<0||pins>p.standing)fail("invalid-argument","Invalid pin count.");
  const f=p.frames.map(x=>x.rolls),old=p.frame,standing=p.standing,ball=f[old].length,mask=p.mask??((1<<standing)-1);const bitCount=n=>n.toString(2).replace(/0/g,"").length;const remainingMask=shot?.remainingMask;if(!Number.isInteger(remainingMask)||remainingMask<0||remainingMask>1023||(remainingMask&mask)!==remainingMask||bitCount(remainingMask)!==standing-pins)fail("invalid-argument","Invalid remaining pin rack.");if(shot?.mask!==mask)fail("failed-precondition","Stale starting rack.");const G=await modes,g=G.gearStats(shot?.gear,shot?.accessories),owned=career.data()?.gear??["classic"];if(g.id!==shot?.gear||!owned.includes(g.id))fail("permission-denied","Bowling ball not owned.");for(const slot of ["shoes","glove"]){const item=G.ACCESSORIES.find(x=>x[0]===g[slot]);if(!item||item[2]>0&&!owned.includes(item[0])||shot?.accessories?.[slot]!==g[slot])fail("permission-denied","Bowling accessory not owned.");}p.gear=g.id;p.accessories={shoes:g.shoes,glove:g.glove};
  const r=M.nextRoll(f,old,pins);p.frames=f.map(rolls=>({rolls}));p.frame=r.frame;p.standing=r.reset?10:standing-pins;p.mask=r.reset?1023:remainingMask;p.done=r.done;
  const safe=(n,min,max,def)=>typeof n==="number"&&Number.isFinite(n)?Math.min(max,Math.max(min,n)):def;
  room.events.push({uid,idx,seq:room.seq,frame:old,ball,standing,pins,shot:{mask,remainingMask,gear:g.id,accessories:p.accessories,position:safe(shot?.position,-100,100,0),dx:safe(shot?.dx,-1000,1000,0),dy:safe(shot?.dy,10,1500,150),ms:safe(shot?.ms,16,3000,85)}});room.seq++;
  if(room.players.every(q=>q.done)){room.phase="done";for(const q of room.players)q.score=scoreGame(q.frames.map(x=>x.rolls));}
  else if(r.done||r.frame!==old){let n=(idx+1)%room.players.length;while(room.players[n].done)n=(n+1)%room.players.length;room.active=n;}
 }else fail("invalid-argument","Unknown room action.");
 }
 room.expires=Date.now()+6*3600000;tx.set(ref,room);return room;
 });
 });
};
