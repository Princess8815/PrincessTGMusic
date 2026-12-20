import test from "node:test";
import assert from "node:assert/strict";
import {createSoloAi,restoreSoloAi,advanceSoloAi,endSoloProtection,recordSoloScoutReport,soloProtectionActive} from "../script/axolotl-civilisation-solo-ai.mjs";
import {startNpcWorld,npcCities,npcCityAt,npcCityCount,npcSlotOpen,npcSiegeVictory,transferNpcCity,nextNpcWorldStep} from "../script/axolotl-civilisation-npc-world.mjs";
import {npcConstructionRate} from "../script/axolotl-civilisation-npc-pacing.mjs";
import {BARBARIAN_TILES,resourceTile} from "../script/axolotl-civilisation-world-map.mjs";
import {abandonedCity} from "../script/axolotl-civilisation-abandoned.mjs";

const at=1_000_000, minute=60_000;
const empty={blocked:()=>[],barbarians:()=>[],plainLevel:()=>5,abandon:()=>false,playerSite:c=>c,wallTime:t=>t};
const position=r=>({region:1,x:r.x,y:r.y});
const powerUp=r=>Object.assign(r,{tier:9,prestige:4000,power:9000});
const fresh=()=>{const ai=createSoloAi("peaceful",at);startNpcWorld(ai);return ai;};
const winSiege=(ai,who,t)=>{let out;for(let i=0;i<5;i++)out=npcSiegeVictory(ai,who,t,at+i*minute);return out;};

test("NPC siege needs zero loyalty and a city slot; ownership persists and the victim loses the city",()=>{
  let ai=fresh();
  const [a,b]=ai.rivals, target=position(b);
  assert.equal(npcSlotOpen(ai,a.id),false);
  assert.deepEqual(winSiege(ai,a.id,target),{loyalty:0,captured:false});
  assert.equal(npcCityAt(ai,target).owner,b.id);
  assert.equal(npcCityCount(ai,b.id),1);
  powerUp(a);
  assert.deepEqual(npcSiegeVictory(ai,a.id,target,at+6*minute),{loyalty:0,captured:true});
  ai=restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,at+7*minute);
  assert.equal(npcCityCount(ai,a.id),2);
  assert.equal(npcCityCount(ai,b.id),0);
  assert.equal(npcCityAt(ai,target).owner,a.id);
  assert.equal(npcCities(ai).filter(c=>c.x===b.x&&c.y===b.y).length,1);
});

test("NPCs conquer original Barbarian cities and use the same slot count",()=>{
  const ai=fresh(), [a]=ai.rivals;
  powerUp(a);
  const b={...BARBARIAN_TILES.find(t=>t.level===1),region:1,name:"Barbarian City"};
  assert.equal(winSiege(ai,a.id,b).captured,true);
  const point=npcCities(ai).find(c=>c.owner===a.id&&c.id!==a.id);
  assert.equal(point.level,b.level);
  assert.equal(point.x,b.x);
  assert.equal(point.y,b.y);
  assert.equal(npcCityCount(ai,a.id),2);
});

test("Autonomous founding uses available Plains; a weakened settlement may become a Barbarian city of its original Plains level",()=>{
  const ai=fresh(), [a]=ai.rivals;
  powerUp(a);
  const abandoned=[];
  const context={...empty,blocked:()=>BARBARIAN_TILES.map(b=>({...b,region:1})),barbarians:()=>abandoned,
    abandon:(site,time)=>Boolean(abandoned.push(abandonedCity({...site,worldX:site.x,worldY:site.y},{now:time})))};
  const notices=[];
  nextNpcWorldStep(ai,at,context,message=>notices.push(message));
  const founded=npcCities(ai).find(c=>c.owner===a.id&&c.origin==="plains");
  assert.ok(founded,notices.join(";"));
  assert.equal(resourceTile(founded.x,founded.y,{worldX:-1,worldY:-1}).type,"plains");
  assert.equal(founded.plainLevel,5);
  assert.equal(npcCityCount(ai,a.id),2);
  const key="1-"+founded.x+"-"+founded.y;
  ai.npcWorld.sites[key].loyalty=20;
  nextNpcWorldStep(ai,at+45*minute,context,message=>notices.push(message));
  assert.equal(npcCityAt(ai,founded),null);
  assert.equal(abandoned[0].level,5);
  assert.equal(npcCityCount(ai,a.id),1);
});

test("Actual alliance war orders siege and transfer ownership after enough wins",()=>{
  const ai=fresh(), [a,,b]=ai.rivals;
  powerUp(a);
  const source=a.allianceId,target=b.allianceId;
  ai.alliances.find(x=>x.id===target).members=[b.id];
  ai.nextAlliance=ai.nextPlan=ai.nextAttack=at+1000*minute;
  ai.npcWorld.nextAt=at+1000*minute;
  for(let i=1;i<=5;i++)ai.plans.push({id:"p"+i,source,target,rival:a.id,arrivesAt:at+i*minute,power:10000});
  advanceSoloAi(ai,at+6*minute,{territory:empty});
  assert.equal(npcCityAt(ai,position(b)).owner,a.id);
});

test("Normal keeps the first 72 real hours free of civic NPC wars, independently of player truce",()=>{
  const ai=createSoloAi("normal",at), [a,,b]=ai.rivals;
  powerUp(a);
  ai.alliances.find(x=>x.id===b.allianceId).members=[b.id];
  endSoloProtection(ai,"attack",at);
  for(let i=1;i<=5;i++)ai.plans.push({id:"p"+i,source:a.allianceId,target:b.allianceId,rival:a.id,arrivesAt:at+i*minute,power:10000});
  advanceSoloAi(ai,at+6*minute,{territory:empty});
  assert.equal(npcCityAt(ai,position(b)).owner,b.id);
  assert.equal(npcCityAt(ai,position(b)).loyalty,100);
});

test("Conquest against the player needs an NPC slot and then leaves an owned marker",()=>{
  const ai=createSoloAi("hard",at), [a]=ai.rivals;
  endSoloProtection(ai,"attack",at);
  const city={id:1,region:1,x:82,y:82,level:2,name:"Town"};
  let losses=0;
  const play=(t)=>advanceSoloAi(ai,t,{cities:[city],territory:empty,resolveRaid:()=>({won:true}),loseCity:()=>{losses++;}});
  const attack=n=>({id:"s"+n,attacker:a.id,attackerName:a.name,kind:"siege",cityId:1,arrivesAt:at+n*minute,troops:{warrior:100}});
  ai.incoming=[attack(1),attack(2)];
  play(at+2*minute);
  assert.equal(losses,0);
  powerUp(a);
  ai.incoming=[attack(3)];
  play(at+3*minute);
  assert.equal(losses,1);
  assert.equal(npcCityAt(ai,city).owner,a.id);
});

test("Autonomous Barbarian expeditions finish a siege and cannot seize a reserved tile",()=>{
  const ai=createSoloAi("hard",at), world=startNpcWorld(ai);
  const barb=BARBARIAN_TILES.find(b=>b.level===1);
  const [leader]=[...ai.rivals].sort((a,b)=>Math.hypot(a.x-barb.x,a.y-barb.y)-Math.hypot(b.x-barb.x,b.y-barb.y));
  powerUp(leader);
  const index=ai.rivals.indexOf(leader), target={...barb,region:1};
  const reserved=BARBARIAN_TILES.filter(b=>b.id!==barb.id).map(b=>({...b,region:1}));
  let hold=true;
  const policy={...empty,blocked:()=>hold?[...reserved,target]:reserved,plainLevel:()=>0};
  world.cursor=index;
  nextNpcWorldStep(ai,at,policy,()=>{});
  assert.equal(npcCityAt(ai,target),null);
  assert.equal(world.sites["1-"+target.x+"-"+target.y],undefined);
  hold=false;
  for(let i=1;i<=8&&!npcCityAt(ai,target);i++){
    world.cursor=index;
    nextNpcWorldStep(ai,at+i*15*minute,policy,()=>{});
  }
  assert.equal(npcCityAt(ai,target)?.owner,leader.id);
});

test("each NPC keeps a distinct pace and reload does not reroll growth",()=>{
  const early=createSoloAi("easy",at), normal=createSoloAi("normal",at);
  assert.equal(new Set(early.rivals.map(r=>npcConstructionRate(r.id))).size,early.rivals.length);
  const now=at+90*minute;
  advanceSoloAi(early,now);advanceSoloAi(normal,now);
  assert.ok(early.rivals.every((r,i)=>r.power<normal.rivals[i].power));
  assert.ok(early.rivals.reduce((n,r)=>n+r.power,0)/early.rivals.length>45);
  assert.ok(new Set(early.rivals.map(r=>r.power)).size>=15);
  const copy=restoreSoloAi(JSON.parse(JSON.stringify(early)),undefined,now);
  advanceSoloAi(early,now+90*minute);advanceSoloAi(copy,now+90*minute);
  assert.deepEqual(copy.rivals.map(r=>[r.power,r.tier]),early.rivals.map(r=>[r.power,r.tier]));
});

test("a civic NPC siege is blocked during shared truce, but qualifying attacks lift it and PvE remains open",()=>{
  for(const difficulty of ["easy","normal","hard"]){
    const ai=createSoloAi(difficulty,at),[a,,b]=ai.rivals;
    powerUp(a);
    const target=position(b);
    const pve={...BARBARIAN_TILES.find(t=>t.level===1),region:1,name:"Barbarian City"};
    const prior=b.power;
    const initial=advanceSoloAi(ai,at+minute,{territory:empty});
    assert.ok(b.power>=prior);
    assert.ok(!initial.some(e=>e.type==="war"));
    assert.ok(recordSoloScoutReport(ai,"scoutAttack",{at:at+minute,cityId:1,message:"Recon completed",targetId:b.id}));
    const later=at+2*minute;
    assert.deepEqual(npcSiegeVictory(ai,a.id,target,later),{loyalty:100,captured:false});
    assert.deepEqual(npcSiegeVictory(ai,a.id,pve,later),{loyalty:80,captured:false});
    const restored=restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,later);
    assert.ok(soloProtectionActive(restored));
    endSoloProtection(ai,"attack",later);
    assert.deepEqual(npcSiegeVictory(ai,a.id,target,later),{loyalty:80,captured:false});
  }
});

test("autonomous civic alliance war cannot schedule or resolve attacks during the beginner truce, even after the Normal 72h clock",()=>{
  for(const difficulty of ["easy","normal","hard"]){
    const ai=createSoloAi(difficulty,at),[a,,b]=ai.rivals;
    powerUp(a);
    const source=ai.alliances.find(x=>x.id===a.allianceId);
    const victim=ai.alliances.find(x=>x.id===b.allianceId);
    victim.members=[b.id];
    source.wars=[victim.id];
    ai.nextPlan=at+minute;
    ai.plans=[{id:"previous",source:source.id,target:victim.id,rival:a.id,arrivesAt:at+minute,power:10000}];
    const age=72*60*minute;
    const last=at+5*minute;
    const territory={...empty,wallTime:t=>t+age};
    const reports=advanceSoloAi(ai,last,{territory});
    assert.equal(npcCityAt(ai,position(b)).loyalty,100);
    assert.equal(ai.plans.length,0);
    assert.ok(!reports.some(e=>e.type==="war"||e.type==="plan"));
    endSoloProtection(ai,"townHall",last);
    advanceSoloAi(ai,last+minute,{territory});
    assert.ok(ai.plans.some(p=>p.source===source.id));
  }
});

test("new NPC outposts use their owner's own build cadence and retain next upgrade across reload",()=>{
  const ai=createSoloAi("hard",at),[a,b]=ai.rivals;
  powerUp(a);powerUp(b);
  const [one,two]=BARBARIAN_TILES.filter(t=>t.level<=3).slice(0,2).map(p=>({...p,region:1}));
  assert.ok(transferNpcCity(ai,a.id,one,at));
  assert.ok(transferNpcCity(ai,b.id,two,at));
  const oneDue=npcCityAt(ai,one).nextBuildAt,twoDue=npcCityAt(ai,two).nextBuildAt;
  assert.notEqual(oneDue,twoDue);
  const copy=restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,at+minute);
  assert.equal(npcCityAt(copy,one).nextBuildAt,oneDue);
  assert.equal(npcCityAt(copy,two).nextBuildAt,twoDue);
  const earlier=oneDue<twoDue?one:two,later=oneDue<twoDue?two:one;
  nextNpcWorldStep(copy,Math.min(oneDue,twoDue),empty,()=>{});
  assert.equal(npcCityAt(copy,earlier).level,earlier.level+1);
  assert.equal(npcCityAt(copy,later).level,later.level);
});
