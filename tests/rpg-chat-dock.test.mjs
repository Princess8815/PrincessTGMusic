import test from "node:test";
import assert from "node:assert/strict";
import {rpgChatDockGeometry} from "../script/rpg-chat-dock.mjs";
const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
test("desktop dock aligns to RT, stays below the right HUD and ends at the right edge",()=>{
 const g=rpgChatDockGeometry({width:1450,height:934,bow:rect(802,764,920,870),upper:[rect(1155,0,1430,97),rect(13,0,130,400)]});
 assert.equal(g.left,802);assert.equal(g.right,8);assert.equal(g.top,105);
 assert.equal(934-g.bottomInset-34,875);assert.equal(934-g.bottomInset-g.feedGap,759);
});
test("resize reanchors chat, ignores hidden HUD, and keeps the composer visible",()=>{
 const g=rpgChatDockGeometry({width:860,height:580,bow:rect(580,496,640,554),upper:[rect(700,0,840,112),rect(840,0,840,320)]});
 assert.equal(g.left,580);assert.equal(g.top,120);assert.equal(g.bottomInset,4);
 assert.ok(580-g.bottomInset-g.feedGap<496);
 assert.equal(rpgChatDockGeometry({width:860,height:580,bow:rect(0,0,0,0)}),null);
});
