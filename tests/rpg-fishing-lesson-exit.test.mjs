import test from "node:test";
import assert from "node:assert/strict";
import {LifeSkills} from "../rpg/script/life-skills.js";
function fish(method){
 const notices=[],caught=[],items=[],xp=[];let closes=0;
 const g={player:{},saves:{testMode:true},inventory:{add(id){items.push(id);return true;}},tutorial:{stage:"fish",caughtFish(id,gear){caught.push([id,gear]);if(gear==="rod")this.stage="fishDone";}},gainXp(_,n){xp.push(n);},notify(s){notices.push(s);},skillsHUD:{render(){}},audio:{playEffect(){}},world:{items:{fish:{name:"Minnow"}}}};
 const life={game:g,method,dialog:{close(){closes++;}}};return {life,g,notices,caught,items,xp,closed:()=>closes};
}
test("an accidental net catch is retained and closes the minigame; a following rod catch finishes the lesson",()=>{
 const f=fish("net");LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);
 assert.equal(f.g.tutorial.stage,"fish");assert.equal(f.closed(),1);assert.deepEqual(f.items,["fish"]);assert.deepEqual(f.xp,[5]);assert.match(f.notices[1],/For Coralie/);
 f.life.method="rod";LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);
 assert.equal(f.g.tutorial.stage,"fishDone");assert.equal(f.closed(),2);assert.deepEqual(f.caught,[["fish","net"],["fish","rod"]]);assert.deepEqual(f.xp,[5,5]);
});
test("a catch-update failure cannot strand the player in the modal",()=>{
 const f=fish("net");f.g.gainXp=()=>{throw Error("fixture error");};const old=console.error;console.error=()=>{};
 try{LifeSkills.prototype.rewardFish.call(f.life,[{raw:"fish",xp:5}]);}finally{console.error=old;}
 assert.equal(f.closed(),1);assert.match(f.notices.at(-1),/Check your inventory/);
});
