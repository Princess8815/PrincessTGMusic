import {app,auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {getFunctions,httpsCallable,connectFunctionsEmulator} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js";
import {collection,query,orderBy,limit,getDocsFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
const functions=getFunctions(app,"us-central1");
if(usingLocalFirebaseEmulators)connectFunctionsEmulator(functions,"127.0.0.1",5001);
const submit=httpsCallable(functions,"submitBowlingScore"),$=id=>document.getElementById("bw-"+id);
let pending=null,submitting=false,lastRefresh=0,loading=null;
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
export async function saveBowlingGame(gameId,frames,score){
 await auth.authStateReady();
 if(!auth.currentUser){$("save-status").textContent="Sign in before playing to save a ranked score. Your local best is still saved.";return;}
 pending={uid:auth.currentUser.uid,gameId,frames:structuredClone(frames),score};
 try{localStorage.setItem("ptg-bowling-pending:"+pending.uid,JSON.stringify(pending));}catch{}
 return retryBowlingScore();
}
export async function retryBowlingScore(){
 if(submitting)return;await auth.authStateReady();const uid=auth.currentUser?.uid;if(!uid)return;
 if(pending?.uid!==uid){try{pending=JSON.parse(localStorage.getItem("ptg-bowling-pending:"+uid)||"null");}catch{pending=null;}}
 if(!pending||pending.uid!==uid)return;
 submitting=true;const game=pending;$("save-status").textContent="Saving score…";$("retry-score").hidden=true;
 try{const r=await submit({gameId:game.gameId,frames:game.frames});$("save-status").textContent="Score saved: "+r.data.score+" · Account best: "+r.data.bestScore+" · Perfect games: "+r.data.perfectGames;try{localStorage.removeItem("ptg-bowling-pending:"+uid);}catch{}pending=null;if($("leaderboard").open)await refreshBowlingLeaderboard(true);else lastRefresh=0;}
 catch(e){console.warn("Bowling save",e);$("save-status").textContent="Score not saved online. Retry when connected."; $("retry-score").hidden=false;}
 finally{submitting=false;}
}
$("leaderboard").addEventListener("toggle",()=>{if($("leaderboard").open)void refreshBowlingLeaderboard();});
$("refresh-leaderboard").onclick=()=>{void refreshBowlingLeaderboard(true);};
$("retry-score").onclick=()=>{void retryBowlingScore();};
void retryBowlingScore();
