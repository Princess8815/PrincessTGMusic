import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import assert from "node:assert/strict";
import test from "node:test";
import {civilisationPresenceWithStorage} from "../civilisation-presence.mjs";
import {civilisationService} from "../civilisation.mjs";
import {mountCivilisationPresence} from "../../../script/axolotl-civilisation-presence.mjs";

const now=2_000_000_000;
const active=role=>({fields:{role:{stringValue:role},status:{stringValue:"active"}}});
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec(readFileSync(new URL("../migrations/0006_civilisation_players.sql",import.meta.url),"utf8"));
 let at=now;
 const store={prepare:sql=>({bind:(...args)=>{
  const s=db.prepare(sql);
  return {run:()=>s.run(...args),first:()=>s.get(...args)};
 }})};
 const call=(uid,action,add={},readAccount=async id=>active(id))=>civilisationPresenceWithStorage({store,uid,input:{action,...add},readAccount,clock:()=>at});
 return {call,db,setTime:t=>at=t};
}
test("one row per verified UID across saves and tabs, with real rolling time windows",async()=>{
 const f=fixture();
 await f.call("first","presence-heartbeat",{uid:"spoofed",saveId:"save-a"});
 f.setTime(now+30000);
 await f.call("first","presence-heartbeat",{saveId:"save-b"});
 assert.equal(f.db.prepare("SELECT last_seen_at FROM civilisation_players WHERE uid='first'").get().last_seen_at,now);
 f.setTime(now+60000);
 await f.call("first","presence-heartbeat",{saveId:"save-c"});
 await f.call("second","presence-heartbeat");
 assert.deepEqual(await f.call("owner","presence-counts"),{playing:2,played24h:2,allTime:2});
 f.setTime(now+60000+180001);
 await f.call("third","presence-heartbeat");
 assert.deepEqual(await f.call("owner","presence-counts"),{playing:1,played24h:3,allTime:3});
 f.setTime(now+60000+86_400_001);
 assert.deepEqual(await f.call("owner","presence-counts"),{playing:0,played24h:1,allTime:3});
});

test("counts fail closed for nonowners and anonymous entrypoint requests cannot create rows",async()=>{
 const f=fixture();
 for(const account of [active("admin"),active("user"),{fields:{role:{stringValue:"owner"},status:{stringValue:"suspended"}}},null])
  await assert.rejects(f.call("owner","presence-counts",{},async()=>account),{status:403});
 await assert.rejects(f.call(null,"presence-heartbeat"),{status:401});
 const settings={STORE_MODE:"live",FIREBASE_PROJECT:"test-project",REWARD_FIREBASE_PROJECT:"test-project",ORDERS:{prepare(){assert.fail("unsigned requests never hit the database");}}};
 await assert.rejects(civilisationService(settings,{action:"presence-heartbeat",uid:"forged"}));
 await assert.rejects(civilisationService(settings,{action:"presence-counts",idToken:"not-a-jwt",role:"owner"}));
 assert.deepEqual(await f.call("owner","presence-counts"),{playing:0,played24h:0,allTime:0});
});

class Element{
 constructor(){this.children=[];this.textContent="";this.hidden=false;}
 append(...children){this.children.push(...children);}
 setAttribute(){}
 remove(){}
}
const settle=()=>new Promise(r=>setTimeout(r,0));
test("in-game mount never tracks guests, hides from nonowners, and shows counts only after authorization",async()=>{
 const calls=[],doc={createElement:()=>new Element(),createTextNode:text=>text,visibilityState:"visible",addEventListener(){},removeEventListener(){}};
 const root=Object.assign(new Element(),{ownerDocument:doc,querySelector(){return null;}});
 const win={setInterval:()=>1,clearInterval(){},fetch:async(_url,options)=>{
  const p=JSON.parse(options.body);calls.push(p.action);
  if(p.action==="presence-heartbeat")return new Response("{}");
  return p.idToken==="owner"?Response.json({playing:7,played24h:12,allTime:19}):new Response("{}",{status:403});
 }};
 let playing=true;
 const presence=mountCivilisationPresence(root,{win,isPlaying:()=>playing});
 const panel=root.children[0];
 assert.equal(panel.hidden,true);
 for(const guest of [null,{isAnonymous:true,emailVerified:true,getIdToken:()=>assert.fail("guest token")}]){
  presence.connect(guest);await settle();
 }
 assert.deepEqual(calls,[]);
 presence.connect({emailVerified:false,isAnonymous:false,getIdToken:async()=>"unconfirmed"});await settle();
 assert.deepEqual(calls,["presence-heartbeat"]);
 assert.equal(panel.hidden,true);
 calls.length=0;
 presence.connect({emailVerified:true,getIdToken:async()=>"member"});await settle();
 assert.equal(panel.hidden,true);
 assert.deepEqual(calls,["presence-heartbeat","presence-counts"]);
 playing=false;
 presence.connect({emailVerified:true,getIdToken:async()=>"owner"});await settle();
 assert.deepEqual(calls,["presence-heartbeat","presence-counts","presence-counts"]);
 assert.equal(panel.hidden,false);
 assert.deepEqual(panel.children.map(row=>row.children[0].textContent),["7","12","19"]);
 playing=true;
 presence.activityChanged();await settle();
 assert.deepEqual(calls.slice(-2),["presence-heartbeat","presence-counts"]);
 presence.connect(null);
 assert.equal(panel.hidden,true);
 presence.destroy();
});
