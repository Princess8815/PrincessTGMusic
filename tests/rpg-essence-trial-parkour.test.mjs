import test from "node:test";
import assert from "node:assert/strict";
import {installTrialLayout,TRIAL_HUB,checkTrialHubLanding,hubSupported} from "../rpg/script/essence-trial-world.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {requestJump} from "../rpg/script/player-motion.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";

const trails=[
 [[[17.5,14.22],[17.5,12.77]],[[16.5,11.22],[16.5,9.77]],[[16.3,8.22],[16.3,6.77]],[[17.5,4.22],[17.5,2.77]]],
 [[[14.22,18.5],[12.77,18.5]],[[11.22,18.5],[9.77,18.5]],[[7.22,18.5],[5.77,18.5]],[[4.22,17.5],[2.77,17.5]]],
 [[[20.77,17.5],[22.22,17.5]],[[23.77,18.5],[25.22,18.5]],[[27.77,18.5],[29.22,18.5]],[[30.77,17.5],[32.22,17.5]]],
 [[[17.5,20.77],[17.5,22.22]],[[16.5,23.77],[16.5,25.22]],[[16.5,27.77],[16.5,30.22]]]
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
 assert.ok(requestJump(p,w,walkHeight(w,...from)));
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
test("walking off a ledge returns to the last stable stone, never through a portal",()=>{
 const g=setup();walk(g,[17.5,14.22]);
 const p=g.player,t=g.scene.tileSize,hp=p.stats.health;
 p.y=13.55*t;
 assert.equal(checkTrialHubLanding(g),true);
 assert.equal(p.y,14.22*t);
 assert.equal(p.stats.health,hp-2);
});
