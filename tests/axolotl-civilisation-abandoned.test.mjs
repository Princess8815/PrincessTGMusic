import test from "node:test";
import assert from "node:assert/strict";
import {abandonedCity,abandonedDefense,abandonedAssault,restoreAbandonedRecord} from "../script/axolotl-civilisation-abandoned.mjs";
import {BARBARIAN_CITIES,BARBARIAN_RECOVERY_TICK_MS} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {resourceTile} from "../script/axolotl-civilisation-world-map.mjs";
const at=1_000_000;
function find(level){
 for(let x=0;x<160;x++)for(let y=0;y<160;y++){
  const tile=resourceTile(x,y);if(tile?.type==="plains"&&tile.level===level)return {worldX:x,worldY:y,region:1,plainLevel:level};
 }
 throw Error("No matching Plains");
}
test("A Barbarian city starts on the exact abandoned Plain with its level 1–10 garrison, not the Town Hall level",()=>{
 for(let level=1;level<=10;level++){
   const vacant=find(level), r=abandonedCity({...vacant,level:10},{now:at}), standards=BARBARIAN_CITIES[level-1];
   assert.equal(r.id,"abandoned-1-"+vacant.worldX+"-"+vacant.worldY);
   assert.equal(r.level,level);assert.equal(r.relation,"barbarian");assert.equal(r.label,"Barbarian City Level "+level);assert.equal(r.x,vacant.worldX);assert.equal(r.y,vacant.worldY);
   assert.deepEqual(r.troops,standards.troops);assert.deepEqual(r.forts,standards.forts);assert.equal(r.wallHp,standards.wallHp);
   assert.deepEqual(restoreAbandonedRecord(JSON.parse(JSON.stringify(r)),at),r);
   assert.notEqual(abandonedCity({...vacant,region:2},{now:at}).id,r.id);
 }
 assert.equal(abandonedCity({worldX:76,worldY:77,region:1,plainLevel:10},{now:at}),null,"cannot replace a scripted battlefield");
 assert.equal(abandonedCity({worldX:160,worldY:6,region:1,plainLevel:9},{now:at}),null);
});
test("failed assaults persist real damage without taking loyalty, then regenerate",()=>{
 const full=abandonedCity(find(10),{now:at});
 const hit=abandonedAssault(full,{won:false,defenders:{warrior:100},forts:{archerTower:2},wallHp:30},at+1000);
 assert.equal(hit.loyalty,100);assert.equal(hit.troops.warrior,100);assert.equal(hit.wallHp,30);assert.equal(hit.forts.archerTower,2);
 const after=abandonedDefense(hit,at+BARBARIAN_RECOVERY_TICK_MS);
 assert.ok(after.troops.warrior>100);assert.ok(after.wallHp>30);assert.ok(after.forts.archerTower>2);
});
test("wins can claim after a complete siege; no slot preserves a breached NPC",()=>{
 let r=abandonedCity(find(5),{now:at});
 for(let i=1;i<=45;i++)r=abandonedAssault(r,{won:true,allowCapture:false},at+i*1000);
 assert.ok(r.unclaimed);assert.equal(r.loyalty,0);assert.equal(r.captured,false);
 const stored=restoreAbandonedRecord(JSON.parse(JSON.stringify(r)),at+6*BARBARIAN_RECOVERY_TICK_MS);
 assert.equal(stored.loyalty,0);assert.equal(stored.wallHp,0);
 const claimed=abandonedAssault(stored,{won:true,allowCapture:true},at+7*BARBARIAN_RECOVERY_TICK_MS);
 assert.ok(claimed.captured);assert.equal(claimed.unclaimed,false);assert.equal(claimed.level,5);
});
