import {attachQuestVoice} from "./quest-voice.js";
import {achievementEvent} from "./achievements.js";
import {openBoardwalkStinger} from "./boardwalk-stinger.js";
import {showQuestCelebration} from "./quest-celebration.js";

export const BOARDWALK_CHAPTER="boardwalk_last_lantern";
const title="The Last Lantern";
const clues=["brass-ticket","night-ledger","sealed-letter"];
const reads=[
 ["A ticket for no one","A cold brass ticket reads ONE RIDER · AFTER CLOSING. The date is the night Juniper disappeared. The ride box is blank. A lantern is stamped where the guest’s name should go. Beside the ticket, four little claw marks cross a single long print. Whoever left it had a perfectly straight heel."],
 ["The night ledger","The attendant signed the Serpent Wheel empty, but the machinery ran one more cycle. Someone scraped out the last entry. Whoever wrote EMPTY over it pressed so hard that the new letters went through the page. They don’t match the attendant’s hand. A note in Juniper’s hand says, ‘Try the private dock if the lights go out.’"],
 ["The unopened letter","The letter is addressed ‘To whoever keeps the lights on after me.’ The dock latch hangs open. Its screwheads are bright where a tool stripped away the rust, and there’s a thin stripe of machine oil on the boards. Inside is a sketch of the Founder’s Lantern wired to the old signal post, and a warning: ‘If the bell rings twice, look for the other key. Don’t follow the boat.’"]
];
const progress=[
 "Talk to Iris Tidemark inside the Starlight Boardwalk entrance.",
 "Look for Juniper’s brass ticket by the midway.",
 "Check the night ledger beside the east service path.",
 "Read the sealed letter on the private dock.",
 "Bring what you found back to Iris.",
 "Iris entrusted me with the Founder’s Lantern. It activates the old signal post. Juniper is still missing, and the park doesn’t have a new owner yet."
];
const gameIds=new Set(["ring-toss","water-race","lanterns"]);
const rideIds=new Set(["star-coaster","moon-wheel","lily-carousel","willow-log-flume","rapids-rafts","serpent-wheel-slide"]);
const safeIds=(v,set)=>[...new Set(Array.isArray(v)?v.filter(id=>set.has(id)):[])];
export function parkProgress(g){
 const raw=g.featureState?.themePark??{},stage=Math.max(0,Math.min(5,Number.isInteger(raw.stage)?raw.stage:0));
 return {stage,signal:stage===5&&raw.signal===true,rides:safeIds(raw.rides,rideIds),games:safeIds(raw.games,gameIds),wins:safeIds(raw.wins,gameIds)};
}
function write(g,next){g.featureState??={};g.featureState.themePark=next;g.renderQuest?.();void g.saves?.save();}
export function parkJournal(g){
 const q=parkProgress(g);
 return {id:BOARDWALK_CHAPTER,name:"Starlight Boardwalk I: "+title,status:q.stage===5?"completed":q.stage===0?"unstarted":"started",
  startNpc:"keeper-iris",start:"Iris Tidemark at Starlight Boardwalk. Follow the signs outside the village.",
  parkTarget:q.stage>=1&&q.stage<=3?clues[q.stage-1]:"keeper-iris",
  notes:[...progress.slice(0,q.stage+1),...(q.signal?["The signal answered with two bells and revealed a duplicate claim stamp under Juniper’s. Whose name was scraped away? The boardwalk’s story isn’t over."]:[])]};
}
export function parkQuestAction(g,id){
 const q=parkProgress(g),index=clues.indexOf(id);
 if(id==="keeper-iris"){
  if(q.stage===0){write(g,{...q,stage:1});return {heading:"Iris Tidemark",voice:"park-iris-start",body:"My aunt Juniper opened this boardwalk so every axolotl would have somewhere to go after dark. Then she disappeared before the morning shift. The night she vanished, I heard the wheel start up after I’d taken the switch key home. I thought I must have left it in the lock. It was still in my coat. I can keep the gates open, but I can’t leave the entrance. Would you look for her brass ticket on the midway? No fighting. Just listen to what the park tells you."};}
  if(q.stage===4){
   write(g,{...q,stage:5});
   if(!g.player.completedQuests?.includes(BOARDWALK_CHAPTER))(g.player.completedQuests??=[]).push(BOARDWALK_CHAPTER);
   achievementEvent(g,"parkQuest");void g.saves?.save();
   return {complete:true,heading:title,voice:"park-iris-complete",body:"Iris gave you the Founder’s Lantern. It can read the old signal post. Iris checks the switch key in her pocket again. “If somebody could run the wheel without this, I don’t think we’re looking for someone who worked here.”"};
  }
  return {heading:"Iris Tidemark",replay:q.stage===5,voice:q.stage===5?"park-iris-after":"park-iris-stage-"+q.stage,body:q.stage===5?"The Lantern is yours to keep. I’ll watch the gates while you check the old signal post. We can’t settle who owns this place until we know who holds the other key.":progress[q.stage]};
 }
 if(id==="founders-signal"){
  if(q.stage<5)return {heading:"Old signal post",voice:"park-signal-dark",body:"The post is dark. Someone carved a little lantern into the housing where a tool would fit."};
  if(!q.signal){write(g,{...q,signal:true});achievementEvent(g,"parkSignal");}
  return {heading:"The Founder’s Lantern",voice:"park-signal-awake",body:"Your lantern wakes the post. Two bells. Beneath Juniper’s ownership stamp is a second mark with the name scraped away. A blue light blinks across the water and goes out."};
 }
 if(index<0)return null;
 if(q.stage===0||q.stage<index+1)return {heading:"An odd detail",voice:q.stage===0?"park-clue-before":"park-iris-stage-"+q.stage,body:q.stage===0?"Ask Iris at the entrance before moving anything.":progress[q.stage]};
 if(q.stage===index+1)write(g,{...q,stage:q.stage+1});
 return {heading:reads[index][0],voice:["park-clue-ticket","park-clue-ledger","park-clue-letter"][index],body:reads[index][1],hint:progress[Math.max(q.stage,index+2)]};
}
export function openParkStory(g,id){
 if(document.querySelector("dialog[open]"))return false;
 document.getElementById("boardwalk-story")?.remove();
 const info=parkQuestAction(g,id);if(!info)return false;
 g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
 if(info.complete){showQuestCelebration(g,{name:title,description:info.body,rewards:[{icon:"✦",label:"Founder’s Lantern",detail:"Permanently unlocks the hidden signal at the old post."},{icon:"★",label:"1 Quest Point",detail:"Chapter 1 of the Starlight Boardwalk ownership series"}]});const celebration=document.getElementById("quest-celebration");attachQuestVoice(g,celebration).play(info.voice);celebration.addEventListener("close",()=>openBoardwalkStinger(g),{once:true});return true;}
 const d=document.createElement("dialog");d.id="boardwalk-story";d.className="game-dialog boardwalk-story";d.setAttribute("aria-labelledby","boardwalk-story-title");
 const h=document.createElement("h2"),p=document.createElement("p"),done=document.createElement("button");h.id="boardwalk-story-title";h.textContent=info.heading;p.textContent=info.body;done.type="button";done.className="menu-button primary";done.textContent="Continue";
 d.append(h,p);if(info.hint){const hint=document.createElement("p");hint.className="boardwalk-story-hint";hint.textContent=info.hint;d.append(hint);}d.append(done);document.body.append(d);
 const voice=attachQuestVoice(g,d);
 if(info.replay){const replay=document.createElement("button");replay.type="button";replay.className="menu-button";replay.textContent="Replay ending";replay.onclick=()=>{voice.stop();d.close();d.remove();openBoardwalkStinger(g);};d.append(replay);}
 done.onclick=()=>{voice.stop();d.close();d.remove();};d.addEventListener("close",()=>{d.remove();g.clearKeys();if(!document.querySelector("dialog[open]"))g.canvas?.focus();},{once:true});d.showModal();voice.play(info.voice);done.focus();g.audio?.playEffect("interact");return true;
}
export function creditParkRide(g,id){
 if(!rideIds.has(id))return;
 const q=parkProgress(g);achievementEvent(g,"parkRides");
 if(!q.rides.includes(id)){q.rides.push(id);achievementEvent(g,"parkRideVariety");}
 if(id==="serpent-wheel-slide")achievementEvent(g,"parkSlide");write(g,q);
}
export function creditParkGame(g,{id,won}){
 if(!gameIds.has(id))return;
 const q=parkProgress(g);
 if(!q.games.includes(id)){q.games.push(id);achievementEvent(g,"parkGameVariety");}
 if(won===true&&!q.wins.includes(id)){q.wins.push(id);achievementEvent(g,"parkGameWins");}
 write(g,q);
}
