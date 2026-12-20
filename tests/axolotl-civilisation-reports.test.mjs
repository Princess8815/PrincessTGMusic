import test from "node:test";
import assert from "node:assert/strict";
import {battleReportEvent,createReportLog,normalizeReportLog,unreadReports} from "../script/axolotl-civilisation-reports.mjs";
const event=(id,type,at)=>({id,type,at,title:id});
const fixture=()=>{const data=new Map();return {getStorage:()=>({getItem:key=>data.get(key),setItem:(key,v)=>data.set(key,v)})};};
test("no synthetic reports and one unread report per actual battle across reloads",()=>{
  const options=fixture(), a=createReportLog(options);
  assert.deepEqual(unreadReports(a.snapshot()),{trade:0,attack:0,defense:0});
  assert.equal(a.observe(battleReportEvent(null)),false);
  const saved={at:1000,level:1,won:true,rounds:4,route:{fromX:82,fromY:82,toX:86,toY:85}};
  const row=battleReportEvent(saved,{name:"The Mudgate"},{x:82,y:82});
  assert.equal(row.title,"Victory · The Mudgate");
  assert.equal(a.observe(row),true);
  assert.equal(a.observe(row),false);
  const b=createReportLog(options);
  assert.equal(b.observe(row),false);
  assert.deepEqual(unreadReports(b.snapshot()),{trade:0,attack:1,defense:0});
  b.markRead(row.id);
  assert.equal(createReportLog(options).snapshot().events[0].read,true);
});
test("report filters persist by scope and keep hidden reports unread",()=>{
  let scope="alice:solo";
  const options={...fixture(),getScope:()=>scope}, a=createReportLog(options);
  for(const [i,type] of ["trade","attack","defense"].entries())a.observe(event(type,type,i+1));
  a.filter("defense",false);
  a.markVisibleRead();
  assert.deepEqual(unreadReports(a.snapshot()),{trade:0,attack:0,defense:1});
  assert.equal(createReportLog(options).snapshot().filters.defense,false);
  scope="bob:solo";assert.deepEqual(unreadReports(a.snapshot()),{trade:0,attack:0,defense:0});
  assert.equal(a.snapshot().filters.defense,true);
  scope="alice:solo";assert.equal(a.snapshot().filters.defense,false);
});
test("corrupt restore ignores invalid reports and retains up to 100 in newest-first order",()=>{
  const events=Array.from({length:110},(_,i)=>event("b"+i,"attack",i+1));
  events.push(event("unknown","poison",5000));
  const log=normalizeReportLog({events});
  assert.equal(log.events.length,100);
  assert.equal(log.events[0].id,"b109");
  assert.equal(log.events.at(-1).id,"b10");
});

test("old opened reports can gain real details without becoming unread again",()=>{
  const options=fixture(),log=createReportLog(options);
  const old={id:"historic",type:"defense",at:1200,title:"Willowgate breached City 1."};
  assert.equal(log.observe(old),true);assert.equal(log.markRead(old.id),true);
  assert.equal(log.snapshot().events[0].facts,undefined);
  const enriched={...old,detail:"5 battle rounds",facts:[{label:"Attacker",value:"Willowgate"},{label:"Troops lost",value:"3 Axolotl Warriors"},{label:"Troops lost",value:"untrusted duplicate"},{label:"Invalid",value:4}]};
  assert.equal(log.observe(enriched),true);assert.equal(log.observe(enriched),false);
  const reopened=createReportLog(options).snapshot();
  assert.equal(reopened.events[0].detail,"5 battle rounds");
  assert.deepEqual(reopened.events[0].facts,[{label:"Attacker",value:"Willowgate"},{label:"Troops lost",value:"3 Axolotl Warriors"}]);
  assert.equal(unreadReports(reopened).defense,0);
});

test("private march endpoints retain real coordinates without inventing historical locations",()=>{
  const at=1_000_001, origin={x:82,y:82}, battle={at,level:1,won:true};
  const historical=battleReportEvent(battle,{name:"The Mudgate"},origin);
  assert.equal(historical.attackerLocation,undefined);
  assert.equal(historical.defenderLocation,undefined);
  const routed=battleReportEvent({...battle,route:{fromX:82,fromY:82,toX:0,toY:319}},{name:"The Mudgate"},origin,"",[],1);
  const log=normalizeReportLog({events:[routed,{...historical,id:"malformed",attackerLocation:{x:320,y:12},defenderLocation:{x:4.5,y:20}}]});
  assert.deepEqual(log.events[0].attackerLocation,{x:82,y:82,region:1});
  assert.deepEqual(log.events[0].defenderLocation,{x:0,y:319,region:1});
  assert.equal(log.events[1].attackerLocation,undefined);
  assert.equal(log.events[1].defenderLocation,undefined);
});

test("known locations can enrich a previously read report without replacing the original origin",()=>{
  const log=createReportLog(fixture()), old=event("battle","defense",123);
  log.observe(old);log.markRead(old.id);
  assert.ok(log.observe({...old,attackerLocation:{x:0,y:0,region:1}}));
  assert.ok(log.observe({...old,attackerLocation:{x:1,y:1},defenderLocation:{x:10,y:20}}));
  assert.deepEqual(log.snapshot().events[0].attackerLocation,{x:0,y:0,region:1});
  assert.deepEqual(log.snapshot().events[0].defenderLocation,{x:10,y:20});
  assert.equal(log.snapshot().events[0].read,true);
});
