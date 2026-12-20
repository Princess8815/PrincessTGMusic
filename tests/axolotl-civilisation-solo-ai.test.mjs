import test from "node:test";
import assert from "node:assert/strict";
import {restoreSoloAi,advanceSoloAi,soloAllianceAction,soloRivalAttack,soloRivalDefense,SOLO_ALLIANCE_CAP,SOLO_DIFFICULTIES} from "../script/axolotl-civilisation-solo-ai.mjs";
const min=60000, started=1_000_000;
const one={id:1,name:"Pond City",region:0,x:16,y:16},two={id:2,name:"River City",region:0,x:24,y:23};
const game=id=>restoreSoloAi(null,id,started);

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
  assert.match(soloAllianceAction(a,"join",options,{stats:{prestige:10,townHall:3},now:started}).message,/90 Prestige/);
  assert.match(soloAllianceAction(a,"join",options,{stats:{prestige:200},now:started}).message,/Town Hall/);
  assert.ok(soloAllianceAction(a,"join",options,{stats:{prestige:200,townHall:2},now:started}).ok);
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
  assert.ok(soloAllianceAction(a,"found",{name:"Gilled Guard"},{now:started}).ok);
  const stats={prestige:5000,townHall:5,troops:500};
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