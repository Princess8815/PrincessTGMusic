import test from "node:test";
import assert from "node:assert/strict";
import {IdleDeadline,RPG_IDLE_MS} from "../rpg/script/idle-logout.js";
test("sleep counts against a 10 minute deadline and the first input after it cannot extend it",()=>{
 let now=1_000;const clock=new IdleDeadline(()=>now);clock.start();
 now+=RPG_IDLE_MS-1;assert.equal(clock.check(),false);
 now+=1;assert.equal(clock.activity(),false);assert.equal(clock.check(),true);
 now+=1;assert.equal(clock.activity(),false);
 clock.stop();assert.equal(clock.check(),false);clock.start();assert.equal(clock.activity(),true);
});
test("genuine activity before expiry extends the deadline",()=>{
 let now=10;const clock=new IdleDeadline(()=>now);clock.start();
 now+=RPG_IDLE_MS-1;assert.equal(clock.activity(),true);
 now+=RPG_IDLE_MS-1;assert.equal(clock.check(),false);
 now++;assert.equal(clock.check(),true);
});

const {readFile}=await import("node:fs/promises");
const source=await readFile(new URL("../rpg/script/save-manager.js",import.meta.url),"utf8");
// Firebase uses browser module URLs. Evaluate the same class without its imports;
// these tests reach only the deadline and the injected transaction.
const saveSource=source.split(/\r?\n/).filter(line=>!line.startsWith("import ")).join("\n");
const {SaveManager}=await import("data:text/javascript;base64,"+Buffer.from(saveSource).toString("base64"));

test("scheduled saves do not write or restart at the deadline",async()=>{
 const manager=Object.create(SaveManager.prototype);
 manager.game={idleLogout:{expired:()=>true}};
 assert.equal(await manager.save(),false);
 manager.start();
 assert.equal(manager.timer,undefined);
 assert.equal(manager.idleWriteClosed(true),false);
});
test("a background transaction waking at the deadline cannot commit",async()=>{
 const manager=Object.create(SaveManager.prototype);
 let expired=false,writes=0;
 Object.assign(manager,{game:{idleLogout:{expired:()=>expired}},uid:"test",auth:{currentUser:{uid:"test"}},revision:null,
  sdk:{runTransaction:(_db,fn)=>fn({
    get:async()=>{expired=true;return {exists:()=>false,data:()=>undefined};},
    set:()=>{writes++;}
  })}});
 await assert.rejects(manager.write(null),/RPG_IDLE_DEADLINE/);
 assert.equal(writes,0);
});
