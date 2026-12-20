import test from "node:test";
import assert from "node:assert/strict";
import {scoutableMapCity,scoutReportEvent} from "../script/axolotl-civilisation-expeditions-ui.mjs";
import {createReportLog} from "../script/axolotl-civilisation-reports.mjs";

test("map scouting permits rival, ancient, barbarian, and abandoned cities, never dungeons, land or your own cities",()=>{
 for(const kind of ["rival-city","ancient-city","abandoned-city","barbarian"])
   assert.equal(scoutableMapCity({kind,id:"one"}),true,kind);
 for(const kind of ["owned-city","resource","territory","terrain","dungeon",undefined])
   assert.equal(scoutableMapCity({kind,id:"one"}),false,String(kind));
 assert.equal(scoutableMapCity(null),false);
});

test("scout intel goes in full attack or defense reports without leaking to another city",()=>{
 const event={id:"scout-1",type:"scoutAttack",at:500,cityId:3,message:"Your Scouts returned",detail:"Intel filed",facts:[
   {label:"Defender technology",value:"Archery 5"},{label:"Scouts encountered",value:17}
 ]};
 const backing=new Map();
 const storage={getItem:key=>backing.get(key)??null,setItem:(k,v)=>backing.set(k,v)};
 const reports=createReportLog({getScope:()=>"city-3",getStorage:()=>storage});
 assert.equal(scoutReportEvent(event,4),null);
 assert.equal(reports.observe(scoutReportEvent(event,3)),true);
 const defense=scoutReportEvent({...event,id:"scout-2",type:"scoutDefense",message:"Rival scouts intercepted"},3);
 assert.equal(reports.observe(defense),true);
 assert.deepEqual(reports.snapshot().events.map(({type,detail,facts})=>({type,detail,facts})),[
   {type:"defense",detail:"Intel filed",facts:[{label:"Defender technology",value:"Archery 5"},{label:"Scouts encountered",value:"17"}]},
   {type:"attack",detail:"Intel filed",facts:[{label:"Defender technology",value:"Archery 5"},{label:"Scouts encountered",value:"17"}]}
 ]);
 assert.equal(scoutReportEvent({...event,type:"playerAttack"},3),null);
});
