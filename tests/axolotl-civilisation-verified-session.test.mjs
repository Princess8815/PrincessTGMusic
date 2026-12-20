import test from "node:test";
import assert from "node:assert/strict";
import {verifiedSoloSession} from "../script/axolotl-civilisation-verified-session.mjs";

const response=(revision,status=200)=>({ok:status===200,status,json:async()=>status===200?
  {campaign:{revision,city:{resources:{wood:17}}},serverNow:1_000}: {error:"This campaign changed in another tab."}});
const user=uid=>({uid,emailVerified:true,getIdToken:async()=>"token:"+uid});
function fixture(){
  const requests=[], replies=[];
  let current=user("player"), ids=0;
  const session=verifiedSoloSession({currentUser:()=>current,randomId:()=>`request-${++ids}`,
    fetchRequest:async(_target,opts)=>{requests.push(JSON.parse(opts.body));return replies.shift()();}});
  return {session,requests,replies,switchUser:next=>{current=next;}};
}

test("only activity commands go to Firebase; views cannot mutate the session revision or state",async()=>{
  const {session,requests,replies}=fixture();
  assert.equal((await session.command("gather",{resource:"wood"})).code,"load");
  replies.push(()=>response(1));
  const read=await session.read();
  read.campaign.revision=999;
  session.snapshot.campaign.city.resources.wood=999;
  assert.equal(session.snapshot.campaign.city.resources.wood,17);
  assert.equal((await session.command("verified-rank-publish",{alias:"Fake"})).code,"invalid");
  assert.equal((await session.command("gather",{resource:"wood",city:{prestige:999}})).code,"invalid");
  assert.equal((await session.command("tax",{rate:{prestige:999}})).code,"invalid");
  replies.push(()=>response(2));
  assert.ok((await session.command("gather",{resource:"wood"})).ok);
  assert.deepEqual(requests,[{action:"verified-read",idToken:"token:player"},
    {action:"verified-command",revision:1,requestId:"request-1",command:"gather",args:{resource:"wood"},idToken:"token:player"}]);
});

test("lost response preserves the exact retry envelope even after a campaign read",async()=>{
  const {session,requests,replies}=fixture();
  replies.push(()=>response(3),()=>{throw Error("Lost response");},()=>response(4),()=>response(4));
  await session.read();
  const troops={warrior:1,archer:2};
  assert.equal((await session.command("dungeon",{level:1,troops})).code,"network");
  troops.warrior=800;
  assert.ok((await session.read()).ok);
  assert.equal(session.awaitingConfirmation,true);
  assert.equal((await session.command("pause")).code,"pending");
  assert.ok((await session.command("dungeon",{troops:{archer:2,warrior:1},level:1})).ok);
  assert.deepEqual(requests[3],requests[1]);
  assert.equal(session.snapshot.campaign.revision,4);
  assert.equal(session.awaitingConfirmation,false);
});

test("conflicts force a fresh read and a response cannot survive an account switch",async()=>{
  const {session,requests,replies,switchUser}=fixture();
  replies.push(()=>response(8),()=>response(0,409),()=>response(9));
  await session.read();
  assert.equal((await session.command("recall")).code,"refresh");
  assert.equal(session.snapshot,null);
  assert.equal((await session.command("recall")).code,"load");
  await session.read();
  replies.push(()=>new Promise(resolve=>{switchUser(user("other"));resolve(response(10));}));
  assert.equal((await session.command("pause")).code,"account-changed");
  assert.equal(session.snapshot,null);
  assert.equal((await session.read()).code,"account-changed");
  assert.equal(requests.length,4);
});

test("no concurrent order or refresh can replace a command waiting on Firebase",async()=>{
  const {session,replies}=fixture();
  replies.push(()=>response(1));
  await session.read();
  let finish;
  replies.push(()=>new Promise(resolve=>{finish=resolve;}));
  const running=session.command("pause");
  assert.equal((await session.read()).code,"busy");
  assert.equal((await session.command("resume")).code,"busy");
  finish(response(2));
  assert.ok((await running).ok);
});

test("a real Firebase account can play before confirming its email; anonymous sessions cannot",async()=>{
 const client={...user("player"),emailVerified:false,isAnonymous:false};
 const session=verifiedSoloSession({currentUser:()=>client,fetchRequest:async()=>response(1)});
 assert.equal((await session.read()).ok,true);
 assert.throws(()=>verifiedSoloSession({currentUser:()=>({...client,isAnonymous:true})}),/signed-in Firebase account/);
});
