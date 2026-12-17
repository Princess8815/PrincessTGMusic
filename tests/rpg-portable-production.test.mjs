import test from "node:test";
import assert from "node:assert/strict";
import {WorkQueue,workDuration} from "../rpg/script/work-queue.js";

const recipes={shaft:{skill:"fletching",level:1,xp:6,quantity:15,ingredients:[{id:"wood",quantity:1}],requires:["knife"]},bag:{skill:"crafting",level:1,xp:8,quantity:1,ingredients:[{id:"leather",quantity:1}],requires:[]}};
function fixture(){
 const counts={wood:3,knife:1,leather:3},notifications=[],credits=[];
 const player={x:1,y:2,mapId:"outside",equipment:{slots:{}},skills:{crafting:{level:1},fletching:{level:1}}};
 const inventory={count:id=>counts[id]??0,canExchange:cost=>cost.every(m=>(counts[m.id]??0)>=m.quantity),exchange(cost,out){if(!this.canExchange(cost))return false;for(const m of cost)counts[m.id]-=m.quantity;for(const m of out)counts[m.id]=(counts[m.id]??0)+m.quantity;return true;}};
 const game={player,world:{recipes,items:{shaft:{name:"Arrow shafts"},bag:{name:"Seed bag"},wood:{name:"Logs"},knife:{name:"Knife"},leather:{name:"Leather"}}},inventory,paused:()=>false,combat:{hostile:()=>false},notify:m=>notifications.push(m),gainXp:(skill,xp)=>{credits.push([skill,xp]);return {amount:xp};},skillsHUD:{render(){}},audio:{playEffect(){}},tutorial:{made:(id,n)=>credits.push([id,n])}};
 const q=Object.assign(Object.create(WorkQueue.prototype),{game,job:null,panel:{hidden:true},label:{},bar:{}});
 return {q,game,player,counts,notifications,credits};
}

test("portable recipe time is per batch, not the number of arrows; authored longer times are supported",()=>{
 assert.equal(workDuration(recipes.shaft),3000);
 assert.equal(workDuration({...recipes.bag,durationMs:6000}),6000);
 assert.equal(workDuration({...recipes.bag,durationMs:-10}),3000);
 assert.equal(workDuration({skill:"smithing",quantity:2}),6000);
});
test("portable fletching honors quantity, awards XP and stops on movement without spending the next batch",()=>{
 const {q,counts,player,notifications,credits}=fixture();
 assert.equal(q.start("shaft","portable",2,0),"");assert.match(q.label.textContent,/Fletching/);assert.equal(player.working,"fletching");
 q.tick(2999);assert.equal(counts.wood,3);assert.equal(counts.shaft,undefined);assert.deepEqual(credits,[]);
 q.tick(3000);assert.equal(counts.wood,2);assert.equal(counts.shaft,15);assert.deepEqual(credits,[["fletching",6],["shaft",15]]);
 player.x++;q.tick(6000);assert.equal(counts.wood,2);assert.equal(counts.shaft,15);assert.equal(q.job,null);assert(q.panel.hidden);
 assert.match(notifications.at(-1),/moved/);
});
test("portable crafting works indoors, consumes the selected batches, and stops if the scene changes",()=>{
 const {q,counts,player,game}=fixture();
 player.mapId="house";assert.equal(q.start("bag","portable",2,0),"");assert.match(q.label.textContent,/Crafting/);
 q.tick(3000);q.tick(6000);assert.equal(counts.bag,2);assert.equal(counts.leather,1);assert.equal(q.job,null);
 assert.equal(q.start("bag","portable",1,7000),"");player.mapId="outside";q.tick(10000);assert.equal(counts.bag,2);
 game.combat.hostile=()=>true;assert.match(q.start("bag","portable",1,11000),/safe spot/);
});
