import {COMEDY_EPISODES} from "./tv-comedy-lineup.js";

const svgNS="http://www.w3.org/2000/svg";
function node(type,value){
 const item=document.createElement(type);if(value)item.textContent=value;return item;
}
function svg(type,attrs={},parent){
 const element=document.createElementNS(svgNS,type);
 for(const [k,v] of Object.entries(attrs))element.setAttribute(k,String(v));
 parent?.append(element);return element;
}
const actors={
 Marina:{x:172,body:"#ffb9cb",gill:"#f46d9d",mark:"#e96788",eyes:"#472138"},
 Aqualily:{x:352,body:"#8de8f7",gill:"#ffd872",mark:"#3cbdd7",eyes:"#173f67"},
 "Old Fin":{x:523,body:"#91c6ab",gill:"#467f6d",mark:"#5b997f",eyes:"#273934"}
};
const sets={
 permit:{label:"WILLOWFIN • THE FRONT YARD",sky:"#70cbd6",world:"#52875a",ground:"#a1c974",wall:"#f5c77a",roof:"#b6655c"},
 keyboard:{label:"WILLOWFIN • BYTE SHOP",sky:"#323e66",world:"#2e5464",ground:"#a17d63",wall:"#e2a776",roof:"#8b5170"},
 hotel:{label:"WILLOWFIN • GRAND BUCKET HOTEL",sky:"#a29ae7",world:"#5d648f",ground:"#8db6a4",wall:"#f7d297",roof:"#c2697f"}
};
function drawActor(art,name,data){
 const {x,body,gill,mark,eyes}=data,wrap=svg("g",{transform:"translate("+x+" 165)"},art),g=svg("g",{class:"tv-comedy-actor"},wrap);
 svg("ellipse",{cx:0,cy:109,rx:72,ry:11,fill:"#18384f",opacity:.26},wrap);
 wrap.insertBefore(wrap.lastChild,g);
 svg("path",{d:"M24 95 C90 104 101 72 67 62 C92 63 101 85 72 100 C50 116 35 109 24 95",fill:mark},g);
 svg("ellipse",{cx:0,cy:63,rx:57,ry:49,fill:body},g);
 svg("ellipse",{cx:-30,cy:102,rx:21,ry:9,fill:body},g);svg("ellipse",{cx:31,cy:102,rx:21,ry:9,fill:body},g);
 for(const side of [-1,1]){
  const branch=svg("g",{transform:"scale("+side+" 1)"},g);
  for(const [i,dy] of [-34,-13,11].entries()){
   svg("path",{d:"M41 "+(dy+10)+" Q"+(77+i*4)+" "+(dy+15)+" 80 "+(dy-21),fill:"none",stroke:gill,"stroke-width":11,"stroke-linecap":"round"},branch);
   svg("path",{d:"M68 "+(dy-4)+" l-4 -9 m10 3 l7 -10",fill:"none",stroke:gill,"stroke-width":5,"stroke-linecap":"round"},branch);
  }
 }
 svg("ellipse",{cx:0,cy:11,rx:63,ry:47,fill:body,stroke:mark,"stroke-width":2.5},g);
 for(const side of [-1,1]){
  svg("ellipse",{cx:side*25,cy:6,rx:9,ry:12,fill:eyes},g);svg("circle",{cx:side*25-2,cy:2,r:3.2,fill:"#fff"},g);
  svg("ellipse",{cx:side*41,cy:22,rx:10,ry:5,fill:mark,opacity:.66},g);
 }
 const mouth=svg("path",{d:"M-9 26 q9 8 18 0",stroke:eyes,"stroke-width":3.4,fill:"none","stroke-linecap":"round"},g);
 if(name==="Old Fin"){
  svg("path",{d:"M-39 -27 Q-31 -70 0 -54 Q33 -64 40 -27 Z",fill:"#b78c4b"},g);
  svg("ellipse",{cx:0,cy:-28,rx:66,ry:9,fill:"#d4ad69",stroke:"#8b6339","stroke-width":3},g);
 }else if(name==="Marina"){
  // PrincessTG reference: mismatched blue/pink bunches and shoes, glasses, red floral dress.
  const plush=svg("g",{transform:"translate(47 71) rotate(11)","aria-label":"PrincessTG plushie"},g);
  svg("rect",{x:-10,y:24,width:8,height:15,rx:3,fill:"#98cbf0"},plush);
  svg("rect",{x:2,y:24,width:8,height:15,rx:3,fill:"#f7a9c9"},plush);
  svg("ellipse",{cx:-7,cy:39,rx:7,ry:4,fill:"#2e83d4"},plush);
  svg("ellipse",{cx:7,cy:39,rx:7,ry:4,fill:"#eb6aa6"},plush);
  svg("path",{d:"M-11 4 Q0 0 11 4 L18 28 Q0 36 -18 28 Z",fill:"#b92f44",stroke:"#802238","stroke-width":1.6},plush);
  for(const [x,y] of [[-9,19],[7,16],[0,24],[10,27],[-9,28]])svg("circle",{cx:x,cy:y,r:2,fill:"#ffd1a2"},plush);
  svg("path",{d:"M-13 -16 Q-29 -22 -24 -6 Q-30 9 -13 15 L-9 -3Z",fill:"#389fe5"},plush);
  svg("path",{d:"M13 -16 Q29 -22 24 -6 Q30 9 13 15 L9 -3Z",fill:"#f779ae"},plush);
  svg("circle",{cy:-6,r:15,fill:"#ffd2bb",stroke:"#a86567","stroke-width":1.5},plush);
  svg("path",{d:"M-15 -7 Q-16 -24 0 -23 Q17 -24 15 -9 Q7 -13 4 -19 Q-2 -11 -15 -7Z",fill:"#edc28b"},plush);
  for(const x of [-6,6]){svg("circle",{cx:x,cy:-5,r:1.5,fill:"#542246"},plush);svg("rect",{x:x-4.5,y:-8,width:9,height:6,rx:2,fill:"none",stroke:"#542246","stroke-width":1},plush);}
  svg("path",{d:"M-2 -5h4 m-5 6q3 3 6 0",fill:"none",stroke:"#542246","stroke-width":1.1},plush);
 }
 return {g,mouth,eyes};
}
function drawSet(art,key){
 const set=sets[key]??sets.permit;
 svg("rect",{width:700,height:420,fill:set.sky},art);
 svg("circle",{cx:602,cy:56,r:37,fill:"#fff4bf",opacity:.8},art);
 svg("path",{d:"M0 149 Q110 65 241 143 Q359 48 515 154 Q638 105 700 135V420H0Z",fill:set.world},art);
 svg("path",{d:"M0 223 Q135 189 295 226 T700 220V420H0Z",fill:set.ground},art);
 for(const [x,y,size] of [[33,227,10],[85,250,7],[630,251,10],[674,225,8],[306,230,5],[426,258,6]]){
  svg("path",{d:"M"+x+" "+y+"l"+size+" -14 1 13 8 -7 -6 12Z",fill:set.world,opacity:.66},art);
 }
 if(key==="permit"){
  svg("path",{d:"M-15 295 Q90 240 152 271 Q222 307 287 286 Q413 252 491 270 L700 345 V420H0Z",fill:"#cfb893"},art);
  svg("path",{d:"M48 331 Q72 296 154 300 Q208 273 280 306 Q325 345 211 351 Q60 365 48 331Z",fill:"#7ac9db",stroke:"#d1f5f0","stroke-width":3},art);
  svg("path",{d:"M76 329 q47 -21 84 -10 m44 12 q29 -10 55 -10",stroke:"#e6fbff","stroke-width":4,fill:"none",opacity:.48},art);
 }else if(key==="keyboard"){
  svg("rect",{x:90,y:60,width:523,height:213,rx:16,fill:set.wall},art);
  svg("path",{d:"M74 78 L109 49 H594 L633 78Z",fill:set.roof},art);
  svg("rect",{x:261,y:83,width:177,height:64,rx:8,fill:"#214052",stroke:"#5ee3ca","stroke-width":5},art);
  const t=svg("text",{x:350,y:121,"text-anchor":"middle",fill:"#abece1","font-size":20,"font-weight":850},art);t.textContent="BYTE SHOP";
  svg("path",{d:"M30 307 H671 L643 353H51Z",fill:"#b97856",stroke:"#77535b","stroke-width":5},art);
  svg("rect",{x:296,y:253,width:109,height:59,rx:9,fill:"#264056",stroke:"#b1e4db","stroke-width":4},art);
  svg("rect",{x:310,y:265,width:81,height:28,rx:5,fill:"#73c6bb"},art);
 }else{
  svg("ellipse",{cx:382,cy:309,rx:320,ry:75,fill:"#7bc9d9",stroke:"#d7fff0","stroke-width":4},art);
  svg("path",{d:"M263 177h190l-29 115q-64 34-136 0Z",fill:"#b1cad3",stroke:"#637f9b","stroke-width":5},art);
  svg("ellipse",{cx:357,cy:176,rx:97,ry:20,fill:"#daedf2",stroke:"#637f9b","stroke-width":5},art);
  svg("path",{d:"M267 177 Q268 88 354 85 Q442 90 447 177",fill:"none",stroke:"#c8d9dd","stroke-width":10},art);
 }
}
export function comedyCueAt(cues,time){
 let lo=0,hi=cues.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(cues[mid].start<=time)lo=mid+1;else hi=mid;}
 const cue=cues[lo-1];return cue&&time<cue.end?cue:null;
}
export function mountComedy(stage,episode,elapsed,{captions=false}={}){
 const card=node("section");card.className="tv-comedy";
 const art=svg("svg",{viewBox:"0 0 700 420",preserveAspectRatio:"xMidYMid slice","aria-hidden":"true"},card);
 drawSet(art,episode.set);
 const sprites=Object.fromEntries(Object.entries(actors).map(([name,data])=>[name,drawActor(art,name,data)]));
 const top=node("div"),brand=node("strong","GILLS & GRIEVANCES"),location=node("span",sets[episode.set].label);
 top.className="tv-comedy-brand";top.append(brand,location);
 const intro=node("div"),episodeLabel=node("small","WILLOWFIN ORIGINAL • EPISODE "+episode.number),title=node("strong",episode.shortTitle);intro.className="tv-comedy-title";intro.append(episodeLabel,title);
 const line=node("p");line.className="tv-comedy-caption";line.hidden=true;
 const audio=node("audio"),sound=node("button","Enable sound");sound.type="button";sound.className="tv-comedy-sound";sound.hidden=true;
 const started=performance.now(),current=()=>elapsed+(performance.now()-started)/1000;
 audio.preload="metadata";audio.src=new URL("../assets/comedy/"+episode.audio,import.meta.url).href;
 card.append(top,intro,line,audio,sound);stage.append(card);
 let running=true,frame,last,shot=-1,lastMouth="",lastSpeaking;
 function listen(){if(!running)return;if(audio.readyState>=1&&Math.abs(audio.currentTime-current())>.7)audio.currentTime=Math.min(audio.duration-.01,current());void audio.play().then(()=>sound.hidden=true,()=>{if(running)sound.hidden=false;});}
 sound.onclick=listen;audio.addEventListener("loadedmetadata",listen,{once:true});audio.addEventListener("error",()=>{sound.hidden=false;sound.textContent="Sound unavailable";sound.disabled=true;},{once:true});
 function animate(){
  const now=performance.now();
  if(!running)return;
  const time=audio.paused?current():audio.currentTime;
  const cue=comedyCueAt(episode.cues,time);
  const block=Math.floor(time/60),camera=block%6;
  if(camera!==shot){shot=camera;art.setAttribute("viewBox",["0 0 700 420","-12 28 645 387","48 21 632 379","0 0 700 420","31 9 658 395","0 0 700 420"][camera]);}
  const showIntro=time<=6,showLine=captions&&!!cue&&time>=6;
  if(intro.hidden===showIntro)intro.hidden=!showIntro;if(line.hidden===showLine)line.hidden=!showLine;
  if(cue!==last){line.textContent=cue?(cue.name?cue.name+": ":"")+cue.text:"";last=cue;}
  const speaking=cue?.name??"",mouth=speaking&&Math.floor(now/110)%3?speaking:"";
  if(speaking!==lastSpeaking||mouth!==lastMouth){
   for(const [name,sprite] of Object.entries(sprites)){
    sprite.g.classList.toggle("is-speaking",name===speaking);
    sprite.mouth.setAttribute("d",mouth===name?"M-8 25 q8 -5 16 0 q-8 13 -16 0Z":"M-9 26 q9 8 18 0");sprite.mouth.setAttribute("fill",mouth===name?sprite.eyes:"none");
   }
   lastMouth=mouth;lastSpeaking=speaking;
  }
  frame=setTimeout(animate,83);
 }
 animate();
 function dispose(){running=false;clearTimeout(frame);audio.pause();audio.removeAttribute("src");audio.load();}
 dispose.resumeSound=listen;dispose.setCaptions=on=>{captions=on;if(!on)line.hidden=true;};return dispose;
}
export {COMEDY_EPISODES};
