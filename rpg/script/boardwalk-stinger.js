import {attachQuestVoice} from "./quest-voice.js";
// A short illustrated post-credit scene. Text advances on demand, so it is
// readable without audio and won't race the player through the reveal.
export const BOARDWALK_STINGER = [
 {caption:"Across the water, after closing",description:"Two humans lean over a table in a dark boathouse. The Boardwalk glimmers through the window.",quote:"“They rescued Juniper, the Boardwalk’s owner. She’s back with the axolotls.”",view:"0 0 640 300"},
 {caption:"The second mark",description:"A gloved hand moves a brass token from the private dock to the village on a map.",quote:"“I know. Do they have the Founder’s Lantern?”",view:"138 125 384 180"},
 {caption:"Two bells",description:"One human folds the map. The other snuffs the lamp as a second bell rings across the water.",quote:"“They have it.” The second human lets the bell fade. “The bait is set.”",view:"54 10 552 259"}
];
const art=`
<defs>
 <linearGradient id="bw-sea" x2="0" y2="1"><stop stop-color="#283258"/><stop offset="1" stop-color="#10192c"/></linearGradient>
 <radialGradient id="bw-lamp"><stop stop-color="#ffd383" stop-opacity=".52"/><stop offset="1" stop-color="#d68a30" stop-opacity="0"/></radialGradient>
 <linearGradient id="bw-wood" x2="0" y2="1"><stop stop-color="#604135"/><stop offset="1" stop-color="#2b201e"/></linearGradient>
</defs>
<rect fill="#171924" width="640" height="310"/>
<rect fill="#3a3039" x="208" y="18" width="224" height="163" rx="9"/>
<rect fill="url(#bw-sea)" x="216" y="26" width="208" height="145" rx="5"/>
<circle cx="383" cy="58" r="20" fill="#c5d6e4" opacity=".8"/>
<path fill="#252b49" d="M215 98q44-18 90 2t119-12v83H215Z"/>
<path fill="none" stroke="#9eb3c0" opacity=".55" d="M219 126h62m51 7h88m-198 11h42m83 11h65"/>
<path fill="none" stroke="#d3ab77" d="M245 112h150m-102 0v-28m-19 9h39m-18-9a18 18 0 1 1 .01 0"/>
<path fill="none" stroke="#523c43" stroke-width="6" d="M320 22v152m-106-87h212"/>
<circle cx="292" cy="99" r="4" fill="#7eddf6"/>
<!-- Long-limbed human figures: faces, hair, shoulders and gloved hands. -->
<path fill="#302c42" d="M65 208q-.5-65 43-91l42-13 34 22q44 26 54 85Z"/>
<path fill="#a77768" d="M132 102l-1 23 22 9 18-14-2-23Z"/>
<path fill="#b68972" d="M119 65q22-30 50-9l12 21 13 14-12 6-5 17-20 2-24-20Z"/>
<path fill="#242232" d="M119 87q-13-5-12-19 3-24 34-28 30-4 38 17l-4 12-15-11-16 15-5 17Z"/>
<path fill="none" stroke="#543f41" stroke-width="2" d="M169 75l8 2m-2 24l8-1"/>
<path fill="#3e303b" d="M409 209q11-68 55-91l32-17 43 15q45 23 52 92Z"/>
<path fill="#997365" d="M479 94l-1 28 20 12 22-13 1-30Z"/>
<path fill="#b58b75" d="M518 58q-20-24-47-1l-12 21-14 10 12 6 7 17 23 2 22-17Z"/>
<path fill="#292536" d="M516 84q22-9 13-28-6-12-27-16l-14 3-17-3-8 10 4 10 27 1 13 29Z"/>
<path fill="none" stroke="#674f4e" stroke-width="2" d="M464 75l7-1m-12 29l8-2"/>
<path fill="url(#bw-wood)" stroke="#8d6750" stroke-width="2" d="M72 207l497-1 66 94H0Z"/>
<path fill="#bd9b6d" stroke="#dfbb87" stroke-width="2" d="M204 217l241-1 30 60-315 2Z"/>
<path fill="none" stroke="#577d88" stroke-width="10" d="M434 222q-124 2-104 28t-103 20"/>
<path fill="none" stroke="#795443" stroke-width="2" stroke-dasharray="4 4" d="M224 239q46 15 77 21t88-15"/>
<path fill="none" stroke="#705143" stroke-width="3" d="M368 240h24l-1-14m-185 23v-11l9-6 10 6v12Z"/>
<path fill="#302c42" d="M92 157q46 12 121 67l-18 24q-66-47-109-56Z"/>
<path fill="#3e303b" d="M525 150q-69 43-119 70l17 23q61-23 113-56Z"/>
<path fill="#302734" d="M405 220q-22 4-35 16l8 9 20-2 7 6 19-7Z"/>
<circle data-boardwalk-token cx="372" cy="242" r="7" fill="#e6b669" stroke="#6a442d" stroke-width="2"/>
<g data-boardwalk-light>
 <circle cx="314" cy="197" r="114" fill="url(#bw-lamp)"/>
 <path fill="#d2b47a" stroke="#855237" stroke-width="3" d="M304 183l-5 27h29l-5-27Zm-3-1 12-13 14 13Z"/>
 <path fill="#fff1bc" d="M313 206q-5-4 2-17 6 12 1 17Z"/>
</g>`;

export function openBoardwalkStinger(g){
 if(!g.active||document.querySelector("dialog[open]"))return false;
 const d=document.createElement("dialog"), heading=document.createElement("h2"), media=document.createElementNS("http://www.w3.org/2000/svg","svg"), quote=document.createElement("p"), next=document.createElement("button"), skip=document.createElement("button");
 d.id="boardwalk-stinger";d.className="game-dialog boardwalk-story";
 d.style.cssText="width:min(46rem,92vw);max-height:90dvh;overflow:auto;background:#171924;color:#f3e5ce;text-align:center";
 heading.id="boardwalk-stinger-caption";d.setAttribute("aria-labelledby",heading.id);
 media.setAttribute("role","img");media.style.cssText="display:block;width:100%;aspect-ratio:640/300;border-radius:.6rem;background:#0f121d";media.innerHTML=art;
 quote.setAttribute("aria-live","polite");quote.style.minHeight="2.8em";
 next.type=skip.type="button";next.className="menu-button primary";skip.className="menu-button";skip.textContent="Skip scene";
 d.append(heading,media,quote,next,skip);
 const voice=attachQuestVoice(g,d);
 let beat=0;
 function render(){
  const shot=BOARDWALK_STINGER[beat];
  voice.play([["park-ending-1"],["park-ending-2"],["park-ending-3a","park-ending-3b"]][beat]);
  heading.textContent=shot.caption;media.setAttribute("viewBox",shot.view);media.setAttribute("aria-label",shot.description);quote.textContent=shot.quote;
  media.querySelector("[data-boardwalk-token]").setAttribute("cx",beat===0?"372":"224");
  media.querySelector("[data-boardwalk-light]").style.opacity=beat===2?".15":"1";
  if(!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)media.animate?.([{opacity:.32},{opacity:1}],{duration:550});
  next.textContent=beat===BOARDWALK_STINGER.length-1?"Return to the Boardwalk":"Continue";
 }
 next.onclick=()=>{if(beat===BOARDWALK_STINGER.length-1){voice.stop();d.close();}else{beat++;render();}};
 skip.onclick=()=>{voice.stop();d.close();};
 d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus();},{once:true});
 g.clearKeys();document.body.append(d);d.showModal();render();next.focus();return true;
}
