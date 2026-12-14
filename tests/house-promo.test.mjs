import test from "node:test";
import assert from "node:assert/strict";
import {HOUSE_ORIGIN,HOUSE_PROMOS,chooseHousePromo,houseEligible} from "../script/house-promo.js";
test("house creatives link only to real PrincessTG destinations, never back to the current page",()=>{
 assert.equal(HOUSE_ORIGIN,"https://princesstg-creations.com");
 assert.equal(new Set(HOUSE_PROMOS.map(p=>p.id)).size,3);
 for(const p of HOUSE_PROMOS){
  assert.equal(new URL(p.path,HOUSE_ORIGIN).origin,HOUSE_ORIGIN);
  assert.notEqual(chooseHousePromo(p.path,0,0).id,p.id);
 }
 assert.notEqual(chooseHousePromo("/audioPlayer/pages/song.html",0,0).id,"music");
 const today=chooseHousePromo("/rpg/",0,0);
 assert.notEqual(chooseHousePromo("/rpg/",1,0).id,today.id);
 assert.notEqual(chooseHousePromo("/rpg/",0,86400000).id,today.id);
});
test("first-party promos are for guests and active Free accounts only",()=>{
 assert.equal(houseEligible({uid:null}),true);
 for(const s of [null,{uid:null,error:"auth"},{uid:"u",ready:false},{uid:"u",ready:true,active:false}])assert.equal(houseEligible(s,"free"),false);
 assert.equal(houseEligible({uid:"u",ready:true,active:true},"paid"),false);
 assert.equal(houseEligible({uid:"u",ready:true,active:true},"free"),true);
});
