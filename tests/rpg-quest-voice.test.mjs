import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readdirSync, statSync} from "node:fs";
import {characterVoice, playerVoiceSample} from "../rpg/script/character.js";
import {attachQuestVoice, availableQuestTracks, bindQuestVoiceToggle} from "../rpg/script/quest-voice.js";
import {questVoiceClips} from "../rpg/script/quest-voice-clips.js";
import {essenceQuestAction,essenceActionChoice,openEssenceQuest,TABLET,FOCUS,SORCERER} from "../rpg/script/essence-quest.js";
import {conversationTurns,openQuestConversation} from "../rpg/script/quest-conversations.js";
import {runeRecordingManifest} from "../rpg/script/rune-dialogue-v3.js";
import {parkQuestAction,parkActionChoice} from "../rpg/script/theme-park-quest.js";

test("Princess defaults new and existing saves; selected voices resolve bundled media",()=>{
 assert.equal(characterVoice({}),"princess");
 assert.equal(characterVoice({featureState:{themePark:{stage:4}}}),"princess");
 assert.equal(characterVoice({featureState:{characterVoice:"constructor"}}),"princess");
 for(const id of ["princess","neutral","masculine"]){
  const game={featureState:{characterVoice:id}};
  assert.equal(characterVoice(game),id);
  assert.ok(statSync(new URL(playerVoiceSample(id))).size>1000);
  const tablet=essenceQuestAction({...game,inventory:{count:()=>0}},TABLET);
  assert.equal(tablet.script,"tablet");
  assert.equal(tablet.choices[0].label,"Start The Missing Rune");
  const reading=conversationTurns(game,tablet)[0];
  assert.equal(reading.speaker,"You");
  assert.equal(reading.clip,"rewrite-rune-tablet-1-"+id);
  assert.match(reading.text,/Around the maze the ball will fall/);
  const vey=essenceQuestAction({...game,featureState:{...game.featureState,essenceQuest:{version:3,stage:1}},inventory:{count:k=>Number(k==="quest_broken_focus_spindle")}},SORCERER);
  const turns=conversationTurns(game,vey);
  assert.deepEqual(turns.map(t=>t.speaker),["You","","Vey"]);
  assert.equal(turns[0].clip,"rewrite-rune-find-1-"+id);
  assert.equal(turns[1].clip,null);
  assert.match(turns[0].text,/found this in the ruins/);
  assert.ok(runeRecordingManifest().some(x=>x.id===reading.clip&&x.text===reading.text));

 }
});
test("the quest audio catalog matches every bundled track",()=>{
 const dir=new URL("../rpg/audio/quests/",import.meta.url);
 const mp3s=readdirSync(dir).filter(f=>f.endsWith(".mp3")).map(f=>f.slice(0,-4)).sort();
 assert.deepEqual([...questVoiceClips].sort(),mp3s);
 assert.deepEqual(availableQuestTracks(["park-ending-3a","../private-key","park-ending-3b"]),["park-ending-3a","park-ending-3b"]);
 const live=runeRecordingManifest();assert.equal(live.length,63);for(const {id} of live)assert.ok(questVoiceClips.has(id),id);
 const q=parkQuestAction({featureState:{},player:{}},"keeper-iris");
 assert.ok(questVoiceClips.has(q.voice));
 const opening=conversationTurns({},q);
 assert.deepEqual(opening.map(t=>t.speaker),["Iris","You","Iris"]);
 assert.ok(opening.every(t=>questVoiceClips.has(t.clip)));
 const clue=parkQuestAction({featureState:{themePark:{stage:1}},player:{}},"brass-ticket");
 assert.equal(conversationTurns({},clue)[0].clip,"park-clue-ticket-princess");
 assert.doesNotMatch(clue.body,/human/i);
 for(const name of mp3s)assert.ok(existsSync(new URL(name+".mp3",dir)));
});
test("recorded quest voices default on, with replay and mute under player control",()=>{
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
  const toggle=new Element();bindQuestVoiceToggle(toggle);
  assert.equal(toggle["aria-pressed"],"true");
  q.play(["park-ending-3a","park-ending-3b"]);
  assert.equal(d.children[0].hidden,false);
  assert.equal(active.volume,.61);active.onended();
  assert.deepEqual(frames,["park-ending-3a.mp3","park-ending-3b.mp3"]);
  const [replay]=d.children[0].children;
  assert.equal(d.children[0].children.length,1);
  toggle.onclick();assert.ok(active.paused);assert.equal(toggle["aria-pressed"],"false");assert.ok([...settings.values()].includes("off"));
  assert.equal(d.children[0].hidden,true);replay.onclick();assert.equal(frames.length,2);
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
 globalThis.Audio=Track;globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>new Element(),body:new Element(),getElementById:()=>null,querySelector:()=>opened?.open?opened:null});
 globalThis.localStorage={setItem(){}};
 try{
  let finished=0;
  openQuestConversation({clearKeys(){},featureState:{characterVoice:"neutral"}},{heading:"Vey",voice:"rune-vey-tablet",body:"unused",complete:true},{id:"test-convo",onFinish:()=>{finished++;}});
  const [,line,,actions,voice]=opened.children;
  assert.equal(line.children[0].textContent,"Vey");
  assert.equal(actions.hidden,true);
  assert.equal(actions.children.length,0);
  const next=opened.questTurnInput.forward;
  const y=new Event("keydown",{cancelable:true});Object.defineProperty(y,"key",{value:"Y"});opened.dispatchEvent(y);
  assert.deepEqual(audioPaths,["talk-rune-vey-tablet-1.mp3","talk-rune-vey-tablet-1.mp3"]);
  voice.children[0].onclick();
  assert.equal(line.children[0].textContent,"Vey");
  next();assert.equal(line.children[0].textContent,"You");
  assert.equal(audioPaths.at(-1),"talk-rune-vey-tablet-2-neutral.mp3");
  opened.questTurnInput.back();assert.equal(line.children[0].textContent,"Vey");assert.equal(finished,0);
  next();next();assert.equal(line.children[0].textContent,"Vey");assert.equal(finished,0);
  next();assert.equal(finished,1);
  const game={clearKeys(){},featureState:{characterVoice:"neutral"},inventory:{count:()=>0}};
  const before=audioPaths.length;
  assert.equal(openEssenceQuest(game,TABLET),true);
  const [_,tablet,__,choices]=opened.children;
  const action=choices.children[0];
  assert.equal(action.textContent,"Start The Missing Rune");
  assert.equal(choices.hidden,false);
  assert.match(tablet.children[1].textContent,/Around the maze the ball will fall/);
  opened.questTurnInput.forward();
  assert.equal(game.featureState.essenceQuest,undefined);
  action.onclick();
  assert.equal(game.featureState.essenceQuest.stage,1);
  assert.match(opened.children[1].children[1].textContent,/Maybe I should look around/);
  assert.ok(audioPaths.length>=before);
  opened.close();

 }finally{for(const [k,v] of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});


test("Vey chats without a quest prompt while waiting, and other quest follow-ups stay relevant",()=>{
 const g={featureState:{essenceQuest:{version:3,stage:1}},inventory:{count:k=>Number(k==="quest_broken_focus_spindle")}};
 const opening=essenceQuestAction(g,SORCERER);
 assert.equal(conversationTurns(g,opening).length,3);opening.onContinue();
 for(let n=0;n<2;n++){
  const [line]=conversationTurns(g,essenceQuestAction(g,SORCERER));
  assert.match(line.text,/kettle/);
  assert.equal(line.speaker,"Sorcerer Vey");
 }
 for(const [stage,clue] of [[1,/midway/],[2,/night ledger/],[3,/private dock/]]){
  const game={player:{},featureState:{themePark:{stage}}};
  for(let n=0;n<2;n++){
   const [line,...rest]=conversationTurns(game,parkQuestAction(game,"keeper-iris"));
   assert.deepEqual(rest,[]);
   assert.match(line.text,clue);
   assert.equal(game.featureState.themePark.stage,stage);
  }
 }
 const game={player:{},featureState:{themePark:{stage:5,signal:true}}};
 assert.match(conversationTurns(game,parkQuestAction(game,"keeper-iris"))[0].text,/^A second mark/);
});

test("unrecorded lines stay text-only even with recorded voices enabled",()=>{
 const args=["Audio","document","speechSynthesis","SpeechSynthesisUtterance"];
 const before=Object.fromEntries(args.map(k=>[k,globalThis[k]]));
 const calls=[];
 class El extends EventTarget {
  constructor(){super();this.children=[];this.dataset={};this.open=true;}
  append(...els){this.children.push(...els);}
  setAttribute(k,v){this[k]=v;} remove(){}
 }
 globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>new El()});
 globalThis.speechSynthesis={getVoices:()=>[{name:"Local",lang:"en-US",localService:true}],speak:()=>calls.push("speech")};
 globalThis.SpeechSynthesisUtterance=class {};
 globalThis.Audio=class {constructor(){calls.push("audio");}};
 try{
  const toggle=new El();bindQuestVoiceToggle(toggle);
  assert.equal(toggle["aria-pressed"],"true");
  const d=new El(),q=attachQuestVoice({audio:{effectsVolume:.4}},d);
  q.play("missing-example-clip",{actor:"masculine",text:"Read the whole clue."});
  assert.equal(d.children[0].hidden,true);
  d.children[0].children[0].onclick();
  assert.deepEqual(calls,[]);
  d.dispatchEvent(new Event("close"));
 }finally{for(const [k,v] of Object.entries(before))if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test("fit spindle and raise lantern are silent choices; clue captions resolve all voices",()=>{
 assert.equal(essenceActionChoice({featureState:{essenceQuest:{version:2,stage:6}},inventory:{count:()=>1}},FOCUS).button,"Fit the spindle");
 const game={player:{},notify(){},featureState:{themePark:{stage:5}}};
 const choice=parkActionChoice(game,"founders-signal");
 assert.equal(choice.button,"Raise the lantern");
 assert.equal(game.featureState.themePark.signal,undefined);
 assert.deepEqual(conversationTurns(game,{...choice,silent:true}),[{speaker:"",kind:"action",text:"",clip:null}]);
 const signal=parkQuestAction(game,"founders-signal");
 assert.equal(game.featureState.themePark.signal,true);
 assert.match(signal.body,/^Two bells/);
 assert.equal(parkActionChoice(game,"founders-signal"),null);
 const band=["rune-tablet-observe","rune-tablet-close","rune-focus-socket","rune-focus-seated","rune-focus-awake","rune-focus-pack","park-clue-ticket","park-clue-ledger","park-clue-letter","park-signal-dark","park-signal-answer"];
 for(const base of band)for(const choice of ["princess","masculine","neutral"]){
  const [line]=conversationTurns({featureState:{characterVoice:choice}},{inspect:true,body:"A clue.",voice:base});
  assert.ok(questVoiceClips.has(line.clip),line.clip);
 }
});


test("legacy and current explicit voice mutes survive the default correction",async()=>{
 const old=globalThis.localStorage;
 try{
  for(const [i,settings] of [
   {"axolotl-rpg:quest-voices":"off"},
   {"axolotl-rpg:recorded-quest-voices":"off","axolotl-rpg:quest-voices":"on"},
   {"axolotl-rpg:quest-voices":"off","axolotl-rpg:recorded-quest-voices":"on"},
   {}
  ].entries()){
   globalThis.localStorage={getItem:k=>settings[k]??null};
   const {bindQuestVoiceToggle:bind}=await import("../rpg/script/quest-voice.js?mute-fixture="+i);
   const toggle={setAttribute(k,v){this[k]=v;}};bind(toggle);
   assert.equal(toggle["aria-pressed"],String(i>=2));
  }
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
