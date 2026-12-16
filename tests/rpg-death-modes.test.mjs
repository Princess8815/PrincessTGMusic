import test from "node:test";
import assert from "node:assert/strict";
import {prepareModeDeath,isHardcoreRetired,isDangerousDeath,reclaimDeathLoot,syncDeathGraves,upgradeRecoveryGrave,GRAVE_TIERS,earlyDeathCoinAmount} from "../rpg/script/death-modes.js";
function fixture(difficulty){
 const world={regions:[{id:"village",startX:0,startY:0,endX:30,endY:30}],tileSize:48,objects:[],items:{dagger:{},hat:{}}}; const inventory={slots:[{id:"dagger",quantity:1},null],render(){},capacityFor:()=>5,add(id,quantity){const i=this.slots.findIndex(a=>!a);if(i<0)return false;this.slots[i]={id,quantity};return true;}};
 return {world,scene:world,featureState:{characterMode:{difficulty}},inventory,player:{mapId:"outside",x:48*40,y:48*35,equipment:{slots:{head:{id:"hat",quantity:1}}},skills:{attack:{level:1001},mining:{level:1000}},character:{name:"Axolotl"}},notify(){}};
}
test("safe and ordinary dungeon deaths preserve gear; explicit dangerous flag wins",async()=>{
 const g=fixture("hardcore"); g.scene={dungeon:true};assert.equal(isDangerousDeath(g),false);
 assert.equal((await prepareModeDeath(g,1)).kind,"safe");
 g.scene={id:"mine",dungeon:true,dangerousDeath:true,tileSize:48,objects:[]};
 const d=await prepareModeDeath(g,3);assert.equal(d.kind,"hardcore");assert.equal(d.record.memorial,true);
 assert.equal(isHardcoreRetired(g.featureState),true);syncDeathGraves(g,4);
 assert.equal(g.scene.objects[0].deathGrave,"memorial");assert.match(g.scene.objects[0].text,/Axolotl.*2001/);
});
test("normal drops carried and equipped gear, then recovers it once",async()=>{
 const g=fixture("normal");const death=await prepareModeDeath(g,1);assert.equal(death.record.expiresAt,300001);
 assert.deepEqual(g.inventory.slots,[null,null]);assert.equal(g.player.equipment.slots.head,null);
 syncDeathGraves(g,2);const sign=g.scene.objects[0];assert.ok(sign);
 assert(await reclaimDeathLoot(g,sign,3));assert.deepEqual(g.inventory.slots,[{id:"dagger",quantity:1},{id:"hat",quantity:1}]);
 assert.equal(g.scene.objects.length,0);assert(await reclaimDeathLoot(g,sign,3));assert.equal(g.featureState.recoveryGraves.length,0);
});
test("paid upgrade is capped at 24 hours and expired drops do not spawn",async()=>{
 const g=fixture("normal");g.inventory.exchange=()=>true;
 for(let i=1;i<GRAVE_TIERS.length;i++)assert.equal(upgradeRecoveryGrave(g),"");
 assert.match(upgradeRecoveryGrave(g),/longest/);
 const d=await prepareModeDeath(g,400);
 assert.equal(d.record.expiresAt,86400400);syncDeathGraves(g,86400400);assert.equal(g.scene.objects.length,0);
});
test("easy holds one percent for five minutes without touching gear",async()=>{
 const g=fixture("easy");g.saves={testMode:true,testCoins:18099};
 assert.equal(earlyDeathCoinAmount(99),0);const d=await prepareModeDeath(g,10);
 assert.equal(d.amount,180);assert.equal(g.saves.testCoins,17919);assert.equal(g.inventory.slots[0].id,"dagger");
 syncDeathGraves(g,11);const sign=g.scene.objects[0];assert(await reclaimDeathLoot(g,sign,12));assert.equal(g.saves.testCoins,18099);
 assert.equal((await prepareModeDeath(fixture("easy"),10)).kind,"easy");
 const signedIn=fixture("easy");signedIn.saves={uid:"test-account"};
 assert.equal((await prepareModeDeath(signedIn,10)).kind,"easy-unavailable");
});
