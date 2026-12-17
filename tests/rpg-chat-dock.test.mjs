import test from "node:test";
import assert from "node:assert/strict";
import {rpgChatDockGeometry} from "../script/rpg-chat-dock.mjs";
const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
test("desktop dock starts to the right of RT and fills the column down to the bottom",()=>{
 const g=rpgChatDockGeometry({width:1450,height:934,bow:rect(802,764,920,870),upper:[rect(1155,0,1430,97),rect(13,0,130,400)]});
 assert.equal(g.left,928);assert.equal(g.right,8);assert.equal(g.top,115);
 assert.equal(934-g.bottomInset,930);assert.equal(934-g.bottomInset-34,896);
 assert.equal(934-g.bottomInset-g.feedGap,892);
});
test("resize reanchors chat, ignores hidden HUD, and keeps the composer visible",()=>{
 const g=rpgChatDockGeometry({width:860,height:580,bow:rect(580,496,640,554),upper:[rect(700,0,840,112),rect(840,0,840,320)]});
 assert.equal(g.left,648);assert.equal(g.top,130);assert.equal(g.bottomInset,4);
 assert.equal(580-g.bottomInset-g.feedGap,538);
 assert.equal(rpgChatDockGeometry({width:860,height:580,bow:rect(0,0,0,0)}),null);
});

test("short landscape leaves usable chat height instead of clipping the composer",()=>{
 const g=rpgChatDockGeometry({width:667,height:375,bow:rect(480,320,545,355),upper:[rect(530,10,660,249)]});
 assert.equal(g.top,251);assert.equal(375-g.bottomInset-g.top,120);
});
