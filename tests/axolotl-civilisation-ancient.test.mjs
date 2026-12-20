import {resolveDungeonBattle} from "../script/axolotl-civilisation-battle.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {ANCIENT_CITIES,ANCIENT_CAPITAL,ANCIENT_RECOVERY_MS,ancientCity,ancientTile,ancientDefense,ancientAssault,restoreAncientRecord} from "../script/axolotl-civilisation-ancient.mjs";
import {battleTile} from "../script/axolotl-civilisation-world-map.mjs";
import {restoreSoloAi} from "../script/axolotl-civilisation-solo-ai.mjs";
const at=1000000;
const defeat={won:false,defenders:{warrior:42},forts:{archerTower:2},wallHp:83};
test("ancient rings are deterministic, increasingly distant, and have one capital at 0,0",()=>{
 assert.deepEqual([ANCIENT_CAPITAL.x,ANCIENT_CAPITAL.y,ANCIENT_CAPITAL.level],[0,0,18]);
 assert.equal(ANCIENT_CITIES.length,16);
 assert.equal(ancientTile(0,0,2),null);
 assert.deepEqual([16,14,12].map(level=>ANCIENT_CITIES.filter(city=>city.level===level).length),[3,5,7]);
 const rivals=restoreSoloAi(null,"normal",at).rivals, coords=new Set();
 for(const site of ANCIENT_CITIES){
   assert.equal(ancientCity(site.id),site);
   assert.equal(ancientTile(site.x,site.y),site);
   assert.ok(!coords.has(site.x+","+site.y));coords.add(site.x+","+site.y);
   assert.ok(!battleTile(site.x,site.y));
   assert.ok(!rivals.some(r=>r.x===site.x&&r.y===site.y));
   const radius=Math.hypot(site.x,site.y);
   assert.ok(Math.abs(radius-({18:0,16:30,14:70,12:125}[site.level]))<2);
 }
});
test("real damage persists in a losing assault, then the garrison and wall regenerate",()=>{
 const site=ANCIENT_CAPITAL;
 const r=ancientAssault(site,null,defeat,at);
 assert.equal(r.troops.warrior,42);assert.equal(r.wallHp,83);assert.equal(r.forts.archerTower,2);assert.equal(r.loyalty,100);
 const hydrated=restoreAncientRecord(site,JSON.parse(JSON.stringify(r)),at);
 assert.deepEqual(hydrated,r);
 const hour=ancientDefense(site,r,at+60*60_000);
 assert.equal(hour.troops.warrior,42);assert.equal(hour.wallHp,83);assert.equal(hour.forts.archerTower,2);
 const renewed=ancientDefense(site,r,at+ANCIENT_RECOVERY_MS);
 assert.ok(renewed.troops.warrior>42);assert.ok(renewed.wallHp>83);assert.ok(renewed.forts.archerTower>2);
});
test("capital victory requires ownership; a breached capital stays at zero while city slot is full",()=>{
 const site=ANCIENT_CAPITAL;
 let r=null;
 for(let i=0;i<12;i++)r=ancientAssault(site,r,{won:true,allowCapture:false},at+i*1000);
 assert.equal(r.loyalty,0);assert.equal(r.captured,false);assert.equal(r.goalWon,false);assert.equal(r.unclaimed,true);
 const after=ancientDefense(site,r,at+8*ANCIENT_RECOVERY_MS);
 assert.equal(after.loyalty,0);assert.equal(after.wallHp,0);assert.equal(after.troops.warrior,0);
 const notWon=ancientAssault(site,after,{won:false},at+8*ANCIENT_RECOVERY_MS);
 assert.equal(notWon.captured,false);
 const taken=ancientAssault(site,notWon,{won:true,allowCapture:true},at+9*ANCIENT_RECOVERY_MS);
 assert.equal(taken.captured,true);assert.equal(taken.goalWon,true);
 assert.equal(restoreAncientRecord(site,taken,at+10*ANCIENT_RECOVERY_MS).captured,true);
 const outpost=ANCIENT_CITIES.find(c=>c.level===12);
 let o=null;for(let i=0;i<8;i++)o=ancientAssault(outpost,o,{won:true},at+i*1000);
 assert.equal(o.captured,true);assert.equal(o.goalWon,false);
});


test("matches original Age II historic troop pool and fort quantities at all four levels",()=>{
 const expected={
  12:[1120000,162666,42807,108404,14640],14:[2800000,406666,171288,271111,36600],
  16:[7000000,1016665,428070,677777,91500],18:[14000000,2033330,856140,1355555,183000],
 };
 const sum=(r,ids)=>ids.reduce((n,id)=>n+r[id],0);
 for(const city of ANCIENT_CITIES){
   const d=ancientDefense(city,null,at), r=d.troops;
   assert.deepEqual([r.warrior,sum(r,["pikeman","swordsman"]),r.archer,sum(r,["cavalry","cataphract"]),
     sum(r,["ballista","batteringRam","catapult"])],expected[city.level]);
   assert.equal(Object.values(r).filter(Boolean).length,5);
   assert.deepEqual(Object.values(d.forts),[22000,11000,6666,6000,5000]);
 }
 const capital=ancientDefense(ANCIENT_CAPITAL,null,at);
 const restored=restoreAncientRecord(ANCIENT_CAPITAL,JSON.parse(JSON.stringify(capital)),at+3600000);
 assert.equal(restored.troops.warrior,14_000_000);
 const variants=ANCIENT_CITIES.filter(c=>c.level===12).map(c=>Object.keys(ancientDefense(c,null,at).troops).filter(k=>ancientDefense(c,null,at).troops[k]>0).join("-"));
 assert.ok(new Set(variants).size>1);
});

test("Ancient battles actually field quantities above the normal million-per-type cap",()=>{
 const garrison=ancientDefense(ANCIENT_CAPITAL,null,1000);
 const untouched=resolveDungeonBattle({defenders:garrison.troops,defenderStackLimit:20_000_000});
 assert.equal(untouched.defenders.warrior,14_000_000);
 assert.equal(untouched.defenders.cavalry+untouched.defenders.cataphract,1_355_555);
 assert.equal(resolveDungeonBattle({defenders:garrison.troops}).defenders.warrior,1_000_000);
});
