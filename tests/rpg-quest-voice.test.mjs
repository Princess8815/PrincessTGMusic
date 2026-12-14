import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readdirSync, statSync} from "node:fs";
import {characterVoice, playerVoiceSample} from "../rpg/script/character.js";
import {attachQuestVoice, availableQuestTracks} from "../rpg/script/quest-voice.js";
import {questVoiceClips} from "../rpg/script/quest-voice-clips.js";
import {essenceQuestAction,TABLET} from "../rpg/script/essence-quest.js";
import {parkQuestAction} from "../rpg/script/theme-park-quest.js";

test("Princess defaults new and existing saves; selected voices resolve bundled media",()=>{
 assert.equal(characterVoice({}),"princess");
 assert.equal(characterVoice({featureState:{themePark:{stage:4}}}),"princess");
 assert.equal(characterVoice({featureState:{characterVoice:"constructor"}}),"princess");
 for(const id of ["princess","neutral","masculine"]){
  const game={featureState:{characterVoice:id}};
  assert.equal(characterVoice(game),id);
  assert.ok(statSync(new URL(playerVoiceSample(id))).size>1000);
  const tablet=essenceQuestAction({...game,inventory:{count:()=>0}},TABLET);
  assert.deepEqual(tablet.voice,["rune-tablet-read","rune-player-"+id]);
  assert.match(tablet.body,/I wonder if Vey/);
 }
});
test("the quest audio catalog matches all 56 bundled tracks",()=>{
 const dir=new URL("../rpg/audio/quests/",import.meta.url);
 const mp3s=readdirSync(dir).filter(f=>f.endsWith(".mp3")).map(f=>f.slice(0,-4)).sort();
 assert.equal(mp3s.length,56);
 assert.deepEqual([...questVoiceClips].sort(),mp3s);
 assert.deepEqual(availableQuestTracks(["park-ending-3a","../private-key","park-ending-3b"]),["park-ending-3a","park-ending-3b"]);
 const q=parkQuestAction({featureState:{},player:{}},"keeper-iris");
 assert.ok(questVoiceClips.has(q.voice));
 assert.match(q.body,/My aunt Juniper/);
 for(const name of mp3s)assert.ok(existsSync(new URL(name+".mp3",dir)));
});
test("dialogue advances in order, stops on close, and replay/mute are player controlled",()=>{
 const prior={Audio:globalThis.Audio,document:globalThis.document,localStorage:globalThis.localStorage};
 let active,frames=[],settings=new Map();
 class Element extends EventTarget {constructor(){super();this.children=[];this.open=true;}append(...els){this.children.push(...els);}setAttribute(k,v){this[k]=v;}remove(){}}
 class Track {
  constructor(){active=this;this.paused=true;}
  pause(){this.paused=true;}
  removeAttribute(){this.src="";}
  play(){this.paused=false;frames.push(this.src.split("/").at(-1));return Promise.resolve();}
 }
 globalThis.Audio=Track;
 globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>new Element()});
 globalThis.localStorage={setItem:(k,v)=>settings.set(k,v)};
 try{
  const d=new Element(),q=attachQuestVoice({audio:{effectsVolume:.61}},d);
  q.play(["park-ending-3a","park-ending-3b"]);
  assert.equal(active.volume,.61);active.onended();
  assert.deepEqual(frames,["park-ending-3a.mp3","park-ending-3b.mp3"]);
  const [replay,toggle]=d.children[0].children;
  toggle.onclick();assert.ok(active.paused);assert.equal(toggle["aria-pressed"],"false");assert.ok([...settings.values()].includes("off"));
  replay.onclick();assert.equal(frames.length,2);
  toggle.onclick();assert.equal(frames.length,3);
  d.open=false;d.dispatchEvent(new Event("close"));assert.ok(active.paused);assert.equal(active.src,"");
 }finally{for(const [k,v] of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
