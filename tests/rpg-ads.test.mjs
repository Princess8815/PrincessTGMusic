import test from "node:test";
import assert from "node:assert/strict";
import {LIVE_RPG_ADS,RPG_AD_ORIGIN,rpgAdMode,rpgAdPlacement} from "../rpg/script/rpg-ads-core.mjs";
const preview={origin:"https://preview.example",path:"/rpg/",preview:true,state:{uid:null},settings:{testBanners:true,realAdsRequested:true}};
test("RPG ad preview does not expose members, unknown accounts, standalone or embedded players",()=>{
 assert.equal(rpgAdMode(preview),"house");
 for(const override of [{standalone:true},{embedded:true},{path:"/rpg/console"},{path:"/rpg/play"},{state:null},{state:{uid:"u",ready:false}},{state:{uid:"u",ready:true,active:false}},{state:{uid:"u",ready:true,active:true},status:"paid"}]){
  assert.equal(rpgAdMode({...preview,...override}),null);
 }
 assert.equal(rpgAdMode({...preview,state:{uid:"u",ready:true,active:true},status:"free"}),"house");
});
test("live RPG requests are locked pending approval, same-domain only and explicitly enabled",()=>{
 const origin={...preview,origin:RPG_AD_ORIGIN,preview:false};
 assert.equal(LIVE_RPG_ADS,false);
 assert.equal(rpgAdMode(origin),"house");
 assert.equal(rpgAdMode({...origin,ready:true}),"live");
 assert.equal(rpgAdMode({...origin,ready:true,settings:{realAdsRequested:false}}),null);
 assert.equal(rpgAdMode({...origin,origin:preview.origin,ready:true}),null);
 assert.equal(rpgAdMode({...origin,ready:true,state:{uid:"u",ready:true,active:true,staff:true},status:"free"}),"house");
});
test("only two reading surfaces qualify, never gameplay or cramped layouts",()=>{
 assert.equal(rpgAdPlacement({wide:true,gameActive:false}),"title");
 assert.equal(rpgAdPlacement({wide:true,gameActive:false,dialogs:["changelog-dialog"]}),"changelog");
 for(const p of [{wide:false},{gameActive:true},{visible:false},{dialogs:["options-dialog"]},{dialogs:["changelog-dialog","login-dialog"]}]){
  assert.equal(rpgAdPlacement({wide:true,gameActive:false,...p}),null);
 }
});
