import test from "node:test";
import assert from "node:assert/strict";
import {installTrialLayout,TRIAL_HUB,checkTrialHubLanding,hubSupported,hubSurfaceAt,HUB_FALL_Y,HUB_PLATFORMS,HUB_WING_ANCHORS} from "../rpg/script/essence-trial-world.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {requestJump,ESSENCE_FALL_DEPTH,essenceFallDepth} from "../rpg/script/player-motion.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";

const trails=[
 [[[17.5,14.22],[17.5,12.77]],[[16.5,11.22],[16.5,9.77]],[[16.3,8.22],[16.3,6.77]],[[17.5,4.22],[17.5,2.77]]],
 [[[14.22,18.5],[12.77,18.5]],[[11.5,19],[9.70,19]],[[7.3,18.8],[5.62,18.8]],[[4.35,17.5],[2.77,17.5]]],
 [[[20.77,17.5],[22.22,17.5]],[[23.65,19],[25.61,19]],[[27.62,19],[29.37,19]],[[30.77,17.5],[32.22,17.5]]],
 [[[17.5,20.77],[17.5,22.22]],[[17.5,23.68],[17.5,25.57]],[[17.5,27.5],[17.5,29.88]]]
];
function setup(){
 const world={tileSize:48,items:{},interiors:{},returnPoints:{}};
 installTrialLayout(world,{x:31,y:24});
 const scene=world.interiors[TRIAL_HUB],player=createPlayer(scene);
 const g={scene,player,clearKeys(){},notify(){},audio:{playEffect(){}}};
 return g;
}
function walk(g,target){
 const {player:p,scene:w}=g,t=w.tileSize,x=target[0]*t,z=target[1]*t;
 for(let i=0;i<170&&Math.hypot(x-p.x,z-p.y)>.03;i++){
  const l=Math.hypot(x-p.x,z-p.y),keys=new Set();
  keys.touchVector={x:(x-p.x)/l,y:(z-p.y)/l,speed:1};
  movePlayer(p,w,keys,Math.min(1/60,l/p.speed));
  assert.equal(checkTrialHubLanding(g),false,"fell while moving to "+target);
 }
 assert.ok(Math.hypot(x-p.x,z-p.y)<.04,"did not reach "+target);
}
function jump(g,from,to){
 const {player:p,scene:w}=g;walk(g,from);
 assert.ok(requestJump(p,w,walkHeight(w,...from)),"could not launch from "+from);
 walk(g,to);
 for(let i=0;i<90&&p.jumpActive;i++){
  movePlayer(p,w,new Set(),1/60);
  assert.equal(checkTrialHubLanding(g),false,"missed the landing at "+to);
 }
 assert.equal(p.jumpActive,false);
 assert.ok(hubSupported(p.x/w.tileSize,p.y/w.tileSize));
}
test("all four platform routes are traversable in both directions using level-one jump physics",()=>{
 for(const trail of trails){
  const g=setup();for(const [from,to] of trail)jump(g,from,to);
  for(const [from,to] of [...trail].reverse())jump(g,to,from);
  assert.equal(g.player.stats.stamina,g.player.stats.maxStamina);
 }
});
function fall(g,hp){
 const p=g.player,t=g.scene.tileSize;
 p.stats.health=hp;p.y=13.55*t;
 let peak=0,after=0;
 for(let i=1;i<=90;i++){
  movePlayer(p,g.scene,new Set(),1/60);
  const depth=essenceFallDepth(g.scene,p);peak=Math.max(peak,depth);
  if(checkTrialHubLanding(g)){after=i;break;}
  assert.equal(p.stats.health,hp,"crossing an edge doesn't deal instant damage");
 }
 assert.ok(after>30,"the player visibly falls first");assert.ok(peak>=ESSENCE_FALL_DEPTH);
}
test("walking off a ledge drops below the platform before a survivable fall returns you to a checkpoint",()=>{
 const g=setup();walk(g,[17.5,14.22]);
 const p=g.player,hp=p.stats.health,saved=p.trialSafe.y;
 fall(g,hp);
 assert.equal(p.y,saved);
 assert.equal(p.stats.health,hp-2);
 assert.equal(essenceFallDepth(g.scene,p),0);
});
test("a fall at 1 HP defeats you rather than pinning health to 1",()=>{
 const g=setup();walk(g,[17.5,14.22]);let defeats=0;
 g.defeated=()=>{defeats++;g.dying=true;};
 fall(g,1);
 assert.equal(defeats,1);assert.equal(g.player.stats.health,0);
 assert.equal(checkTrialHubLanding(g),false);
});
test("a running jump carries sprint speed across the long gate gap",()=>{
 const g=setup(),p=g.player,w=g.scene,t=w.tileSize;
 p.x=16.5*t;p.y=27.5*t;
 movePlayer(p,w,new Set(["s","sprint"]),.02);
 assert.ok(p.sprinting);
 assert.ok(requestJump(p,w,walkHeight(w,p.x/t,p.y/t)));
 for(let i=0;i<65&&p.jumpActive;i++){
  movePlayer(p,w,new Set(["s"]),1/60);
  assert.equal(checkTrialHubLanding(g),false);
 }
 assert.equal(p.jumpActive,false);
 assert.ok(p.y/t>31,"a running leap reaches well past the lip");
});

test("actual caps and the true void plane are used for landing at every elevation",()=>{
 const g=setup(),w=g.scene,p=g.player,t=w.tileSize;
 assert.ok(new Set(HUB_PLATFORMS.map(a=>a[4])).size>=12);
 assert.ok(HUB_FALL_Y<Math.min(...HUB_PLATFORMS.map(a=>a[4]))-3);
 for(const [l,z,r,b,y] of HUB_PLATFORMS){
  const x=(l+r+1)/2,zz=(z+b+1)/2;
  p.x=x*t;p.y=zz*t;p.motionScene=null;
  assert.equal(hubSurfaceAt(x,zz),y);
  assert.equal(walkHeight(w,x,zz),y);
  assert.ok(requestJump(p,w,y));
  for(let i=0;i<60&&p.jumpActive;i++)movePlayer(p,w,new Set(),1/60);
  assert.ok(!p.jumpActive&&!p.parkourFallDone);
 }
 for(const [x,z] of HUB_WING_ANCHORS){
  assert.ok(hubSupported(x+.5,z+.5));
  const d=Math.hypot(x-17,z-17);assert.ok(d>=15);
 }
 p.x=17.5*t;p.y=13.7*t;p.motionScene=null;
 for(let i=0;i<90&&!p.parkourFallDone;i++){
  movePlayer(p,w,new Set(),1/60);
  assert.equal(p.parkourFallDone,p.jumpGround<=HUB_FALL_Y);
 }
 assert.ok(p.parkourFallDone);
});

import {LOOM_LOW_ROUTES,LOOM_LOW_ENDS,LOOM_LOW_CACHES} from "../rpg/script/loom-low-routes.js";
import {interactEssenceTrial,tickLoomFairy} from "../rpg/script/essence-trials.js";
test("the four lower routes work at normal speed, with distinct gaps and a safe return flight",()=>{
 for(const [index,route] of LOOM_LOW_ROUTES.entries()){
  const g=setup(),p=g.player,w=g.scene,t=w.tileSize;
  let prior=[17.5,17.5,0,0,0];
  for(const next of route){
   const [sx,sz,,,height]=prior,[ex,ez,,,landing]=next;
   const step=(u)=>[sx+(ex-sx)*u,sz+(ez-sz)*u];
   let out=0, into=1;
   for(let i=1;i<=100;i++){if(hubSurfaceAt(...step(i/100))===height)out=i/100;else break;}
   for(let i=99;i>=0;i--){if(hubSurfaceAt(...step(i/100))===landing)into=i/100;else break;}
   assert.ok(into>out,"rocks should be separated at route "+index+" for "+next);
   const from=step(Math.max(0,out-.065)),to=step(Math.min(1,into+.08));
   jump(g,from,to);walk(g,[ex,ez]);
   assert.equal(hubSurfaceAt(p.x/t,p.y/t),landing);
   prior=next;
  }
  const fairy=LOOM_LOW_ENDS[index],cache=LOOM_LOW_CACHES[index];
  assert.equal(hubSurfaceAt(cache.x,cache.z),fairy.y);
  walk(g,[fairy.fairyX,fairy.fairyZ]);
  g.combat={hostile:()=>false};g.workQueue={cancel(){}};
  assert.equal(interactEssenceTrial(g),true);
  for(let i=0;i<127;i++)assert.equal(tickLoomFairy(g,1/60),true);
  assert.equal(p.x,17.5*t);assert.equal(p.y,17.5*t);assert.equal(p.jumpActive,false);
 }
});

test("missing a hidden rock sends a surviving player to the last main island, not a trap",()=>{
 const g=setup(),p=g.player,w=g.scene,t=w.tileSize;
 checkTrialHubLanding(g);
 const safe={...p.trialSafe},[x,z]=LOOM_LOW_ROUTES[0][0];
 p.x=x*t;p.y=z*t;
 assert.equal(checkTrialHubLanding(g),false);
 assert.deepEqual(p.trialSafe,safe);
 p.parkourFallDone=true;
 assert.equal(checkTrialHubLanding(g),true);
 assert.equal(p.x,safe.x);assert.equal(p.y,safe.y);
});

test("the original isolated shelf has a way into a lower route",()=>{
 const g=setup(),p=g.player,t=g.scene.tileSize;
 let prior=[22.1,25.875,0,0,-1.72];
 p.x=prior[0]*t;p.y=prior[1]*t;
 for(const next of LOOM_LOW_ROUTES[3].slice(2)){
  const [sx,sz,,,height]=prior,[ex,ez,,,landing]=next;
  const step=u=>[sx+(ex-sx)*u,sz+(ez-sz)*u];
  let out=0,into=1;
  for(let i=1;i<=100;i++){if(hubSurfaceAt(...step(i/100))!==height)break;out=i/100;}
  for(let i=99;i>=0;i--){if(hubSurfaceAt(...step(i/100))!==landing)break;into=i/100;}
  assert.ok(into>out);
  jump(g,step(Math.max(0,out-.065)),step(Math.min(1,into+.08)));
  walk(g,[ex,ez]);prior=next;
 }
 const f=LOOM_LOW_ENDS[3];
 walk(g,[f.fairyX,f.fairyZ]);g.combat={hostile:()=>false};g.workQueue={cancel(){}};
 assert.equal(interactEssenceTrial(g),true);
});
