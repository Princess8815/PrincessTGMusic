import test from "node:test";
import assert from "node:assert/strict";
import {audibleRadio} from "../rpg/script/furniture-radio.js";
const place=(id,x,kind="tabletop_radio")=>({x,y:4,w:1,h:1,furniture:{id,kind}});
test("only the nearest powered furniture radio within range gets a signal",()=>{
 const room=[place("near",4),place("far",8),place("fake",3,"dresser")];
 const p={x:4.5*48,y:4.5*48};
 assert.deepEqual(audibleRadio(room,p,48,new Set(["near","far","fake"])),{id:"near",distance:0,volume:1});
 const result=audibleRadio(room,p,48,new Set(["far","fake"]));
 assert.equal(result.id,"far");assert.ok(result.volume>0&&result.volume<1);
 assert.equal(audibleRadio(room,{...p,x:30*48},48,new Set(["near","far"])),null);
 assert.equal(audibleRadio([],p,48,new Set(["near"])),null);
});
