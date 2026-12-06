import test from "node:test";
import assert from "node:assert/strict";
import {defaultMilestones,validateMilestones,validateDesign,proceduralDesign,progressivePlan,campaignBand,movementTutorial,isMovementTutorial,initialBoard,settleLight,applyMove,slideDestination,difficulty,shinyChance,fruiterChance,BANANA_TROPHY} from "../../../script/shiny-light-core.mjs";
import {shinyGameAction,shinyEditorAction} from "../shiny-light.mjs";
const tile=(i,type,more={})=>({i,type,...more});
const map=(tiles,stars=[1,2,3],coin=null,w=5,h=5)=>validateDesign({title:"test",width:w,height:h,tiles,stars,coin},1000,defaultMilestones(),false);
const light=d=>settleLight(d,initialBoard(d));
test("RGB adds red and green; exact color gates and filters",()=>{
 const d=map([tile(0,"source",{dir:1,power:3}),tile(1,"changer",{color:1}),tile(2,"changer",{color:2}),tile(3,"colorDoor",{color:3}),tile(4,"coloredFruit",{color:3})]);
 assert.equal(light(d).won,true);
 const bad={...d,tiles:d.tiles.map(t=>t.i===3?{...t,color:5}:t)};assert.equal(light(bad).won,false);
 const f=map([tile(0,"source",{dir:1}),tile(1,"changer",{color:3}),tile(2,"filter",{color:1}),tile(3,"colorDoor",{color:2}),tile(4,"coloredFruit",{color:2})]);assert.equal(light(f).won,true);
});
test("ice pushes only on its axis; mirrors rotate and movable pieces slide only on their axis",()=>{
 const d=map([tile(0,"source",{dir:1}),tile(1,"ice",{axis:"h"}),tile(4,"fruit"),tile(10,"movingMirror",{axis:"h"})],[5,6,7]);
 assert.equal(light(d).board.tiles.find(t=>t.type==="ice").i,3);
 assert.throws(()=>applyMove(d,initialBoard(d),{kind:"move",i:1,dir:1}));
 assert.throws(()=>applyMove(d,initialBoard(d),{kind:"move",i:10,dir:0}));
 const moved=applyMove(d,initialBoard(d),{kind:"move",i:10,dir:1});assert.ok(moved.board.tiles.some(t=>t.i===11&&t.type==="movingMirror"));
 const v={...d,tiles:d.tiles.map(t=>t.type==="ice"?{...t,axis:"v"}:t)};assert.equal(light(v).board.tiles.find(t=>t.type==="ice").i,1);
});
test("latched and continuous switches, intensity and multi-condition doors",()=>{
 const d=map([tile(0,"source",{dir:1,power:3}),tile(1,"button",{id:"A"}),tile(2,"buttonDoor",{id:"A"}),tile(3,"lightDoor",{power:3}),tile(4,"fruit")]);const r=light(d);assert.equal(r.won,true);assert.deepEqual(r.board.latched,["A"]);
 const q=map([tile(0,"source",{dir:1,power:3}),tile(1,"continuous",{id:"B"}),tile(2,"changer",{color:1}),tile(3,"multiDoor",{buttons:["B"],power:3,color:1}),tile(4,"fruit")]);assert.equal(light(q).won,true);assert.deepEqual(light(q).continuous,["B"]);
 const inv=map([tile(0,"source",{dir:1}),tile(1,"button",{id:"A"}),tile(2,"invertedDoor",{id:"A"}),tile(4,"fruit")]);assert.equal(light(inv).won,false);
 const pow=map([tile(0,"source",{dir:1,power:2}),tile(1,"dampener",{power:1}),tile(2,"amplifier",{power:3}),tile(3,"lightDoor",{power:4}),tile(4,"fruit")]);assert.equal(light(pow).won,true);
});
test("T and cross beams emit distinct outgoing branches and fruit must be simultaneous",()=>{
 const d=map([tile(10,"source",{dir:1}),tile(12,"tee"),tile(2,"fruit"),tile(22,"fruit")],[7,17,11]);assert.equal(light(d).won,true);
 const cross=map([...d.tiles.filter(t=>t.type!=="tee"),tile(12,"cross"),tile(14,"fruit")],[7,17,11]);assert.equal(light(cross).won,true);
 const tee={...cross,tiles:cross.tiles.map(t=>t.type==="cross"?{...t,type:"tee"}:t)};assert.equal(light(tee).won,false);
});
test("portals, rotating portals, linked mirrors and black-hole resets",()=>{
 const d=map([tile(0,"source",{dir:1}),tile(1,"portal",{id:"P"}),tile(20,"portal",{id:"P"}),tile(24,"fruit")],[1,20,23]);assert.equal(light(d).won,true);
 const q=map([tile(0,"source",{dir:1}),tile(1,"rotatingPortal",{id:"P",dir:0}),tile(10,"rotatingPortal",{id:"P",dir:1}),tile(20,"fruit")],[1,10,15]);assert.equal(light(q).won,true);
 const linked=map([tile(0,"source",{dir:1}),tile(4,"linked",{id:"L",dir:0}),tile(24,"linked",{id:"L",dir:1}),tile(20,"fruit")],[1,9,23]);const r=applyMove(linked,initialBoard(linked),{kind:"rotate",i:4});assert.deepEqual(r.board.tiles.filter(t=>t.type==="linked").map(t=>t.dir),[1,2]);
 const black=map([tile(0,"source",{dir:1}),tile(1,"mirror",{dir:0}),tile(6,"blackHole"),tile(24,"fruit")],[2,3,4]);const z=applyMove(black,initialBoard(black),{kind:"rotate",i:1});assert.equal(z.black,true);assert.deepEqual(z.board,initialBoard(black));
});
test("combiner merges separate directions and adds intensity",()=>{
 const d=map([tile(14,"source",{dir:1,power:2}),tile(15,"cross"),tile(1,"mirror",{dir:0}),tile(4,"mirror",{dir:1}),tile(18,"combiner",{dir:1}),tile(19,"lightDoor",{power:4}),tile(20,"fruit")],[8,16,20],null,7,5);
 assert.equal(light(d).won,true);
 const bad={...d,tiles:d.tiles.map(t=>t.i===4?{...t,dir:0}:t)};assert.equal(light(bad).won,false);
});
test("procedural fallback solvability, grid range and difficulty schedule",()=>{
 for(const l of [...Array.from({length:250},(_,i)=>i+1),1000,10000,1000000]){
  const solved=proceduralDesign(l,defaultMilestones(),true),r=light(solved);assert.ok(solved.width>=3&&solved.width<=15);assert.equal(r.won,true);assert.equal(r.stars.length,3);assert.equal(light(proceduralDesign(l)).won,false);
 }
 assert.equal(difficulty(14),"normal");assert.equal(difficulty(24),"hard");assert.equal(difficulty(29),"super-hard");assert.equal(difficulty(34),"hard");assert.equal(difficulty(39),"super-hard");
 assert.equal(shinyChance(10),0);assert.equal(shinyChance(11),.05);assert.equal(shinyChance(100),.05);assert.ok(fruiterChance(2)>fruiterChance(1));
});
test("trusted reward commits are idempotent, replay/reset cannot duplicate coins and stars reset",async()=>{
 const uid="test-user",user="users/"+uid,root="docs",wp=user+"/wallets/starCoins";
 const design=map([tile(0,"source",{dir:1}),tile(2,"fruit")],[1,2,4],1,3,3);
 const json=x=>({fields:{payload:{stringValue:JSON.stringify(x)}},updateTime:"0"});
 const docs=new Map([[user,{fields:{status:{stringValue:"active"},role:{stringValue:"user"}},updateTime:"0"}],["shinyLightLevels/1",json(design)]]);
 let commits=0;
 const read=async k=>docs.get(k)||null,commit=async writes=>{commits++;for(const w of writes){if(w.update)docs.set(w.update.name.slice(root.length+1),{fields:w.update.fields,updateTime:String(commits)});if(w.delete)docs.delete(w.delete.slice(root.length+1));}return true;};
 const call=(kind,n,revision,extra={})=>shinyGameAction({read,commit,root,uid,input:{kind,requestId:"00000000-0000-4000-8000-"+String(n).padStart(12,"0"),revision,...extra},rng:()=>.99});
 let r=await call("state",0,0);assert.equal(r.wallet,0);
 r=await call("check",1,0);assert.equal(r.coins,11);assert.equal(r.state.totalStars,2);assert.equal(r.wallet,11);
 const prior=commits;r=await call("check",1,0);assert.equal(r.wallet,11);assert.equal(commits,prior);
 r=await call("resetCampaign",2,1);assert.equal(r.state.totalStars,0);assert.equal(r.wallet,11);
 r=await call("check",3,2);assert.equal(r.state.totalStars,2);assert.equal(r.coins,0);assert.equal(r.wallet,11);
 assert.equal(Number(docs.get(wp).fields.balance.integerValue),11);
 await assert.rejects(()=>shinyEditorAction({read,commit,root,uid,input:{action:"publish",level:1,design}}),/Administrator/);
});

test("glass walls transmit beams but block sliding pieces and light-pushed ice",()=>{
 const d=map([tile(0,"source",{dir:1}),tile(2,"glassWall"),tile(4,"fruit"),tile(10,"movingMirror",{axis:"h"}),tile(13,"glassWall")],[1,2,3]);
 assert.equal(light(d).won,true);
 assert.equal(slideDestination(d,initialBoard(d),10,12),12);
 assert.throws(()=>slideDestination(d,initialBoard(d),10,14));
 assert.throws(()=>slideDestination(d,initialBoard(d),10,15));
 assert.throws(()=>slideDestination(d,initialBoard(d),2,3));
 assert.equal(applyMove(d,initialBoard(d),{kind:"move",i:10,to:12}).board.tiles.find(x=>x.type==="movingMirror").i,12);
 const ice=map([tile(0,"source",{dir:1}),tile(1,"ice",{axis:"h"}),tile(3,"glassWall"),tile(4,"fruit")],[5,6,7]);
 assert.equal(light(ice).board.tiles.find(x=>x.type==="ice").i,2);
 assert.equal(light(ice).won,false);
 const movable=map([tile(0,"source",{dir:1}),tile(2,"movingGlassWall",{axis:"h"}),tile(4,"fruit")],[1,2,3]);
 assert.equal(light(movable).won,true);
 assert.equal(applyMove(movable,initialBoard(movable),{kind:"move",i:2,to:3}).board.tiles.find(x=>x.type==="movingGlassWall").i,3);
});

test("community creators can share maps; promotion snapshots the saved original and requires staff",async()=>{
 const root="docs",id="00000000-0000-4000-8000-000000000002",docs=new Map(),writes=[];
 for(const [uid,role] of [["alice","user"],["bob","user"],["admin","admin"]])docs.set("users/"+uid,{updateTime:"0",fields:{role:{stringValue:role},status:{stringValue:"active"}}});
 const read=async k=>docs.get(k)||null,commit=async batch=>{writes.push(batch);for(const w of batch){if(w.update)docs.set(w.update.name.slice(root.length+1),{fields:w.update.fields,updateTime:String(writes.length)});if(w.delete)docs.delete(w.delete.slice(root.length+1));}return true;};
 const call=(uid,input)=>shinyEditorAction({root,uid,input,read,commit,makeId:()=>id,list:async()=>({documents:[{...docs.get("shinyLightCommunityLevels/"+id),name:root+"/shinyLightCommunityLevels/"+id}]})});
 const d=map([tile(0,"source",{dir:1}),tile(2,"fruit")],[1,2,4],null,3,3);
 assert.equal((await call("alice",{action:"saveCommunity",design:d})).id,id);
 assert.equal((await call(null,{action:"loadCommunity",id})).authorUid,"alice");
 assert.equal((await call(null,{action:"browse"})).levels[0].id,id);
 await assert.rejects(()=>call("bob",{action:"saveCommunity",id,design:d}),/own levels/);
 await assert.rejects(()=>call("alice",{action:"promote",id,level:1}),/Administrator/);
 await assert.rejects(()=>call("alice",{action:"milestones",milestones:defaultMilestones()}),/Administrator/);
 await call("admin",{action:"promote",id,level:1});
 const official=docs.get("shinyLightLevels/1").fields;
 assert.equal(official.authorUid.stringValue,"alice");assert.equal(official.sourceCommunityId.stringValue,id);
 await call("alice",{action:"saveCommunity",id,design:{...d,title:"Changed"}});
 assert.equal((await call(null,{action:"load",level:1})).design.title,d.title);
 await call("alice",{action:"deleteCommunity",id});assert.ok(docs.has("shinyLightLevels/1"));
});
test("Banana trophy unlocks only after campaign level 1000 is cleared and survives reset",async()=>{
 const root="docs",uid="player",user="users/"+uid,path=user+"/privateGames/shinyLight",tp=user+"/trophies/"+BANANA_TROPHY[0];
 const d=map([tile(0,"source",{dir:1}),tile(2,"fruit")],[1,2,4],null,3,3),json=x=>({fields:{payload:{stringValue:JSON.stringify(x)}},updateTime:"0"});
 const docs=new Map([[user,{updateTime:"0",fields:{role:{stringValue:"user"},status:{stringValue:"active"}}}],[path,json({state:{level:1000,cleared:999,revision:0,generation:0,totalStars:0,map:d,board:initialBoard(d),won:false,stars:[]}})]]);
 let n=0;const read=async k=>docs.get(k)||null,commit=async batch=>{n++;for(const w of batch)if(w.update)docs.set(w.update.name.slice(root.length+1),{fields:w.update.fields,updateTime:String(n)});return true;};
 const call=(kind,i,revision)=>shinyGameAction({root,uid,read,commit,rng:()=>.999,input:{kind,revision,requestId:"00000000-0000-4000-8000-"+String(i).padStart(12,"0")}});
 await call("state",0,0);assert.equal(docs.has(tp),false);
 let r=await call("check",1,0);assert.ok(r.rewards.includes(BANANA_TROPHY[0]));assert.ok(docs.has(tp));assert.equal(docs.has(user+"/axolotls/"+BANANA_TROPHY[0]),false);
 r=await call("resetCampaign",2,1);assert.equal(r.state.cleared,0);assert.equal(r.state.totalStars,0);assert.ok(docs.has(tp));assert.equal(r.rewards.length,0);
});

test("all 250 campaign levels start unsolved and have a legal three-star action sequence",()=>{
 const counts=[];
 for(let level=1;level<=250;level++){
  const p=progressivePlan(level),start=initialBoard(p.initial);
  let r=settleLight(p.initial,start);assert.equal(r.won,false,"initial "+level);
  assert.deepEqual(proceduralDesign(level),p.initial);
  for(const action of p.moves){assert.equal(r.won,false,"premature finish "+level);r=applyMove(p.initial,r.board,action);assert.ok(!r.black&&!r.unstable,"stable "+level);}
  assert.equal(r.won,true,"finish "+level);assert.equal(r.stars.length,3,"stars "+level);counts.push(p.moves.length);
 }
 assert.equal(counts[0],1);assert.equal(counts[1],1);
 for(let start=0;start<200;start+=50){const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;assert.ok(mean(counts.slice(start+50,start+100))>mean(counts.slice(start,start+50)));}
 assert.ok(counts[249]>=20);
});
test("tutorials isolate rotation and movement, even with legacy unlock config",()=>{
 const old=validateMilestones({...defaultMilestones(),movingBarrier:5});
 assert.equal(old.movingBarrier,2);
 const a=progressivePlan(1,old),b=progressivePlan(2,old);
 assert.equal(a.moves.length,1);assert.equal(a.moves[0].kind,"rotate");assert.equal(a.initial.tiles.filter(t=>t.type==="mirror").length,1);
 assert.equal(b.moves.length,1);assert.equal(b.moves[0].kind,"move");assert.equal(b.initial.tiles.filter(t=>t.type==="movingBarrier").length,1);
 assert.equal(b.initial.tiles.some(t=>t.type==="mirror"),false);
 assert.equal(campaignBand(251),"Endless campaign");
});

test("fixed level 2 teaches movement with a centered barrier",()=>{
 const p=movementTutorial();assert.equal(p.initial.width,5);assert.equal(p.initial.tiles.find(t=>t.type==="movingBarrier").i,12);
 assert.equal(p.initial.tiles.find(t=>t.type==="movingBarrier").axis,"v");
 assert.equal(isMovementTutorial(p.initial),true);assert.equal(isMovementTutorial(proceduralDesign(1)),false);
 for(const to of [7,17]){const r=applyMove(p.initial,initialBoard(p.initial),{kind:"move",i:12,to});assert.equal(r.won,true);assert.equal(r.stars.length,3);}
});
test("old saved level 2 and incompatible official map cannot suppress movement lesson",async()=>{
 const uid="tutorial-player",root="docs",user="users/"+uid,path=user+"/privateGames/shinyLight",wallet=user+"/wallets/starCoins";
 const old=proceduralDesign(1),json=x=>({fields:{payload:{stringValue:JSON.stringify(x)}},updateTime:"0"});
 const docs=new Map([[user,{updateTime:"0",fields:{status:{stringValue:"active"},role:{stringValue:"user"}}}],[wallet,{updateTime:"0",fields:{balance:{integerValue:"55"}}}],["shinyLightLevels/2",json(old)],[path,json({state:{level:2,cleared:1,revision:7,generation:0,totalStars:3,map:old,board:initialBoard(old),won:false,stars:[]}})]]);
 let n=0;const read=async k=>docs.get(k)||null,commit=async batch=>{n++;for(const w of batch)if(w.update)docs.set(w.update.name.slice(root.length+1),{fields:w.update.fields,updateTime:String(n)});return true;};
 const call=(kind,i,revision,extra={})=>shinyGameAction({root,uid,read,commit,rng:()=>.99,input:{kind,revision,requestId:"00000000-0000-4000-8000-"+String(i).padStart(12,"0"),...extra}});
 let r=await call("state",0,0);assert.equal(r.state.revision,8);assert.equal(r.state.cleared,1);assert.equal(r.state.totalStars,3);assert.equal(r.wallet,55);assert.equal(r.state.board.tiles.find(t=>t.type==="movingBarrier").i,12);
 r=await call("retry",1,8);assert.equal(r.state.board.tiles.find(t=>t.type==="movingBarrier").i,12);
 r=await call("move",2,9,{i:12,to:7});assert.equal(r.state.won,true);assert.equal(r.state.cleared,2);assert.equal(r.state.totalStars,6);
 assert.deepEqual(JSON.parse(docs.get("shinyLightLevels/2").fields.payload.stringValue),old);
});

test("advanced campaign solutions use diverse movable optics and glass interlocks",()=>{
 const moved=new Set();
 for(let level=35;level<=250;level++){
  const p=progressivePlan(level);let r=settleLight(p.initial,initialBoard(p.initial));
  for(const a of p.moves){if(a.kind==="move")moved.add(r.board.tiles.find(t=>t.i===a.i).type);r=applyMove(p.initial,r.board,a);}
  assert.ok(r.won&&r.stars.length===3);
 }
 for(const type of ["movingBarrier","movingMirror","movingOneWay","movingTee","movingCross","movingChanger","movingFilter","movingDampener","movingAmplifier","movingGlassWall"])assert.ok(moved.has(type),type);
});

test("five gentle tutorials introduce moving mirrors and glass before more involved puzzles",()=>{
 const expected=[["rotate"],["move"],["move"],["move","rotate"],["move","move"]];
 const old=validateMilestones({...defaultMilestones(),movingMirror:8,movingGlassWall:7});
 for(let l=1;l<=5;l++){const p=progressivePlan(l,old);assert.deepEqual(p.moves.map(a=>a.kind),expected[l-1]);assert.equal(campaignBand(l),"Tutorial");}
 for(let l=6;l<=24;l++){const p=progressivePlan(l);assert.ok(p.moves.length>=4,"level "+l);assert.ok(p.moves.filter(a=>a.kind==="move").length>=2,"slides "+l);assert.ok(p.initial.tiles.some(t=>t.type==="movingMirror"),"mirror "+l);}
});
