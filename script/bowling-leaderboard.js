import {app,auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {getFunctions,httpsCallable,connectFunctionsEmulator} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js";
import {collection,query,orderBy,limit,getDocsFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const functions=getFunctions(app,"us-central1");
if(usingLocalFirebaseEmulators)connectFunctionsEmulator(functions,"127.0.0.1",5001);
const submit=httpsCallable(functions,"submitBowlingScore"),$=id=>document.getElementById("bw-"+id);
let submitting=false,lastRefresh=0,loading=null;
const queues=new Map();
function queue(uid){if(!queues.has(uid)){let q=[];try{const raw=JSON.parse(localStorage.getItem('ptg-bowling-pending:'+uid)||'[]');q=Array.isArray(raw)?raw:raw?.uid===uid?[raw]:[];}catch{}queues.set(uid,q);}return queues.get(uid);}
function persist(uid){try{localStorage.setItem('ptg-bowling-pending:'+uid,JSON.stringify(queue(uid)));}catch{}}
export function refreshBowlingLeaderboard(force=false){
 if(loading)return loading;
 if(!force&&Date.now()-lastRefresh<60000)return Promise.resolve();
 loading=(async()=>{const status=$("leaderboard-status");status.textContent="Loading rankings…";
 try{const results=await getDocsFromServer(query(collection(db,"bowlingLeaderboard"),orderBy("bestScore","desc"),orderBy("perfectGames","desc"),limit(50)));
 const body=$("leaderboard-rows");body.replaceChildren();let rank=0,prior=null;
 results.docs.forEach((doc,i)=>{const row=doc.data(),key=row.bestScore+":"+row.perfectGames;if(key!==prior){rank=i+1;prior=key;}const tr=body.insertRow();for(const v of [rank,row.name,row.bestScore,row.perfectGames,row.gamesPlayed])tr.insertCell().textContent=String(v);});
 status.textContent=results.empty?"No scores yet. Be the first!":"Top "+results.size+" bowlers. Perfect games break ties at 300.";lastRefresh=Date.now();
 }catch(e){console.warn("Bowling leaderboard",e);status.textContent="Rankings unavailable. Refresh to retry.";}
 })().finally(()=>{loading=null;});return loading;
}
export async function saveBowlingGame(gameId,frames,score,averageEpoch=null){
 await auth.authStateReady();const uid=auth.currentUser?.uid;
 if(!uid){$("save-status").textContent="Sign in to save a ranked score. Your local best is still saved.";return;}
 const q=queue(uid);if(!q.some(g=>g.gameId===gameId))q.push({uid,gameId,frames:structuredClone(frames),score,averageEpoch});persist(uid);return retryBowlingScore();
}
export async function retryBowlingScore(){
 await auth.authStateReady();const uid=auth.currentUser?.uid;if(!uid||submitting)return;
 const q=queue(uid);if(!q.length)return;submitting=true;
 $("save-status").textContent="Saving scores…";$("retry-score").hidden=true;
 try{while(q.length&&auth.currentUser?.uid===uid){const game=q[0],r=await submit({gameId:game.gameId,frames:game.frames,averageEpoch:game.averageEpoch??null});q.shift();persist(uid);if(auth.currentUser?.uid===uid)$("save-status").textContent="Score saved: "+r.data.score+" · Account best: "+r.data.bestScore+" · Perfect games: "+r.data.perfectGames;}
 if($("leaderboard").open)await refreshBowlingLeaderboard(true);else lastRefresh=0;
 }catch(e){console.warn("Bowling save",e);$("save-status").textContent="Score not saved online. Retry when connected."; $("retry-score").hidden=false;}
 finally{submitting=false;}
}
$("leaderboard").addEventListener("toggle",()=>{if($("leaderboard").open)void refreshBowlingLeaderboard();});
$("refresh-leaderboard").onclick=()=>{void refreshBowlingLeaderboard(true);};
$("retry-score").onclick=()=>{void retryBowlingScore();};
void retryBowlingScore();

export const bowlingCareerCall=async data=>(await httpsCallable(functions,"bowlingCareer")(data)).data;
export const bowlingRoomCall=async data=>(await httpsCallable(functions,"bowlingRoom")(data)).data;
