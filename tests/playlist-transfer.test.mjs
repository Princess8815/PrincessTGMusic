import test from "node:test";
import assert from "node:assert/strict";
import {parsePlaylist,matchPlaylist,exportPlaylist} from "../script/playlist-transfer.mjs";
const catalog=[{key:"audio/a.mp3",title:"A Song",pageId:"a",playable:true},{key:"song:a",title:"A Song",pageId:"a",playable:false},{key:"audio/b.mp3",title:"B!",pageId:"b",playable:true},{key:"audio/c.mp3",title:"B!",pageId:"c",playable:true}];
test("text list preserves order and handles numbered titles",()=>assert.deepEqual(parsePlaylist("2. B!\n1. A Song").tracks.map(x=>x.title),["B!","A Song"]));
test("exact keys round trip in original order with color and name",()=>{const p={name:"Test",color:"#123456",tracks:["audio/c.mp3","audio/a.mp3"]};const parsed=parsePlaylist(exportPlaylist(p,k=>catalog.find(x=>x.key===k)));assert.equal(parsed.name,p.name);assert.equal(parsed.color,p.color);assert.deepEqual(matchPlaylist(parsed.tracks,catalog).matched.map(x=>x.key),p.tracks)});
test("title match prefers playable alias but refuses ambiguous recordings",()=>{const r=matchPlaylist(parsePlaylist("A song\nB\nMissing\nA SONG").tracks,catalog);assert.deepEqual(r.matched.map(x=>x.key),["audio/a.mp3"]);assert.equal(r.ambiguous.length,1);assert.equal(r.unmatched.length,1);assert.equal(r.duplicates.length,1)});
test("unknown keys and arbitrary URLs are never inserted",()=>{const r=matchPlaylist([{key:"https://example.com/music.mp3",title:""}],catalog);assert.equal(r.matched.length,0);assert.equal(r.unmatched.length,1)});
test("malformed and oversized inputs rejected",()=>{for(const x of ["","{broken",JSON.stringify({format:"bad",tracks:["A"]}),JSON.stringify({tracks:[42]}),"x".repeat(1000001),JSON.stringify(Array(1001).fill("A"))])assert.throws(()=>parsePlaylist(x))});
