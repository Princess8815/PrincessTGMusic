import {battleTile,terrainAt} from "../script/axolotl-civilisation-world-map.mjs";
import {ancientTile} from "../script/axolotl-civilisation-ancient.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {createSoloAi,recordSoloScoutReport,loseRivalScouts,endSoloProtection,soloProtectionActive,restoreSoloAi,advanceSoloAi,soloAllianceAction,soloRivalAttack,soloRivalDefense,soloRivalRelation,soloAllianceCapacity,SOLO_ALLIANCE_CAP,SOLO_DIFFICULTIES} from "../script/axolotl-civilisation-solo-ai.mjs";
const min=60000, started=1_000_000;
const one={id:1,name:"Pond City",region:0,x:16,y:16},two={id:2,name:"River City",region:0,x:24,y:23};
const game=id=>restoreSoloAi({startedAt:started,protectionEndedBy:"townHall",protectionEndedAt:started},id,started);

test("existing Solo saves default to Normal and all modes grow civic rivals at the specified speeds",()=>{
  assert.equal(restoreSoloAi({},undefined,started).difficulty,"normal");
  assert.equal(restoreSoloAi({}, "unexpected",started).difficulty,"normal");
  const [p,e,n,h]=Object.keys(SOLO_DIFFICULTIES).map(game);
  for(const a of [p,e,n,h])advanceSoloAi(a,started+min,{cities:[one]});
  assert.ok(p.rivals[0].power<=e.rivals[0].power);
  assert.ok(e.rivals[0].power<n.rivals[0].power);
  assert.ok(n.rivals[0].power<h.rivals[0].power);
  assert.ok(p.rivals.every(r=>r.id.startsWith("rival-")&&r.name.length));
});

test("Peaceful has diplomacy and NPC wars but never sends attacks against the player",()=>{
  const ai=game("peaceful"), calls=[];
  for(let t=1;t<=6;t++)advanceSoloAi(ai,started+t*60*min,{cities:[one],resolveRaid:(...args)=>calls.push(args)});
  assert.equal(ai.incoming.length,0);
  assert.equal(calls.length,0);
  assert.ok(ai.alliances.some(a=>a.wars.length));
  assert.ok(ai.alliances.length>3,"additional alliances form over time even in Peaceful");
});

test("Easy issues a persistent warning and raids only, even if every assault wins",()=>{
  const ai=game("easy"), calls=[];
  advanceSoloAi(ai,started+50*min,{cities:[one],resolveRaid:()=>calls.push(1)});
  assert.equal(calls.length,0,"the player has time to respond");
  const warning=ai.incoming[0];
  assert.equal(warning.kind,"raid");
  assert.ok(warning.arrivesAt>started+50*min);
  assert.equal(ai.events.find(e=>e.type==="incoming").cityId,one.id);
  const restored=restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,started+51*min);
  const attacked=[];
  for(let t=1;t<=5;t++)advanceSoloAi(restored,started+t*60*min,{cities:[one],resolveRaid:order=>{attacked.push(order.kind);return {won:true};},loseCity:()=>assert.fail("Easy must not capture cities")});
  assert.ok(attacked.length>1);
  assert.ok(attacked.every(kind=>kind==="raid"));
  assert.equal(restored.gameOver,false);
});

test("Normal and Hard can conquer only after multiple failed defenses and game over requires the last city",()=>{
  const configure=id=>{
    const a=game(id);a.nextAttack=started+600*min;return a;
  };
  const orders=(a,id,at)=>a.incoming.push({id:id+"-"+at,cityId:id,attackerName:"Marshwatch",attacker:"rival-1",arrivesAt:at,kind:"siege",troops:{warrior:42},support:{}});
  for(const [mode,losses] of [["normal",3],["hard",2]]){
    const a=configure(mode), lost=[];
    for(let i=1;i<=2*losses;i++){
      const current=i<=losses?one:two, at=started+i*min;
      orders(a,current.id,at);
      advanceSoloAi(a,at,{cities:[one,two].filter(c=>!lost.includes(c.id)),resolveRaid:()=>({won:true}),loseCity:id=>{lost.push(id);}});
      assert.equal(a.gameOver,i===2*losses);
      assert.equal(lost.length,Math.floor(i/losses));
    }
    assert.deepEqual(lost,[one.id,two.id]);
    assert.equal(a.events.at(-1).type,"gameOver");
  }
});

test("joining checks a real standing and strength threshold; leader offers claimable tasks",()=>{
  const a=game("normal"), options={id:"reed-pact"};
  assert.match(soloAllianceAction(a,"join",options,{stats:{prestige:200,townHall:3},now:started}).message,/Embassy at level 1/);
  assert.match(soloAllianceAction(a,"join",options,{stats:{prestige:10,townHall:3,embassyLevel:1},now:started}).message,/90 Prestige/);
  assert.match(soloAllianceAction(a,"join",options,{stats:{prestige:200,embassyLevel:1},now:started}).message,/Town Hall/);
  assert.ok(soloAllianceAction(a,"join",options,{stats:{prestige:200,townHall:2,embassyLevel:1},now:started}).ok);
  assert.equal(a.playerAlliance,"reed-pact");
  const task=a.tasks[0];
  const stats={[task.kind]:task.target};
  assert.ok(!soloAllianceAction(a,"claim",{id:task.id},{stats:{},now:started}).ok);
  assert.equal(soloAllianceAction(a,"claim",{id:task.id},{stats,now:started}).reward,task.reward);
  assert.ok(!soloAllianceAction(a,"claim",{id:task.id},{stats,now:started}).ok);
  assert.ok(!soloAllianceAction(a,"war",{target:"river-league"},{stats,now:started}).ok);
});

test("a player alliance recruits occasionally, stays at ten members, and performs actual orders",()=>{
  const a=game("normal");
  assert.match(soloAllianceAction(a,"found",{name:"Gilled Guard"},{stats:{embassyLevel:1},now:started}).message,/level 2/);
  const stats={prestige:5000,townHall:5,troops:500,embassyLevel:10};
  assert.ok(soloAllianceAction(a,"found",{name:"Gilled Guard"},{now:started,stats}).ok);
  for(let t=1;t<=24;t++)advanceSoloAi(a,started+t*60*min,{stats,cities:[]});
  const alliance=a.alliances.find(row=>row.id===a.playerAlliance);
  assert.ok(alliance.members.length>0);
  assert.ok(alliance.members.length+1<=SOLO_ALLIANCE_CAP);
  const now=a.updatedAt;
  assert.ok(soloAllianceAction(a,"war",{target:"reed-pact"},{now,stats}).ok);
  assert.ok(soloAllianceAction(a,"attack",{target:"reed-pact"},{now,stats}).ok);
  assert.equal(a.plans.at(-1).source,alliance.id);
  assert.ok(a.plans.at(-1).power>0);
  advanceSoloAi(a,now+4*min,{stats,cities:[]});
  assert.ok(a.events.some(e=>e.type==="plan"&&e.won!==undefined));
  const at=a.updatedAt+min;
  a.incoming.push({id:"reinf-1",cityId:one.id,attackerName:"Marshwatch",attacker:"rival-1",arrivesAt:at+3*min,kind:"raid",troops:{warrior:42},support:{}});
  assert.ok(soloAllianceAction(a,"defend",{id:"reinf-1"},{now:at,stats}).ok);
  assert.ok(a.incoming.at(-1).support.warrior>0);
  assert.ok(!soloAllianceAction(a,"defend",{id:"reinf-1"},{now:at,stats}).ok);
  assert.equal(restoreSoloAi(JSON.parse(JSON.stringify(a)),undefined,at).incoming.at(-1).support.warrior,a.incoming.at(-1).support.warrior);
});


test("attacking a member can trigger a separate alliance retaliation, respecting difficulty",()=>{
 for(const difficulty of ["peaceful","easy","normal","hard"]){
   const ai=game(difficulty);
   ai.seed=0;
   const before=soloRivalDefense(ai,"rival-1");
   assert.ok(before.troops.warrior>0);assert.equal(before.wallHp,0);
   const attack=soloRivalAttack(ai,"rival-1",{cityId:one.id,cityName:one.name,now:started+min,won:true,defendersRemaining:{}});
   assert.equal(attack.ok,true);
   assert.ok(ai.rivals[0].power<24);
   if(difficulty==="peaceful"){assert.equal(attack.retaliation,null);continue;}
   const order=attack.retaliation;
   assert.ok(order.reaction&&order.attacker!=="rival-1");
   assert.ok(ai.alliances.find(a=>a.id==="reed-pact").members.includes(order.attacker));
   assert.equal(order.cityId,one.id);
   assert.equal(order.arrivesAt>started+min,true);
   assert.equal(restoreSoloAi(JSON.parse(JSON.stringify(ai)),undefined,started+min).incoming[0].reaction,true);
   if(difficulty==="easy")assert.equal(order.kind,"raid");
   if(difficulty==="hard")assert.equal(order.kind,"siege");
 }
});

test("auto and manual reinforcements come only from actual alliance members",()=>{
 for(const owner of ["player","npc"]){
   const ai=game("easy");
   const a=owner==="player"?{id:"player-alliance",name:"Gilled Guard",owner,members:["rival-11"],wars:[],prestige:0}:ai.alliances.find(group=>group.id==="river-league");
   if(owner==="player")ai.alliances.push(a);
   const member=ai.rivals.find(r=>r.id===a.members[0]);
   member.allianceId=a.id;
   for(const id of a.members.slice(1))ai.rivals.find(r=>r.id===id).readyAt=started+24*60*min;
   ai.playerAlliance=a.id;
   ai.seed=1972; // First and second seeded draws both permit a response.
   const attacked=soloRivalAttack(ai,"rival-1",{cityId:one.id,now:started+min,won:false});
   assert.ok(attacked.retaliation);
   assert.ok(attacked.retaliation.support.warrior>0);
   assert.ok(member.readyAt>started+min);
   const sent=ai.events.find(e=>e.type==="plan");
   assert.match(sent.message,new RegExp(member.name));
   assert.ok(!soloAllianceAction(ai,"defend",{id:attacked.retaliation.id},{now:started+min}).ok);
 }
});

test("NPC defenders call on ready alliance members, not neutral factions",()=>{
 const a=game("normal"),time=started+min;
 a.seed=0;
 const a1=a.rivals.find(r=>r.id==="rival-2"),a2=a.rivals.find(r=>r.id==="rival-5");
 const neutral=a.rivals.find(r=>r.id==="rival-11");
 neutral.power=10000;
 a1.readyAt=time+min;
 const preview=soloRivalDefense(a,"rival-1");
 assert.equal(preview.support,undefined);
 const defense=soloRivalDefense(a,"rival-1",{at:time,reinforce:true});
 assert.equal(defense.supportName,a2.name);
 assert.ok(defense.support.warrior>0);
 assert.deepEqual(defense.troops,preview.troops);
 assert.ok(a2.readyAt>time);
 assert.equal(soloRivalDefense(a,"rival-1",{at:time,reinforce:true}).support,undefined);
 assert.equal(soloRivalDefense(a,neutral.id,{at:time,reinforce:true}).support,undefined);
});

test("the alliance founder counts as one slot and Embassy upgrades unlock more slots",()=>{
 const ai=game("peaceful"), stats={prestige:5000,townHall:3,embassyLevel:2};
 assert.ok(soloAllianceAction(ai,"found",{name:"Embassy Test"},{now:started,stats}).ok);
 const own=ai.alliances.find(a=>a.owner==="player");
 for(let i=1;i<=20;i++)advanceSoloAi(ai,started+i*60*min,{stats});
 assert.equal(soloAllianceCapacity(own,stats),2);
 assert.equal(own.members.length+1,2);
 stats.embassyLevel=3;
 for(let i=21;i<=36;i++)advanceSoloAi(ai,started+i*60*min,{stats});
 assert.equal(soloAllianceCapacity(own,stats),3);
 assert.equal(own.members.length+1,3);
});

test("joining uses the NPC leader's Embassy size, and neutral ally enemy flags follow diplomacy",()=>{
 const ai=game("normal"), stats={prestige:1000,townHall:4,embassyLevel:1};
 const pact=ai.alliances.find(a=>a.id==="reed-pact");
 const leader=ai.rivals.find(r=>r.id==="rival-1");
 assert.equal(soloRivalRelation(ai,leader),"neutral");
 pact.members.push("rival-13");
 assert.match(soloAllianceAction(ai,"join",{id:pact.id},{now:started,stats:{...stats,embassyLevel:10}}).message,/full/);
 pact.members.pop();
 assert.equal(soloAllianceCapacity(pact,stats),4);
 assert.ok(soloAllianceAction(ai,"join",{id:pact.id},{now:started,stats}).ok);
 assert.equal(soloRivalRelation(ai,leader),"ally");
 pact.wars.push("river-league");
 assert.equal(soloRivalRelation(ai,ai.rivals.find(r=>r.id==="rival-3")),"enemy");
 assert.equal(soloRivalRelation(ai,ai.rivals.find(r=>r.id==="rival-11")),"neutral");
});

test("Solo rival replay continues across batches without discarding a month offline",()=>{
 const ai=game("peaceful"), until=started+30*24*60*min;
 advanceSoloAi(ai,until,{cities:[one]});
 assert.ok(ai.updatedAt<until,"one replay batch is bounded");
 let batches=1;
 while(ai.updatedAt<until&&batches++<150)advanceSoloAi(ai,until,{cities:[one]});
 assert.ok(batches>1);
 assert.equal(ai.updatedAt,until);
 assert.ok(ai.rivals.some(r=>r.power>100_000),"the full absence advances rival growth");
});


test("first 24 rival cities never move; all 48 more occupy separate dry frontier cells",()=>{
 const ai=restoreSoloAi(null,"normal",started);
 assert.equal(ai.rivals.length,72);
 assert.equal(new Set(ai.rivals.map(r=>r.name)).size,72);
 assert.equal(new Set(ai.rivals.map(r=>r.x+":"+r.y)).size,72);
 for(const [i,rival] of ai.rivals.slice(0,24).entries()){
   assert.equal(rival.id,"rival-"+(i+1));
   assert.equal(rival.x,8+(i*19)%140);
   assert.equal(rival.y,9+(i*43)%140);
 }
 assert.equal(ai.rivals[0].name,"Marshwatch");
 assert.equal(ai.rivals[23].name,"The Glasswater Court");
 const frontier=ai.rivals.slice(24);
 assert.equal(new Set(frontier.map(r=>Math.floor(r.x/40)+":"+Math.floor(r.y/40))).size,48);
 for(const rival of frontier){
   assert.ok(rival.x>=160||rival.y>=160);
   assert.ok(rival.x<320&&rival.y<320);
   assert.ok(rival.x%5!==2||rival.y%5!==2);
   assert.ok(!battleTile(rival.x,rival.y)&&!ancientTile(rival.x,rival.y));
   assert.ok(!["water","lake","swamp"].includes(terrainAt(rival.x,rival.y)));
 }
 assert.deepEqual(restoreSoloAi(JSON.parse(JSON.stringify(ai)),null,started+min).rivals,ai.rivals);
});

test("legacy twenty-four-city campaign preserves live rival stats and alliances when expanding",()=>{
 const save=restoreSoloAi(null,"normal",started);
 save.rivals=save.rivals.slice(0,24);
 save.rivals[0].power=432;
 save.rivals[0].tier=8;
 save.rivals[0].readyAt=started+10*min;
 save.playerAlliance="reed-pact";
 const a=restoreSoloAi(JSON.parse(JSON.stringify(save)),null,started+min);
 assert.equal(a.rivals.length,72);
 assert.equal(a.rivals[0].power,432);
 assert.equal(a.rivals[0].tier,8);
 assert.equal(a.rivals[0].readyAt,started+10*min);
 assert.equal(a.rivals[0].allianceId,"reed-pact");
 assert.equal(a.playerAlliance,save.playerAlliance);
 assert.deepEqual(a.alliances,save.alliances);
 assert.equal(a.nextAttack,save.nextAttack);
 const later=started+60*min;
 advanceSoloAi(a,later,{cities:[one],resolveRaid:()=>({won:false})});
 assert.ok(a.events.filter(e=>e.type==="incoming").length<=2,"global Normal cadence is unchanged by adding rivals");
});

test("fresh rivals start at Town Hall 1 with no standing army on every difficulty; old rivals keep levels",()=>{
 for(const mode of Object.keys(SOLO_DIFFICULTIES)){
   const ai=createSoloAi(mode,started);
   assert.ok(ai.rivals.every(r=>r.tier===1&&r.power===0),mode);
   assert.deepEqual(soloRivalDefense(ai,ai.rivals[0].id).troops,{});
   assert.equal(soloProtectionActive(ai),mode!=="peaceful");
 }
 const old=restoreSoloAi({startedAt:started,rivals:[{id:"rival-1",tier:6,power:3000}]},"normal",started);
 assert.equal(old.rivals[0].tier,6);assert.equal(old.rivals[0].power,3000);
 assert.equal(soloProtectionActive(old),true);
 advanceSoloAi(old,started+30*min,{cities:[one]});
 assert.equal(old.incoming.length,0,"legacy campaigns without an unlock condition are protected");
});

function protectedCatchup(ai,until,context={}){
 let guard=100;
 while(ai.updatedAt<until&&guard-->0)advanceSoloAi(ai,until,{cities:[one],...context});
 assert.equal(ai.updatedAt,until);
}
test("fresh Normal protection survives real time, save/reload and offline catch-up",()=>{
 const ai=createSoloAi("normal",started), later=started+168*60*min;
 protectedCatchup(ai,started+175*min);
 const copy=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",started+200*min,{realAt:later});
 protectedCatchup(copy,later,{resolveRaid:()=>assert.fail("No offensive arrival during protection")});
 assert.ok(soloProtectionActive(copy));
 assert.ok(copy.rivals.every(r=>r.power>0&&r.tier>=5),"steady development continues");
 assert.ok(copy.alliances.length>3,"factions can form alliances while protected");
 assert.ok(copy.alliances.every(a=>a.wars.length===0),"no automatic NPC wars during protection");
 assert.equal(copy.incoming.length,0);assert.equal(copy.plans.length,0);
 assert.ok(copy.events.every(e=>!["incoming","raid","siege","war","plan"].includes(e.type)));
});

test("reaching Town Hall 5 in any owned city or launching an attack permanently ends protection",()=>{
 const ai=createSoloAi("normal",started), later=started+3*60*min;
 protectedCatchup(ai,later,{cities:[one,{...two,state:{buildings:{townHall:4}}}]});
 assert.equal(soloProtectionActive(ai),true);
 const completedAt=later+min;
 protectedCatchup(ai,completedAt,{cities:[one,{...two,state:{buildings:{townHall:5}}}]});
 assert.equal(soloProtectionActive(ai),false);
 assert.equal(ai.protectionEndedAt,completedAt);
 assert.equal(ai.incoming[0].issuedAt,completedAt);
 const saved=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",completedAt);
 assert.equal(soloProtectionActive(saved),false);
 assert.equal(saved.protectionEndedBy,"townHall");
 const attacker=createSoloAi("normal",started);
 assert.equal(endSoloProtection(attacker,"cancelled",later),false);
 assert.equal(soloProtectionActive(attacker),true);
 assert.equal(endSoloProtection(attacker,"attack",later),true);
 assert.equal(endSoloProtection(attacker,"townHall",later+min),false);
 assert.equal(restoreSoloAi(attacker,"normal",later+min).protectionEndedBy,"attack");
});

test("legacy timers and difficulty-specific flags cannot silently end protection",()=>{
 const later=started+100*60*min;
 for(const mode of ["easy","normal","hard"]){
   const legacy={startedAt:started,updatedAt:later-min,pacingVersion:1,protectionActive:false,
     truceUntil:started+72*60*min,nextAttack:later-min};
   const ai=restoreSoloAi(legacy,mode,later);
   assert.ok(soloProtectionActive(ai),mode);
   assert.ok(!soloProtectionActive(restoreSoloAi(legacy,mode,later,{hasLaunchedAttack:true})));
   assert.ok(!soloProtectionActive(restoreSoloAi(legacy,mode,later,{hasReachedTownHall:true})));
   assert.ok(!soloProtectionActive(restoreSoloAi({...legacy,events:[{type:"playerAttack"}]},mode,later)));
 }
});

test("protected saves discard pending raids, spy missions and alerts without erasing completed reports",()=>{
 const arrival=started+6*min;
 for(const mode of ["easy","normal","hard"]){
   const legacy={startedAt:started,protectionActive:false,
     incoming:[{id:"queued",cityId:one.id,attacker:"rival-1",kind:"raid",issuedAt:started,arrivesAt:arrival,troops:{warrior:20}}],
     scouts:[{id:"scout",cityId:one.id,attacker:"rival-1",issuedAt:started,arrivesAt:started+5*min,troops:{scout:5}}],
     events:[{id:"old",type:"raid",orderId:"resolved",cityId:one.id,at:started},{id:"warn",type:"incoming",orderId:"queued",cityId:one.id,at:started}]};
   const ai=restoreSoloAi(legacy,mode,started);
   assert.deepEqual(ai.incoming,[]);assert.deepEqual(ai.scouts,[]);
   assert.deepEqual(ai.events.map(e=>e.id),["old"]);
   ai.incoming.push(...legacy.incoming);ai.scouts.push(...legacy.scouts);
   protectedCatchup(ai,arrival+60*min,{stats:{townHall:4},resolveRaid:()=>assert.fail("attack under truce"),resolveScout:()=>assert.fail("spy under truce")});
   assert.equal(ai.incoming.length,0);assert.equal(ai.scouts.length,0);
   assert.ok(soloProtectionActive(ai),mode);
 }
});

function readyCovert(ai){
 ai.seed=1972;
 ai.nextAttack=started+min;ai.nextScout=started;
 ai.nextTick=ai.nextAlliance=ai.nextPlan=started+30*min;
 const rival=ai.rivals[0];rival.power=900;rival.tier=3;
 return ai;
}
test("covert Scout-only missions replace a regular march, replay at exact arrival, and report only full interception",()=>{
 const source=readyCovert(game("normal")), time=started+min;
 advanceSoloAi(source,time,{cities:[one]});
 assert.equal(source.incoming.length,0);assert.equal(source.events.length,0);
 assert.equal(source.scouts.length,1);
 const order=source.scouts[0];
 assert.equal(order.kind,"scout");assert.deepEqual(Object.keys(order.troops),["scout"]);
 assert.ok(order.arrivesAt>time);assert.ok(source.nextScout-time>=4*60*min);
 const facts=[{label:"Scouts stopped",value:String(order.troops.scout)}];
 for(const enemyWiped of [false,true]){
   const copy=restoreSoloAi(JSON.parse(JSON.stringify(source)),"normal",time);
   assert.deepEqual(copy.scouts,[order]);
   let calls=0;
   advanceSoloAi(copy,order.arrivesAt-1,{cities:[one],resolveScout:()=>assert.fail("Scout arrival not due")});
   advanceSoloAi(copy,order.arrivesAt,{cities:[one],resolveScout:(mission,city)=>{
     calls++;assert.deepEqual(mission,order);assert.equal(city,one);return {enemyWiped,facts};
   }});
   assert.equal(calls,1);assert.equal(copy.scouts.length,0);assert.equal(copy.incoming.length,0);
   advanceSoloAi(copy,order.arrivesAt+1,{cities:[one],resolveScout:()=>assert.fail("Already replayed")});
   assert.equal(copy.events.length,Number(enemyWiped));
   if(enemyWiped){
     const report=copy.events[0];assert.equal(report.type,"scoutDefense");assert.equal(report.at,order.arrivesAt);
     assert.deepEqual(report.facts,facts);
     assert.equal(copy.rivals[0].scoutDamage,order.troops.scout);
   }
 }
});
test("protected Normal and Peaceful never schedule hostile scouting",()=>{
 for(const ai of [readyCovert(createSoloAi("normal",started)),readyCovert(game("peaceful"))]){
   advanceSoloAi(ai,started+5*min,{cities:[one],resolveScout:()=>assert.fail("No hostile scouting in protected modes")});
   assert.equal(ai.scouts.length,0);
   assert.ok(!ai.events.some(e=>e.type==="scoutDefense"));
 }
});
test("mature rival Scout garrisons persist actual losses and regrow over time",()=>{
 const ai=readyCovert(game("normal")),id="rival-1",at=started+min;
 const before=soloRivalDefense(ai,id,{at}).troops.scout;
 assert.ok(before>=3);
 assert.equal(loseRivalScouts(ai,id,3,at),3);
 assert.equal(soloRivalDefense(ai,id,{at}).troops.scout,before-3);
 const saved=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",at+min);
 assert.equal(soloRivalDefense(saved,id,{at:at+min}).troops.scout,before-3);
 assert.equal(soloRivalDefense(saved,id,{at:at+20*min}).troops.scout,before-2);
 assert.equal(soloRivalDefense(saved,id,{at:at+60*min}).troops.scout,before);
});
test("round trip restores scouting report facts and dates with bounded string fields",()=>{
 const ai=game("normal");
 const at=1_800_000_000_000,valid={label:"Town Hall",value:"5"};
 recordSoloScoutReport(ai,"scoutAttack",{cityId:one.id,at,message:"Scouted Marshwatch.",facts:[valid,null,"text",{label:"bad",value:5},{label:"x".repeat(200),value:"y".repeat(300)}]});
 recordSoloScoutReport(ai,"scoutDefense",{cityId:one.id,at:at+1,message:"Stopped the scouts.",facts:[valid]});
 const restored=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",at+1);
 assert.deepEqual(restored.events.map(e=>e.type),["scoutAttack","scoutDefense"]);
 assert.deepEqual(restored.events.map(e=>e.at),[at,at+1]);
 assert.deepEqual(restored.events[0].facts,[valid,{label:"x".repeat(96),value:"y".repeat(240)}]);
 assert.deepEqual(restored.events[1].facts,[valid]);
});

test("regular defensive reports preserve added combat facts with raid details",()=>{
 const ai=game("normal"), arrival=started+min;
 ai.incoming.push({id:"raid-1",attacker:"rival-1",attackerName:"Marshwatch",cityId:one.id,kind:"raid",issuedAt:started,arrivesAt:arrival,troops:{warrior:5}});
 advanceSoloAi(ai,arrival,{cities:[one],resolveRaid:()=>({won:true,lost:{warrior:2},loot:30,rounds:5,detail:"Mayor captured.",facts:[{label:"Mayor",value:"Held by Marshwatch"},{label:"Bad",value:1}]})});
 const report=ai.events.find(event=>event.type==="raid");
 assert.match(report.detail,/5 battle rounds.*2 troop casualties.*30 supplies plundered.*Mayor captured\./);
 const saved=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",arrival);
 assert.equal(saved.events.find(event=>event.type==="raid").detail,report.detail);
 assert.deepEqual(saved.events.find(event=>event.type==="raid").facts,[{label:"Mayor",value:"Held by Marshwatch"}]);
});
test("defensive plunder logs real resources and preserves hundredths without inventing legacy splits",()=>{
 const ai=game("normal"),arrival=started+min;
 ai.incoming.push({id:"raid-breakdown",attacker:"rival-1",attackerName:"Marshwatch",cityId:one.id,kind:"raid",issuedAt:started,arrivesAt:arrival,troops:{warrior:8}});
 advanceSoloAi(ai,arrival,{cities:[one],resolveRaid:()=>({
   won:true,loot:100,lootByResource:{gold:0,wood:.29,food:12.35,stone:5.07,iron:1.15,other:3}
 })});
 const actual={food:12.35,wood:.29,stone:5.07,iron:1.15,gold:0};
 const report=ai.events.find(e=>e.type==="raid");
 assert.equal(report.loot,18.86);
 assert.deepEqual(report.lootByResource,actual);
 assert.match(report.detail,/Plundered 12\.35 food, 0\.29 wood, 5\.07 stone, 1\.15 iron/);
 assert.doesNotMatch(report.detail,/supplies plundered/);
 ai.events.push({id:"legacy-total",type:"siege",at:arrival,message:"Old total-only siege",loot:3.29});
 const saved=restoreSoloAi(JSON.parse(JSON.stringify(ai)),"normal",arrival);
 assert.deepEqual(saved.events.find(e=>e.id===report.id).lootByResource,actual);
 const legacy=saved.events.find(e=>e.id==="legacy-total");
 assert.equal(legacy.loot,3.29);
 assert.ok(!Object.hasOwn(legacy,"lootByResource"));
});
test("Easy replays old siege orders without allowing conquest or displaying siege terms",()=>{
 const source=game("easy"),at=started+min;
 source.pressure.push({cityId:one.id,count:3,at:started});
 source.incoming.push(...[0,1,2].map(i=>({
   id:"old-siege-"+i,cityId:one.id,attacker:"rival-1",kind:"siege",issuedAt:started,arrivesAt:at,troops:{warrior:9}
 })));
 source.events.push({id:"old-warning",type:"incoming",at:started,message:"Marshwatch is marching to besiege Pond City."});
 const restored=restoreSoloAi(JSON.parse(JSON.stringify(source)),"easy",started);
 assert.deepEqual(restored.incoming.map(o=>o.kind),["raid","raid","raid"]);
 assert.match(restored.events[0].message,/is marching to attack/);
 advanceSoloAi(restored,at,{cities:[one],resolveRaid:()=>({won:true}),loseCity:()=>assert.fail("Easy cannot lose a city")});
 assert.equal(restored.gameOver,false);
 assert.equal(restored.events.filter(e=>e.type==="raid").length,3);
 assert.ok(restored.events.every(e=>e.type!=="lost"&&e.type!=="siege"));
});