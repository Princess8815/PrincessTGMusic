import {collectibleCard} from "./realm-collectibles.mjs";
import {CARDS,BY_ID} from "./realm-cards.js";
import {auth,db} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,getDocFromServer,runTransaction,serverTimestamp,collection,getDocsFromServer,onSnapshot,setDoc,deleteDoc} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {LEAGUES,UPGRADE_KEYS,emptyProgress,enemyCastle,upgradeCost,ownedCards,validDeck,reward} from "./realm-campaign.js";
import {cardArt} from "./realm-art.js";
import {createGame,beginTurn,endTurn,play,move,assign,repair,demolish,discard,overHand,capacity,botTurn,RES,RULES,checkWin,placementError,makeDeck} from "./realm-engine.js";
const $=id=>document.getElementById("realm-"+id);
let online=null,onlineBusy=false,onlineTimer=null,onlineGeneration=0;
let game=null,hand=-1,tile=-1,assigning=false,botTimer=null,handPage=0;
let progress=null,draftDeck=[],arenaLevel=0,pendingArena=0;
let starter=null,starterReady=false,starterBusy=false,starterEpoch=0;
const starterRef=uid=>doc(db,"users",uid,"realmSettings","starter");
function syncStarter(){ $("style").disabled=!starterReady||starterBusy||starter!==null; $("start").disabled=!starterReady||starterBusy; if(starter!==null)$("style").value=String(starter); }
const status=s=>{$("status").textContent=s;};
const node=(tag,text)=>{let n=document.createElement(tag);n.textContent=text;return n;};
function card(id,index=-1){let c=BY_ID[id],n=node("button","");n.type="button";n.className="realm-card ptg-theme-exempt"+(index===hand&&index>=0?" selected":"");n.dataset.rarity=c.rarity;n.dataset.cardType=c.type;const meta=node("small",c.id+" · "+c.rarity+" · "+c.type);meta.className="realm-card-meta";const title=node("strong",c.name);title.className="realm-card-title";const art=node("div","");art.className="realm-card-art";if(c.id==="201"){const img=node("img","");img.src="../assets/realm/phoenix.svg";img.alt=c.name;img.style.cssText="width:100%;height:100%;object-fit:contain";art.append(img);}else if(c.image&&/^data:image\/(webp|png|jpeg);base64,/.test(c.image)){const img=node("img","");img.src=c.image;img.alt=c.name;img.style.cssText="width:100%;height:100%;object-fit:contain";art.append(img);}else art.innerHTML=cardArt(c);n.append(title,art,meta);
 if(c.type==="unit")n.append(node("span","Food "+c.food+" · upkeep "+c.upkeep),node("span","HP "+c.hp+" · ATK "+c.attack+" · DEF "+c.defense+" · range "+c.range),node("small",c.traits.join(", ")+(c.requires?" · Requires "+BY_ID[c.requires].name:"")));
 if(c.type==="building")n.append(node("span",c.effect+" · "+(c.resource||"")),node("small",Object.entries(c.levels[0].cost).filter(x=>x[1]).map(x=>x.join(" ")).join(" · ")),node("small","Build "+c.levels[0].time+" turn(s)"));
 if(c.type==="resource")n.append(node("span",c.effect),node("small",Object.entries(c.amounts).filter(x=>x[1]).map(x=>x.join(" ")).join(" · ")));
 if(index>=0)n.onclick=()=>{if(!human())return;if(hand===index){cancelSelection();return;}hand=index;tile=-1;assigning=false;if(c.type==="resource"){if(online){sendOnline("play",hand,-1);return;}if(play(game,hand,-1)){hand=-1;status("Resource card played.");}else status(placementError(game,hand,-1)||"Cannot play this resource.");}else status("Selected "+c.name+". Choose a highlighted tile, or click this card again to cancel.");render();};else n.disabled=true;return n;}
function human(){return game&&game.active===0&&game.winner===null&&!onlineBusy;}
function cancelSelection(){if(!human())return;hand=-1;tile=-1;assigning=false;status("Selection cleared. Choose another card or unit.");render();}
function render(){if(!game)return;let g=game;if(g.winner!==null&&arenaLevel&&!g.rewardHandled){g.rewardHandled=true;if(g.winner===0){const result=reward(progress,g,arenaLevel);progress=result.next;saveProgress();drawCampaign();status("Arena victory! Loot: "+result.loot.map(id=>BY_ID[id].name).join(", ")+" · Remaining resources +1 each banked.");}else status("Arena defeat. Replay to try again.");}if(g.winner!==null&&!g.bannerShown){g.bannerShown=true;showResult(g.winner===0,arenaLevel?$("status").textContent:"");}for(let p=0;p<2;p++){let a=g.players[p],cap=capacity(g,p);const bar=$(p?"enemy":"player");const castle=node("strong","♜ "+(p?"Enemy":"Your")+" castle · "+Math.max(0,a.castle)+"/"+a.castleMax+" HP · ATK "+a.castleAttack+" · DEF "+a.castleDefense);castle.className="realm-castle";bar.replaceChildren(castle,...RES.map((r,i)=>{const chip=node("span",["♧","◆","⚒","❧","●"][i]+" "+r+" "+a.resources[r]+"/"+cap[r]);chip.className="realm-resource-chip";return chip;}),node("small","Deck "+a.deck.length+" · Hand "+a.hand.length));}
 $("match").style.setProperty("--realm-columns",g.width);$("board").style.setProperty("--realm-columns",g.width);$("board").style.gridTemplateColumns="repeat("+g.width+",minmax(0,1fr))";$("board").replaceChildren(...g.board.map((t,i)=>{let n=node("button","");n.type="button";n.className="realm-tile ptg-theme-exempt"+(tile===i?" selected":"");n.dataset.owner=t.owner??"neutral";if(human()&&hand>=0&&BY_ID[g.players[0].hand[hand]]?.type!=="resource"&&!placementError(g,hand,i))n.classList.add("realm-valid-placement");n.append(node("small",Math.floor(i/g.width)+1+":"+(i%g.width+1)));if(t.unit)n.append(node("strong",BY_ID[t.unit.id].name),node("span","HP "+t.unit.hp+(t.unit.acted?" · used":" · ready")));if(t.building)n.append(node("strong",BY_ID[t.building.id].name+" L"+t.building.level),node("span","HP "+t.building.hp+(t.building.remaining?" · "+t.building.remaining+"t":"")));const piece=t.unit||t.building;if(piece){n.classList.add("occupied");const art=node("div","");art.className="realm-piece-art";if(piece.id==="201"){const img=node("img","");img.src="../assets/realm/phoenix.svg";img.alt="Phoenix";img.style.cssText="width:100%;height:100%;object-fit:contain";art.append(img);}else art.innerHTML=cardArt(BY_ID[piece.id]);n.prepend(art);}n.title=n.textContent;n.onclick=()=>{if(!human())return;if(assigning){if(online){sendOnline("assign",tile,i);return;}status(assign(g,tile,i)?"Worker assigned.":"Cannot assign worker there.");assigning=false;}else if(hand>=0){if(online){sendOnline("play",hand,i);return;}const reason=placementError(g,hand,i);if(!reason&&play(g,hand,i)){hand=-1;status("Card played.");}else status(reason||"Cannot play this card here.");}else{tile=i;hand=-1;}render();};return n;}));
 const pageSize=window.innerWidth<600?3:5;const all=g.players[0].hand;const pages=Math.max(1,Math.ceil(all.length/pageSize));handPage=Math.min(handPage,pages-1);$("hand").style.setProperty("--realm-hand-columns",pageSize);$("hand").replaceChildren(...all.slice(handPage*pageSize,(handPage+1)*pageSize).map((id,i)=>{const n=card(id,handPage*pageSize+i);n.title=n.textContent;return n;}));$("hand-page").textContent=(handPage+1)+"/"+pages+" · "+all.length+" cards";$("hand-prev").disabled=handPage===0;$("hand-next").disabled=handPage>=pages-1;$("log").replaceChildren(...g.log.map(l=>node("li",l)));$("turn").textContent=g.winner!==null?(g.winner===0?"Victory!":"Defeat"):("Turn "+g.turn+" · "+(g.active?(online?"Opponent":"Bot"):"You"));
 for(const k of ["end","move","assign","repair","demolish","discard"])$(k).disabled=!human();$("cancel").disabled=!human()||(hand<0&&tile<0&&!assigning);$("end").disabled=!human()||overHand(g);$("clock").textContent=online?onlineClock():human()?"Untimed":"";}
function next(timeout=false){if(!human())return;if(online){sendOnline("end");return;}if(!endTurn(game,{timeout})){status("Play or discard excess cards before ending your turn.");return;}hand=tile=-1;assigning=false;render();if(game.winner===null){let current=game;botTimer=setTimeout(()=>{if(game!==current)return;botTurn(game);status("");render();},650);}}
$("start").onclick=async()=>{if(!starterReady||starterBusy||!auth.currentUser)return;unlockAudio();if(online)stopOnline();let w=Number($("width").value),d=Number($("difficulty").value);if(!Number.isInteger(w)||w<3||w>15||!Number.isInteger(d)||d<1||d>20){alert("Choose 3–15 columns and difficulty 1–20.");return;}const user=auth.currentUser,epoch=starterEpoch,requested=Number($("style").value);if(starter===null&&!confirm("Permanently choose "+$("style").selectedOptions[0].textContent+" as your starter deck? This cannot be changed.")){pendingArena=0;return;}
 starterBusy=true;syncStarter();
 try{
  if(starter===null){const ref=starterRef(user.uid);const chosen=await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(snap.exists())return snap.data().style;tx.set(ref,{style:requested,createdAt:serverTimestamp()});return requested;});if(epoch!==starterEpoch||auth.currentUser?.uid!==user.uid)return;starter=chosen;}
  if(epoch!==starterEpoch||auth.currentUser?.uid!==user.uid)return;
  $("starter-status").textContent="Permanent starter: "+$("style").options[starter].textContent;
  clearTimeout(botTimer);if(!progress)loadProgress(user.uid);arenaLevel=pendingArena;pendingArena=0;game=createGame({width:w,difficulty:arenaLevel||d,style:starter,mode:arenaLevel?"conquest":$("mode").value,decks:[validDeck(progress.deck,starter,progress)?progress.deck:makeDeck(8,starter)],castleLevels:arenaLevel?[progress.levels,enemyCastle(arenaLevel)]:[{},{}]});drawCampaign();
 }catch(e){if(epoch===starterEpoch)$("starter-status").textContent="Could not save starter choice. Check connection and deployed Firestore rules, then retry.";return;}
 finally{if(epoch===starterEpoch){starterBusy=false;syncStarter();}}hand=tile=-1;handPage=0;assigning=false;$("result-banner").hidden=true;$("match").hidden=false;document.body.classList.add("realm-playing");status("Select a card to begin.");render();};
$("end").onclick=()=>next();
$("cancel").onclick=cancelSelection;
window.addEventListener("keydown",event=>{if(event.key==="Escape"&&human()&&!$("log-dialog").open&&(hand>=0||tile>=0||assigning)){event.preventDefault();cancelSelection();}});
$("move").onclick=()=>{if(human()){if(online){sendOnline("move",tile);return;}status(move(game,tile)?"Unit advanced.":"Movement unavailable.");tile=-1;render();}};
$("assign").onclick=()=>{if(human()&&tile>=0){assigning=true;status("Select an adjacent friendly building.");}};
$("repair").onclick=()=>{if(human()){if(online){sendOnline("repair",tile);return;}status(repair(game,tile)?"Repaired.":"Cannot repair.");render();}};
$("demolish").onclick=()=>{if(human()&&confirm("Demolish without refund?")){if(online){sendOnline("demolish",tile);return;}status(demolish(game,tile)?"Demolished.":"Cannot demolish.");render();}};
$("discard").onclick=()=>{if(human()&&online){sendOnline("discard",hand);return;}if(human()&&discard(game,hand)){hand=-1;status("Card discarded.");render();}};

function catalogue(){const q=$("filter").value.toLowerCase();$("cards").replaceChildren(...CARDS.filter(c=>(c.id!=="201"||progress?.accountCards?.includes("201"))&&(c.name+" "+c.type+" "+c.rarity).toLowerCase().includes(q)).map(c=>card(c.id)));}
$("show-cards").onclick=()=>{$("catalogue").hidden=!$("catalogue").hidden;if(!$("catalogue").hidden)catalogue();};$("filter").oninput=catalogue;

$("hand-prev").onclick=()=>{handPage=Math.max(0,handPage-1);render();};
$("hand-next").onclick=()=>{handPage++;render();};
$("log-toggle").onclick=()=>{$("log-dialog").showModal();};
$("log-close").onclick=()=>{$("log-dialog").close();};
$("exit").onclick=()=>{if(online){if(game?.winner===null&&!confirm("Leave the screen? Your match continues; use its code to resume."))return;stopOnline();return;}if(game?.winner===null&&!confirm("Leave this practice battle?"))return;clearTimeout(botTimer);game=null;hand=tile=-1;assigning=false;$("match").hidden=true;document.body.classList.remove("realm-playing");};
window.addEventListener("resize",()=>{if(game)render();});

// Theme exemptions must be on each button, not just its parent.
document.querySelectorAll("#realm-match button").forEach(b=>b.classList.add("ptg-theme-exempt"));
// Move the overlay outside the themed site shell to avoid ancestor compositing.
document.body.append($("match"));

// Firestore is authoritative; never silently substitute a local or guest choice.
syncStarter();
onAuthStateChanged(auth,async user=>{
 const epoch=++starterEpoch;if(online)stopOnline();progress=null;draftDeck=[];pendingArena=arenaLevel=0;starter=null;starterReady=false;starterBusy=false;
 if(game){clearTimeout(botTimer);game=null;$("match").hidden=true;document.body.classList.remove("realm-playing");}
 syncStarter();
 if(!user){drawCampaign();$("starter-status").textContent="Sign in to choose your permanent starter deck.";return;}
 $("starter-status").textContent="Loading your starter deck...";
 try{const snap=await getDocFromServer(starterRef(user.uid));if(epoch!==starterEpoch)return;
  if(snap.exists()){const value=snap.data().style;if(![0,1,2].includes(value))throw Error("Invalid starter");starter=value;}
  loadProgress(user.uid);await loadAccountCards(user.uid,epoch);if(epoch!==starterEpoch)return;starterReady=true;drawCampaign();$("starter-status").textContent=starter===null?"Choose carefully: your starter deck is permanent.":"Permanent starter: "+$("style").options[starter].textContent;
 }catch(e){if(epoch===starterEpoch)$("starter-status").textContent="Could not load starter deck. Verify Firestore rules and refresh.";}
 finally{if(epoch===starterEpoch)syncStarter();}
});

function loadProgress(uid){
 progress=emptyProgress();
 try{const saved=JSON.parse(localStorage.getItem("realm-arena-v1:"+uid)||"null");if(saved&&Array.isArray(saved.loot)&&saved.bank&&saved.levels)progress={...progress,...saved,accountCards:[]};}catch{}
}
function saveProgress(){if(auth.currentUser&&progress)try{localStorage.setItem("realm-arena-v1:"+auth.currentUser.uid,JSON.stringify({...progress,accountCards:[]}));}catch{$("campaign-status").textContent="Local save unavailable.";} }
function drawCampaign(){
 const ready=starterReady&&!!progress;
 $("show-owned").disabled=!ready||starter===null;
 $("leagues").replaceChildren();$("upgrades").replaceChildren();
 $("bank").textContent=ready?RES.map(r=>r+" "+progress.bank[r]).join(" · "):"";
 $("campaign-status").textContent=ready?"Replay unlocked battles to earn cards and castle resources. Alpha progress is saved on this browser only.":"Sign in to access the bot arena.";
 LEAGUES.forEach((name,i)=>{const row=node("div","");row.className="realm-league";row.dataset.region=String(i);const label=node("strong",name);label.className="realm-region-label";row.append(label);for(let j=1;j<=4;j++){const level=i*4+j,b=node("button",level<= (progress?.unlocked||0)?"Battle "+level:"Locked "+level);b.className="realm-map-node ptg-theme-exempt";b.replaceChildren(node("span",level< (progress?.unlocked||0)?"✓":level=== (progress?.unlocked||0)?"⚑":"♜"),node("strong",String(level)));b.dataset.state=level<(progress?.unlocked||0)?"cleared":level===(progress?.unlocked||0)?"available":"locked";b.title=name+" · Battle "+level;b.setAttribute("aria-label",b.title);b.disabled=!ready||level>progress.unlocked;b.onclick=()=>{pendingArena=level;$("start").click();};row.append(b);}$("leagues").append(row);});
 if(!ready)return;
 for(const k of UPGRADE_KEYS){const l=progress.levels[k]||0,cost=upgradeCost(k,l),b=node("button",k+" Lv "+l+" → "+(l+1)+" · "+RES.map(r=>r+" "+cost[r]).join(", "));const names={wood:"Lumber camp",stone:"Quarry",iron:"Foundry",food:"Farm",gold:"Treasury",hp:"Castle keep",attack:"Training grounds",defense:"Watchtower"};b.className="realm-town-lot ptg-theme-exempt";const art=node("div","");art.className="realm-town-art";art.innerHTML=cardArt(BY_ID[{wood:"031",stone:"032",iron:"033",food:"034",gold:"035",hp:"067",attack:"052",defense:"061"}[k]]);b.replaceChildren(art,node("strong",names[k]),node("span",k+" · Level "+l+"/10"),node("small",l>=10?"Maximum level":RES.map(r=>r+" "+cost[r]).join(" · ")));b.disabled=l>=10||RES.some(r=>progress.bank[r]<cost[r]);b.onclick=()=>{if(RES.some(r=>progress.bank[r]<cost[r])||l>=10)return;for(const r of RES)progress.bank[r]-=cost[r];progress.levels[k]=l+1;saveProgress();drawCampaign();};$("upgrades").append(b);}
}
function drawOwned(){if(starter===null||!progress)return;const owned=ownedCards(starter,progress);$("deck-status").textContent=draftDeck.length+"/60 cards · "+Object.keys(owned).length+" unique owned";$("deck-save").disabled=!validDeck(draftDeck,starter,progress);$("owned-cards").replaceChildren(...Object.keys(owned).sort().map(id=>{const wrap=node("div",""),c=card(id);c.disabled=false;c.onclick=null;const count=draftDeck.filter(x=>x===id).length;const label=node("p",count+" in deck / "+owned[id]+" owned");const minus=node("button","−"),plus=node("button","+");minus.disabled=!count;plus.disabled=draftDeck.length>=60||count>=Math.min(owned[id],RULES.copies[BY_ID[id].rarity]);minus.onclick=()=>{draftDeck.splice(draftDeck.indexOf(id),1);drawOwned();};plus.onclick=()=>{draftDeck.push(id);drawOwned();};wrap.append(c,label,minus,plus);return wrap;}));}
$("show-owned").onclick=()=>{if(starter===null||!progress)return;$("owned").hidden=!$("owned").hidden;if(!$("owned").hidden){draftDeck=[...(progress.deck||makeDeck(8,starter))];drawOwned();}};
$("deck-reset").onclick=()=>{draftDeck=makeDeck(8,starter);drawOwned();};
$("deck-save").onclick=()=>{if(validDeck(draftDeck,starter,progress)){progress.deck=[...draftDeck];saveProgress();$("deck-status").textContent="Saved 60-card deck."; }};
drawCampaign();

let resultAudio=null;
function unlockAudio(){try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;if(!resultAudio)resultAudio=new Ctx();if(resultAudio.state==="suspended")resultAudio.resume().catch(()=>{});}catch{}}
function playResultSound(win){try{if(!resultAudio||resultAudio.state!=="running")return;const ctx=resultAudio,t=ctx.currentTime+.03;const notes=win?[392,523.25,659.25,783.99]:[392,329.63,261.63,196];notes.forEach((f,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),start=t+i*.18,duration=i===3?.55:.22;osc.type="triangle";osc.frequency.value=f;gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.09,start+.025);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.02);});}catch{}}
function showResult(win,detail){const banner=$("result-banner");banner.dataset.result=win?"win":"loss";$("result-symbol").textContent=win?"♛":"♜";$("result-title").textContent=win?"Victory!":"Defeat!";$("result-text").textContent=detail||(win?"Your kingdom stands triumphant.":"Regroup your forces and try again.");banner.hidden=false;playResultSound(win);$("result-close").focus();}
$("result-close").onclick=()=>{$("result-banner").hidden=true;};

async function loadAccountCards(uid,epoch){
 const groups=["axolotls","starlightCollectibles","trophies","medals","diplomas","realmPackReceipts"];
 const results=await Promise.all(groups.map(async group=>({group,snap:await getDocsFromServer(collection(db,"users",uid,group))})));
 if(epoch!==starterEpoch)return;
 const ids=[];
 for(const {group,snap} of results)for(const d of snap.docs){
  if(group==="realmPackReceipts"){for(const id of d.data().cards||[])if(BY_ID[id]&&!BY_ID[id].exclusive)ids.push(id);continue;}
  const c=collectibleCard(group,d.id,d.data());if(!BY_ID[c.id])BY_ID[c.id]=c;ids.push(c.id);
 }
 progress.accountCards=ids;
}

const multiplayerEndpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/realm-multiplayer";
function onlineClock(){return online?.deadline?Math.max(0,Math.ceil((online.deadline-Date.now()-online.offset)/1000))+"s":"";}
function stopOnline(){ $("cancel-room").disabled=true;onlineGeneration++;clearInterval(onlineTimer);onlineTimer=null;online=null;onlineBusy=false;game=null;hand=tile=-1;assigning=false;$("match").hidden=true;document.body.classList.remove("realm-playing");}
function onlineView(view){const prev=online?.version;online={...view,offset:view.serverNow-Date.now()};$("room-code").value=view.code;$("lobby-status").textContent=view.waiting?"Room "+view.code+(view.visibility==="public"?" · Public room, waiting for opponent.":" · Share this code with your opponent."):"Room "+view.code+" · Connected";
 $("cancel-room").disabled=!view.waiting||view.seat!==0;
 if(!view.game)return;
 if(prev===view.version&&game)return;
 const g=view.game;const seat=view.seat;
 for(const p of g.players){p.deck=Array(p.deckCount).fill(null);if(!p.hand)p.hand=Array(p.handCount).fill(null);p.discard=[];}
 if(seat===1){g.players.reverse();g.board.reverse();for(const t of g.board){if(t.owner!==null)t.owner=1-t.owner;for(const k of ["unit","building"])if(t[k]){t[k].owner=1-t[k].owner;if(k==="unit"&&t[k].assigned!==null)t[k].assigned=g.board.length-1-t[k].assigned;}}g.active=1-g.active;if(g.winner!==null)g.winner=1-g.winner;g.held.reverse();}
 const first=!game,alreadyShown=game?.bannerShown;game=g;if(alreadyShown)game.bannerShown=true;arenaLevel=0;hand=tile=-1;assigning=false;if(first){handPage=0;$("result-banner").hidden=true;}
 $("match").hidden=false;document.body.classList.add("realm-playing");status(g.active===0?"Your turn.":"Waiting for opponent.");render();
}
async function onlineRequest(action,extra={}){
 const user=auth.currentUser;if(!user)throw Error("Sign in first.");
 const res=await fetch(multiplayerEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:await user.getIdToken(),action,...extra})});const data=await res.json();if(!res.ok)throw Error(data.error||"Multiplayer unavailable.");return data;
}
async function sendOnline(action,a,b){
 if(!online||onlineBusy)return;const generation=onlineGeneration;onlineBusy=true;
 const seat=online.seat,convert=i=>seat===1&&Number.isInteger(i)&&i>=0?game.board.length-1-i:i;
 const extra={code:online.code,version:online.version};
 if(a!==undefined)extra.a=["play","discard"].includes(action)?a:convert(a);
 if(b!==undefined)extra.b=convert(b);
 try{const v=await onlineRequest(action,extra);if(generation===onlineGeneration)onlineView(v);}
 catch(e){if(generation===onlineGeneration){$("lobby-status").textContent=e.message;if(game)status(e.message);}}
 finally{if(generation===onlineGeneration){onlineBusy=false;if(game){$("clock").textContent=onlineClock();if(action!=="poll")render();else if(game.active===0&&game.winner===null){for(const k of ["end","move","assign","repair","demolish","discard"])$(k).disabled=false;$("end").disabled=overHand(game);$("cancel").disabled=hand<0&&tile<0&&!assigning;}}}}
}
async function openOnline(action,code){
 if(onlineBusy)return;
 if(!starterReady||starter===null){$("lobby-status").textContent="Choose your permanent starter deck in practice first.";return;}
 if(online?.waiting&&!confirm("Leave your current waiting room? Close it first if you no longer want an opponent."))return;
 unlockAudio();stopOnline();clearTimeout(botTimer);const generation=onlineGeneration;onlineBusy=true;
 try{const view=await onlineRequest(action,action==="create"?{width:Number($("width").value),mode:$("mode").value,visibility:$("room-visibility").value}:{code:code||$("room-code").value.trim()});if(generation!==onlineGeneration)return;onlineView(view);onlineTimer=setInterval(()=>{if(online){if(game)$("clock").textContent=onlineClock();if(game?.winner==null)sendOnline("poll");}},2000);}
 catch(e){if(generation===onlineGeneration)$("lobby-status").textContent=e.message;}
 finally{if(generation===onlineGeneration){onlineBusy=false;if(game)render();}}
}
$("create-room").onclick=()=>openOnline("create");
$("join-room").onclick=()=>openOnline("join");

let roomListTimer=null,roomListBusy=false,roomListEpoch=0;
const modeNames={conquest:"Conquest",domination:"Domination",economy:"Economic supremacy",hill:"King of the hill",siege:"Siege",annihilation:"Annihilation"};
async function refreshPublicRooms(){
 const user=auth.currentUser;if(!user||roomListBusy||game)return;
 const epoch=roomListEpoch;roomListBusy=true;
 try{const data=await onlineRequest("list");if(epoch!==roomListEpoch||auth.currentUser?.uid!==user.uid)return;
 const list=$("lobby-list");list.replaceChildren();
 for(const room of data.rooms||[]){const li=node("li","");const label=node("span",(modeNames[room.mode]||room.mode)+" · "+room.width+" columns · 1/2 players"+(room.mine?" · Your room":""));const button=node("button",room.mine?"Resume":"Join room");button.type="button";button.disabled=!!onlineBusy;button.onclick=()=>openOnline("join",room.code);li.append(label,button);list.append(li);}
 if(!list.childElementCount)list.append(node("li","No open public rooms. Create one to invite a challenger."));
 }catch(e){if(epoch===roomListEpoch)$("lobby-list").replaceChildren(node("li",e.message));}
 finally{roomListBusy=false;}
}
$("refresh-rooms").onclick=refreshPublicRooms;
$("cancel-room").onclick=async()=>{if(!online?.waiting||onlineBusy)return;const generation=onlineGeneration;onlineBusy=true;try{await onlineRequest("cancel",{code:online.code});if(generation!==onlineGeneration)return;stopOnline();$("lobby-status").textContent="Waiting room closed.";refreshPublicRooms();}catch(e){if(generation===onlineGeneration)$("lobby-status").textContent=e.message;}finally{if(generation===onlineGeneration)onlineBusy=false;}};
onAuthStateChanged(auth,user=>{roomListEpoch++;clearInterval(roomListTimer);$("lobby-list").replaceChildren();for(const id of ["create-room","join-room","refresh-rooms"])$(id).disabled=!user;if(!user){$("lobby-status").textContent="Sign in to join multiplayer.";return;}refreshPublicRooms();roomListTimer=setInterval(refreshPublicRooms,10000);});
