import test from "node:test";
import assert from "node:assert/strict";
import {TROOP_BY_ID} from "../script/axolotl-civilisation-training.mjs";
import {BARBARIAN_TILES,DUNGEON_TILES,resourceTile,legacyResourceTile,WORLD_SIZE} from "../script/axolotl-civilisation-world-map.mjs";
import {
 TERRITORY_TERRAINS,TERRITORY_LEVEL_PERIOD_MS,territoryBonuses,territoryKey,territoryTile,restoreTerritoryHoldings,
} from "../script/axolotl-civilisation-territory.mjs";

function site(type,level){
 for(let y=0;y<160;y++)for(let x=0;x<160;x++){
   const tile=territoryTile(x,y);
   if(tile?.type===type&&(!level||tile.level===level))return tile;
 }
 throw Error("No site match: "+type+":"+level);
}
const holding=(tile,owner,acquiredAt=1000)=>({region:tile.region,x:tile.x,y:tile.y,owner,acquiredAt});

test("all map valley types have canonical guarded territories; Plains are settlement-only",()=>{
 const expected={forest:"wood",hills:"iron",desert:"stone",grassland:"food",lake:"food",swamp:"food",plains:null};
 assert.deepEqual(Object.fromEntries(Object.entries(TERRITORY_TERRAINS).map(([id,tile])=>[id,tile.resource])),expected);
 for(const [type,resource] of Object.entries(expected)){
   const tile=site(type);
   assert.equal(tile.resource,resource);
   assert.equal(tile.kind,"territory");
   assert.equal(tile.bonus,resource?tile.level/100:0);
   assert.deepEqual(territoryTile(tile.x,tile.y),tile);
   if(resource)assert.ok(tile.troops.warrior>0);
   else assert.deepEqual(tile.troops,{});
   for(const [unit,count] of Object.entries(tile.troops)){
     assert.ok(Object.hasOwn(TROOP_BY_ID,unit));
     assert.ok(Number.isSafeInteger(count)&&count>0);
   }
 }
 const plains=site("plains");
 assert.equal(resourceTile(plains.x,plains.y)?.resource,null,"legacy Plains gathering remains off");
});

test("city center and special battle sites never become valley claims; stronger valleys get more defenders",()=>{
 for(const tile of [...BARBARIAN_TILES,...DUNGEON_TILES])assert.equal(territoryTile(tile.x,tile.y),null);
 const lower=site("forest",1), upper=site("forest",10);
 assert.equal(territoryTile(lower.x,lower.y,{worldX:lower.x,worldY:lower.y,region:1}),null);
 assert.equal(territoryKey(-1,0,0),null);
 assert.equal(territoryKey(1,WORLD_SIZE,2),null);
 assert.ok(upper.troops.warrior>lower.troops.warrior);
 assert.ok(upper.troops.archer>0&&upper.troops.cavalry>0);
});

test("holdings persist by exact region and tile, trust only valid frozen levels, and ignore stand-alone Plains",()=>{
 const plains=site("plains",2), lake=site("lake",4), forest=site("forest",7);
 const other=territoryTile(lake.x,lake.y,{x:16,y:16,region:2});
 const claims={
   [plains.key]:holding(plains,1),
   [lake.key]:{...holding(lake,1),resource:"gold",level:6},[forest.key]:holding(forest,1),
   [other.key]:holding(other,2),
   bogus:holding(forest,2),
   [territoryKey(30,plains.x,plains.y)]:{...holding(plains,1),region:30,acquiredAt:-20}
 };
 const clean=restoreTerritoryHoldings(JSON.parse(JSON.stringify(claims)));
 assert.deepEqual(Object.keys(clean),[lake.key,forest.key,other.key]);
 assert.equal(clean[lake.key].resource,undefined);
 assert.equal(clean[forest.key].level,7,"old records freeze at the deterministic terrain level");
 assert.deepEqual(territoryBonuses(clean,1),{food:.06,wood:.07,stone:0,iron:0});
 assert.deepEqual(territoryBonuses(clean,2),{food:.04,wood:0,stone:0,iron:0});
 assert.deepEqual(territoryBonuses(clean,3),{food:0,wood:0,stone:0,iron:0});
});

test("valid same-city holdings have no fixed percentage cap",()=>{
 const holdings={};
 const tile=site("forest",10);
 for(let region=1;region<=21;region++)holdings[territoryKey(region,tile.x,tile.y)]=holding({...tile,region},1);
 assert.equal(territoryBonuses(restoreTerritoryHoldings(holdings),1).wood,2.1);
});


test("unoccupied valleys start at a stable seeded rank and gain one every real 24 hours",()=>{
 const lake=site("lake"), start=5_000_000, day=TERRITORY_LEVEL_PERIOD_MS;
 const at=(ms,seed="campaign-A")=>territoryTile(lake.x,lake.y,undefined,{now:start+ms,cycleStartedAt:start,seed});
 const initial=at(0).level;
 assert.ok(initial>=1&&initial<=10);
 assert.equal(at(day-1).level,initial);
 assert.equal(at(day).level,1+initial%10);
 assert.equal(at(day*10).level,initial);
 const ranks=new Set(Array.from({length:20},(_,i)=>at(0,"campaign-"+i).level));
 assert.ok(ranks.size>1);
});

test("locked territory bonuses stay frozen; a released level ten valley wraps after a day",()=>{
 const lake=site("lake",3), start=4_000_000, day=TERRITORY_LEVEL_PERIOD_MS;
 const owned={...holding(lake,1,start),level:10};
 const vacant={...holding(lake,null),acquiredAt:undefined,level:10,vacatedAt:start+day*20};
 const options={seed:"campaign-A",cycleStartedAt:start,now:start+day*30};
 const held=restoreTerritoryHoldings({[lake.key]:owned});
 const released=restoreTerritoryHoldings({[lake.key]:vacant});
 assert.deepEqual(released[lake.key],{x:lake.x,y:lake.y,region:lake.region,owner:null,level:10,vacatedAt:vacant.vacatedAt});
 assert.equal(territoryTile(lake.x,lake.y,undefined,{...options,holding:held[lake.key]}).level,10);
 assert.equal(territoryBonuses(held,1).food,.10);
 assert.equal(territoryBonuses(released,1).food,0);
 assert.equal(territoryTile(lake.x,lake.y,undefined,{...options,holding:released[lake.key],now:vacant.vacatedAt+day-1}).level,10);
 assert.equal(territoryTile(lake.x,lake.y,undefined,{...options,holding:released[lake.key],now:vacant.vacatedAt+day}).level,1);
});

test("old occupied resources keep their original biome, ranks and income after the terrain redesign",()=>{
 let spot;
 for(let y=0;y<160&&!spot;y++)for(let x=0;x<160&&!spot;x++){
   const old=legacyResourceTile(x,y), current=resourceTile(x,y);
   if(old?.resource==="wood"&&current?.type==="plains")spot=old;
 }
 assert.ok(spot);
 const key=territoryKey(1,spot.x,spot.y), raw={[key]:{region:1,x:spot.x,y:spot.y,owner:17,acquiredAt:1000,level:8}};
 const holding=restoreTerritoryHoldings(raw,{legacy:true});
 const roundTrip=restoreTerritoryHoldings(JSON.parse(JSON.stringify(holding)));
 assert.equal(roundTrip[key].terrain,"forest");
 const tile=territoryTile(spot.x,spot.y,undefined,{holding:roundTrip[key]});
 assert.equal(tile.type,"forest");
 assert.equal(tile.level,8);
 assert.equal(territoryBonuses(roundTrip,17).wood,.08);
});
