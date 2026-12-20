
import assert from "node:assert/strict";
import test from "node:test";
import {
  SOLO_FILE_EXTENSION,SOLO_FILE_FORMAT,encodeSoloFile,decodeSoloFile,loadSoloFile,
  readSoloContinue,writeSoloContinue,saveSoloFile
} from "../script/axolotl-civilisation-solo-files.mjs";

const sample=()=>({
  savedAt:1760000000000,difficulty:"hard",capital:{economyVersion:17,resources:{food:4},city:{plan:{hall:2,roads:[1,3]}}},
  empire:{active:2,cities:[{id:2,state:{resources:{wood:17}}}],medals:{cross:2}},
  ai:{alliance:{members:["newt"]},incoming:[{id:5,target:2,due:1760000050000}]},
  id:"solo-campaign-42",reports:{battles:[{type:"enemy",read:false,text:"Rival raid"}]},
  home:{x:3,y:7,region:2,worldX:16,worldY:38,npc:"b2"}
});

test("Solo file losslessly carries city, layout, empire, incoming attacks and difficulty",async()=>{
  const state=sample();
  const text=encodeSoloFile(state);
  const envelope=JSON.parse(text);
  assert.equal(envelope.format,SOLO_FILE_FORMAT);
  assert.equal(envelope.server,"solo");
  assert.equal(envelope.version,1);
  assert.deepEqual(await loadSoloFile(new Blob([text])),state);
  assert.deepEqual(decodeSoloFile("\uFEFF"+text),state);
  const noDifficulty={...state};delete noDifficulty.difficulty;
  assert.equal(decodeSoloFile(encodeSoloFile(noDifficulty)).difficulty,"normal");
  const lost={...state,capital:null,gameOver:true};
  assert.deepEqual(decodeSoloFile(encodeSoloFile(lost)),lost);
});

test("import refuses incompatible versions, server data, unsafe keys and oversized files",async()=>{
  const valid=JSON.parse(encodeSoloFile(sample()));
  for(const data of ["not-json","{}",JSON.stringify({...valid,server:"multiplayer"}),
    JSON.stringify({...valid,capital:null}),JSON.stringify({...valid,home:{x:64,y:1,region:1}}),
    JSON.stringify({...valid,home:{x:2,y:1,region:1,worldX:42}}),
    JSON.stringify({...valid,difficulty:"anything"}),
    JSON.stringify({...valid,empire:JSON.parse('{"nested":{"__proto__":{"changed":true}}}')})]){
    assert.throws(()=>decodeSoloFile(data),/valid Axolotl/);
  }
  assert.throws(()=>decodeSoloFile(JSON.stringify({...valid,version:500})),/unsupported save format/);
  await assert.rejects(loadSoloFile({size:9*1024*1024,text:()=>{throw Error("must check size before reading");}}),/too large/);
  assert.equal(Object.prototype.changed,undefined);
});

test("Continue refers to the newest snapshot written and ignores malformed storage",()=>{
  const backing=new Map(), storage={getItem:k=>backing.get(k)??null,setItem:(k,v)=>backing.set(k,v)};
  assert.equal(readSoloContinue(storage,"guest"),null);
  writeSoloContinue(storage,"guest",sample());
  const last={...sample(),savedAt:1760001000000,difficulty:"easy"};
  writeSoloContinue(storage,"guest",last);
  assert.deepEqual(readSoloContinue(storage,"guest"),last);
  assert.equal(readSoloContinue(storage,"other account"),null);
  backing.set("guest","not json");
  assert.equal(readSoloContinue(storage,"guest"),null);
});

test("Save As chooses a file; subsequent writes reuse it; cancellation never downloads",async()=>{
  let chosen=0,closed=0;
  const written=[], handle={name:"city.axociv",createWritable:async()=>({write:async data=>written.push(decodeSoloFile(data)),close:async()=>closed++})};
  const win={showSaveFilePicker:async opts=>{
    chosen++;
    assert.match(opts.suggestedName,/\.axociv$/);
    assert.deepEqual(opts.types[0].accept["application/octet-stream"],[SOLO_FILE_EXTENSION]);
    return handle;
  }};
  const first=await saveSoloFile(sample(),{win,filename:"my city"});
  assert.deepEqual(first,{handle,filename:"city.axociv",method:"file"});
  await saveSoloFile({...sample(),difficulty:"easy"},{win,handle:first.handle});
  assert.equal(chosen,1);
  assert.equal(closed,2);
  assert.deepEqual(written.map(s=>s.difficulty),["hard","easy"]);
  win.showSaveFilePicker=async()=>{throw new DOMException("closed","AbortError");};
  assert.equal((await saveSoloFile(sample(),{win})).method,"cancelled");
  assert.equal(written.length,2);
});

test("picker permission failure falls back to a normal downloadable .axociv",async()=>{
  let clicked=false,removed=false,revoked=false,blob;
  const link={click:()=>{clicked=true;},remove:()=>{removed=true;}};
  const win={
    Blob,showSaveFilePicker:async()=>{throw new DOMException("not available","SecurityError");},
    document:{createElement:()=>link,body:{append:()=>{}}},
    URL:{createObjectURL:value=>{blob=value;return "blob:preview";},revokeObjectURL:()=>{revoked=true;}},
    setTimeout:fn=>fn()
  };
  const result=await saveSoloFile(sample(),{win,filename:"my city"});
  assert.deepEqual(result,{handle:null,filename:"my city.axociv",method:"download"});
  assert.equal(link.download,"my city.axociv");
  assert.equal(clicked&&removed&&revoked,true);
  assert.deepEqual(await loadSoloFile(blob),sample());
});

test("an expanded frontier capital round-trips while legacy capitals keep exact coordinates",()=>{
 const encoded=encodeSoloFile({...sample(),worldVersion:2,home:{x:63,y:60,region:1,worldX:318,worldY:302,npc:"b60"}});
 const loaded=decodeSoloFile(encoded);
 assert.equal(loaded.worldVersion,2);
 assert.deepEqual(loaded.home,{x:63,y:60,region:1,worldX:318,worldY:302,npc:"b60"});
 assert.deepEqual(decodeSoloFile(encodeSoloFile({...sample(),home:{x:16,y:16,region:1,worldX:82,worldY:82}})).home,{x:16,y:16,region:1,worldX:82,worldY:82});
});
