import test from "node:test";
import assert from "node:assert/strict";
import {handleMemberMusic,normalizeMemberMusicManifest} from "./member-music.mjs";
import {withPrincessTGMusicCredit} from "../../script/member-music-credit.mjs";

const version="princesstg-signal-v1", sha="a".repeat(64);
const row={id:"fixture",title:"Creative Fixture",rightsCleared:true,ownerApproved:true,
  watermarkVerified:true,watermarkVersion:version,sha256:sha,format:"mp3",
  objectKey:"approved-watermarked/fixture-"+sha+".mp3"};
const manifest=(tracks=[row])=>({schema:1,tracks});
const req=(path,method="GET")=>new Request("https://preview.invalid"+path,{method});
const makeEnv=({m=manifest(),copy,enabled="1"}={})=>{
 const hits=[];
 const asset=copy===undefined?{body:new Blob(["abc"]).stream(),size:3,customMetadata:{watermarkVersion:version,sha256:sha}}:copy;
 return {hits,MEMBER_MUSIC_PREVIEW_ENABLED:enabled,
  MEMBER_MUSIC_ASSETS:{async get(key){hits.push(key);return key==="approved-music.json"?{size:500,json:()=>m}:asset;}}};
};

test("not a catchall, no storage reads for Flowey and disabled config",async()=>{
 const e=makeEnv({enabled:""});
 assert.equal(await handleMemberMusic(req("/health"),e),null);
 assert.equal((await handleMemberMusic(req("/member-music/fixture"),e,{tier:"Flowey"})).status,403);
 assert.equal((await handleMemberMusic(req("/member-music"),e,{owner:true})).status,503);
 assert.deepEqual(e.hits,[]);
});
test("Aqualily can list and request approved private copy without exposing object paths",async()=>{
 const e=makeEnv(), who={tier:"Aqualily"};
 const list=await handleMemberMusic(req("/member-music"),e,who);
 assert.equal(list.headers.get("Cache-Control"),"private, no-store");
 assert.deepEqual(await list.json(),{tracks:[{id:"fixture",title:"Creative Fixture",attribution:"Music: Creative Fixture · A PrincessTG Creation"}]});
 const r=await handleMemberMusic(req("/member-music/fixture"),e,who);
 assert.equal(r.status,200); assert.equal(r.headers.get("Content-Type"),"audio/mpeg");
 assert.equal(await r.text(),"abc");
 assert.deepEqual(e.hits,["approved-music.json","approved-music.json",row.objectKey]);
});
test("unapproved rows, unknown tracks, duplicate IDs and original URLs cannot fall through",async()=>{
 const e=makeEnv({m:manifest([{...row,ownerApproved:false}])}), who={tier:"marina"};
 assert.deepEqual(normalizeMemberMusicManifest(manifest([row,row])),[]);
 assert.deepEqual(normalizeMemberMusicManifest(manifest([{...row,objectKey:"https://original.example"}])),[]);
 assert.equal((await handleMemberMusic(req("/member-music/fixture"),e,who)).status,404);
 assert.equal((await handleMemberMusic(req("/member-music/https%3A%2F%2Foriginal.example"),e,who)).status,404);
 assert.deepEqual(e.hits,["approved-music.json"]);
});
test("incorrect watermark object metadata or missing file fails closed",async()=>{
 for (const copy of [null,{body:new Blob(["abc"]).stream(),size:3,customMetadata:{sha256:"b".repeat(64),watermarkVersion:version}}]) {
  const r=await handleMemberMusic(req("/member-music/fixture"),makeEnv({copy}),{owner:true});
  assert.equal(r.status,503);
 }
});
test("WAV credit writes a valid RIFF INFO chunk and preserves existing bytes",async()=>{
 const b=Uint8Array.from([82,73,70,70,8,0,0,0,87,65,86,69,1,2,3,4]);
 const old=new Blob([b],{type:"audio/wav"});
 assert.equal(await withPrincessTGMusicCredit(old,[]),old);
 const result=await withPrincessTGMusicCredit(old,[row,row]);
 const out=new Uint8Array(await result.arrayBuffer());
 assert.equal(new DataView(out.buffer).getUint32(4,true),out.length-8);
 assert.deepEqual(out.slice(8,12),b.slice(8,12)); assert.deepEqual(out.slice(-4),b.slice(12));
 assert.match(new TextDecoder().decode(out),/Music: Creative Fixture · A PrincessTG Creation/);
 assert.equal((new TextDecoder().decode(out).match(/A PrincessTG Creation/g)||[]).length,1);
});
