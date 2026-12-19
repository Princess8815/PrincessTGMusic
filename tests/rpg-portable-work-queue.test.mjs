import assert from "node:assert/strict";
import test from "node:test";
import {workDuration, WorkQueue} from "../rpg/script/work-queue.js";
import {FOCUS_RECIPE,FOCUS_SPINDLE} from "../rpg/script/rune-quest-items.js";

function setup(skill="fletching",quantity=10){
 const items={output:{name:"Product"},wood:{name:"Wood"}}, stock={wood:3,output:0}, xp=[];
 const recipe={skill,quantity,level:1,xp:8,ingredients:[{id:"wood",quantity:1}],requires:[]};
 const inventory={count:id=>stock[id]??0,canExchange:()=>true,exchange(input,output){for(const i of input)stock[i.id]-=i.quantity;for(const i of output)stock[i.id]=(stock[i.id]??0)+i.quantity;return true;}};
 const game={inventory,world:{items,recipes:{output:recipe}},player:{mapId:"farm",x:16,y:20,skills:{fletching:{level:1},crafting:{level:1}},equipment:{slots:{}}},combat:{hostile:()=>false},paused:()=>false,notify(){},skillsHUD:{render(){}},audio:{playEffect(){}},gainXp(skill,amount){xp.push([skill,amount]);return {amount};}};
 const queue=Object.assign(Object.create(WorkQueue.prototype),{game,job:null,panel:{hidden:true},bar:{},label:{}});
 return {queue,recipe,stock,game,xp};
}

for(const skill of ["fletching","crafting"]){
 test(skill+" pays and awards XP only as each real-time batch finishes",()=>{
  const {queue,stock,xp}=setup(skill);
  assert.equal(queue.start("output","portable",2,500),"");
  assert.equal(queue.panel.hidden,false);
  assert.match(queue.label.textContent,new RegExp(skill,"i"));
  queue.tick(3499);assert.deepEqual(stock,{wood:3,output:0});assert.deepEqual(xp,[]);
  queue.tick(3500);assert.deepEqual(stock,{wood:2,output:10});assert.deepEqual(xp,[[skill,8]]);
  queue.tick(6499);assert.deepEqual(stock,{wood:2,output:10});
  queue.tick(6500);assert.deepEqual(stock,{wood:1,output:20});assert.equal(queue.job,null);
 });
}

test("movement leaves the completed batch and the unfinished ingredients intact",()=>{
 const {queue,game,stock}=setup();
 queue.start("output","portable",2,0);queue.tick(3000);
 game.player.x++;queue.tick(6000);
 assert.equal(queue.job,null);assert.deepEqual(stock,{wood:2,output:10});
});
test("map changes cancel even at identical coordinates, and combat blocks new craft jobs",()=>{
 const {queue,game,stock}=setup();
 queue.start("output","portable",1,0);
 game.player.mapId="house";queue.tick(3000);
 assert.deepEqual(stock,{wood:3,output:0});
 game.combat.hostile=()=>true;
 assert.match(queue.start("output","portable",1,3000),/combat/);
});
test("portable recipe overrides are bounded and stations retain output-scaled time",()=>{
 const {queue,recipe,stock}=setup();
 recipe.durationMs=4500;
 assert.equal(queue.start("output","portable",1,0),"");
 queue.tick(3000);assert.equal(stock.output,0);
 queue.tick(4500);assert.equal(stock.output,10);
 assert.equal(workDuration(recipe,"blacksmith"),30000);
 assert.equal(workDuration({...recipe,durationMs:1},"portable"),3000);
});
test("the portable queue cannot start a rune quest recipe early or use the wrong station",()=>{
 const {queue,game,recipe}=setup();
 game.world.recipes[FOCUS_SPINDLE]=FOCUS_RECIPE;
 assert.match(queue.start(FOCUS_SPINDLE,"portable",1,0),/Vey/);
 recipe.skill="smithing";
 assert.match(queue.start("output","portable",1,0),/correct station/);
 assert.equal(queue.job,null);
});
