import test from "node:test";
import assert from "node:assert/strict";
import {RETRO_MAPS,newRetroState,loadRetroState,serializeRetroState,nearestRetro,moveRetro,retroCommand} from "../rpg/script/retro-computer-rpg.js";
import {ORIGINAL_WILLOWFIN} from "../rpg/script/retro-computer-map.js";

const directions={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
function walkTo(state,id){
 const base=Object.assign({},state),pending=[{x:state.x,y:state.y,facing:state.facing,path:[]}],seen=new Set();
 for(let i=0;i<pending.length;i++){
  const {x,y,facing,path}=pending[i],key=x+","+y+","+facing;if(seen.has(key))continue;seen.add(key);
  const probe={...base,x,y,facing};
  if(nearestRetro(probe)?.id===id){for(const direction of path)moveRetro(state,direction);return;}
  for(const direction of Object.keys(directions)){const step={...probe};moveRetro(step,direction);pending.push({x:step.x,y:step.y,facing:step.facing,path:[...path,direction]});}
 }
 assert.fail("No walkable route to "+state.map+":"+id);
}
const talk=(state,id,time)=>{walkTo(state,id);retroCommand(state,"interact",time);};
function fight(s,id){
 talk(s,id);assert.equal(s.enemy?.object.id,id);
 while(s.enemy){if(s.hp<4&&s.bag.berry)retroCommand(s,"berry");retroCommand(s,"interact");}
}
test("restore the original Willowfin terrain without using the live game save",()=>{
 assert.equal(RETRO_MAPS.village.tiles,ORIGINAL_WILLOWFIN.tiles);
 const s=newRetroState();assert.deepEqual([s.map,s.x,s.y],["village",9,11]);
 const saved=JSON.parse(serializeRetroState(s));assert.equal(saved.dialog,undefined);
 assert.equal(loadRetroState(JSON.stringify({...saved,map:"constructor",x:999,quest:99})).map,"village");
});
test("complete the farm → fishing → smithing → burrow → archive storyline from the actual map",()=>{
 const s=newRetroState();
 talk(s,"coralie");assert.equal(s.quest,1);
 for(const plot of ["plot1","plot2"]){talk(s,plot,1000);retroCommand(s,"interact",1000);retroCommand(s,"interact",4500);}
 assert.equal(s.quest,2);
 talk(s,"puddleton");talk(s,"oldfin");assert.equal(s.quest,4);
 talk(s,"pond1");talk(s,"pond1");talk(s,"oldfin");assert.equal(s.quest,5);
 talk(s,"copper1");talk(s,"tin1");talk(s,"forge");talk(s,"anvil");assert.equal(s.quest,6);
 talk(s,"berries1");talk(s,"slimegate");assert.equal(s.map,"burrow");
 for(const id of ["slime1","slime2","slime3","boss"])fight(s,id);
 assert.equal(s.quest,7);assert.equal(s.bag.key,1);
 talk(s,"archivegate");assert.equal(s.map,"archive");talk(s,"final");assert.equal(s.quest,8);
 const resumed=loadRetroState(serializeRetroState(s));
 assert.equal(resumed.map,"archive");assert.equal(resumed.quest,8);assert.equal(resumed.bag.key,1);assert.ok(resumed.bag.coin>=25);
});
test("the express, arcade quiz, general store, and permit side quest have independent rewards",()=>{
 const s=newRetroState();talk(s,"railstop");assert.equal(s.map,"boardwalk");
 talk(s,"arcade1");retroCommand(s,"interact");retroCommand(s,"right");retroCommand(s,"interact");
 retroCommand(s,"left");retroCommand(s,"interact");assert.equal(s.side.arcade,1);assert.equal(s.bag.coin,15);
 talk(s,"back");talk(s,"generalstore");retroCommand(s,"interact");retroCommand(s,"back");assert.equal(s.bag.berry,3);
 talk(s,"coralie");for(const plot of ["plot1","plot2"]){talk(s,plot,1000);retroCommand(s,"interact",1000);retroCommand(s,"interact",4500);}
 talk(s,"puddleton");talk(s,"oldfin");talk(s,"shoregate");
 talk(s,"permitclerk");talk(s,"permitdock");talk(s,"permitclerk");assert.equal(s.side.permit,3);assert.equal(s.bag.permit,1);
});
test("walls block movement and returning to a previous map does not reset inventory",()=>{
 const s=newRetroState();s.x=18;s.y=8;assert.equal(moveRetro(s,"right"),false);
 s.x=9;s.y=11;talk(s,"berries1");const before=s.bag.berry;
 talk(s,"railstop");talk(s,"back");assert.equal(s.bag.berry,before);
 assert.ok(!s.collected.includes("boardwalk:berries1"));
});
