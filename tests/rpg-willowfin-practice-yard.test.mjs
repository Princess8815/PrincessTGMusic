import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PRACTICE_YARD,PRACTICE_BOARD,FIRING_LINE,practiceAllows,practiceArrowImpact,practiceBlocked,drawPracticeYard} from "../rpg/script/willowfin-practice-yard.js";
import {loadWorld,canOccupy,regionAt} from "../rpg/script/world.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {ExpeditionWindow,areaAtGlobal} from "../rpg/script/expedition.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import {ballisticArrowStep} from "../rpg/script/archery.js";
import {Combat,createEnemies,attackPathClear} from "../rpg/script/combat.js";

test("Willowfin's original dummies move outside town into a reachable three-lane yard",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize;
  const p={mapId:"outside",x:34.5*t,y:23.5*t,paidMembership:false};
  prepareWorldAssets(w);new ExpeditionWindow(w).attach(p,{deferLadders:true});
  const yard=w.enemySpawns.filter(s=>s.trainingStyle);
  assert.equal(yard.length,9);
  assert.deepEqual(yard.filter(s=>s.trainingStyle==="melee").map(s=>s.id),["town-dummy-1","town-dummy-2","town-dummy-3"]);
  assert.deepEqual(yard.filter(s=>s.trainingStyle==="ranged").map(s=>s.trainingDistance),[4,7,10]);
  assert.ok(!w.enemySpawns.some(s=>s.id.startsWith("town-dummy-")&&s.y>=22));
  for(const s of yard){
   const x=(s.x+.5)*t,y=(s.y+.5)*t;
   assert.equal(regionAt(w,y,x),PRACTICE_YARD.name);
   assert.equal(areaAtGlobal(x/t,y/t).memberOnly,false);
   assert.ok(canOccupy(w,x,y,10));
   assert.ok(!w.portals.some(o=>Math.hypot(o.x-s.x,o.y-s.y)<1));
   assert.ok(!w.buildings.some(b=>s.x>=b.x&&s.x<b.x+b.width&&s.y>=b.y&&s.y<b.y+b.height));
   if(s.trainingStyle!=="melee"){
    const start={x,y:(s.trainingStyle==="ranged"?FIRING_LINE:20.5)*t};
    if(s.trainingStyle==="ranged")assert.ok(Math.abs((start.y-y)/t-PRACTICE_BOARD.face-s.trainingDistance)<1e-8);
    assert.ok(attackPathClear(w,start,{x,y},canOccupy),s.id+" has an unobstructed lane");
    assert.ok(Math.abs(walkHeight(w,x/t,y/t)-walkHeight(w,x/t,20.5))<.58,s.id+" has no steep terrain step");
   }
  }
  assert.ok(attackPathClear(w,p,{x:34.5*t,y:20.5*t},canOccupy),"yard entrance is an open walk north");
  assert.ok(createEnemies(w).filter(e=>e.trainingStyle).every(e=>e.dummy&&!e.def.aggressive));
  assert.equal(canOccupy(w,36.1*t,12.64*t,9),false,"the mid-range straw backstop has collision");
  assert.equal(canOccupy(w,36.1*t,21.2*t,10),true,"the shelter entrance stays open");
  assert.equal(practiceBlocked(w,33.24,11,.1,33.24,11),true);
  assert.equal(practiceBlocked(w,33.29,11,.1,33.24,11),false,"returning players can step out of a new fence");
  const first=[],top=[];
  drawPracticeYard((...a)=>first.push(a),()=>0,()=>true);
  drawPracticeYard((...a)=>top.push(a),()=>0,()=>true,"top");
  assert.ok(first.length>120&&first.length>top.length,"the shelter roof is cut away overhead");

 }finally{globalThis.fetch=fetch;console.warn=warn;}
});

test("a real arrow's swept hit reports the exact target ring and position",()=>{
 const t=48,scene={id:"outside",tileSize:t,practiceYard:PRACTICE_YARD};
 const e={x:0,y:0,hp:10,trainingStyle:"ranged"},h=PRACTICE_BOARD.height;
 const hit=(x,y)=>practiceArrowImpact(e,t,0,{x:x*t,z:t,h:h+y},{x:x*t,z:-t,h:h+y});
 assert.equal(hit(0,0).ring,"Bullseye");
 assert.equal(hit(.135,.07).ring,"Red ring");
 assert.equal(hit(.135,.07).direction,"upper right");
 assert.equal(hit(-.37,.03).ring,"Black ring");
 assert.equal(hit(.47,-.08).ring,"White ring");
 assert.equal(hit(.5,.5),null,"a square bounding-box corner misses the round board");
 assert.equal(practiceArrowImpact(e,t,0,{x:0,z:-t,h},{x:0,z:t,h}),null,"no backside hit");
 const shot={x:.14*t,y:2*t,height:h+.09,vx:0,vy:-20,vz:0,age:0,hitRadius:t*.48};
 const landed=ballisticArrowStep(shot,.12,scene,()=>true,[e],()=>true,()=>0);
 assert.equal(landed.enemy,e);
 assert.equal(landed.practiceImpact.ring,"Red ring");
 assert.equal(shot.y,PRACTICE_BOARD.face*t);
 assert.ok(shot.height>h);
 const blocked=ballisticArrowStep({...shot,y:2*t,age:0},.12,scene,(_,x,z)=>z>t,[e],()=>true,()=>0);
 assert.equal(blocked.reason,"blocked");assert.equal(blocked.practiceImpact,undefined);
});

test("practice readouts use normal damage rolls without awarding combat XP or killing targets",()=>{
 const scene={id:"outside",tileSize:48,enemySpawns:[{id:"archery",x:0,y:0,dummy:true,trainingStyle:"ranged",trainingLane:1},{id:"magic",x:1,y:0,dummy:true,trainingStyle:"magic",trainingLane:1}]};
 const [board,crystal]=createEnemies(scene);
 const g={scene,player:{x:0,y:48},audio:{playEffect(){}},gainXp(){assert.fail("practice targets cannot grant XP");}};
 const c=Object.assign(Object.create(Combat.prototype),{game:g,time:10,dummyHud:{}});
 const old=Math.random;Math.random=()=>.25;
 try {
  assert.equal(c.applyHit(board,{ranged:true,maxHit:8,accuracy:50},{},true,{ring:"Red ring",direction:"lower left",dx:-.15,dy:-.10}),"");
  assert.equal(c.dummyHud.textContent,"Archery Target 1 · Red ring · lower left · Damage: 3 · Max: 8");
  assert.equal(board.practiceImpact.x,-.15);
  assert.equal(c.applyHit(crystal,{magic:true,cast:{name:"Air Dust",color:"#ccffed"},maxHit:4,accuracy:30},{}),"");
  assert.match(c.dummyHud.textContent,/Magic Target 1 · Air Dust · Damage: 2/);
  assert.equal(board.hp,board.maxHp);assert.equal(crystal.hp,crystal.maxHp);
  assert.equal(practiceAllows(crystal,"ranged"),false);assert.equal(practiceAllows(board,"magic"),false);
  assert.match(c.applyHit(board,{magic:true,maxHit:100,accuracy:100},{}),/different practice lane/);
 }finally{Math.random=old;}
});
