import characterSlots from "../rpg-exchange-functions/character-slots.cjs";
import characterNames from "../rpg-exchange-functions/character-names.cjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {tradeable} from "../rpg/script/exchange-eligibility.js";
import {QUEST_ITEMS} from "../rpg/script/item-stacking.js";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const items=JSON.parse(read("../rpg/json/items.json"));
const catalog=JSON.parse(read("../rpg-exchange-functions/catalog.json"));
const blocked=new Set([
 ...QUEST_ITEMS,
 ...Object.entries(items).filter(([,v])=>v.questItem||v.category==="Quest").map(([id])=>id),
 ...Object.entries(catalog).filter(([,v])=>v.questItem||v.category==="Quest").map(([id])=>id)
]);

test("all quest items in either item list are hidden in the exchange, while ordinary items remain tradeable",()=>{
 assert.ok(blocked.size>=5);
 for(const id of blocked){
  assert.ok(Object.hasOwn(items,id),id+" must exist in the game catalogue");
  assert.equal(tradeable(id,items[id]),false,id);
 }
 assert.equal(tradeable("wood",items.wood),true);
 assert.equal(tradeable("coin",items.coin),false);
});

test("the exchange server rejects both offer types for every quest item before touching escrow",async()=>{
 const user={data:()=>({status:"active",role:"user"})},empty={exists:false,data:()=>undefined};
 const saved={exists:true,data:()=>({revision:"test-revision",state:{position:{mapId:"outside",x:2040,y:-1848},inventory:{coins:10,unlockedSlots:10,slots:Array(10).fill(null)}}})};
 const snapshots=new Map([["users/test-user",user],["users/test-user/rpgSaves/character",saved]]);
 let writes=0;
 const write=()=>{writes++;throw new Error("Unwanted escrow write");};
 const db={doc:name=>name,collection:name=>({doc:key=>name+"/"+key}),runTransaction:fn=>fn({get:async key=>snapshots.get(key)??empty,set:write,update:write,delete:write})};
 class HttpsError extends Error{constructor(code,msg){super(msg);this.code=code;}}
 const modules={
  "firebase-admin/app":{initializeApp(){}},
  "firebase-admin/firestore":{getFirestore:()=>db},
  "firebase-functions/v2/https":{onCall:(_,f)=>f,HttpsError},
  "node:crypto":{},
  "./catalog.json":catalog,
  "./character-slots.cjs":characterSlots,
  "./character-names.cjs":characterNames,
  "./bowling-score.cjs":{},
  "./bowling-career.cjs":()=>{},
  "./easy-death.cjs":()=>({}),
  "./bowling-room.cjs":()=>{}
 };
 const exports={};
 vm.runInNewContext(read("../rpg-exchange-functions/index.js"),{require:n=>{assert.ok(Object.hasOwn(modules,n),n);return modules[n];},exports,structuredClone},{filename:"rpg-exchange-functions/index.js"});
 for(const id of blocked)for(const side of ["buy","sell"]){
  await assert.rejects(()=>exports.rpgExchange({auth:{uid:"test-user"},data:{action:"post",slot:0,id,side,qty:1,price:1,revision:"test-revision"}}),{code:"invalid-argument",message:"Invalid offer."},id+" "+side);
 }
 snapshots.set("users/test-user/rpgSaves/character2",{...saved,data:()=>({...saved.data(),state:{...saved.data().state,features:{characterMode:{iron:true}}}})});
 await assert.rejects(()=>exports.rpgExchange({auth:{uid:"test-user"},data:{action:"list",saveId:"character2"}}),{code:"permission-denied"});
 await assert.rejects(()=>exports.rpgExchange({auth:{uid:"test-user"},data:{action:"list",saveId:"character4"}}),{code:"invalid-argument"});
 assert.equal(writes,0);
});
