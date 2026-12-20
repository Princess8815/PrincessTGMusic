import test from "node:test";
import assert from "node:assert/strict";
import {BARBARIAN_CITIES,BARBARIAN_DEFENSE_MS,BARBARIAN_RESERVE_MS,BARBARIAN_RECOVERY_TICK_MS,applyBarbarianSiege} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {battleTile,BARBARIAN_TILES,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {barbarianCityStatus,dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {conquestCheck,inheritBarbarianCity,BARBARIAN_CITY_PLOTS} from "../script/axolotl-civilisation-conquest.mjs";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {cityPlot,CITY_CATALOG,CITY_WALL_INDEX} from "../script/axolotl-civilisation-city-plots.mjs";
import {addEmpireCity,restoreEmpire,cityRoster} from "../script/axolotl-civilisation-empire.mjs";
import {fieldLevel} from "../script/axolotl-civilisation-fields.mjs";

const at=1_000_000, site=BARBARIAN_TILES[0], tick=BARBARIAN_RECOVERY_TICK_MS;
const capital={x:16,y:16,region:1};
const emptySiege=(loyalty)=>({troops:{},forts:{},wallHp:0,stock:{},loyalty:{value:loyalty,grievance:20},loyaltyAt:at,
  defenseAt:at+BARBARIAN_DEFENSE_MS,reserveAt:at+BARBARIAN_RESERVE_MS,clears:1});

test("NPC garrison, defenses, loyalty, and resources recover on the classic clocks",()=>{
 const tile=BARBARIAN_TILES[3], original=BARBARIAN_CITIES[3], state={economyVersion:17,expeditions:{barbarians:{[tile.id]:emptySiege(45)}}};
 const early=barbarianCityStatus(state,tile,at+tick-1);
 assert.equal(early.loyalty.value,45);
 assert.equal(early.wallHp,0);
 assert.equal(early.troops.warrior,0);
 const first=barbarianCityStatus(state,tile,at+tick);
 assert.equal(first.loyalty.value,48);
 assert.equal(first.wallHp,original.wallHp/10);
 assert.equal(first.troops.warrior,original.troops.warrior/10);
 assert.equal(first.forts.archerTower,original.forts.archerTower/10);
 assert.equal(first.stock.food,original.loot.food/80);
 const full=barbarianCityStatus(state,tile,at+BARBARIAN_DEFENSE_MS);
 assert.equal(full.wallHp,original.wallHp);assert.equal(full.loyalty.value,75);
 assert.deepEqual(barbarianCityStatus(state,tile,at+BARBARIAN_RESERVE_MS).stock,original.loot);
 const loyalty={value:52,grievance:0};applyBarbarianSiege(loyalty);assert.equal(loyalty.value,49);
 applyBarbarianSiege(loyalty);assert.equal(loyalty.value,47);
});

test("a real winning arrival at zero loyalty takes the NPC only with an open slot",()=>{
 const state=restoreCivilisation({economyVersion:17,buildings:{rallyStation:1},resources:{food:100},troops:{warrior:20},
   expeditions:{barbarians:{[site.id]:emptySiege(2)}}},at,{upgradeAcademy:true});
 const empire=restoreEmpire({medals:{cross:2}});
 const options={state,empire,totals:{prestige:100},roster:cityRoster(empire,capital),place:capital};
 assert.equal(conquestCheck({...options,report:{won:true,route:{toX:86,toY:85}},time:at}),null);
 assert.equal(dispatchDungeon(state,site.level,{warrior:10},at,"",site,capital),true);
 const arrival=state.expeditions.march.arrivesAt, home=arrival+state.expeditions.march.route.travelMs;
 let newCity,times=0;
 advanceCivilisation(state,arrival,{onBattle(report,time){
   times++;
   assert.equal(time,arrival);
   assert.ok(time<home);
   assert.equal(report.won,true);
   assert.equal(state.expeditions.barbarians.b1.loyalty.value,0);
   assert.equal(conquestCheck({...options,empire:restoreEmpire(),report,time}).allowed,false);
   assert.equal(conquestCheck({...options,report,time:time+1}),null);
   const outcome=conquestCheck({...options,report,time});
   assert.equal(outcome.allowed,true,outcome.reason);
   const inherited=inheritBarbarianCity(outcome,time);
   newCity=addEmpireCity(empire,serializeCivilisation(inherited.state),options.totals,capital,{...inherited.site,region:1});
 }});
 assert.equal(times,1);
 assert.equal(state.expeditions.march.returnsAt,home);
 advanceCivilisation(state,home,{onBattle(){times++;}});
 assert.equal(times,1);
 assert.equal(state.troops.warrior,20);
 assert.equal(newCity.id,2);
 assert.equal(empire.medals.cross,0);
 const restored=restoreEmpire(JSON.parse(JSON.stringify(empire)));
 assert.deepEqual(worldCity(restored.cities[0]),{x:site.x,y:site.y});
 assert.equal(conquestCheck({...options,report:state.expeditions.lastBattle,time:arrival,roster:cityRoster(restored,capital)}),null);
});

test("capturing level 7 preserves one of every current civic building and fills the remaining 32 plots with level 7 Houses",()=>{
 const tile=BARBARIAN_TILES[6], result=inheritBarbarianCity({allowed:true,tile,status:{stock:{food:10}}},at);
 const restored=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(result.state))),at,{upgradeAcademy:true});
 assert.equal(restored.buildings.townHall,7);
 assert.equal(cityPlot(restored,CITY_WALL_INDEX).level,7);
 assert.equal(restored.buildings.hospital,7);
 const plots=Array.from({length:49},(_,i)=>cityPlot(restored,i+1)).filter(x=>x.id);
 assert.equal(plots.length,BARBARIAN_CITY_PLOTS);
 const unique=Object.keys(CITY_CATALOG).filter(id=>!["townHall","researchFacility","house","walls"].includes(id));
 for(const id of unique)assert.equal(plots.filter(p=>p.id===id&&p.level===7).length,1,id);
 assert.equal(plots.filter(p=>p.id==="house"&&p.level===7).length,BARBARIAN_CITY_PLOTS-unique.length);
 for(const id of ["farm","woodcutter","quarry","ironMine"])assert.equal(fieldLevel(restored,id,0),7,id);
 assert.equal(restored.troops.warrior,0);
});
