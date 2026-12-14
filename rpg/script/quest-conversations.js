import {runeClipId} from "./rune-dialogue-v3.js";
import {characterVoice} from "./character.js";
import {attachQuestVoice} from "./quest-voice.js";

const scenes={
 "rune-vey-tablet": [
  [
   "vey",
   "talk-rune-vey-tablet-1",
   "You came back with dirt on both sleeves. Find something?"
  ],
  [
   "player",
   "talk-rune-vey-tablet-2",
   "A broken tablet. Four grooves run toward the missing half."
  ],
  [
   "vey",
   "talk-rune-vey-tablet-3",
   "I thought those grooves caught rain. Take that sketch to Elowen. She keeps the maps from before the roads."
  ]
 ],
 "rune-elowen-book": [
  [
   "elowen",
   "talk-rune-elowen-book-1",
   "May I turn your sketch? I don’t think those are letters."
  ],
  [
   "player",
   "talk-rune-elowen-book-2",
   "Could they be channels? They all lean toward the break."
  ],
  [
   "elowen",
   "talk-rune-elowen-book-3",
   "Wait. Windwork and Waystones has a drawing like this. Take it to Vey. Tell her I expect this one back."
  ]
 ],
 "rune-vey-book": [
  [
   "vey",
   "talk-rune-vey-book-east-1",
   "The bowl in this drawing looks like the one in the east chamber. Except for that piece in the middle."
  ],
  [
   "player",
   "talk-rune-vey-book-2",
   "It has grain. Could we make another?"
  ],
  [
   "vey",
   "talk-rune-vey-book-3",
   "We can try. Bring me one log. I’ll enchant it, and you can fletch the spindle."
  ]
 ],
 "rune-vey-scroll": [
  [
   "vey",
   "talk-rune-vey-scroll-1",
   "This scroll’s a teleport spell. The destination is the part I can’t read."
  ],
  [
   "player",
   "talk-rune-vey-scroll-2",
   "Can you cast it without knowing where I’ll land?"
  ],
  [
   "vey",
   "talk-rune-vey-scroll-3",
   "Yes. I can bring you back, too. Get a weapon and pickaxe, then tell me when you’re ready. I’ll work on the locator."
  ]
 ],
 "rune-vey-report-intro": [
  [
   "vey",
   "talk-rune-vey-report-intro-1",
   "You’re back. What was on the other side?"
  ],
  [
   "player",
   "talk-rune-vey-report-intro-2",
   "Three sealed rooms. Then a vein of essence that wouldn’t stay still."
  ],
  [
   "vey",
   "talk-rune-vey-report-intro-3",
   "Essence? Watch the needle. It’s been pulling west since I repaired it."
  ]
 ],
 "rune-vey-complete": [
  [
   "vey",
   "talk-rune-vey-complete-1",
   "Is that what the altar made?"
  ],
  [
   "player",
   "talk-rune-vey-complete-2",
   "An Air Rune. I went in with a piece of rock, and came out with this."
  ],
  [
   "vey",
   "talk-rune-vey-complete-3",
   "And we nearly left the tablet in the dirt. How many other altars have we walked right past?"
  ]
 ],
 "park-iris-start": [
  [
   "iris",
   "talk-park-iris-start-1",
   "Juniper never missed opening. The night she vanished, I heard the wheel turn after closing. The switch key was in my coat."
  ],
  [
   "player",
   "talk-park-iris-start-2",
   "Could somebody have borrowed it without you noticing?"
  ],
  [
   "iris",
   "talk-park-iris-start-3",
   "The pocket was buttoned. Start at the midway. She punched a brass ticket every night, even when nobody rode."
  ]
 ],
 "park-iris-stage-2": [
  [
   "player",
   "talk-park-iris-stage-2-1",
   "The ticket said one rider. It didn’t say which ride."
  ],
  [
   "iris",
   "talk-park-iris-stage-2-2",
   "The ledger will. It’s beside the east service path. Juniper made us write down every run."
  ]
 ],
 "park-iris-complete": [
  [
   "player",
   "talk-park-iris-complete-1",
   "Someone scraped out a ledger entry and forced the dock latch. Juniper left a drawing and a warning: don’t follow the boat."
  ],
  [
   "iris",
   "talk-park-iris-complete-2",
   "She used to tell me that when I was little. I thought she just meant the current."
  ],
  [
   "player",
   "talk-park-iris-complete-3",
   "The drawing shows how to wake the signal post. Do you still have the lantern?"
  ],
  [
   "iris",
   "talk-park-iris-complete-4",
   "Right here. Take it. If the bell rings twice, look for the other key. I’ll stay by the gate."
  ]
 ]
};
const speakers={vey:"Vey",elowen:"Elowen",iris:"Iris",player:"You"};
const sceneKey=info=>Array.isArray(info.voice)?info.voice[0]:info.voice;
const readSingle=(body)=>{
 const quotes=[...body.matchAll(/“([^”]+)”/g)].map(match=>match[1]);
 return quotes.length?quotes.join(" "):body;
};
export function conversationTurns(game,info){
 if(info.turns){
  const voice=characterVoice(game);
  return info.turns.map(([actor,text],index)=>actor==="action"?{speaker:"",text,kind:"action",clip:null,fallback:null}:{
   speaker:speakers[actor],text,kind:actor==="player"?"player":"npc",
   clip:runeClipId(info.script,index,actor,voice),fallback:actor==="player"?voice:speakers[actor]
  });
 }

 if(info.silent)return [{speaker:"",kind:"action",text:info.body??"",clip:null}];
 const key=sceneKey(info), scene=Object.hasOwn(scenes,key)?scenes[key]:null;
 if(scene){
  const turns=scene.map(([actor,base,text])=>({speaker:speakers[actor],kind:actor==="player"?"player":"npc",text,fallback:actor==="player"?characterVoice(game):speakers[actor],clip:base+(actor==="player"?"-"+characterVoice(game):"")}));
  if(key==="rune-vey-report-intro"){
   const clip=info.voice[1];
   const options={
    "rune-vey-report-crafted":"You’ve already made an Air Rune? Bring me one. I’d like to see it.",
    "rune-vey-report-banked":"Withdraw your locator from the bank. Take some essence and see where it leads.",
    "rune-vey-report-standard":"Take some of that essence with you and see where this leads. If you came back empty-handed, I can send you down again."
   };
   if(Object.hasOwn(options,clip))turns.push({speaker:"Vey",kind:"npc",text:options[clip],clip});
  }
  return turns;
 }
 const body=info.body??"";
 if(info.inspect||!info.voice&&!info.npc){
  const actor=characterVoice(game);
  const clip=typeof info.voice==="string"?info.voice+"-"+actor:null;
  return [{speaker:"You",text:body,clip,kind:"player",fallback:actor}];
 }
 return [{speaker:info.heading,text:readSingle(body),clip:info.voice,kind:"npc",fallback:info.heading}];
}

export function openQuestConversation(game,info,{id,onFinish,onReplay}={}){
 const d=document.createElement("dialog"),title=document.createElement("h2"),line=document.createElement("section");
 d.id=id;d.className="game-dialog boardwalk-story quest-conversation";
 title.id=id+"-title";d.setAttribute("aria-labelledby",title.id);title.textContent=info.heading;
 const speaker=document.createElement("strong"),caption=document.createElement("p"),hint=document.createElement("p");
 speaker.className="quest-conversation-speaker";caption.className="quest-conversation-caption";hint.className="boardwalk-story-hint";
 line.setAttribute("aria-live","polite");line.setAttribute("aria-atomic","true");line.append(speaker,caption);d.append(title,line,hint);
 const actions=document.createElement("div");actions.className="quest-conversation-actions";
 const button=(text,primary=false)=>{const b=document.createElement("button");b.type="button";b.className="menu-button"+(primary?" primary":"");b.textContent=text;actions.append(b);return b;};
 const explicit=Array.isArray(info.choices)?info.choices:null;
 const automatic=info.automatic||info.button==="Continue";
 const legacy=!explicit&&info.action&&!automatic;
 const choices=explicit??(legacy?[{label:info.button??"Continue",action:info.action,finish:true},{label:info.cancelLabel??"Not now"}]:onReplay?[{label:"Close conversation",finish:true}]:[]);
 const options=choices.filter(choice=>typeof choice.label==="string").map((choice,i)=>({choice,button:button(choice.label,i===0)}));
 const replay=onReplay?button("Replay ending"):null;
 d.append(actions);
 const voice=attachQuestVoice(game,d),turns=conversationTurns(game,info);
 if(!turns.length)turns.push({text:"",kind:"action"});
 const cue=document.createElement("p");cue.className="quest-conversation-input";d.append(cue);
 let current=0,finished=false;
 const close=()=>{voice.stop();if(d.open)d.close();d.remove();};
 const commit=(action,finish=false)=>{
  if(finished)return;finished=true;close();action?.();if(finish)onFinish?.();
 };
 const show=()=>{
  const turn=turns[current],last=current===turns.length-1,selecting=last&&(options.length>0||!!replay);
  line.dataset.speaker=turn.kind;speaker.hidden=!turn.speaker;speaker.textContent=turn.speaker??"";
  const text=turn.text??"";caption.textContent=text;caption.setAttribute("aria-label",turn.speaker?turn.speaker+": "+text:text);
  line.hidden=!text;line.dataset.advances=selecting?"false":"true";
  hint.hidden=!last||!info.hint;hint.textContent=last?info.hint??"":"";
  actions.hidden=!selecting;for(const {button:b} of options)b.hidden=!selecting;
  if(replay)replay.hidden=!last;
  d.dataset.questTurns=selecting?"choices":"dialogue";
  cue.textContent=selecting?"A / Enter: Select   ·   B / Esc: Back":"A / Enter   ·   B / Esc: Back";
  if(selecting)(options[0]?.button??replay)?.focus();
  else{d.tabIndex=-1;d.focus({preventScroll:true});}
  voice.play(turn.kind==="action"?null:turn.clip,turn.kind==="action"?null:{text,actor:turn.fallback});
 };
 const forward=()=>{
  if(current<turns.length-1){current++;show();return;}
  if(d.dataset.questTurns==="choices")return;
  commit(info.onContinue??(automatic?info.action:null),true);
 };
 const back=()=>{
  if(current>0){current--;show();return;}
  // Back at the first line only exits. It never applies a selected choice.
  if(info.complete&&!explicit)commit(null,true);
  else commit(null,false);
 };
 for(const {choice,button:b} of options)b.onclick=()=>commit(choice.action,choice.finish===true);
 if(replay)replay.onclick=()=>commit(onReplay);
 line.onclick=forward;
 d.questTurnInput={forward,back};
 d.addEventListener("keydown",e=>{
  if(e.repeat||d.dataset.questTurns==="choices"||e.target?.matches?.("button,input,select,textarea"))return;
  if(e.key==="Enter"||e.key===" "){e.preventDefault();forward();}
  else if(e.key==="Backspace"||e.key==="ArrowLeft"){e.preventDefault();back();}
 });
 d.addEventListener("cancel",e=>{e.preventDefault();back();});
 d.addEventListener("close",()=>{d.remove();game.clearKeys();if(!document.querySelector("dialog[open]"))game.canvas?.focus();},{once:true});
 document.body.append(d);d.showModal();show();game.audio?.playEffect("interact");
 return true;
}
