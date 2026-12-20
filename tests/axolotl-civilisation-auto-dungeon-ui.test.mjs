import test from "node:test";
import assert from "node:assert/strict";
import {describeAutoDungeon} from "../script/axolotl-civilisation-auto-dungeon-ui.mjs";
import {decodeSoloFile,encodeSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";

test("the dungeon screen explains the exact saved party and why it stopped or waits",()=>{
 const plan={origin:3,status:"active",level:1,troops:{warrior:30,archer:5},nextAt:300000};
 const ctx={now:0,origin:"City 2",dungeonName:"The Mudgate"};
 assert.match(describeAutoDungeon(null,ctx),/exact troop counts/);
 assert.match(describeAutoDungeon(plan,ctx),/The Mudgate from City 2 .*30 warrior, 5 archer.*5:00/);
 assert.match(describeAutoDungeon({...plan,status:"waiting",reason:"march"},ctx),/Waiting for the current march/);
 assert.match(describeAutoDungeon({...plan,status:"stopped",reason:"troops"},ctx),/Stopped: .*Not enough troops/);
 assert.match(describeAutoDungeon(plan,{...ctx,paused:true}),/^Paused:/);
});

test("original Solo backups remember only a validated plan with a real origin",()=>{
 const save={id:"fixture",difficulty:"easy",savedAt:1_000_000,capital:{},empire:{},ai:{}};
 const plan={origin:42,status:"waiting",reason:"restocking",level:1,troops:{warrior:30},nextAt:1_300_000};
 assert.deepEqual(decodeSoloFile(encodeSoloFile({...save,autoDungeon:plan})).autoDungeon,plan);
 assert.ok(!Object.hasOwn(decodeSoloFile(encodeSoloFile(save)),"autoDungeon"));
 assert.ok(!Object.hasOwn(decodeSoloFile(encodeSoloFile({...save,autoDungeon:{...plan,origin:-1}})),"autoDungeon"));
});
