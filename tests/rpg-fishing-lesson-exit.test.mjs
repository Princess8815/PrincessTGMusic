import test from "node:test";
import assert from "node:assert/strict";
import {LifeSkills} from "../rpg/script/life-skills.js";
function fish(method){
 const notices=[],caught=[],items=[],xp=[];let closes=0;
 const g={player:{},saves:{testMode:true},inventory:{add(id){items.push(id);return true;}},tutorial:{stage:"fish",caughtFish(id,gear){caught.push([id,gear]);if(gear==="rod")this.stage="fishDone";}},gainXp(_,n){xp.push(n);},notify(s){notices.push(s);},skillsHUD:{render(){}},audio:{playEffect(){}},world:{items:{fish:{name:"Minnow"}}}};
 const life={game:g,method,dialog:{close(){closes++;}}};return {life,g,notices,caught,items,xp,closed:()=>closes};
}
test("an already-running catch is not lost; a following rod catch finishes the lesson",()=>{
 const f=fish("net");LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);
 assert.equal(f.g.tutorial.stage,"fish");assert.equal(f.closed(),1);assert.deepEqual(f.items,["fish"]);assert.deepEqual(f.xp,[5]);assert.deepEqual(f.notices,["Caught 1 x Minnow!"]);
 f.life.method="rod";LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);
 assert.equal(f.g.tutorial.stage,"fishDone");assert.equal(f.closed(),2);assert.deepEqual(f.caught,[["fish","net"],["fish","rod"]]);assert.deepEqual(f.xp,[5,5]);
});
test("a catch-update failure cannot strand the player in the modal",()=>{
 const f=fish("net");f.g.gainXp=()=>{throw Error("fixture error");};const old=console.error;console.error=()=>{};
 try{LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);}finally{console.error=old;}
 assert.equal(f.closed(),1);assert.match(f.notices.at(-1),/Check your inventory/);
});

test("Coralie's lesson blocks net, fly and harpoon casts before resources or minigames are touched",()=>{
 const world={id:"outside",tileSize:32,tiles:["GW"],regions:[{id:"village",startX:0,endX:2,startY:0,endY:1}]};
 const notices=[],g={scene:world,combat:{hostile:()=>false},tutorial:{stage:"fish"},notify:s=>notices.push(s)};
 let gear,starts=0;
 g.player={x:16,y:16,facing:"right",skills:{fishing:{level:1}},completedQuests:["fishermens_lost_rod"],equipment:{item:()=>gear}};
 const life={game:g,chooseSetup(){starts++;return true;}};
 const start=()=>LifeSkills.prototype.startFishing.call(life);
 for(const stage of ["oldFin","oldFinDone","fishIntro","fish"]){
  g.tutorial.stage=stage;
  for(const method of ["net","fly","harpoon"]){
   gear={fishingMethod:method,fishingLevel:25};
   assert.equal(start(),true);
   assert.equal(LifeSkills.prototype.cast.call(life,gear,{method,ids:[]}),true);
   assert.equal(notices.at(-1),"Equip a Fishing Rod for Coralie's lesson.");
  }
 }
 assert.equal(starts,0);
 gear={};assert.equal(start(),true);assert.equal(starts,1);
 for(const stage of ["fishDone","cook","arcadeCheckpoint",undefined]){
  g.tutorial.stage=stage;
  for(const method of ["net","fly","harpoon"]){gear={fishingMethod:method};assert.equal(start(),true);}
 }
 assert.equal(starts,13);
});
