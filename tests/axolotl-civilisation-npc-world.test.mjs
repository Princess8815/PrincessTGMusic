import test from "node:test";
import assert from "node:assert/strict";
import {createSoloAi,restoreSoloAi,advanceSoloAi,endSoloProtection,recordSoloScoutReport,soloProtectionActive} from "../script/axolotl-civilisation-solo-ai.mjs";
import {startNpcWorld,npcCities,npcCityAt,npcCityCount,npcCityProduction,npcSlotOpen,npcSiegeVictory,transferNpcCity,nextNpcWorldStep} from "../script/axolotl-civilisation-npc-world.mjs";
import {advanceNpcEconomy,NPC_FOUNDING_COST,npcOutpostUpgradeCost,restoreNpcTreasury} from "../script/axolotl-civilisation-npc-economy.mjs";
import {npcBuildRequirement,npcConstructionRate} from "../script/axolotl-civilisation-npc-pacing.mjs";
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
  assert.ok(!npcCities(ai).some(c=>c.owner===a.id&&c.origin==="plains"),"no free founding with empty treasury");
  a.treasury={food:10000,wood:10000,stone:10000,iron:10000};
  nextNpcWorldStep(ai,at,context,message=>notices.push(message));
  assert.deepEqual(Object.values(a.treasury),NPC_FOUNDING_COST.map(n=>10000-n));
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
  assert.deepEqual(copy.rivals.map(r=>[r.power,r.tier,r.treasury]),early.rivals.map(r=>[r.power,r.tier,r.treasury]));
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
    advanceSoloAi(ai,last+1,{territory});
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
  assert.equal(oneDue-at,Math.ceil(24*minute*10000/npcConstructionRate(a.id)));
  assert.equal(twoDue-at,Math.ceil(24*minute*10000/npcConstructionRate(b.id)));
  const copy=restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,at+minute);
  assert.equal(npcCityAt(copy,one).nextBuildAt,oneDue);
  assert.equal(npcCityAt(copy,two).nextBuildAt,twoDue);
  const earlier=oneDue<twoDue?one:two,later=oneDue<twoDue?two:one;
  const due=Math.min(oneDue,twoDue), owner=copy.rivals.find(r=>r.id===npcCityAt(copy,earlier).owner);
  const emptyMaterials={food:0,wood:0,stone:0,iron:0};
  assert.deepEqual(owner.treasury,emptyMaterials,"claiming a city does not create materials");
  nextNpcWorldStep(copy,due,{...empty,plainLevel:()=>0},()=>{});
  assert.equal(npcCityAt(copy,earlier).level,earlier.level,"a due upgrade waits for materials");
  owner.treasury={food:10000,wood:10000,stone:10000,iron:10000};
  nextNpcWorldStep(copy,due,{...empty,plainLevel:()=>0},()=>{});
  assert.deepEqual(Object.values(owner.treasury),npcOutpostUpgradeCost(earlier.level).map(n=>10000-n));
  assert.equal(npcCityAt(copy,earlier).level,earlier.level+1);
  assert.equal(npcCityAt(copy,later).level,later.level);
});

test("no usable production or missing iron cannot build, even from a large existing army",()=>{
  const fresh=()=>({id:"rival-1",power:1000,treasury:restoreNpcTreasury({food:200,wood:200,stone:200})});
  for(const args of [{capacity:0,legacyGrowth:null},{capacity:100,legacyGrowth:0}]){
    const r=fresh(), snapshot=structuredClone(r);
    assert.equal(advanceNpcEconomy(r,{difficulty:"easy",minute:2,...args}),0);
    assert.deepEqual(r,snapshot);
  }
  const dry=fresh(), stocked=fresh();
  stocked.treasury.iron=50;
  const minute={difficulty:"easy",minute:9,capacity:1,legacyGrowth:null};
  assert.equal(advanceNpcEconomy(dry,minute),0);
  assert.equal(advanceNpcEconomy(stocked,minute),1);
  assert.equal(dry.treasury.iron,stocked.treasury.iron);
  assert.ok(dry.treasury.wood>stocked.treasury.wood);
});

test("an extra controlled city builds faster without cloning stock; eliminated factions no longer grow",()=>{
  const ai=createSoloAi("hard",at),[founder,loser]=ai.rivals;
  powerUp(founder);
  loser.power=900;
  const before=structuredClone(founder.treasury), victimStock=structuredClone(loser.treasury);
  assert.ok(transferNpcCity(ai,founder.id,position(loser),at));
  assert.deepEqual(founder.treasury,before);
  assert.deepEqual(loser.treasury,victimStock);
  assert.ok(npcCityProduction(ai).get(founder.id)>100);
  assert.equal(npcCityProduction(ai).get(loser.id),undefined);
  const control=createSoloAi("hard",at);
  Object.assign(control.rivals[0],{tier:founder.tier,power:founder.power,prestige:founder.prestige});
  advanceSoloAi(ai,at+30*minute);advanceSoloAi(control,at+30*minute);
  assert.ok(founder.power>control.rivals[0].power);
  assert.ok(founder.treasury.food>0);
  assert.equal(loser.power,900);
  assert.deepEqual(loser.treasury,victimStock);
});

test("the speed boost advances a funded capital sooner, charges every army point, and preserves truce",()=>{
  const ai=createSoloAi("easy",at), [rival]=ai.rivals;
  assert.equal(npcBuildRequirement(175),117);
  rival.power=116;
  rival.treasury={food:0,wood:0,stone:0,iron:0};
  const expected=structuredClone(rival);
  const paid=advanceNpcEconomy(expected,{difficulty:"easy",minute:1,capacity:100,legacyGrowth:null});
  assert.ok(paid>1,"production is fast enough to fund several steps");
  advanceSoloAi(ai,at+minute,{territory:empty});
  assert.equal(rival.tier,2);
  assert.equal(rival.power,116+paid);
  assert.deepEqual(rival.treasury,expected.treasury);
  assert.ok(soloProtectionActive(ai));
});

test("Easy grows over ten times faster while all materials are produced and every army point is paid",()=>{
  const ai=createSoloAi("easy",at);
  advanceSoloAi(ai,at+60*minute);
  const gains=ai.rivals.map(r=>r.power);
  for(const r of ai.rivals){
    // Sixty minutes includes all of the deterministic fractional production,
    // with no territory costs and no cap overflow in a fresh campaign.
    const base=9*npcConstructionRate(r.id)*100;
    const oldPower=Math.floor(60*base/15_000_000);
    assert.ok(r.power>=10*oldPower,"Easy develops at least ten times faster than before");
    for(const [i,id] of ["food","wood","stone","iron"].entries()){
      const produced=Math.floor(60*base*[125,130,95,65][i]*10/15_000_000);
      assert.equal(r.treasury[id]+r.power*[100,100,75,50][i],produced,id+" ledger for "+r.id);
    }
  }
  assert.ok(Math.min(...gains)>=360,"all rivals develop materially in the first hour");
  assert.ok(ai.rivals.every(r=>r.tier>=2));
  assert.equal(ai.incoming.length,0);
  assert.equal(ai.scouts.length,0);
  assert.ok(soloProtectionActive(ai));
});

test("existing outposts adopt the accelerated deadline once and keep treasury and ownership",()=>{
  const ai=createSoloAi("easy",at),[rival]=ai.rivals;
  powerUp(rival);
  const target={...BARBARIAN_TILES.find(t=>t.level===1),region:1};
  assert.ok(transferNpcCity(ai,rival.id,target,at));
  const key="1-"+target.x+"-"+target.y;
  const raw=structuredClone(ai);
  delete raw.npcWorld.speedVersion;
  raw.npcWorld.nextAt=at+40*minute;
  raw.npcWorld.sites[key].nextBuildAt=at+240*minute;
  raw.rivals[0].treasury={food:100,wood:200,stone:300,iron:400};
  const restored=restoreSoloAi(raw,undefined,at);
  assert.equal(restored.npcWorld.nextAt,at+4*minute);
  assert.equal(npcCityAt(restored,target).nextBuildAt,at+24*minute);
  assert.equal(npcCityAt(restored,target).owner,rival.id);
  assert.deepEqual(restored.rivals[0].treasury,raw.rivals[0].treasury);
  const again=restoreSoloAi(structuredClone(restored),undefined,at);
  assert.deepEqual(again.npcWorld,restored.npcWorld);
  assert.deepEqual(again.rivals,restored.rivals);
});