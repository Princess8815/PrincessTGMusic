import test from "node:test";
import assert from "node:assert/strict";
import {settlementQuote,settlementSite,reserveSettlement,refundSettlement,stockFoundedCity,SETTLEMENT_SUPPLIES_VERSION} from "../script/axolotl-civilisation-settlement.mjs";
import {worldCity,worldDistance,resourceTile,battleTile} from "../script/axolotl-civilisation-world-map.mjs";
import {MAX_STORAGE} from "../script/axolotl-civilisation-storage.mjs";
import {TROOP_MAX} from "../script/axolotl-civilisation-training.mjs";
const place={id:1,x:16,y:16,region:1};
function tile(type){
 for(let i=0;i<160;i++)for(let j=0;j<160;j++)if(i%5!==2&&resourceTile(i,j,place)?.type===type)return {x:i,y:j,type,region:1};
 throw Error("No tile");
}
const plains=tile("plains"),forest=tile("forest");
function fixtures(){
 const state={techLevels:{},buildings:{rallyStation:1},resources:{food:10000.25,wood:10015,stone:10001,iron:10000,gold:10000},troops:{worker:251},expeditions:{march:null}};
 return {state,empire:{cities:[],medals:{cross:2}},totals:{prestige:100},roster:[place],target:plains,place};
}
test("founding quotes the exact empty Plains and travel at Worker speed",()=>{
 const f=fixtures(),q=settlementQuote(f);
 assert.equal(q.allowed,true);
 assert.equal(q.settlement.settlement,true);
 assert.deepEqual([q.settlement.worldX,q.settlement.worldY],[plains.x,plains.y]);
 assert.deepEqual(worldCity(q.settlement),{x:plains.x,y:plains.y});
 assert.equal(q.travelMs,Math.ceil(worldDistance(q.from,plains)*2400/180)*1000);
 f.state.techLevels.compass=3;
 assert.ok(settlementQuote(f).travelMs<q.travelMs);
});
test("cannot settle occupied, non-Plains, reserved sites, or another map region",()=>{
 const f=fixtures();
 for(const target of [forest,{...plains,region:2},{x:76,y:77},worldCity(place)]){
   assert.equal(settlementQuote({...f,target}).allowed,false);
 }
 assert.ok(battleTile(76,77));
 f.roster.push({id:"rival-7",kind:"rival-city",region:0,x:plains.x,y:plains.y});
 assert.equal(settlementSite(f),null);
 f.roster[1]={id:2,region:1,worldX:plains.x,worldY:plains.y};
 assert.equal(settlementQuote(f).allowed,false);
});
test("requires an open slot, an idle march, Rally Spot, 250 units and all five resources",()=>{
 const f=fixtures();
 f.totals.prestige=99;f.empire.medals.cross=1;
 f.state.buildings.rallyStation=0;f.state.troops.worker=249;f.state.resources.gold=9999;
 f.state.expeditions.march={id:"busy"};
 const q=settlementQuote(f);
 for(const clue of ["Prestige","Medals","active march","Rally Spot","250 trained Workers","10000 gold"])
   assert.ok(q.requirements.some(s=>s.includes(clue)),clue);
 assert.equal(reserveSettlement(f.state,q),false);
});
test("settlers and all supplies deducted once by dispatch and returned above ordinary storage",()=>{
 const f=fixtures(),pre=structuredClone(f.state),q=settlementQuote(f);
 assert.ok(reserveSettlement(f.state,q));
 assert.equal(reserveSettlement(f.state,q),false);
 assert.deepEqual(f.state.resources,{food:.25,wood:15,stone:1,iron:0,gold:0});
 assert.equal(f.state.troops.worker,1);
 assert.ok(refundSettlement(f.state,0,q.suppliesVersion));
 assert.deepEqual(f.state,pre);
 f.state.resources.wood=MAX_STORAGE-1;f.state.troops.worker=TROOP_MAX-2;
 refundSettlement(f.state);
 assert.equal(f.state.resources.wood,MAX_STORAGE);
 assert.equal(f.state.troops.worker,TROOP_MAX);
});

test("new stockpiles are 5000 each, while old settlements cannot gain a larger refund or arrival grant",()=>{
 const f=fixtures(), q=settlementQuote(f);
 assert.equal(q.suppliesVersion,SETTLEMENT_SUPPLIES_VERSION);
 assert.ok(Object.values(q.costs).every(amount=>amount===10000));
 const old={resources:{food:0,wood:0,stone:0,iron:0,gold:0},troops:{worker:0}};
 assert.equal(stockFoundedCity(old,undefined),false);
 assert.ok(refundSettlement(old,10));
 assert.deepEqual(old.resources,{food:90,wood:100,stone:100,iron:100,gold:100});
 assert.equal(old.troops.worker,250);
 const newCity={resources:{...old.resources},troops:{worker:0}};
 assert.ok(stockFoundedCity(newCity,q.suppliesVersion));
 assert.ok(Object.values(newCity.resources).every(amount=>amount===5000));
 assert.equal(newCity.troops.worker,250);
});
