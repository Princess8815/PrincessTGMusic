import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {firestoreSoloBackup,bindSoloCloud,soloCloudBinding,canUseSoloCloud} from "../script/axolotl-civilisation-solo-cloud.mjs";
import {freshCampaign,currentCampaign,SOLO_CONTINUE} from "../script/axolotl-civilisation-solo-campaign.mjs";
import {firebaseSoloAccess,firebaseSoloSession,firebaseSoloUser,memorySoloStorage} from "../script/axolotl-civilisation-firebase-session.mjs";
import {decodeSoloImport,decodeSoloFile,encodeSoloFile,loadSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";

const at=1_800_000_000_000;
function storeFixture(){
 const data=new Map();
 const wrap=value=>({exists:()=>value!==undefined,data:()=>value});
 const sdk={doc:(_,...segments)=>segments.join("/"),getDocFromServer:async key=>wrap(data.get(key)),
  serverTimestamp:()=>({toMillis:()=>at}),runTransaction:async(_,operation)=>{
   const changes=new Map();
   const result=await operation({get:async key=>wrap(data.get(key)),set:(k,v)=>changes.set(k,v)});
   for(const [k,v] of changes)data.set(k,v);
   return result;
  }};
 return {cloud:firestoreSoloBackup(sdk,{}),data,sdk};
}
test("the complete original Solo campaign and long Unicode reports make a lossless cloud round trip",async()=>{
 const {cloud,data}=storeFixture(), old=freshCampaign("easy",at,{hall:8,roads:[0,1,7,21,27]});
 old.capital.resources.wood=12345;
 old.capital.city.lots[28]={id:"house",level:3};
 old.reports={debug:{summary:"🦎".repeat(95_000)}};
 const saved=await cloud.save("owner",old,0);
 assert.ok(saved.parts>=2);assert.equal(saved.revision,1);
 const copy=await cloud.load("owner");
 assert.deepEqual(copy.snapshot,decodeSoloFile(encodeSoloFile(old)));
 assert.match([...data.keys()].join(),/users\/owner\/civilisationSoloBackups/);
 assert.equal(await cloud.load("second"),null);
 old.capital.resources.wood++;
 assert.equal((await cloud.save("owner",old,1)).revision,2);
 assert.equal((await cloud.load("owner")).snapshot.capital.resources.wood,12346);
});
test("stale saves are rejected; a missing or wrong-revision part cannot overwrite local progress",async()=>{
 const {cloud,data}=storeFixture(), old=freshCampaign("normal",at);
 await cloud.save("owner",old,0);
 await assert.rejects(cloud.save("owner",old,0),{code:"solo-cloud-conflict"});
 const part="users/owner/civilisationSoloBackups/continue/parts/00";
 const actual=data.get(part);data.set(part,{...actual,revision:3});
 await assert.rejects(cloud.load("owner"),/incomplete or unreadable/);
 data.set(part,actual);
 assert.equal((await cloud.load("owner")).snapshot.id,old.id);
});
test("old raw campaign exports and older village snapshots open in original Solo, not verified mode",async()=>{
 const old=freshCampaign("normal",at,{hall:8,roads:[0,7,14]});
 old.capital.resources.food=199;old.capital.capitalNote="Keep me";
 const raw=JSON.stringify(old);
 assert.deepEqual(decodeSoloImport(raw),decodeSoloFile(encodeSoloFile(old)));
 const older=JSON.stringify({state:old.capital,empire:{}});
 assert.equal((await loadSoloFile({text:async()=>older,size:older.length})).capital.resources.food,199);
 const storage={getItem:key=>key===SOLO_CONTINUE?raw:null};
 assert.equal(currentCampaign(storage).capital.city.plan.hall,8);
 assert.throws(()=>decodeSoloImport(JSON.stringify({...old,format:"different",server:"verified"})),/a valid Axolotl Civilisation/);
 assert.throws(()=>decodeSoloImport(JSON.stringify({resources:{wood:10}})),/a valid Axolotl Civilisation/);
});
test("autosave binding is scoped to the verified account and original campaign",()=>{
 const data=new Map(), store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 bindSoloCloud(store,"one","my-campaign",4);
 assert.equal(soloCloudBinding(store,"one","my-campaign"),4);
 assert.equal(soloCloudBinding(store,"two","my-campaign"),null);
 assert.equal(soloCloudBinding(store,"one","new-campaign"),null);
 assert.equal(canUseSoloCloud({uid:"one",emailVerified:false}),false);
 assert.equal(canUseSoloCloud({uid:"one",emailVerified:true,isAnonymous:true}),false);
 assert.equal(canUseSoloCloud({uid:"one",emailVerified:true,isAnonymous:false}),true);
 const rules=readFileSync(new URL("../security/firestore.rules",import.meta.url),"utf8");
 assert.ok(rules.includes("match /users/{uid}/civilisationSoloBackups/{slot}"));
 assert.ok(rules.includes("isOwner(uid) && slot in ['continue', 'previous']"));
 assert.ok(rules.includes(".get('sign_in_provider', 'anonymous') != 'anonymous'"));
 assert.ok(rules.includes("header.updatedAt == request.time"));
 assert.ok(rules.includes("match /civilisationVerified/{uid}"));
});

test("Firebase-only launch never overwrites an existing account when migrating a browser game",async()=>{
 const {sdk}=storeFixture(), auth={currentUser:{uid:"owner",emailVerified:false,isAnonymous:false}};
 assert.equal(firebaseSoloUser(auth.currentUser),true);assert.equal(firebaseSoloUser({...auth.currentUser,isAnonymous:true}),false);
 const access=firebaseSoloAccess(sdk,{},auth), memory=memorySoloStorage(), legacy=freshCampaign("easy",at);
 memory.setItem(SOLO_CONTINUE,JSON.stringify(legacy));
 assert.equal(await access.load("owner"),null);
 await access.moveLegacy("owner",memory);
 const loaded=await access.load("owner");assert.equal(loaded.snapshot.id,legacy.id);
 await assert.rejects(access.moveLegacy("owner",memory),{code:"solo-cloud-conflict"});
 assert.equal(memory.getItem(SOLO_CONTINUE),JSON.stringify(legacy));
 const newGame=await access.start("owner","hard",true,loaded);
 assert.equal((await access.load("owner")).snapshot.id,newGame.id);
 const previous=await access.previous.load("owner");assert.equal(previous.snapshot.id,legacy.id);
 const current=await access.load("owner");
 await access.restorePrevious("owner",current,previous);
 assert.equal((await access.load("owner")).snapshot.id,legacy.id);
 assert.equal((await access.previous.load("owner")).snapshot.id,newGame.id);
 await assert.rejects(access.start("owner","easy",true,current),{code:"solo-cloud-conflict"});
 assert.equal((await access.previous.load("owner")).snapshot.id,newGame.id);
});
test("Firebase autosave keeps staged progress when offline and blocks stale tabs",async()=>{
 const {cloud}=storeFixture(), game=freshCampaign("normal",at);
 await cloud.save("owner",game,0);
 const loaded=await cloud.load("owner");
 let offline=true;const statuses=[];
 const session=firebaseSoloSession({store:{save:(...args)=>{if(offline)throw Error("offline");return cloud.save(...args);}},uid:"owner",loaded,onStatus:x=>statuses.push(x)});
 const draft=structuredClone(game);draft.capital.prestige=746;
 assert.ok(session.queue(draft));assert.equal(await session.save(),false);assert.ok(session.pending&&session.failed);
 assert.equal((await cloud.load("owner")).snapshot.capital.prestige,game.capital.prestige);
 offline=false;assert.equal(await session.save(),true);assert.equal(session.pending,false);
 assert.equal((await cloud.load("owner")).snapshot.capital.prestige,746);
 const other=firebaseSoloSession({store:cloud,uid:"owner",loaded});
 assert.ok(other.queue(game));assert.equal(await other.save(),false);assert.ok(other.blocked&&other.pending);
 assert.equal((await cloud.load("owner")).snapshot.capital.prestige,746);assert.deepEqual(statuses,["dirty","saving","retry","saving","saved"]);
});
