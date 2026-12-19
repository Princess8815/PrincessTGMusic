
import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,advanceCivilisation,grossProductionRate,startBuilding} from "../script/axolotl-civilisation.mjs";
import {researchQuote,startResearch} from "../script/axolotl-civilisation-tech.mjs";
import {cloudSavePath,localSaveKey} from "../script/axolotl-civilisation-saves.mjs";
import {emptyShop,jobKey,speedupCount,itemOffer,applyItem,activateCityShield,hasCityShield,timedJobDuration,SHIELD_COOLDOWN_MS} from "../script/axolotl-civilisation-shop-core.mjs";
const at=1_000_000;
const request=(item,extras={})=>({server:"solo",item,...extras});

test("solo preserves the existing save; locked servers have isolated paths and cannot shop",()=>{
  assert.deepEqual(cloudSavePath("u","solo"),["users","u","civilisationSaves","village"]);
  assert.notEqual(localSaveKey("solo"),localSaveKey("noStore"));
  assert.notDeepEqual(cloudSavePath("u","solo"),cloudSavePath("u","multiplayer"));
  assert.notDeepEqual(cloudSavePath("u","multiplayer"),cloudSavePath("u","noStore"));
  const s=restoreCivilisation({},at);
  for(const server of ["multiplayer","noStore","unknown"])assert.match(itemOffer(s,emptyShop(),{server,item:"advancedTp"},at).error,/locked/);
});
test("speedups stack in inventory and apply only to the exact selected job",()=>{
  const s=restoreCivilisation({wood:50,techPoints:5000000,techLevels:{agriculture:9}},at), meta=emptyShop();
  for(const id of ["speed15","speed480","speed480"]){
    const buy=request(id);
    applyItem(s,meta,buy,itemOffer(s,meta,buy,at),at);
  }
  assert.equal(speedupCount(meta,"speed480"),2);
  assert.ok(startBuilding(s,"hut",at));
  assert.ok(startResearch(s,"agriculture",at));
  const r=request("speed15",{action:"use",target:"construction",job:jobKey(s.construction)});
  const offer=itemOffer(s,meta,r,at);
  assert.equal(offer.actualMs,2000);
  applyItem(s,meta,r,offer,at);
  advanceCivilisation(s,at);
  assert.equal(s.huts,1);assert.equal(s.construction,null);
  assert.equal(speedupCount(meta,"speed15"),0);
  assert.match(itemOffer(s,meta,r,at).error,/finished or changed/);
  const pending=s.research.finishesAt;
  const boost=request("speed480",{action:"use",target:"research",job:jobKey(s.research)});
  applyItem(s,meta,boost,itemOffer(s,meta,boost,at),at);
  assert.equal(s.research.finishesAt,pending-28800000);
  assert.match(itemOffer(s,meta,boost,at).error,/finished or changed/);
  const next={...boost,job:jobKey(s.research)};
  applyItem(s,meta,next,itemOffer(s,meta,next,at),at);
  assert.equal(s.research.finishesAt,pending-2*28800000);
  assert.equal(speedupCount(meta,"speed480"),0);
  advanceCivilisation(s,s.research.finishesAt);
  assert.equal(s.techLevels.agriculture,10);
});
test("speedups select one specific building even with multiple jobs of the same type",()=>{
  const left={id:"hut",jobId:"first",finishesAt:at+4000000},right={id:"hut",jobId:"second",finishesAt:at+4000000};
  const other={id:"agriculture",finishesAt:at+4000000};
  const state={construction:[left,right],research:[other]},meta={...emptyShop(),speedups:{speed15:1}};
  const use=request("speed15",{action:"use",target:"construction",job:jobKey(right)});
  applyItem(state,meta,use,itemOffer(state,meta,use,at),at);
  assert.equal(left.finishesAt,at+4000000);
  assert.equal(right.finishesAt,at+3100000);
  assert.equal(other.finishesAt,at+4000000);
  assert.match(itemOffer(state,meta,use,at).error,/don't own/);
});
test("crates use gross timed production, give no more than storage, reject full stock",()=>{
  const s=restoreCivilisation({huts:3,population:3,workers:{farm:1},buildings:{farm:1},resources:{food:93},economyVersion:5},at);
  const item=request("food"),meta=emptyShop(),offer=itemOffer(s,meta,item,at,grossProductionRate);
  assert.equal(offer.amount,7);
  applyItem(s,meta,item,offer,at);
  assert.equal(s.resources.food,100);
  assert.match(itemOffer(s,meta,item,at,grossProductionRate).error,/make room/);
});
test("timed speed boost affects only new construction/research, expires on time and cannot stack",()=>{
  const meta=emptyShop(),s=restoreCivilisation({wood:50,techPoints:100},at),r=request("boost");
  applyItem(s,meta,r,itemOffer(s,meta,r,at),at);
  assert.match(itemOffer(s,meta,r,at).error,/already active/);
  assert.ok(startBuilding(s,"hut",at,meta));
  assert.equal(s.construction.finishesAt,at+1000);
  assert.ok(startResearch(s,"agriculture",at,meta));
  assert.equal(s.research.finishesAt,at+2500);
  assert.equal(researchQuote(s,"agriculture").seconds,5);
  assert.equal(timedJobDuration(meta,meta.boostUntil,2000),2000);
});
test("shield lasts 8h with 12h activation cooldown; cannot be bought on solo",()=>{
  const meta=emptyShop();
  assert.ok(activateCityShield(meta,at));
  assert.equal(hasCityShield(meta,at+28799999),true);
  assert.equal(hasCityShield(meta,at+28800000),false);
  assert.equal(activateCityShield(meta,at+SHIELD_COOLDOWN_MS-1),false);
  assert.ok(activateCityShield(meta,at+SHIELD_COOLDOWN_MS));
  assert.match(itemOffer({},meta,request("shield"),at).error,/multiplayer/);
});
test("random teleport never repeats the tile and advanced teleport validates coordinates",()=>{
  const meta=emptyShop(),s=restoreCivilisation({},at),r=request("randomTp");
  applyItem(s,meta,r,itemOffer(s,meta,r,at),at,()=>16*32+16);
  assert.deepEqual(meta.city,{x:17,y:16});
  assert.match(itemOffer(s,meta,request("advancedTp",{x:32,y:0}),at).error,/coordinates/);
  const selected=request("advancedTp",{x:0,y:31});
  applyItem(s,meta,selected,itemOffer(s,meta,selected,at),at);
  assert.deepEqual(meta.city,{x:0,y:31});
});
