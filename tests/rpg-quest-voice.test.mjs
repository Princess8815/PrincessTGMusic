import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readdirSync, statSync} from "node:fs";
import {characterVoice, playerVoiceSample} from "../rpg/script/character.js";
import {attachQuestVoice, availableQuestTracks, bindQuestVoiceToggle} from "../rpg/script/quest-voice.js";
import {questVoiceClips} from "../rpg/script/quest-voice-clips.js";
import {essenceQuestAction,TABLET,SORCERER} from "../rpg/script/essence-quest.js";
import {conversationTurns,openQuestConversation} from "../rpg/script/quest-conversations.js";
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
  assert.equal(tablet.voice,null);
  assert.match(tablet.body,/grooves converge/);
  const vey=essenceQuestAction({...game,featureState:{...game.featureState,essenceQuest:{version:2,stage:1}},inventory:{count:()=>0}},SORCERER);
  const turns=conversationTurns(game,vey);
  assert.deepEqual(turns.map(t=>t.speaker),["Vey","You","Vey"]);
  assert.equal(turns[1].clip,"talk-rune-vey-tablet-2-"+id);
  assert.ok(questVoiceClips.has(turns[1].clip));
  assert.match(turns[1].text,/A broken tablet/);
 }
});
test("the quest audio catalog matches all 103 bundled tracks",()=>{
 const dir=new URL("../rpg/audio/quests/",import.meta.url);
 const mp3s=readdirSync(dir).filter(f=>f.endsWith(".mp3")).map(f=>f.slice(0,-4)).sort();
 assert.equal(mp3s.length,103);
 assert.deepEqual([...questVoiceClips].sort(),mp3s);
 assert.deepEqual(availableQuestTracks(["park-ending-3a","../private-key","park-ending-3b"]),["park-ending-3a","park-ending-3b"]);
 const q=parkQuestAction({featureState:{},player:{}},"keeper-iris");
 assert.ok(questVoiceClips.has(q.voice));
 const opening=conversationTurns({},q);
 assert.deepEqual(opening.map(t=>t.speaker),["Iris","You","Iris"]);
 assert.ok(opening.every(t=>questVoiceClips.has(t.clip)));
 const clue=parkQuestAction({featureState:{themePark:{stage:1}},player:{}},"brass-ticket");
 assert.equal(conversationTurns({},clue)[0].clip,null);
 assert.doesNotMatch(clue.body,/human/i);
 for(const name of mp3s)assert.ok(existsSync(new URL(name+".mp3",dir)));
});
test("dialogue advances in order, stops on close, and replay/mute are player controlled",()=>{
 const prior={Audio:globalThis.Audio,document:globalThis.document,localStorage:globalThis.localStorage};
 let active,frames=[],settings=new Map();
 class Element extends EventTarget {constructor(){super();this.children=[];this.open=true;this.dataset={};}append(...els){this.children.push(...els);}setAttribute(k,v){this[k]=v;}remove(){}}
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
  const [replay]=d.children[0].children;
  assert.equal(d.children[0].children.length,1);const toggle=new Element();bindQuestVoiceToggle(toggle);
  toggle.onclick();assert.ok(active.paused);assert.equal(toggle["aria-pressed"],"false");assert.ok([...settings.values()].includes("off"));
  replay.onclick();assert.equal(frames.length,2);
  toggle.onclick();assert.equal(frames.length,2);replay.onclick();assert.equal(frames.length,3);
  d.open=false;d.dispatchEvent(new Event("close"));assert.ok(active.paused);assert.equal(active.src,"");
 }finally{for(const [k,v] of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});


test("conversation captions advance by speaker and replay does not advance the scene",()=>{
 const prior={Audio:globalThis.Audio,document:globalThis.document,localStorage:globalThis.localStorage};
 const audioPaths=[];let opened;
 class Element extends EventTarget {
  constructor(){super();this.children=[];this.open=false;this.dataset={};this.hidden=false;}
  append(...els){this.children.push(...els);}
  setAttribute(){} remove(){} focus(){} matches(){return false;}
  showModal(){opened=this;this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event("close"));}
 }
 class Track {pause(){} removeAttribute(){} play(){audioPaths.push(this.src.split("/").at(-1));return Promise.resolve();}}
 globalThis.Audio=Track;globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>new Element(),body:new Element(),querySelector:()=>opened?.open?opened:null});
 globalThis.localStorage={setItem(){}};
 try{
  let finished=0;
  openQuestConversation({clearKeys(){},featureState:{characterVoice:"neutral"}},{heading:"Vey",voice:"rune-vey-tablet",body:"unused",complete:true},{id:"test-convo",onFinish:()=>{finished++;}});
  const [,line,,actions,voice]=opened.children;
  assert.equal(line.children[0].textContent,"Vey");
  const next=actions.children[0];
  const y=new Event("keydown",{cancelable:true});Object.defineProperty(y,"key",{value:"Y"});opened.dispatchEvent(y);
  assert.deepEqual(audioPaths,["talk-rune-vey-tablet-1.mp3","talk-rune-vey-tablet-1.mp3"]);
  voice.children[0].onclick();
  assert.equal(line.children[0].textContent,"Vey");
  next.onclick();assert.equal(line.children[0].textContent,"You");
  assert.equal(audioPaths.at(-1),"talk-rune-vey-tablet-2-neutral.mp3");
  next.onclick();assert.equal(line.children[0].textContent,"Vey");assert.equal(finished,0);
  next.onclick();assert.equal(finished,1);
 }finally{for(const [k,v] of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
