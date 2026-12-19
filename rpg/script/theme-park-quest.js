import {openQuestConversation} from "./quest-conversations.js";
import {achievementEvent} from "./achievements.js";
import {openBoardwalkStinger} from "./boardwalk-stinger.js";
import {showQuestCelebration} from "./quest-celebration.js?v=one-point-1";

export const BOARDWALK_CHAPTER="boardwalk_last_lantern";
const title="The Last Lantern";
const clues=["brass-ticket","night-ledger","sealed-letter"];
const reads=[
 ["A ticket for no one","A cold brass ticket reads ONE RIDER · AFTER CLOSING. The date is the night Juniper disappeared. The ride box is blank. A lantern is stamped where the guest’s name should go. Beside the ticket, four little claw marks cross a single long print. Whoever left it had a perfectly straight heel."],
 ["The night ledger","The attendant signed the Serpent Wheel empty, but the machinery ran one more cycle. Someone scraped out the last entry. Whoever wrote EMPTY over it pressed so hard that the new letters went through the page. They don’t match the attendant’s hand. A note in Juniper’s hand says, ‘Try the private dock if the lights go out.’"],
 ["The unopened letter","The letter is addressed ‘To whoever keeps the lights on after me.’ The dock latch hangs open. Its screwheads are bright where a tool stripped away the rust, and there’s a thin stripe of machine oil on the boards. Inside is a sketch of the Founder’s Lantern wired to the old signal post, and a warning: ‘If the bell rings twice, look for the other key. Don’t follow the boat.’"]
];
// The first look is visible even when Iris hasn't sent you to this clue.
// Save deeper reads for the active step, preserving both the mystery and its recorded voice.
const firstLooks={
 "brass-ticket":{
  heading:"Brass Admission Ticket",
  body:"A rectangular brass pass rests on the midway counter. Its punched corner is worn smooth, and a tiny lantern is stamped into the metal."
 },
 "night-ledger":{
  heading:"Night Attendant's Ledger",
  body:"A green cloth ledger lies open to ruled columns for ride, time, and attendant. A red ribbon holds the place; a brass clip keeps the sea breeze from turning the pages."
 },
 "sealed-letter":{
  heading:"Sealed Letter",
  body:"An ivory envelope sits on a shelf beside the dock railing. Sea air has curled its corners, but the dark red wax seal is still whole."
 }
};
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
const irisReminders={
 1:["park-iris-reminder-midway","No luck yet? Try the midway. Juniper kept her brass ticket close, even on nights the rides ran empty."],
 2:["park-iris-reminder-ledger","After closing? That doesn't belong on a ticket. Check the night ledger by the east service path. Juniper wrote down every extra run."],
 3:["park-iris-reminder-dock","The private dock? Juniper never let guests out there. If her note pointed you there, she wanted someone to look."],
 beforeSignal:["park-iris-after","The Lantern is yours to keep. I’ll watch the gates while you check the old signal post. We can’t settle who owns this place until we know who holds the other key."],
 afterSignal:["park-iris-signal-answered","A second mark? Juniper always told me hers was the only one. I wonder why someone went to the trouble of scraping off the name."]
};
const safeIds=(v,set)=>[...new Set(Array.isArray(v)?v.filter(id=>set.has(id)):[])];
export function parkProgress(g){
 const raw=g.featureState?.themePark??{},stage=Math.max(0,Math.min(5,Number.isInteger(raw.stage)?raw.stage:0));
 return {stage,signal:stage===5&&raw.signal===true,rides:safeIds(raw.rides,rideIds),games:safeIds(raw.games,gameIds),wins:safeIds(raw.wins,gameIds)};
}
function write(g,next){g.featureState??={};g.featureState.themePark=next;g.renderQuest?.();void g.saves?.save();}
export function parkJournal(g){
 const q=parkProgress(g);
 return {id:BOARDWALK_CHAPTER,name:"Starlight Boardwalk I: "+title,status:q.stage===5?"completed":q.stage===0?"unstarted":"started",
  startNpc:"keeper-iris",start:"Iris Tidemark at the Starlight Boardwalk entrance, northwest of Willowfin.",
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
   return {complete:true,heading:"Iris Tidemark",voice:"park-iris-complete",body:"Iris gave you the Founder’s Lantern. It can read the old signal post. Iris checks the switch key in her pocket again. “If somebody could run the wheel without this, I don’t think we’re looking for someone who worked here.”"};
  }
  const [voice,body]=irisReminders[q.stage===5?(q.signal?"afterSignal":"beforeSignal"):q.stage];
  return {heading:"Iris Tidemark",replay:q.stage===5,voice,body};
 }
 if(id==="founders-signal"){
  if(q.stage<5)return {heading:"Old signal post",inspect:true,voice:"park-signal-dark",body:"The post is dark. Someone carved a little lantern into the housing where a tool would fit.",hint:"Salt has whitened the metal below the dark signal glass."};
  if(!q.signal){write(g,{...q,signal:true});achievementEvent(g,"parkSignal");}
  return {heading:"The Founder’s Lantern",inspect:true,voice:"park-signal-answer",body:"Two bells. Beneath Juniper’s ownership stamp is a second mark with the name scraped away. A blue light blinks across the water and goes out."};
 }
 if(index<0)return null;
 if(q.stage<index+1)return {...firstLooks[id],inspect:true,silent:true,hint:progress[q.stage]};
 if(q.stage===index+1)write(g,{...q,stage:q.stage+1});
 return {heading:reads[index][0],inspect:true,voice:["park-clue-ticket","park-clue-ledger","park-clue-letter"][index],body:reads[index][1],hint:progress[Math.max(q.stage,index+2)]};
}
export function parkActionChoice(g,id){
 const q=parkProgress(g);
 return id==="founders-signal"&&q.stage===5&&!q.signal?{heading:"Old signal post",body:"Below the dark glass, your lantern fits into the carved socket.",button:"Raise the lantern"}:null;
}
export function openParkStory(g,id){
 return showParkStory(g,id,true);
}
function showParkStory(g,id,promptAction){

 if(document.querySelector("dialog[open]"))return false;
 document.getElementById("boardwalk-story")?.remove();
 const prompt=promptAction?parkActionChoice(g,id):null;
 const info=prompt?{...prompt,silent:true,action:()=>showParkStory(g,id,false)}:parkQuestAction(g,id);if(!info)return false;
 g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
 const onFinish=info.complete?()=>{
  showQuestCelebration(g,{name:title,description:"Iris gave you the Founder’s Lantern.",rewards:[{icon:"✦",label:"Founder’s Lantern",detail:"Unlocks the hidden signal at the old post."}]});
  document.getElementById("quest-celebration").addEventListener("close",()=>openBoardwalkStinger(g),{once:true});
 }:null;
 return openQuestConversation(g,info,{id:"boardwalk-story",onFinish,onReplay:info.replay?()=>openBoardwalkStinger(g):null});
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
