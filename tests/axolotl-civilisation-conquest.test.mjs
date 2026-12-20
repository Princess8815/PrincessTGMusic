import test from "node:test";
import assert from "node:assert/strict";
import {BARBARIAN_CITIES,BARBARIAN_DEFENSE_MS,BARBARIAN_RESERVE_MS,BARBARIAN_RECOVERY_TICK_MS,applyBarbarianSiege} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {battleTile,BARBARIAN_TILES,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {barbarianCityStatus,dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {conquestCheck,inheritBarbarianCity,BARBARIAN_CITY_PLOTS} from "../script/axolotl-civilisation-conquest.mjs";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {cityPlot,CITY_CATALOG} from "../script/axolotl-civilisation-city-plots.mjs";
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

test("a real returned win at zero loyalty claims that exact NPC site and uses the next city permit",()=>{
 const state=restoreCivilisation({economyVersion:17,buildings:{rallyStation:1},resources:{food:100},troops:{warrior:20},
   expeditions:{barbarians:{[site.id]:emptySiege(2)}}},at,{upgradeAcademy:true});
 const empire=restoreEmpire({medals:{cross:2}});
 const options={state,empire,totals:{prestige:100},roster:cityRoster(empire,capital),place:capital,target:site,time:at};
 assert.equal(conquestCheck({...options,target:{x:86,y:85}}),null);
 assert.equal(conquestCheck(options).allowed,false);
 assert.equal(dispatchDungeon(state,site.level,{warrior:10},at,"",site,capital),true);
 let home=state.expeditions.march.arrivesAt+state.expeditions.march.route.travelMs;
 advanceCivilisation(state,home);
 assert.equal(state.expeditions.lastBattle.won,true);
 assert.equal(state.expeditions.barbarians.b1.loyalty.value,0);
 assert.equal(conquestCheck({...options,time:home+tick}).allowed,false);
 const outcome=conquestCheck({...options,time:home});
 assert.equal(outcome.allowed,true,outcome.reason);
 const inherited=inheritBarbarianCity(outcome,home);
 const newCity=addEmpireCity(empire,serializeCivilisation(inherited.state),options.totals,capital,{...inherited.site,region:1});
 assert.equal(newCity.id,2);
 assert.equal(empire.medals.cross,0);
 const restored=restoreEmpire(JSON.parse(JSON.stringify(empire)));
 assert.deepEqual(worldCity(restored.cities[0]),{x:site.x,y:site.y});
 assert.equal(conquestCheck({...options,time:home,roster:cityRoster(restored,capital)}).allowed,false);
});

test("capturing level 7 preserves one of every current civic building and fills the remaining 32 plots with level 7 Houses",()=>{
 const tile=BARBARIAN_TILES[6], result=inheritBarbarianCity({allowed:true,tile,status:{stock:{food:10}}},at);
 const restored=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(result.state))),at,{upgradeAcademy:true});
 assert.equal(restored.buildings.townHall,7);
 assert.equal(restored.buildings.hospital,7);
 const plots=Array.from({length:49},(_,i)=>cityPlot(restored,i+1)).filter(x=>x.id);
 assert.equal(plots.length,BARBARIAN_CITY_PLOTS);
 const unique=Object.keys(CITY_CATALOG).filter(id=>!["townHall","researchFacility","house"].includes(id));
 for(const id of unique)assert.equal(plots.filter(p=>p.id===id&&p.level===7).length,1,id);
 assert.equal(plots.filter(p=>p.id==="house"&&p.level===7).length,BARBARIAN_CITY_PLOTS-unique.length);
 for(const id of ["farm","woodcutter","quarry","ironMine"])assert.equal(fieldLevel(restored,id,0),7,id);
 assert.equal(restored.troops.warrior,0);
});
