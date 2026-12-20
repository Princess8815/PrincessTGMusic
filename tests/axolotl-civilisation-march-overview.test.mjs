import test from "node:test";
import assert from "node:assert/strict";
import {cityWorldId} from "../script/axolotl-civilisation-world-navigation.mjs";
import {collectSoloMarches} from "../script/axolotl-civilisation-march-overview.mjs";
const a={label:"City 1",x:16,y:16,region:1,state:{city:{levels:{beaconTower:4}},expeditions:{march:{arrivesAt:200,troops:{warrior:5}}}}};
const b={label:"City 2",x:17,y:16,region:1,state:{city:{levels:{beaconTower:10}},expeditions:{march:{arrivesAt:90,returnsAt:245,troops:{scout:2}}}}};
const attack=(id,city,kind="raid")=>({id,cityId:cityWorldId(city),kind,attacker:"rival-1",arrivesAt:260,troops:{warrior:11},support:{scout:3}});
test("overview keeps all home cities, filters expired/covert orders, and obscures below-level incoming troop data",()=>{
 const result=collectSoloMarches([a,b],{at:100,incoming:[attack("a",a),attack("b",b),attack("covert",b,"scout"),{...attack("old",a),arrivesAt:99}],
  settlement:{origin:cityWorldId(b),arrivesAt:190,kind:"settlement",troops:{worker:250}},rivalMarches:{[cityWorldId(a)]:{kind:"scout",arrivesAt:210,troops:{scout:2}}},rivals:[{id:"rival-1",x:18,y:24}]});
 assert.deepEqual(result.outgoing.map(({cityName})=>cityName),["City 2","City 1","City 1"]);
 assert.deepEqual(result.returning.map(({cityName})=>cityName),["City 2"]);
 assert.equal(result.incoming.length,2);
 assert.deepEqual(result.incoming[0].troops,{});assert.deepEqual(result.incoming[0].support,{});
 assert.deepEqual(result.incoming[1].troops,{warrior:11});assert.equal(result.incoming[1].observerLevel,10);
 assert.equal(result.incoming[1].route.fromY,24);
});
