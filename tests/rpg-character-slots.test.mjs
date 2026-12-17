import test from "node:test";
import assert from "node:assert/strict";
import {RPG_SLOT_IDS,rpgSlotId,guestSaveKey,readGuestSlot,slotSummary,selectedSlot,setSelectedSlot,readSlotLaunch,writeSlotLaunch} from "../rpg/script/character-slots.js";
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test("exactly three fixed slots keep the original guest save key untouched",()=>{
 const s=storage();
 assert.deepEqual([...RPG_SLOT_IDS],["character","character2","character3"]);
 assert.equal(guestSaveKey("character"),"axolotl-rpg:guest-save-v1");
 assert.equal(rpgSlotId("character4"),"character");
 for(const [i,slot] of RPG_SLOT_IDS.entries())s.setItem(guestSaveKey(slot),JSON.stringify({version:1,state:{character:{name:"Slot "+i}}}));
 assert.deepEqual(RPG_SLOT_IDS.map(id=>readGuestSlot(id,s).state.character.name),["Slot 0","Slot 1","Slot 2"]);
});
test("slot selection is scoped to the account and launch data is consumed once",()=>{
 const s=storage();
 setSelectedSlot("one","character3",s);
 assert.equal(selectedSlot("two",s),"character");
 assert.equal(selectedSlot("one",s),"character3");
 writeSlotLaunch({ownerUid:"one",slotId:"character3",create:true},s);
 assert.deepEqual(readSlotLaunch(s),{ownerUid:"one",slotId:"character3",create:true});
 assert.equal(readSlotLaunch(s),null);
});
test("a dead character is shown as retired and keeps its own memorial",()=>{
 const summary=slotSummary({state:{character:{name:"Saffron"},features:{hardcoreDeath:{at:1,totalLevel:2010,memorial:true}}}},"character2");
 assert.deepEqual(summary,{id:"character2",used:true,name:"Saffron",mode:null,retired:true,memorial:true,level:2010,memorialRecord:{at:1,totalLevel:2010,memorial:true}});
});
