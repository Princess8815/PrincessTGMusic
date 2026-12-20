import test from "node:test";
import assert from "node:assert/strict";
import {BARBARIAN_TILES,DUNGEON_TILES,battleTile,marchQuote,worldCity,terrainAt} from "../script/axolotl-civilisation-world-map.mjs";
import {BARBARIAN_CITIES,BARBARIAN_RESERVE_MS,BARBARIAN_DEFENSE_MS} from "../script/axolotl-civilisation-barbarian-cities.mjs";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation,resourceCap} from "../script/axolotl-civilisation-core.mjs";
import {barbarianCityStatus,dispatchDungeon,nearestDungeonSite,lootTotal} from "../script/axolotl-civilisation-expeditions.mjs";
const at=1000000;
const save=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
const make=()=>restoreCivilisation({buildings:{rallyStation:1},troops:{warrior:3500,transporter:50},resources:{food:100,wood:100}},at);

test("six distinct barbarian cities per level with the classic Age I stock and defenders",()=>{
 const coords=[...BARBARIAN_TILES,...DUNGEON_TILES].map(({x,y})=>x+","+y);
 assert.equal(new Set(coords).size,80);
 assert.deepEqual(BARBARIAN_TILES.slice(0,10).map(t=>t.level),[1,2,3,4,5,6,7,8,9,10]);
 for(let level=1;level<=10;level++)assert.equal(BARBARIAN_TILES.filter(t=>t.level===level).length,6);
 assert.equal(BARBARIAN_CITIES[9].troops.warrior,400000);
 assert.equal(lootTotal(BARBARIAN_CITIES[9].loot),22300000);
 assert.equal(BARBARIAN_CITIES[4].forts.archerTower,1250);
 for(const tile of BARBARIAN_TILES){
  assert.equal(battleTile(tile.x,tile.y),tile);
  assert.ok(tile.x%5!==2||tile.y%5!==2);
  assert.notEqual(terrainAt(tile.x,tile.y),"water");
 }
});
test("a standalone city raid uses the shared rally slot, survives reload, and never clears dungeon levels",()=>{
 const s=make(), tile=BARBARIAN_TILES[0], party={warrior:3500,transporter:50};
 const time=marchQuote(s,party,worldCity(),tile).travelMs;
 assert.ok(dispatchDungeon(s,1,party,at,"",tile));
 assert.equal(s.expeditions.march.arrivesAt,at+time);
 assert.equal(dispatchDungeon(s,1,{warrior:1},at,"",DUNGEON_TILES[0]),false);
 advanceCivilisation(s,at+time);
 const battle=s.expeditions.lastBattle;
 assert.equal(battle.won,true);
 assert.equal(battle.land,0);
 assert.deepEqual(s.expeditions.stages,{});
 assert.equal(nearestDungeonSite(s,2,at+time),null);
 assert.ok(battle.stockLeft<215000);
 assert.ok(lootTotal(battle.loot)<=battle.capacity);
 assert.equal(s.resources.wood,100);
 const home=battle.homeAt, arriving=restoreCivilisation(save(s),home);
 advanceCivilisation(arriving,home);
 assert.equal(arriving.expeditions.march,null);
 assert.equal(arriving.resources.wood,100+battle.loot.wood);
 assert.equal(resourceCap(arriving),100);
 assert.equal(restoreCivilisation(save(arriving),home).resources.wood,arriving.resources.wood);
 assert.equal(save(arriving).economyVersion,12);
 assert.equal(lootTotal(barbarianCityStatus(arriving,tile,at+time+BARBARIAN_DEFENSE_MS).stock),battle.stockLeft);
 assert.equal(barbarianCityStatus(arriving,tile,at+time+BARBARIAN_DEFENSE_MS).troops.warrior,50);
 assert.equal(lootTotal(barbarianCityStatus(arriving,tile,at+time+BARBARIAN_RESERVE_MS).stock),215000);
});

test("same-level barbarian cities retain independent stocks and a frontier raid route through reload",()=>{
 const original=BARBARIAN_TILES[0];
 const frontier=BARBARIAN_TILES.find(t=>t.level===original.level&&(t.x>=160||t.y>=160));
 assert.ok(frontier);
 const s=make(), party={warrior:3500,transporter:50};
 assert.equal(dispatchDungeon(s,1,party,at,"",{id:frontier.id,x:original.x,y:original.y}),false);
 assert.ok(dispatchDungeon(s,1,party,at,"",{id:frontier.id},{worldX:199,worldY:184}));
 const route=s.expeditions.march.route, arrive=s.expeditions.march.arrivesAt;
 assert.deepEqual([route.fromX,route.fromY,route.toX,route.toY],[199,184,frontier.x,frontier.y]);
 const outbound=restoreCivilisation(save(s),at+1000);
 assert.deepEqual(outbound.expeditions.march.route,route);
 advanceCivilisation(outbound,arrive);
 assert.equal(outbound.expeditions.lastBattle.won,true);
 assert.ok(outbound.expeditions.barbarians[frontier.id]);
 assert.equal(outbound.expeditions.barbarians[original.id],undefined);
 assert.ok(lootTotal(barbarianCityStatus(outbound,{id:frontier.id,level:10},arrive).stock)<215000);
 assert.equal(lootTotal(barbarianCityStatus(outbound,original,arrive).stock),215000);
 const arriving=restoreCivilisation(save(outbound),arrive);
 assert.deepEqual(arriving.expeditions.march.route,route);
 assert.ok(arriving.expeditions.barbarians[frontier.id]);
 advanceCivilisation(arriving,arriving.expeditions.march.returnsAt);
 assert.equal(arriving.expeditions.march,null);
});
