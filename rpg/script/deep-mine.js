import {DEEP_GATE_OPEN_MS} from "./deep-mine-scenery.js";
import {floorFungi} from "./deep-mine-fungi.js";
import {arenaFor,carveArena} from "./deep-mine-arenas.js";
import {deepMineLayout,outlineDeepMine,shapeDeepArena} from "./deep-mine-layout.js";
import {barrelReward,chestLoot,deepContentPrompt,useDeepContent,sealHealingWell} from "./deep-mine-content.js";
import {collectDeepNotes,readDeepClueObject,ensureDeepClues,renderDeepClueHUD} from "./deep-mine-clues.js";
import {floorPlan,MONSTERS,chooseWeighted} from "./deep-mine-data.js";
import {PUZZLES,seededRandom,choosePuzzle,makePuzzle,openDeepPuzzle,showPuzzleSuccess,plateTotal} from "./deep-mine-puzzles.js";
import {initializeRocks} from "./rock-system.js";
import {createEnemies} from "./combat.js";
import {moveThroughPortal} from "./house.js";
import {canOccupy} from "./world.js";
import {payDungeonEntry,DUNGEON_ENTRY_STAMINA,dungeonEntryAllowed} from "./dungeon-tutorial.js";
import {deliverDungeonReward} from "./fisher-quest.js";
import {grantShards,shardView,SHARD_CAP} from "./stamina-shards.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
export const DEEP_MINE="deep-mine",MAX_DEEP_FLOOR=100;
export const deepFloorId=f=>DEEP_MINE+"-floor-"+f;
export const isDeepFloor=s=>Number.isInteger(s?.deepMineFloor);
export const canEnterDeepFloor=(f,member,test=false)=>!!floorPlan(f)&&(f<=50||member===true||test===true);
const k=(x,y)=>x+","+y;
const skins=["spirit","rat","slime","beetle","knight","beetle","knight","spirit","knight","mole","golem","spirit","golem","knight","abyssal","golem","spirit","knight","golem","abyssal"];
const normalSpecials=[["leaping_strike"],["charge"],[],["stone_skin"],["wide_slash"],["venom_spit"],["piercing_thrust"],["seeking_orb"],["hammer_swing"],["delayed_mine"],["iron_wall"],["ice_patch"],["shockwave"],["charge"],["chain_lightning"],["hammer_swing"],["cross_beam"],["reflect","piercing_thrust"],["cross_beam"],["life_drain","radial_burst"]];
const bossSpecials=[[],["delayed_mine","flank"],["rock_shield","rockfall"],["cripple","poison_pool"],["reflect","stone_skin"],["cross_beam","radial_burst"],["summon","evade"],["iron_wall","piercing_thrust"],["rockfall","charge"],["safe_center","safe_outer"],["pull","knockback"],["ice_patch","frost_burst"],["quake","stomp"],["delayed_mine","double_strike"],["cross_beam","chain_lightning"],["iron_wall","rock_shield"],["radial_burst","life_drain"],["cross_beam","static_field"],["fireball","ice_shard","chain_lightning"],["rock_shield","reflect","radial_burst","quake"]];
const bossSkins=["spirit","rat","golem","beetle","golem","abyssal","spirit","knight","mole","knight","golem","abyssal","golem","spirit","abyssal","golem","spirit","knight","abyssal","abyssal"];
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const deepWikiMonsterId=(id,f)=>"deep_wiki_"+id+"_"+f;
export function deepMonsterDefinition(w,f,id,boss=false){const plan=floorPlan(f),i=boss?f/5-1:MONSTERS.findIndex(m=>m.id===id),base=w.monsters[id],level=plan.level,stats=Math.max(1,Math.round(level*.82)),specials=boss?bossSpecials[i]:normalSpecials[i];
 // Preserve global monster settings; deep-mine variants are separate definitions.
 const monster={name:boss?plan.boss.name:MONSTERS[i].name,attack:stats,strength:stats,defense:Math.max(1,Math.round(stats*.8)),maxHealth:boss?plan.boss.hp:Math.max(3,Math.round(level*1.65)),maxHit:boss?plan.boss.maxHit:Math.max(1,Math.ceil(level/8)),cooldown:Math.max(1400,3400-f*16),respawn:600000,speed:boss?44:52,appearance:base?.appearance??(boss?bossSkins[i]:skins[i]),color:base?.color??(boss?"#7350a3":"#697d9d"),aggressive:true,aggroRange:boss?360:260,specials:boss?specials:f<11?[]:specials,lootTable:boss&&id==="bat_matriarch"?"deep_bat_matriarch":base?.lootTable??""};
 const fromWiki=w.monsters[deepWikiMonsterId(id,f)];
 if(fromWiki){
  // Only the registered exact floor/species variant can change this
  // encounter. Never modify the shared base monster or fixed rewards.
  const {lootTable,...fields}=fromWiki;
  return {...monster,...fields,lootTable:monster.lootTable,deepBonusLootTable:lootTable||""};
 }
 return monster;
}
function defFor(w,f,id,boss=false){
 const key="deep_"+id+"_"+f;w.monsters[key]=deepMonsterDefinition(w,f,id,boss);return key;
}
export function oreAllocation(weights,count){const total=weights.reduce((a,r)=>a+r.weight,0),rows=weights.map((r,i)=>({id:r.id,n:Math.floor(r.weight/total*count),rest:r.weight/total*count%1,i}));let remaining=count-rows.reduce((a,r)=>a+r.n,0);for(const r of [...rows].sort((a,b)=>b.rest-a.rest||a.i-b.i))if(remaining>0){r.n++;remaining--;}return rows.flatMap(r=>Array(r.n).fill(r.id));}
export function buildDeepFloor(w,floor,seed,puzzleId,testing=false){
 const plan=floorPlan(floor);if(!plan)throw Error("Invalid floor");const random=seededRandom(seed),width=29+2*Math.floor(random()*3);let height=35+2*Math.floor(random()*4),gateY=9;const cx=12,spawn={x:cx,y:height-3},end={x:cx,y:2},boss=plan.boss,puzzle=makePuzzle(puzzleId??choosePuzzle(floor,random),floor,random);
 const grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||y===0||x===width-1||y===height-1?"#":":"));
 // The plan shapes the side walls but never touches puzzle or stair coordinates.
 const arena=arenaFor(floor),layout=deepMineLayout(floor,seed,width,height),course=layout.course,parkour=course?.chest??null;
 outlineDeepMine(grid,layout);
 const courseIslands=new Set((course?.platforms??[]).map(p=>k(p.x,p.y)));
 const courseReserve=new Set([...(course?.platforms??[]),...(course?.hazards??[]),...(course?[course.launch]:[]),...(layout.river?.cells??[])].flatMap(p=>[-1,0,1].flatMap(dx=>[-1,0,1].map(dy=>k(p.x+dx,p.y+dy)))));
 const reserved=(x,y)=>courseReserve.has(k(x,y));
 const occupied=new Set([k(spawn.x,spawn.y),k(end.x,end.y),k(cx,gateY+1)]),cells=[],voidHoles=new Set(),solidContent=new Set(),rockTiles=new Set(Object.values(w.rockTypes).map(r=>r.tile));
 for(let y=gateY+3;y<height-4;y++)for(let x=2;x<width-2;x++)if(grid[y][x]===":"&&Math.abs(x-cx)>2&&!reserved(x,y)&&!(x===9&&y<=12)&&!(puzzle?.id==="pressure"&&y<=18))cells.push({x,y});
 const candidates=shuffle(cells,random);function take(){const p=candidates.pop();if(!p)throw Error("No placement cells");occupied.add(k(p.x,p.y));return p;}
 const directions=[[1,0],[-1,0],[0,1],[0,-1]];
 // Validate each solid placement against the entire explorable portion of this floor.
 function connected(){const seen=new Set([k(spawn.x,spawn.y)]),q=[spawn];for(let i=0;i<q.length;i++)for(const [dx,dy] of directions){const x=q[i].x+dx,y=q[i].y+dy,a=k(x,y);if(!seen.has(a)&&grid[y]?.[x]===":"&&!voidHoles.has(a)&&!solidContent.has(a)){seen.add(a);q.push({x,y});}}
 for(let y=gateY+1;y<height-1;y++)for(let x=1;x<width-1;x++){const t=grid[y][x],a=k(x,y);if(t===":"&&!voidHoles.has(a)&&!solidContent.has(a)&&!courseIslands.has(a)&&!seen.has(a))return false;if((rockTiles.has(t)||solidContent.has(a))&&!directions.some(([dx,dy])=>seen.has(k(x+dx,y+dy))))return false;}return true;}
 function takeBlock(tile,hole=false){const rejected=[];while(candidates.length){const p=candidates.pop(),a=k(p.x,p.y);if(hole)voidHoles.add(a);else grid[p.y][p.x]=tile;if(connected()){occupied.add(a);candidates.unshift(...rejected);return p;}if(hole)voidHoles.delete(a);else grid[p.y][p.x]=":";rejected.push(p);}candidates.unshift(...rejected);return null;}
 for(let x=1;x<width-1;x++)grid[gateY][x]="#";carveArena(grid,arena,cx,gateY);
 if(course)for(const p of course.hazards){
  if(course.hazard==="water")grid[p.y][p.x]="W";
  else voidHoles.add(k(p.x,p.y));
 }
 if(layout.river){
  for(const p of layout.river.cells)grid[p.y][p.x]="W";
  if(!connected()){
   for(const p of layout.river.cells)grid[p.y][p.x]=":";
   layout.river=null;
  }
 }
 if(!connected())throw Error("Floor layout blocked the main route");
 // A three-tile enclosed staircase, entered from its south end only.
 for(let y=2;y<=4;y++){grid[y][cx-2]="#";grid[y][cx+2]="#";}
 // Isolated rock pillars cannot split the main route. Vary the terrain on every seed.
 for(let i=0;i<12+Math.floor(floor/8);i++)if(!takeBlock("#"))break;
 // Irregular rock clusters make each exploration chamber less rectangular.
 const edge=2+Math.floor(random()*3);for(let y=19;y<height-5;y+=3)for(const x of [edge,width-1-edge]){const j=candidates.findIndex(p=>p.x===x&&p.y===y);if(j<0)continue;const p=candidates.splice(j,1)[0];grid[y][x]="#";if(!connected()){grid[y][x]=":";candidates.push(p);}}
 const ores=shuffle(oreAllocation(plan.ores,44+Math.floor(floor/10)),random);
 for(const id of ores){const type=w.rockTypes[id];if(!type)throw Error("Missing rock type "+id);if(!takeBlock(type.tile))throw Error("Unable to place reachable mining node "+id);}
 const objects=[],enemySpawns=[],clues=[],supplies=[];
 function takeSolid(){const p=takeBlock("#");if(!p)throw Error("No reachable supply placement");grid[p.y][p.x]=":";solidContent.add(k(p.x,p.y));return p;}
 function object(type,p,extra={}){const o={id:deepFloorId(floor)+"-"+type+"-"+objects.length,type,...p,...extra};objects.push(o);return o;}
 const floorKey=object("deep-floor-key",take(),{deepFloorKey:true});
 for(let i=0;i<plan.normalCount;i++){const p=take(),id=chooseWeighted(plan.monsters,random);enemySpawns.push({id:"deep-enemy-"+i,monster:defFor(w,floor,id),modelId:id,...p});}
 if(puzzle?.id==="gears"||puzzle?.id==="pressure")for(const [i,value] of puzzle.items.entries()){const p=puzzle.id==="pressure"?{x:6+i*4,y:16}:take();object("mine-decor",p,{style:2,deepSupply:value,deepSupplyId:i,deepLabel:puzzle.id==="gears"?"Gear barrel":"Weighted barrel",deepPush:puzzle.id==="pressure",deepStart:{...p}});}
 let deepClueSources=null,deepClueRock=null,deepClueEnemy=null;
 if(["switches","elemental"].includes(puzzle.id)){
  const order=shuffle([0,1,2,3,4],random);deepClueSources=Object.fromEntries(["rock","enemy","barrel","floor","wall"].map((source,i)=>[source,order[i]]));
  // Prefer a normal stone node, otherwise add one low-tier clue rock.
  const stone=w.rockTypes.stone.tile,stones=[];for(let y=gateY+1;y<height-1;y++)for(let x=1;x<width-1;x++)if(grid[y][x]===stone)stones.push({x,y});
  // Reserve a reachable stone beside the central corridor. Preserve the ore
  // counts by moving one of the ordinary stone nodes if available.
  const rock={x:9,y:11+Math.floor(random()*2)};
  if(stones.length){const prior=shuffle(stones,random)[0];grid[prior.y][prior.x]=":";}
  grid[rock.y][rock.x]=stone;deepClueRock=k(rock.x,rock.y);
  if(!connected())throw Error("Clue rock must be reachable");
  // A boss cannot carry the clue that unlocks its own room.
  if(!enemySpawns.length){const p=take(),id=chooseWeighted(plan.monsters,random);enemySpawns.push({id:"deep-clue-guard",monster:defFor(w,floor,id),modelId:id,...p});}
  deepClueEnemy=shuffle(enemySpawns,random)[0].id;
  const barrelSlots=shuffle([16,20,24,27].flatMap(y=>[10,14].map(x=>({x,y}))),random).slice(0,4),hidden=Math.floor(random()*barrelSlots.length);
  barrelSlots.forEach((p,i)=>object("mine-decor",p,{style:2,deepClueKind:"barrel",...(i===hidden?{deepClue:deepClueSources.barrel}:{})}));
  object("deep-clue-note",{x:cx,y:[15,19,23,27][Math.floor(random()*4)]},{deepClue:deepClueSources.floor,deepClueKind:"floor"});
  const wallX=shuffle([3,4,5,6,7,8,16,17,18,19,20,21],random)[0];object("deep-clue-wall",{x:wallX,y:gateY+.55},{deepClue:deepClueSources.wall,deepClueKind:"wall"});
 }
 if(course){
  for(const p of course.hazards)if(course.hazard!=="water")object("deep-"+course.hazard,p);
  object("deep-treasure",parkour,{loot:chestLoot(floor,random),deepContent:true,parkour:true});
 }
 // Contents are seeded and placed in unused cells, not in pressure puzzles or clue slots.
 for(let i=0;i<4+Math.floor(random()*3);i++)object("deep-supply-barrel",takeSolid(),{reward:barrelReward(floor,random),deepContent:true,fallen:i%5===3});
 for(let i=0;i<2+Math.floor(random()*3);i++){const hardness=2+Math.floor(floor/20);object("deep-wood",takeSolid(),{hardness,remaining:hardness,quantity:1+Math.floor(floor/25),xp:8+floor,deepContent:true});}
 // Real water tiles use the existing animated water renderer and collision rules.
 const lakeCount=1+Math.floor(random()*2);
 for(let i=0;i<lakeCount;i++){
  let placed=false;
  for(const c of [...candidates]){
   const offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]],cells=offsets.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy})),shore={x:c.x,y:c.y+2};
   const free=p=>grid[p.y]?.[p.x]===":"&&candidates.some(q=>q.x===p.x&&q.y===p.y)&&!objects.some(q=>q.x===p.x&&q.y===p.y);
   if(!cells.every(free)||!free(shore))continue;
   for(const p of cells)grid[p.y][p.x]="W";
   if(!connected()){for(const p of cells)grid[p.y][p.x]=":";continue;}
   const keys=new Set([...cells,shore].map(p=>k(p.x,p.y)));
   for(let j=candidates.length-1;j>=0;j--)if(keys.has(k(candidates[j].x,candidates[j].y)))candidates.splice(j,1);
   for(const a of keys)occupied.add(a);
   object("deep-fishing",shore,{remaining:2+Math.floor(random()*4),deepContent:true,lake:true,lakeCenter:{x:c.x,y:c.y}});
   placed=true;break;
  }
  // Never create invisible fishing spots on dry ground. Skip if a real lake cannot fit.
 }
 object("deep-treasure",take(),{loot:chestLoot(floor,random),deepContent:true});
 if(boss)object("deep-healing-well",{x:cx+2,y:gateY+2},{deepContent:true,used:false,sealed:false});
 for(const fungus of floorFungi(floor,random)){const index=candidates.findIndex(p=>!objects.some(o=>o.x===p.x&&o.y===p.y)&&!objects.some(o=>o.type==="deep-fishing"&&Math.hypot(o.x-p.x,o.y-p.y)<2.5)&&!directions.some(([dx,dy])=>grid[p.y+dy]?.[p.x+dx]==="W"));if(index>=0)object("deep-mushroom",candidates.splice(index,1)[0],{fungus,deepContent:true});}
 if(puzzle?.id==="pressure")for(let i=0;i<4;i++)object("deep-plate",{x:5+i*4,y:gateY+3},{deepPlate:i,deepLabel:"Pressure plate "+(i+1)});
 // Void pockets are optional hazards away from the critical central route.
 if(floor>=51)for(let i=0;i<Math.min(12,2+Math.floor((floor-51)/5));i++){const p=takeBlock(":",true);if(p)object("deep-void",p);}
 for(const [x,y] of [[9,2],[15,2],[10,6],[14,6],[10,13],[14,19],[10,25],[14,28]])if(grid[y]?.[x]===":"&&!(puzzle.id==="pressure"&&y>=11&&y<=18)&&!voidHoles.has(k(x,y))&&!objects.some(o=>o.x===x&&o.y===y))object("mine-lantern",{x,y});
 if(floor>=51&&floor%5===1)object("sign",{x:cx-2,y:28},{text:floor<75?"A scratched warning: Something waits beneath the hundredth seal. Floor 101. Do not answer the voice.":"The writing changes as you read: Darkness remembers every step. Floor 101 is waiting."});
 if(floor===100)object("sign",{x:cx-2,y:3},{text:"The hundredth seal is not the end. Below lies Darkness. The passage to floor 101 is sealed... for now."});
 const arenaOffset=boss?20:0;
 if(boss){
  // Stair annex stays at y=1..6; a separate 21x21 combat chamber sits below it.
  const shift=p=>{if(p&&p.y>=9)p.y+=arenaOffset;};
  for(const o of objects){shift(o);shift(o.deepStart);shift(o.lakeCenter);}for(const e of enemySpawns)shift(e);shift(spawn);shift(parkour);
  if(course){shift(course.launch);course.platforms.forEach(shift);course.hazards.forEach(shift);}
  if(layout.river){shift(layout.river.fall);layout.river.cells.forEach(shift);}
  const shifted=[...voidHoles].map(key=>{const [x,y]=key.split(",").map(Number);return k(x,y>=9?y+arenaOffset:y);});voidHoles.clear();shifted.forEach(key=>voidHoles.add(key));
  if(deepClueRock){const [x,y]=deepClueRock.split(",").map(Number);deepClueRock=k(x,y+arenaOffset);}
  grid.splice(9,0,...Array.from({length:arenaOffset},()=>Array(width).fill("#")));height+=arenaOffset;gateY+=arenaOffset;
  for(let y=1;y<gateY;y++)for(let x=1;x<width-1;x++)grid[y][x]="#";
  for(let y=1;y<=6;y++)for(let x=cx-4;x<=cx+4;x++)grid[y][x]=":";
  for(let y=2;y<=4;y++){grid[y][cx-2]="#";grid[y][cx+2]="#";}
  for(let y=8;y<gateY;y++)for(let x=cx-10;x<=cx+10;x++)grid[y][x]=":";
  Object.assign(arena,{x0:cx-10,x1:cx+11,y0:8,y1:gateY,centerX:cx,centerY:18,exitGateY:7});
  shapeDeepArena(grid,arena);
 }
 const portals=[{...end,target:"outside",label:"Exit stairs · walk down to choose",deepDecision:true,deepStairs:true}];
 portals.push({x:cx,y:gateY+1,target:deepFloorId(floor),label:"",deepGate:true});
 const scene={id:deepFloorId(floor),name:"The Deep Mine · Floor "+floor,dungeon:true,deepMineFloor:floor,deepSeed:seed,deepPlan:plan,deepArena:arena,deepArenaOffset:arenaOffset,deepLayout:layout,deepParkour:parkour,deepPuzzle:puzzle,deepGateY:gateY,deepStair:{x:cx,landingY:2,topY:5,depth:2.1,width:3},deepGateOpen:false,deepKeyFound:false,deepCleared:false,deepStairsReached:false,deepDecisionShown:false,deepTesting:testing,deepClues:clues,deepClueSources,deepClueRock,deepClueEnemy,deepSupplies:supplies,deepVoid:voidHoles,paidRequired:floor>50&&!testing,elevation:0,width,height,tileSize:w.tileSize,tiles:grid.map(row=>row.join("")),items:w.items,monsters:w.monsters,spawn,portals,objects,enemySpawns,regions:[{id:"mines",name:"The Deep Mine",startX:0,endX:width,startY:0,endY:height}],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},buildings:[],furniture:[],assetRevision:0};
 initializeRocks(scene,w.rockTypes);
 // Props and natural rock radii can close a grid-valid route. Check with the
 // actual player hitbox; if needed choose the closest reachable empty tile.
 const reachable=keyFloorReach(scene);
 if(!reachable.has(k(floorKey.x,floorKey.y))){
  const spare=[...reachable.values()].filter(p=>p.y>gateY+2&&Math.abs(p.x-cx)>2&&!objects.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<.9))
   .sort((a,b)=>Math.hypot(a.x-floorKey.x,a.y-floorKey.y)-Math.hypot(b.x-floorKey.x,b.y-floorKey.y))[0];
  Object.assign(floorKey,spare??{x:cx,y:scene.spawn.y-1});
 }
 scene.enemies=createEnemies(scene,w.monsters);return scene;
}
function keyFloorReach(scene){
 const t=scene.tileSize,r=11,seen=new Map(),queue=[scene.spawn];
 seen.set(k(scene.spawn.x,scene.spawn.y),scene.spawn);
 const clear=(x,y)=>canOccupy(scene,(x+.5)*t,(y+.5)*t,r);
 for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const p=queue[i],x=p.x+dx,y=p.y+dy,id=k(x,y);
  if(seen.has(id)||y<=scene.deepGateY||scene.tiles[y]?.[x]!==":"||scene.deepVoid.has(id)||!clear(x,y)||!clear(p.x+dx*.5,p.y+dy*.5))continue;
  const next={x,y};seen.set(id,next);queue.push(next);
 }
 return seen;
}
export function installDeepMine(w){const origin=w.farmOrigin,at=origin?{x:origin.x+5,y:origin.y+8}:{x:w.spawn.x+2,y:w.spawn.y};w.deepMineReturn={x:at.x,y:at.y+1};w.portals.push({...at,target:DEEP_MINE,label:"Enter the Deep Mine"});w.objects.push({id:"deep-mine-sign",type:"sign",x:at.x-1,y:at.y,text:"The Deep Mine · 100 floors. Floors 1–50 free; 51–100 members. Leave after a clear to secure loot."});}
export function startDeepMine(g,{floor=1,puzzleId,seed=Math.floor(Math.random()*4294967296),testing=false}={}){
 const test=testing&&g.adminTest?.allowed&&g.saves?.testMode===true;if(testing&&!test)return false;
 if(!canEnterDeepFloor(floor,g.player.paidMembership,test)||(!test&&floor!==1)||!test&&g.combat.hostile())return false;
 if(!test&&g.player.stats.stamina<DUNGEON_ENTRY_STAMINA){g.notify("You need 10 stamina to enter floor 1.");return false;}
 if(!test&&!dungeonEntryAllowed(g,true))return false;
 if(g.deepRun)removeDeepRun(g);
 g.deepRun={seed:seed>>>0,floor:0,startFloor:floor,puzzles:[],shards:0,testing:test,forcedPuzzle:test?puzzleId:null};g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);const entered=enterFloor(g,floor);if(!entered)resetDeepMine(g);return entered;
}
function removeDeepScene(g,id){if(!id)return;delete g.world.interiors[id];delete g.world.returnPoints[id];}
export function removeDeepRun(g){if(!g.deepRun)return;for(const id of Object.keys(g.world.interiors))if(id.startsWith(DEEP_MINE+"-floor-"))removeDeepScene(g,id);for(const id of Object.keys(g.world.monsters))if(!id.startsWith("deep_wiki_")&&/^deep_.*_\d+$/.test(id))delete g.world.monsters[id];g.deepRun=null;}
export function resetDeepMine(g){if(g.player){delete g.player.bossCinematic;delete g.player.deepGateSequence;}g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);removeDeepRun(g);}
export function enterFloor(g,floor){
 const run=g.deepRun;if(!run){g.notify("No active Deep Mine expedition.");return false;}
 if(!canEnterDeepFloor(floor,g.player.paidMembership,run.testing)){g.notify("This floor is unavailable. Floors 51–100 require membership.");return false;}
 if(run.floor?floor!==run.floor+1||!deepExitReady(g):floor!==run.startFloor){g.notify("Finish the floor and stand on the exit stair landing before descending.");return false;}
 if(!run.testing&&g.player.stats.stamina<DUNGEON_ENTRY_STAMINA){g.notify("Not enough stamina. Each floor costs 10 stamina; you can still leave with your loot.");return false;}
 const old=g.scene?.deepMineFloor?g.scene.id:null,seed=(run.seed+Math.imul(floor,2654435761))>>>0,r=seededRandom(seed),puzzle=run.forcedPuzzle??choosePuzzle(floor,r);
 // Prepare the next floor before charging stamina or discarding the current one.
 let scene;try{scene=buildDeepFloor(g.world,floor,seed,puzzle,run.testing);}catch(error){console.error("Deep Mine generation failed",floor,error);g.notify("Could not generate floor "+floor+". Your stamina and loot are safe. Retry or leave.");return false;}
 const previous=g.scene,previousStamina=g.player.stats.stamina,previousClock={...g.clock},previousPose={mapId:g.player.mapId,x:g.player.x,y:g.player.y,facing:g.player.facing};
 if(run.testing)scene.paidRequired=false;
 g.world.interiors[scene.id]=scene;g.world.returnPoints[scene.id]=g.world.deepMineReturn;
 try{
  if(!run.testing&&!payDungeonEntry(g,{deep:true,first:!run.floor})){removeDeepScene(g,scene.id);return false;}
  const dest=moveThroughPortal(g.world,g.player,{target:scene.id,arrival:scene.spawn});
  if(dest!==scene||g.player.mapId!==scene.id)throw Error("Floor portal did not transfer player");
 }catch(error){Object.assign(g.player,previousPose);g.player.stats.stamina=previousStamina;Object.assign(g.clock,previousClock);removeDeepScene(g,scene.id);g.vitals.render(g.player.stats);console.error("Deep Mine transition failed",floor,error);g.notify("Could not enter floor "+floor+". Your stamina and loot are safe. Retry or leave.");return false;}
 if(scene.deepPuzzle)run.puzzles.push(scene.deepPuzzle.id);run.floor=floor;run.safe={...scene.spawn};run.nextWhisper=0;
 g.combat.stop();g.workQueue.cancel("");g.clearKeys();
 g.player.jumpActive=false;g.player.jumpHeight=0;g.player.jumpVelocity=0;g.player.climb=null;g.player.moving=false;
 if(old&&old!==scene.id)removeDeepScene(g,old);g.player.specialStatus={};renderDeepClueHUD(g);g.location.textContent=scene.name;g.audio.playEffect("interact");g.notify("Floor "+floor+" · "+(scene.deepPlan.boss?"Find the floor key, solve the door puzzle and defeat "+scene.deepPlan.boss.name:scene.enemies.length+" enemies · Find the floor key and solve the exit puzzle")+". Loot remains unsecured.");if(floor===51)g.notify("Something ancient stirs far below. A warning names floor 101.");return true;
}
export function deepFloorCleared(s){if(!isDeepFloor(s)||!s.deepGateOpen)return false;if(!s.deepPlan.boss)return true;const boss=s.enemies.find(e=>e.id==="deep-boss-"+s.deepMineFloor&&e.boss);if(boss&&boss.hp<=0){sealHealingWell(s);return true;}return false;}
function deepExitMessage(s){return !s.deepGateOpen?"Unlock the exit chamber first.":s.deepPlan.boss?"Defeat the boss before descending the stairs.":"Walk down to the bottom of the exit staircase.";}
export const GATE_RETREAT_MS=850;
const gateAngle=(x,y,s)=>Math.atan2(12.5-x/s.tileSize,y/s.tileSize-(s.deepGateY+.99));
export function gateRetreatTarget(s,p,occupy=canOccupy){
 const t=s.tileSize,dx=p.x/t-12.5,dz=p.y/t-(s.deepGateY+.99),length=Math.hypot(dx,Math.max(.35,dz)),vx=dx/length,vz=Math.max(.35,dz)/length;
 // The generated central corridor is reserved; stop short of any obstruction.
 const distance=Math.max(.65,Math.min(1.7,3.15-Math.hypot(dx,dz)))*t;let x=p.x,y=p.y;
 for(let step=2;step<=distance;step+=2){const a=p.x+vx*step,b=p.y+vz*step;if(s.deepVoid?.has(Math.floor(a/t)+","+Math.floor(b/t))||!occupy(s,a,b,p.radius,{fromX:x,fromY:y}))break;x=a;y=b;}
 return {x,y};
}
export function unlockGate(g,s){
 if(s!==g.scene||s.deepGateOpen||!s.deepKeyFound||!s.deepPuzzle.solved||Number.isFinite(s.deepGateOpeningAt)||g.player.deepGateSequence)return;
 const p=g.player,now=performance.now(),target=gateRetreatTarget(s,p);
 p.deepGateSequence={sceneId:s.id,phase:"retreat",start:now,elapsed:0,x:p.x,y:p.y,targetX:target.x,targetY:target.y,yaw:g.renderer.yaw??0,pitch:g.renderer.pitch??0,stepAt:0};
 g.clearKeys();g.combat.stop();g.workQueue.cancel("");p.recoveryRoute=null;p.moving=false;p.sprinting=false;
}
export function tickDeepGateSequence(g,now,dt){
 const p=g.player,s=g.scene,q=p?.deepGateSequence;
 if(!q)return false;
 if(!g.active||g.dying||s.id!==q.sceneId){delete p.deepGateSequence;p.moving=false;return false;}
 // Drive the sequence using simulation time, independent of modal/paused input.
 q.elapsed+=Math.max(0,Math.min(.05,dt))*1000;
 if(q.phase==="retreat"){
  const t=Math.min(1,q.elapsed/GATE_RETREAT_MS),ease=t*t*(3-2*t),x=q.x+(q.targetX-q.x)*ease,y=q.y+(q.targetY-q.y)*ease,oldX=p.x,oldY=p.y;
  if(canOccupy(s,x,y,p.radius,{fromX:oldX,fromY:oldY})&&!s.deepVoid?.has(Math.floor(x/s.tileSize)+","+Math.floor(y/s.tileSize))){p.x=x;p.y=y;}
  else{q.targetX=p.x;q.targetY=p.y;q.x=p.x;q.y=p.y;}
  p.motionX=p.x;p.motionY=p.y;p.moving=Math.hypot(p.x-oldX,p.y-oldY)>.001;p.walkTime=(p.walkTime??0)+(p.moving?dt:0);p.facing="up";
  const yaw=gateAngle(p.x,p.y,s),delta=Math.atan2(Math.sin(yaw-q.yaw),Math.cos(yaw-q.yaw));g.renderer.yaw=q.yaw+delta*ease;g.renderer.pitch=q.pitch*(1-ease);
  if(p.moving&&q.elapsed>=q.stepAt){g.audio.playEffect("step");q.stepAt=q.elapsed+300;}
  if(t>=1){p.moving=false;q.phase="opening";q.elapsed=0;s.deepGateOpeningAt=now;g.audio.playEffect("deep-gate-open");}
 }else{
  p.moving=false;g.renderer.yaw=gateAngle(p.x,p.y,s);g.renderer.pitch=0;
  // The original animated gate and collision release share this clock.
  finishGateOpening(g,s,now);
  if(s.deepGateOpen){delete p.deepGateSequence;g.clearKeys();return false;}
 }
 return true;
}
export function finishGateOpening(g,s,now){if(s!==g.scene||s.deepGateOpen||!Number.isFinite(s.deepGateOpeningAt)||now-s.deepGateOpeningAt<DEEP_GATE_OPEN_MS)return;const x=12,y=s.deepGateY;s.tiles=[...s.tiles];s.tiles[y]=s.tiles[y].slice(0,x-1)+":::"+s.tiles[y].slice(x+2);s.deepGateOpen=true;s.portals=s.portals.filter(p=>!p.deepGate);g.notify(s.deepPlan.boss?"The seal opens. "+s.deepPlan.boss.name+" awaits.":"Exit chamber unlocked. Walk down the exit stairs to descend or leave.");}
function puzzleDoor(g,s){if(s.deepGateOpen||Number.isFinite(s.deepGateOpeningAt)||g.player.deepGateSequence)return;if(!s.deepKeyFound){g.notify("The exit is locked. Find the brass key hidden on this floor, then solve the seal puzzle.");return;}const puzzle=s.deepPuzzle;if(puzzle.id==="pressure"){openPressureDoor(g,s);return;}openDeepPuzzle(g,puzzle,()=>unlockGate(g,s),{reset:()=>{const p=makePuzzle(puzzle.id,s.deepMineFloor,seededRandom(s.deepSeed)); // keep authored items and clue order stable on reset
 for(const field of ["items","target","plates","order","caps"])if(puzzle[field]!==undefined)p[field]=structuredClone(puzzle[field]);return p;},inventory:()=>s.deepSupplies.map(x=>x.value),clues:()=>s.deepClues.sort((a,b)=>a.index-b.index).map(c=>(c.index+1)+": "+c.label)});}
export function pressureValues(s){return [0,1,2,3].map(i=>{const plate=s.objects.find(o=>o.deepPlate===i);return s.objects.find(o=>o.deepPush&&o.x===plate.x&&o.y===plate.y)?.deepSupply??null;});}
export function pushPressureBarrel(s,o,dx,dy){const x=o.x+dx,y=o.y+dy;if(Math.abs(dx)+Math.abs(dy)!==1||x<3||x>21||y<11+(s.deepArenaOffset??0)||y>18+(s.deepArenaOffset??0)||s.tiles[y]?.[x]!==":"||s.deepVoid.has(k(x,y))||s.objects.some(p=>p!==o&&!p.collected&&p.deepPlate===undefined&&p.x===x&&p.y===y))return false;o.x=x;o.y=y;s.assetRevision++;return true;}
function openPressureDoor(g,s){const values=pressureValues(s),puzzle=s.deepPuzzle;const total=plateTotal(values,puzzle.plates);if(values.every(v=>v!==null)&&Math.abs(total-puzzle.target)<1e-9){puzzle.solved=true;const d=document.createElement("dialog");d.className="deep-puzzle-dialog";document.body.append(d);d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus();},{once:true});showPuzzleSuccess(g,d,()=>unlockGate(g,s));return;}
 const ui=makeDialog(g,"Pressure plate seal","Current total: "+total.toFixed(2)+" · Required: "+puzzle.target.toFixed(2)+". Start at 12. Investigate barrels and plates with RT / interact. Push a barrel by standing beside it and interacting again from the desired direction.");if(!ui)return;
 const summary=document.createElement("p");summary.textContent=values.map((v,i)=>"Plate "+(i+1)+": "+(v===null?"empty":v)+(puzzle.revealed.includes(i)?" ("+puzzle.plates[i]+")":" (?)")).join(" · ");ui.body.append(summary);
 addButton(ui.body,"Reset barrel positions",()=>{for(const o of s.objects.filter(o=>o.deepPush)){Object.assign(o,o.deepStart);o.deepInspected=false;}s.assetRevision++;ui.d.close();g.notify("Barrels reset.");});addButton(ui.body,"Return to floor",()=>ui.d.close());ui.d.showModal();}
// One shared stock per connected lake, regardless of which bank is used.
export function facingDeepLake(s,p,yaw=null){
 if(!isDeepFloor(s))return null;
 const t=s.tileSize,x=p.x/t,y=p.y/t,cardinal={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[p.facing]??[0,-1];
 const [dx,dy]=Number.isFinite(yaw)?[Math.sin(yaw),-Math.cos(yaw)]:cardinal;
 if(s.tiles[Math.floor(y)]?.[Math.floor(x)]==="W")return null;
 let wet=null;
 for(let d=.12;d<=1.65;d+=.08){const i=Math.floor(x+dx*d),j=Math.floor(y+dy*d),tile=s.tiles[j]?.[i];if(tile==null||tile==="#")break;if(tile==="W"){wet=[i,j];break;}}
 if(!wet)return null;
 const queue=[wet],seen=new Set([k(...wet)]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const j=x+a,l=y+b,key=k(j,l);if(!seen.has(key)&&s.tiles[l]?.[j]==="W"){seen.add(key);queue.push([j,l]);}}}
 return s.objects.find(o=>!o.collected&&o.type==="deep-fishing"&&o.lake&&seen.has(k(o.lakeCenter?.x,o.lakeCenter?.y)))??null;
}
export function nearbyDeepObject(g){const s=g.scene;if(!isDeepFloor(s))return null;const t=s.tileSize,p=g.player;
 const object=s.objects.filter(o=>!o.collected&&o.type!=="deep-fishing"&&!(o.deepClueKind==="barrel"&&o.deepSearched)&&(o.deepFloorKey||o.deepContent||o.deepSupply!==undefined||o.deepClueKind!==undefined||o.deepClue!==undefined||o.deepPlate!==undefined)).map(o=>({o,d:Math.hypot(p.x-(o.x+.5)*t,p.y-(o.y+.5)*t)})).filter(a=>a.d<t*.85).sort((a,b)=>a.d-b.d)[0]?.o;
 const yaw=g.renderer?.firstPersonActive?g.renderer.yaw:null,lake=facingDeepLake(s,p,yaw);if(!lake||!object)return object??lake;const [dx,dy]=Number.isFinite(yaw)?[Math.sin(yaw),-Math.cos(yaw)]:({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[p.facing]??[0,-1]);const ox=(object.x+.5)*t-p.x,oy=(object.y+.5)*t-p.y;return ox*dx+oy*dy>=Math.hypot(ox,oy)*.6?object:lake;
}
export function deepObjectPrompt(o){if(o?.deepFloorKey)return "Pick up floor key";if(o?.deepContent)return deepContentPrompt(null,o);if(o?.deepClueKind==="barrel")return o.deepSearched?"Search barrel again":"Search barrel";if(o?.deepClueKind==="wall")return "Inspect wall engraving";if(o?.type==="deep-clue-note")return "Pick up scrap of parchment";if(o?.deepPush)return "Inspect / push barrel";if(o?.deepSupply!==undefined)return "Search barrel";if(o?.deepPlate!==undefined)return "Inspect pressure plate";return "";}
export function interactDeepObject(g){const s=g.scene,o=nearbyDeepObject(g);if(!o)return false;const t=s.tileSize,p=g.player;
 if(o.deepFloorKey){s.deepKeyFound=true;o.collected=true;s.assetRevision++;g.audio?.playEffect("pickup");g.notify("Floor "+s.deepMineFloor+" key found. Solve the door puzzle to open the exit.");return true;}
 if(o.deepContent)return useDeepContent(g,o);if(readDeepClueObject(g,o))return true;
 if(o.deepPush){if(!o.deepInspected){o.deepInspected=true;g.notify("Barrel weight: "+o.deepSupply+". Interact again from a side to push.");return true;}const dx=o.x+.5-p.x/t,dy=o.y+.5-p.y/t,step=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];if(pushPressureBarrel(s,o,...step)){g.audio.playEffect("interact");g.notify("Pushed barrel "+o.deepSupply+".");}else g.notify("That barrel cannot move in this direction.");return true;}
 if(o.deepSupply!==undefined){if(s.deepSupplies.some(x=>x.id===o.deepSupplyId)){g.notify("This barrel has already been searched.");return true;}s.deepSupplies.push({id:o.deepSupplyId,value:o.deepSupply});o.opened=true;s.assetRevision++;g.audio.playEffect("barrel-open");g.notify(o.deepLabel+": "+o.deepSupply+" · Collected for this puzzle.");}
 else if(o.deepClue!==undefined)return false;
 else{const i=o.deepPlate;if(!s.deepPuzzle.revealed.includes(i))s.deepPuzzle.revealed.push(i);g.notify("Plate "+(i+1)+" · operation "+s.deepPuzzle.plates[i]);}return true;}
export function interactDeepPortal(g,portal){if(portal.target===DEEP_MINE){if(g.scene.dungeon||g.combat.hostile())return true;openEntrance(g);return true;}if(!isDeepFloor(g.scene))return false;if(portal.deepGate){puzzleDoor(g,g.scene);return true;}if(portal.deepDecision){if(deepFloorCleared(g.scene)&&atDeepExit(g.scene,g.player)&&!g.player.testFlight&&!g.player.jumpActive&&!g.player.climb){g.scene.deepStairsReached=true;openFloorDecision(g);}else g.notify(deepExitMessage(g.scene));return true;}return false;}
function makeDialog(g,title,description){if(document.querySelector("dialog[open]"))return null;g.clearKeys();const d=document.createElement("dialog"),h=document.createElement("h2"),p=document.createElement("p"),body=document.createElement("div");d.style.cssText="max-width:min(94vw,600px);background:#17212e;color:#fff1d8;padding:20px";h.textContent=title;p.textContent=description;d.append(h,p,body);document.body.append(d);d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus();},{once:true});return {d,body};}
function addButton(parent,label,fn,disabled=false){const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.style.cssText="display:block;margin:8px 0;min-height:44px;width:100%";b.onclick=fn;parent.append(b);return b;}
function openEntrance(g){const ui=makeDialog(g,"The Deep Mine","100 floors. Entry costs three in-game hours, once per expedition. Enter between 6 AM and 10 PM. World time freezes inside. Every floor costs 10 stamina, including floor 1. Find each floor’s brass key and solve its puzzle, then walk down the exit stairs to choose whether to descend or leave with your loot. Barrel supplies, picked fungi, caught fish and harvested cavewood go to your inventory. Death or abandoning the run forfeits unsecured treasure, combat drops and mined ore. Floors 51–100 require paid membership.");if(!ui)return;addButton(ui.body,"Enter floor 1 · 10 stamina",()=>{ui.d.close();startDeepMine(g);});if(g.adminTest?.allowed&&g.saves?.testMode===true)addButton(ui.body,"Choose starting floor · admin test",()=>{ui.d.close();openDeepMineAdmin(g);});addButton(ui.body,"Cancel",()=>ui.d.close());ui.d.showModal();}
// The choice is accessible only from the lower stair landing after an actual descent.
export function atDeepExit(s,p){const q=s?.portals?.find(o=>o.deepStairs);if(!q||!p)return false;const t=s.tileSize;return Math.abs(Math.floor(p.x/t)-q.x)<=1&&Math.floor(p.y/t)===q.y;}
export function deepExitReady(g){return !!g.deepRun&&deepFloorCleared(g.scene)&&g.scene.deepStairsReached===true&&atDeepExit(g.scene,g.player)&&!g.player.testFlight&&!g.player.jumpActive&&!g.player.climb;}
export function walkDeepExit(g,oldX,oldY){
 const s=g.scene,p=g.player;if(!isDeepFloor(s)||!g.deepRun)return false;
 if(!atDeepExit(s,p)){s.deepStairsReached=false;s.deepDecisionShown=false;return false;}
 if(p.testFlight||p.jumpActive||p.climb)return false;
 if(!deepFloorCleared(s)){if(p.moving&&!atDeepExit(s,{x:oldX,y:oldY}))g.notify(deepExitMessage(s));return false;}
 // Do not depend on a single frame of movement crossing a tiny trigger.
 // A player already on the bottom landing can finish combat and then proceed.
 s.deepStairsReached=true;if(s.deepDecisionShown)return false;
 if(openFloorDecision(g)){g.audio.playEffect("interact");return true;}return false;
}
export function openFloorDecision(g){const s=g.scene,f=s.deepMineFloor;if(!deepExitReady(g))return false;
 const n=(g.dungeonLoot??[]).reduce((a,b)=>a+b.quantity,0),ui=makeDialog(g,"Floor "+f+" cleared",n+" unsecured items · "+(g.deepRun?.shards??0)+" unsecured stamina shards · Stamina: "+g.player.stats.stamina+"/"+g.player.stats.maxStamina+". Leaving secures all loot. Descending costs 10 stamina and risks unsecured loot. Inventory supplies are kept.");if(!ui)return false;
 const view=shardView(g),summary=document.createElement("section"),heading=document.createElement("strong"),progress=document.createElement("progress"),caption=document.createElement("small");
 summary.className="dungeon-shards";heading.textContent="Stamina shard progress on safe exit";progress.className="shard-progress-bar pending";progress.max=view.projected.upgrades>=SHARD_CAP?1:view.projectedNeed;progress.value=view.projected.upgrades>=SHARD_CAP?1:view.projected.progress;progress.setAttribute("aria-label","Projected permanent stamina progress");
 caption.textContent=g.deepRun?.testing?"Test mode: no permanent rewards.":view.projected.upgrades>=SHARD_CAP?"Maximum stamina shard upgrades reached.":view.projected.progress+" / "+view.projectedNeed+" toward next +1 SP · +"+view.projected.gained+" max SP if you leave safely.";
 summary.append(heading,progress,caption);ui.body.append(summary);
 if(f<100){const test=g.deepRun?.testing,member=canEnterDeepFloor(f+1,g.player.paidMembership,test),enough=test||g.player.stats.stamina>=DUNGEON_ENTRY_STAMINA;addButton(ui.body,!member?"Floor 51 · paid membership required":!enough?"Need 10 stamina to descend":"Descend to floor "+(f+1)+(test?" · test mode":" · 10 stamina"),()=>{if(!canEnterDeepFloor(f+1,g.player.paidMembership,test)||!test&&g.player.stats.stamina<DUNGEON_ENTRY_STAMINA)return;if(enterFloor(g,f+1))ui.d.close();},!member||!enough);}else{const p=document.createElement("p");p.textContent="Floor 101: Darkness. The final seal cannot yet be opened.";ui.body.append(p);}
 addButton(ui.body,"Leave and secure loot",()=>{if(leaveDeepMine(g,true))ui.d.close();});addButton(ui.body,"Keep exploring this floor",()=>ui.d.close());ui.d.showModal();s.deepDecisionShown=true;return true;}
export function leaveDeepMine(g,secure=false){if(!isDeepFloor(g.scene))return false;if(secure&&!deepExitReady(g))return false;const test=g.deepRun?.testing;if(secure&&!test){const bag=g.dungeonLoot??[];while(bag.length){const d=bag[0];if(!deliverDungeonReward(g,d.id,d.quantity)){g.notify("Cannot secure remaining loot. Please retry before leaving.");return false;}bag.shift();}if(g.deepRun?.shards){const n=g.deepRun.shards;g.deepRun.shards=0;grantShards(g,n);}}
 g.combat.clearEncounter();g.workQueue.cancel("");g.clearKeys();const dest=moveThroughPortal(g.world,g.player,{target:"outside",arrival:g.world.deepMineReturn});g.location.textContent=dest.name;resetDeepMine(g);renderDeepClueHUD(g);g.notify(secure?(test?"Test run finished. Test loot discarded.":"Expedition complete. Loot secured in your bank or reward chest."):"Expedition abandoned. Unsecured loot lost.");return true;}
const taunts=["You carry the weight of every floor above you.","I know the sound of your footsteps.","The light is not yours to keep.","One hundred seals. One remains.","Come closer. I am Darkness."];
export const BOSS_INTRO_MS=5400;
function setArenaGate(s,closed){const y=s.deepGateY;s.tiles=[...s.tiles];s.tiles[y]=s.tiles[y].slice(0,11)+(closed?"###":":::")+s.tiles[y].slice(14);}
export function tickDeepBoss(g,now){
 const s=g.scene,p=g.player;if(!isDeepFloor(s)||!s.deepPlan.boss||!s.deepGateOpen)return false;
 const t=s.tileSize,id="deep-boss-"+s.deepMineFloor;
 if(!s.deepBossStarted&&!p.testFlight&&!p.jumpActive&&!p.climb&&p.y/t<s.deepGateY-Math.max(.5,p.radius/t+.08)&&p.y/t>=(s.deepArena?.y0??1)&&p.x/t>=(s.deepArena?.x0??1)&&p.x/t<(s.deepArena?.x1??s.width-1)){
  s.deepBossStarted=true;s.deepBossSealAt=now;s.deepBossSealed=true;setArenaGate(s,true);g.clearKeys();g.combat.stop();g.workQueue.cancel("");p.moving=false;p.facing="up";p.bossCinematic={sceneId:s.id,start:now,duration:BOSS_INTRO_MS,gateY:s.deepGateY,bossX:(s.deepArena?.centerX??12)+.5,bossZ:(s.deepArena?.centerY??6)+.5};g.audio.playEffect("boss-gate-slam");g.notify("The arena is sealed.");
 }
 const c=p.bossCinematic;
 if(c?.sceneId===s.id){
  const elapsed=now-c.start;
  if(elapsed>=2400&&!s.enemies.some(e=>e.id===id)){s.enemySpawns.push({id:"deep-boss-"+s.deepMineFloor,monster:defFor(g.world,s.deepMineFloor,s.deepPlan.boss.id,true),modelId:s.deepPlan.boss.id,boss:true,x:s.deepArena?.centerX??12,y:s.deepArena?.centerY??6});s.enemies.push(...createEnemies({...s,enemySpawns:s.enemySpawns.slice(-1)},g.world.monsters));const boss=s.enemies.find(e=>e.id===id);if(boss){boss.emergingAt=now;boss.facingAngle=Math.atan2(p.y-boss.y,p.x-boss.x);}g.audio.playEffect("boss-emerge");}
  if(elapsed>=BOSS_INTRO_MS){delete p.bossCinematic;g.clearKeys();const boss=s.enemies.find(e=>e.id===id);if(boss){delete boss.emergingAt;boss.alert=true;boss.attackAt=g.combat.time+Math.max(1200,boss.def.cooldown??0);boss.returning=false;}g.notify("Defeat "+s.deepPlan.boss.name+"!");}
  else return true;
 }
 const boss=s.enemies.find(e=>e.id===id);if(s.deepBossSealed&&boss&&boss.hp<=0){s.deepBossSealed=false;s.deepBossUnsealAt=now;setArenaGate(s,false);const y=s.deepArena?.exitGateY;if(Number.isInteger(y)){s.tiles[y]=s.tiles[y].slice(0,11)+":::"+s.tiles[y].slice(14);s.deepArenaExitOpen=true;}g.audio.playEffect("deep-gate-open");}
 return false;
}
export function tickDeepMine(g,now){const s=g.scene,run=g.deepRun;if(!isDeepFloor(s)||!run)return;
 finishGateOpening(g,s,now);collectDeepNotes(g);ensureDeepClues(g);
 if(!canEnterDeepFloor(s.deepMineFloor,g.player.paidMembership,run.testing)){leaveDeepMine(g,false);return;}
 const p=g.player,t=s.tileSize,x=Math.floor(p.x/t),y=Math.floor(p.y/t),hole=s.deepVoid.has(k(x,y));
 if(hole&&!p.testFlight&&!p.jumpActive){const hit=Math.min(Math.max(0,p.stats.health-1),Math.max(1,Math.floor(p.stats.health*.1)));p.stats.health-=hit;p.x=(run.safe.x+.5)*t;p.y=(run.safe.y+.5)*t;p.jumpHeight=0;p.moving=false;g.clearKeys();g.audio.playEffect("deep-whisper");g.notify((s.objects.some(o=>o.type==="deep-lava"&&o.x===x&&o.y===y)?"The lava burns you. Lost ":"The void catches you. Lost ")+hit+" HP; returned to safe ground.");g.vitals.render(p.stats);}
 else if(!hole&&!p.testFlight&&!p.jumpActive&&s.tiles[y]?.[x]===":")run.safe={x,y};
 if(s.deepMineFloor>=75&&now>=run.nextWhisper){run.nextWhisper=now+25000+Math.random()*22000;g.audio.playEffect("deep-whisper");g.notify("Darkness whispers: "+taunts[Math.floor(Math.random()*taunts.length)]);}
 if(!s.deepCleared&&deepFloorCleared(s)){s.deepCleared=true;g.notify("Floor cleared! Walk through the unlocked exit chamber and down the stairs to leave or descend.");}
}
export function openDeepMineAdmin(g){if(!g.adminTest?.allowed||g.saves?.testMode!==true||g.scene?.dungeon&&!g.deepRun?.testing)return false;const ui=makeDialog(g,"Deep Mine test lab","Choose any floor, a deterministic seed, or a puzzle. Test mode uses the separate test character and never secures expedition loot.");if(!ui)return false;
 const floor=document.createElement("input"),seed=document.createElement("input"),puzzle=document.createElement("select");floor.type=seed.type="number";floor.min=1;floor.max=100;floor.value=1;seed.min=0;seed.max=4294967295;seed.value=Math.floor(Math.random()*4294967296);for(const [name,input] of [["Floor",floor],["Seed",seed],["Puzzle override",puzzle]]){const l=document.createElement("label");l.style.display="block";l.textContent=name+" ";l.append(input);ui.body.append(l);}for(const p of [{id:"",name:"Random for depth"},...PUZZLES]){const o=document.createElement("option");o.value=p.id;o.textContent=p.name;puzzle.append(o);}
 addButton(ui.body,"Generate and enter test floor",()=>{let f=Number(floor.value),s=Number(seed.value);if(!floorPlan(f)||!Number.isInteger(s)||s<0||s>4294967295)return;ui.d.close();startDeepMine(g,{floor:f,seed:s,puzzleId:puzzle.value||undefined,testing:true});});
 addButton(ui.body,"Test puzzle only",()=>{const f=Number(floor.value),s=Number(seed.value);if(!floorPlan(f)||!Number.isInteger(s))return;const id=puzzle.value||choosePuzzle(f,seededRandom(s)),state=makePuzzle(id,f,seededRandom(s));ui.d.close();openDeepPuzzle(g,state,()=>g.notify("Test puzzle solved."),{reset:()=>makePuzzle(id,f,seededRandom(s))});});if(g.deepRun?.testing)addButton(ui.body,"Leave test floor",()=>{ui.d.close();leaveDeepMine(g,false);});addButton(ui.body,"Close",()=>ui.d.close());ui.d.showModal();return true;
}
