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
 if(info.inspect||!info.voice){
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
 const next=button("Continue",true),cancel=info.action?button("Not now"):null,replay=onReplay?button("Replay ending"):null;
 d.append(actions);
 const voice=attachQuestVoice(game,d),turns=conversationTurns(game,info);
 let current=0;
 const close=()=>{voice.stop();if(d.open)d.close();d.remove();};
 const show=()=>{
  const turn=turns[current],last=current===turns.length-1;
  line.dataset.speaker=turn.kind;speaker.hidden=!turn.speaker;speaker.textContent=turn.speaker;
  line.hidden=!turn.text;caption.textContent=turn.text;caption.setAttribute("aria-label",turn.speaker?turn.speaker+": "+turn.text:turn.text);
  next.textContent=last?info.button??(info.complete?"Finish conversation":"Continue"):"Next line";
  hint.hidden=!last||!info.hint;hint.textContent=last?info.hint??"":"";
  if(cancel)cancel.hidden=!last;
  if(replay)replay.hidden=!last;
  voice.play(turn.clip,{text:turn.text,actor:turn.fallback});
 };
 next.onclick=()=>{if(current<turns.length-1){current++;show();return;}close();if(info.action)info.action();onFinish?.();};
 if(cancel)cancel.onclick=close;
 if(replay)replay.onclick=()=>{close();onReplay();};
 // An explicit Back can skip finished-quest chatter without losing its
 // celebration. External closings such as sign-out must not open new dialogs.
 d.addEventListener("cancel",e=>{if(info.complete){e.preventDefault();close();onFinish?.();}});
 d.addEventListener("close",()=>{d.remove();game.clearKeys();if(!document.querySelector("dialog[open]"))game.canvas?.focus();},{once:true});
 document.body.append(d);d.showModal();show();next.focus();game.audio?.playEffect("interact");
 return true;
}
