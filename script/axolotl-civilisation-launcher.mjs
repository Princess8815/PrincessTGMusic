
import {createPadReader} from "./axolotl-civilisation-controller.mjs?v=4";

import {SOLO_DIFFICULTIES} from "./axolotl-civilisation-solo-ai.mjs?v=auto-dungeon-reports-1";
import {loadSoloFile,readSoloContinue,writeSoloContinue} from "./axolotl-civilisation-solo-files.mjs?v=auto-dungeon-reports-1";
import {currentCampaign,describeSolo,findLegacySoloCopies,freshCampaign,savedSoloPlan,replaceCampaign,SOLO_CITY,SOLO_CONTINUE,SOLO_PREVIOUS} from "./axolotl-civilisation-solo-campaign.mjs?v=auto-dungeon-reports-1";
import {SAVE_KEY,firestoreVillageStore} from "./axolotl-civilisation-saves.mjs?v=classic-parity-1";
import {firestoreSoloBackup,bindSoloCloud,canUseSoloCloud,soloCloudHost,SOLO_NEW_BACKUP} from "./axolotl-civilisation-solo-cloud.mjs?v=auto-dungeon-reports-1";
import {mountCivilisationPresence} from "./axolotl-civilisation-presence.mjs?v=player-count-2";

import {NORMAL_SOLO_AUTHORITY} from "./axolotl-civilisation-rank-cutover.mjs?v=normal-prestige-1";
import {useFirebaseSolo,firebaseSoloAccess,firebaseSoloUser} from "./axolotl-civilisation-firebase-session.mjs?v=auto-dungeon-reports-1";

const root=document.querySelector("#civ-launcher");
const accountSavesEnabled=soloCloudHost(location.hostname);
const firebaseOnly=useFirebaseSolo(location.hostname);
const presence=mountCivilisationPresence(root,{isPlaying:()=>false});
const options=[...root.querySelectorAll("[data-server]")].filter(option=>!option.closest("[hidden]"));
const status=root.querySelector("[data-server-status]");
for(const option of options){
  if(option.getAttribute("aria-disabled")!=="true")continue;
  option.addEventListener("click",()=>{
    status.hidden=false;
    status.textContent=option.dataset.server==="noStore"
      ?"Server 3 is locked. Its $2 entry is not available yet."
      :"Server 2 is locked until multiplayer opens.";
  });
}
const menu=root.querySelector("[data-solo-menu]"), message=menu.querySelector("[data-solo-title-status]");
const select=menu.querySelector("[data-solo-difficulty]"), resume=menu.querySelector("[data-solo-continue]"), pick=menu.querySelector("[data-solo-file]");
const cloud=menu.querySelector("[data-solo-cloud]"), candidates=menu.querySelector("[data-solo-recovery]");
const removeLocal=menu.querySelector("[data-remove-local-solo]");
const accountLoad=menu.querySelector("[data-solo-account-load]");
const retainedCloud=menu.querySelector("[data-solo-retained-cloud]");
const moveEarlier=menu.querySelector("[data-solo-move-earlier]"), migrationArchive=menu.querySelector("[data-solo-migration-archive]");
const migrationHelp=menu.querySelector("[data-solo-migration-help]");
let rankedAuthority=null,foundRanked=null,rankedUid=null,rankedPrevious=null,migrationPrevious=null;
retainedCloud?.addEventListener("click",()=>{if(foundCloud)location.assign(SOLO_CITY+"&legacy=1");});
let session=0, legacyAccess={}, cloudUser=null, backup=null;
const newGame=menu.querySelector("[data-solo-new] button[type=submit]"), moveBrowser=menu.querySelector("[data-solo-migrate]"), previousCloud=menu.querySelector("[data-solo-previous-cloud]");
let firebaseAccess=null, firebaseAuth=null, firebaseReady=false, foundCloud=null, foundPrevious=null, browserMigration=null, menuRun=0, cloudMenuBusy=false;
for(const [key,mode] of Object.entries(SOLO_DIFFICULTIES))select.append(new Option(mode.name,key));
select.value="normal";
const describe=()=>{root.querySelector("#solo-mode-description").textContent=SOLO_DIFFICULTIES[select.value].description;};
select.addEventListener("change",describe);describe();
function openSolo(){
  if(firebaseOnly){if(!menu.open)menu.showModal();void openFirebaseMenu();return;}
  const latest=currentCampaign(localStorage);
  resume.disabled=!latest;
  resume.textContent=latest?"Continue · "+SOLO_DIFFICULTIES[latest.difficulty??"normal"].name+(latest.clock?.pausedAt!=null?" (paused)":""):"Continue";
  const previous=readSoloContinue(localStorage,SOLO_PREVIOUS);
  restore.hidden=!previous;
  removeLocal.hidden=!readSoloContinue(localStorage,SOLO_CONTINUE);
  message.textContent=latest?"Continue: "+describeSolo(latest):"No local campaign yet. Find an older city, load a file, or start a new game.";
  if(!menu.open)menu.showModal();
}
function switchTo(snapshot,{newGame=false}={}){
  try{
    replaceCampaign(localStorage,snapshot);
    if(newGame)try{sessionStorage.setItem(SOLO_NEW_BACKUP,snapshot.id);}catch{}
    location.assign(SOLO_CITY);
  }
  catch(error){message.textContent=error.message+" Your old campaign was not replaced.";}
}
removeLocal.addEventListener("click",()=>{
  const target=readSoloContinue(localStorage,SOLO_CONTINUE);
  if(!target||!confirm("Permanently delete this browser’s current Solo save? The previous save, exported files, Firebase backups and other games stay unchanged."))return;
  const current=readSoloContinue(localStorage,SOLO_CONTINUE);
  if(!current||current.id!==target.id||current.savedAt!==target.savedAt){
    message.textContent="The current save changed. It was not deleted.";return;
  }
  try{
    localStorage.removeItem(SOLO_CONTINUE);
    bindSoloCloud(sessionStorage,null,null,null);
    if(localStorage.getItem(SOLO_CONTINUE)!==null)throw Error();
    openSolo();message.textContent="Deleted the current local Solo save. Other saves and accounts were not touched.";
  }catch{message.textContent="The current local save could not be deleted.";}
});
const restore=document.createElement("button");restore.type="button";restore.className="ptg-theme-exempt";restore.textContent="Resume previous campaign";restore.hidden=true;
restore.addEventListener("click",()=>{const prior=readSoloContinue(localStorage,SOLO_PREVIOUS);if(prior)switchTo(prior);});
cloud.after(restore);
root.querySelector('[data-server="solo"]').addEventListener("click",event=>{event.preventDefault();openSolo();});
resume.addEventListener("click",()=>{
  if(firebaseOnly){if(foundRanked||foundCloud)location.assign(SOLO_CITY);return;}
  const latest=currentCampaign(localStorage);
  if(!latest)return;
  try{writeSoloContinue(localStorage,SOLO_CONTINUE,latest);location.assign(SOLO_CITY);}
  catch(error){message.textContent=error.message;}
});
menu.querySelector("[data-solo-load]").addEventListener("click",()=>pick.click());
pick.addEventListener("change",async()=>{
  const file=pick.files?.[0];pick.value="";
  if(!file)return;
  try{const latest=await loadSoloFile(file);switchTo(latest);}
  catch(error){message.textContent=error.message;}
});
menu.querySelector("[data-solo-new]").addEventListener("submit",event=>{
  event.preventDefault();
  if(firebaseOnly){
    if(newGame.disabled||!firebaseSoloUser(firebaseAuth?.currentUser))return;
    const current=foundCloud;
    if(rankedAuthority){
      if(foundRanked&&!confirm("Start a new verified Solo game? This one will be kept as your previous verified city."))return;
      if(!foundRanked&&current&&!confirm("Start a server-verified Solo city? Your earlier Firebase city stays available."))return;
      void firebaseMenuAction(async()=>{
        const result=await (foundRanked?rankedAuthority.reset(select.value):rankedAuthority.start(select.value,current?savedSoloPlan({getItem:()=>null},{latest:current.snapshot}):undefined,Intl.DateTimeFormat().resolvedOptions().timeZone));
        if(!result.ok||!result.campaign)throw Error(result.message??"No server-verified campaign was created.");
      });return;
    }
    if(current&&!confirm("Start a new Solo game? Your current Firebase campaign will be kept as the previous game."))return;
    void firebaseMenuAction(uid=>firebaseAccess.start(uid,select.value,!!current,current));return;
  }
  const latest=currentCampaign(localStorage);
  if(latest&&!confirm("Start a new game with your saved city layout? Continue will switch to it. The current game will be kept under Resume previous campaign."))return;
  switchTo(freshCampaign(select.value,Date.now(),savedSoloPlan(localStorage,{latest,key:legacyAccess.key})),{newGame:true});
});
if(firebaseOnly){
  accountLoad.hidden=true;
  menu.querySelector("[data-solo-load]").hidden=true;
  menu.querySelector(".civ-solo-save-options").hidden=true;
  root.querySelector("[data-server=solo] span").textContent="Original city, world map, and campaign. Continue or start a game using your Firebase account.";
  moveBrowser.addEventListener("click",()=>{
    if(moveBrowser.disabled||!browserMigration)return;
    const current=foundCloud;
    if(current&&!confirm("Move this newer copy into your account? The current Firebase copy will be kept as the previous game."))return;
    void firebaseMenuAction(uid=>firebaseAccess.moveLegacy(uid,localStorage,current));
  });
  moveEarlier.addEventListener("click",()=>{
    const legacyRevision=foundCloud?.manifest?.revision;
    if(moveEarlier.disabled||!legacyRevision||!rankedAuthority||(foundRanked?.migratedSavedCity||migrationPrevious?.migratedSavedCity))return;
    const preserve=foundRanked?" Your active verified campaign will be kept separately so you can switch back.":"";
    if(!confirm("Move your earlier Firebase city into verified Solo? Your original Firebase backup will stay unchanged."+preserve+" Your historical score stays labeled Saved. This imported city can earn other Infinity Dungeon rewards, but not shared-wallet Star Coins."))return;
    const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    const authority=rankedAuthority;
    void firebaseMenuAction(async()=>{
      const result=await authority.migrateSaved({legacyRevision,timeZone});
      if(!result.ok||!result.campaign)throw Error(result.message??"The earlier city could not be moved.");
    });
  });
  migrationArchive.addEventListener("click",()=>{
    if(migrationArchive.disabled||!migrationPrevious||!rankedAuthority)return;
    if(!confirm("Switch to your separately preserved verified campaign? Your current verified campaign will be kept in its place. Your original Firebase backup is unchanged."))return;
    const authority=rankedAuthority, revision=migrationPrevious.revision;
    void firebaseMenuAction(async()=>{
      const result=await authority.restoreMigration(revision);
      if(!result.ok||!result.campaign)throw Error(result.message??"The preserved campaign could not be opened.");
    });
  });
  previousCloud.addEventListener("click",async()=>{
    if(previousCloud.disabled)return;
    if(foundRanked&&rankedPrevious){
      const revision=rankedPrevious.revision;
      if(confirm("Restore your previous verified Solo city? Your current city becomes the previous save."))void firebaseMenuAction(async()=>{
        const result=await rankedAuthority.restore(revision);
        if(!result.ok)throw Error(result.message);
      });return;
    }
    if(!foundCloud||!foundPrevious)return;
    if(!confirm("Restore the previous Firebase campaign? Your current game becomes the previous save."))return;
    const now=foundCloud,previous=foundPrevious;
    void firebaseMenuAction(async uid=>{
      const prior=await firebaseAccess.previous.load(uid);
      if(!prior||prior.manifest.revision!==previous.revision)throw Error("The previous game changed. Reopen Solo and try again.");
      await firebaseAccess.restorePrevious(uid,now,prior);
    });
  });
}
async function openFirebaseMenu(){
  if(cloudMenuBusy)return;
  const run=++menuRun;
  resume.disabled=newGame.disabled=moveBrowser.disabled=previousCloud.disabled=moveEarlier.disabled=migrationArchive.disabled=true;
  moveBrowser.hidden=previousCloud.hidden=moveEarlier.hidden=migrationArchive.hidden=migrationHelp.hidden=true;
  foundCloud=foundPrevious=browserMigration=foundRanked=rankedPrevious=migrationPrevious=null;
  if(retainedCloud){retainedCloud.hidden=true;retainedCloud.disabled=false;}
  resume.textContent="Continue from Firebase";
  if(!firebaseReady){message.textContent="Checking your account…";return;}
  const owner=firebaseAuth?.currentUser;
  if(!firebaseSoloUser(owner)){message.textContent="Sign in to start or continue a Solo game. All progress is stored in Firebase.";return;}
  if(!firebaseAccess){message.textContent="Firebase is unavailable here. No game was started.";return;}
  message.textContent="Checking your Firebase save…";
  try{
    if(rankedUid!==owner.uid){rankedAuthority?.close();rankedAuthority=null;rankedUid=null;}
    if(NORMAL_SOLO_AUTHORITY&&!rankedAuthority){
      const {verifiedSoloSession}=await import("./axolotl-civilisation-verified-session.mjs?v=verified-city-migration-1");
      if(run!==menuRun||firebaseAuth.currentUser?.uid!==owner.uid)return;
      rankedAuthority=verifiedSoloSession({currentUser:()=>firebaseAuth.currentUser});rankedUid=owner.uid;
    }
    const [loaded,prior,ranked]=await Promise.all([firebaseAccess.load(owner.uid),firebaseAccess.previous.head(owner.uid).catch(()=>null),rankedAuthority?.read()]);
    if(run!==menuRun||firebaseAuth.currentUser?.uid!==owner.uid||!menu.open)return;
    foundCloud=loaded;foundPrevious=prior;
    if(ranked&&!ranked.ok)throw Error(ranked.message);
    foundRanked=ranked?.campaign??null;
    if(foundRanked){
      const archive=await rankedAuthority.archive();
      if(run!==menuRun||firebaseAuth.currentUser?.uid!==owner.uid||!menu.open)return;
      rankedPrevious=archive.ok?archive.previous:null;
      const preserved=await rankedAuthority.migrationArchive().catch(()=>null);
      if(run!==menuRun||firebaseAuth.currentUser?.uid!==owner.uid||!menu.open)return;
      migrationPrevious=preserved?.ok?preserved.previous:null;
      if(migrationPrevious)migrationArchive.hidden=migrationArchive.disabled=false;
      resume.disabled=newGame.disabled=false;
      if(rankedPrevious){previousCloud.hidden=previousCloud.disabled=false;}
      if(retainedCloud)retainedCloud.hidden=!loaded;
      if(loaded?.manifest?.revision&&!foundRanked.migratedSavedCity&&!migrationPrevious?.migratedSavedCity)moveEarlier.hidden=moveEarlier.disabled=migrationHelp.hidden=false;
      message.textContent="Continue: "+SOLO_DIFFICULTIES[foundRanked.difficulty].name+" · "+(foundRanked.totals?.prestige??foundRanked.city.prestige).toLocaleString("en-US")+" Prestige";
      return;
    }
    if(loaded){
      resume.disabled=false;newGame.disabled=false;
      if(prior){previousCloud.hidden=false;previousCloud.disabled=false;}
      message.textContent="Firebase save: "+describeSolo(loaded.snapshot);
      if(rankedAuthority&&loaded.manifest?.revision)moveEarlier.hidden=moveEarlier.disabled=migrationHelp.hidden=false;
      try{
        const olderLocal=currentCampaign(localStorage);
        if(olderLocal?.id===loaded.snapshot.id&&olderLocal.savedAt>loaded.snapshot.savedAt){
          browserMigration=olderLocal;moveBrowser.hidden=moveBrowser.disabled=false;
          moveBrowser.textContent="Move newer browser copy to Firebase";
          message.textContent+=" This browser has newer progress in the same campaign you can move to Firebase.";
        }
      }catch{}
      return;
    }
    try{browserMigration=currentCampaign(localStorage);}catch{}
    if(browserMigration){
      moveBrowser.hidden=moveBrowser.disabled=false;moveBrowser.textContent="Move my browser save to Firebase";
      message.textContent="Move your existing game to Firebase first: "+describeSolo(browserMigration);
    }else{newGame.disabled=false;message.textContent="No Solo game in your Firebase account. You can start a new one.";}
  }catch(error){
    if(run===menuRun)message.textContent=(error?.message||"Firebase could not load your game.")+" Nothing was replaced. Close and reopen Solo to retry.";
  }
}
async function firebaseMenuAction(action){
  const owner=firebaseAuth?.currentUser;
  if(cloudMenuBusy||!firebaseAccess||!firebaseSoloUser(owner))return;
  const run=++menuRun;cloudMenuBusy=true;
  resume.disabled=newGame.disabled=moveBrowser.disabled=previousCloud.disabled=moveEarlier.disabled=migrationArchive.disabled=true;
  if(retainedCloud)retainedCloud.disabled=true;
  message.textContent="Saving to Firebase…";
  try{await action(owner.uid);if(run===menuRun&&firebaseAuth.currentUser?.uid===owner.uid)location.assign(SOLO_CITY);}
  catch(error){if(run===menuRun)message.textContent=(error?.message||"Firebase did not confirm the save.")+" Close and reopen Solo to check your account save.";}
  finally{cloudMenuBusy=false;}
}
if(new URLSearchParams(location.search).has("solo"))openSolo();
cloud.addEventListener("click",async()=>{
  const token=session;
  candidates.replaceChildren();
  message.textContent="Checking for earlier cities without changing your current campaign.";
  cloud.disabled=true;
  try{
    const {list,cloudError}=await findLegacySoloCopies(localStorage,legacyAccess);
    if(token!==session||!menu.open)return;
    for(const {label,snapshot} of list){
      const row=document.createElement("li"), labelText=document.createElement("strong"), details=document.createElement("span"), use=document.createElement("button");
      labelText.textContent=label;details.textContent=describeSolo(snapshot);
      use.type="button";use.textContent="Open a copy";
      use.addEventListener("click",()=>{
        if(token===session&&confirm("Open this older city as a separate Solo campaign? The current campaign will be kept under Resume previous campaign."))switchTo(snapshot);
      });
      row.append(labelText,details,use);candidates.append(row);
    }
    message.textContent=list.length?"Found earlier saves. Nothing has been changed.":cloudError?"The older cloud save could not be reached. Nothing was changed.":legacyAccess.loadCloud?"No older Solo save found. You can still load a game file.":"No older browser save found. Sign in to check your earlier account city, or load a game file.";
  }finally{cloud.disabled=false;}
});
accountLoad.addEventListener("click",async()=>{
  const owner=cloudUser, store=backup, token=session;
  if(!owner||!store)return;
  accountLoad.disabled=true;message.textContent="Checking your Firebase save…";
  try{
    const result=await store.load(owner.uid);
    if(token!==session||!menu.open)return;
    if(!result){message.textContent="No Firebase backup yet. Open your existing game and choose Save to Firebase.";return;}
    const latest=currentCampaign(localStorage);
    if(latest&&!confirm("Open the Firebase copy? This browser’s current campaign will be kept under Resume previous campaign.")){
      message.textContent="Your current game and account backup are unchanged.";return;
    }
    replaceCampaign(localStorage,result.snapshot);
    bindSoloCloud(sessionStorage,owner.uid,result.manifest.campaignId,result.manifest.revision);
    location.assign(SOLO_CITY);
  }catch(e){if(token===session)message.textContent=e.message||"Couldn’t load your Firebase backup. The local game is unchanged.";}
  finally{if(token===session)accountLoad.disabled=false;}
});
const cdn="https://www.gstatic.com/firebasejs/13.2.0/";
Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")]).then(([{auth,db,app,usingLocalFirebaseEmulators},{onAuthStateChanged,onIdTokenChanged},sdk])=>{
  if(firebaseOnly){
    firebaseAuth=auth;firebaseAccess=usingLocalFirebaseEmulators?null:firebaseSoloAccess(sdk,db,auth);
    onIdTokenChanged(auth,user=>{presence.connect(user);firebaseReady=true;if(menu.open&&!cloudMenuBusy)void openFirebaseMenu();});
    return;
  }
  if(!usingLocalFirebaseEmulators)onIdTokenChanged(auth,user=>{
    presence.connect(user);
    cloudUser=accountSavesEnabled&&canUseSoloCloud(user)?user:null;
    backup=cloudUser?firestoreSoloBackup(sdk,db):null;
    accountLoad.hidden=!cloudUser;accountLoad.disabled=false;
  });
  const store=firestoreVillageStore(sdk,db);
  onAuthStateChanged(auth,user=>{
    ++session;candidates.replaceChildren();cloud.disabled=false;
    const scope=app.options.projectId+(usingLocalFirebaseEmulators?"-preview":"");
    legacyAccess=user&&!user.isAnonymous?{key:SAVE_KEY+":"+scope+":"+encodeURIComponent(user.uid),
      ...(!usingLocalFirebaseEmulators?{loadCloud:()=>store.load(user.uid)}:{})}:{};
  });
}).catch(()=>{if(firebaseOnly){firebaseReady=true;message.textContent="Could not connect to Firebase. Reload to retry; no game was started.";}});
if(navigator.getGamepads){
  const read=createPadReader();
  const leave=()=>delete root.dataset.controller;
  root.addEventListener("pointerdown",leave);
  root.addEventListener("keydown",leave);
  function frame(time){
    requestAnimationFrame(frame);
    if(document.hidden||!document.hasFocus()){read(null,time);return;}
    let pad;
    try{pad=[...navigator.getGamepads()].find(p=>p?.connected&&p.mapping==="standard");}catch{return;}
    const action=read(pad,time);
    if(!action)return;
    const active=document.activeElement;
    if(!root.contains(active)&&active?.matches("a,button,input,select,textarea,[tabindex]"))return;
    const available=menu.open?[...menu.querySelectorAll("button,select,summary")].filter(el=>!el.hidden&&!el.disabled&&el.getClientRects().length):options;
    const index=available.indexOf(active);
    root.dataset.controller="";
    if(action==="back"){if(menu.open)menu.close();else root.querySelector("header a").focus();return;}
    if(action==="activate"){
      if(index<0)available[0]?.focus();else if(active!==select)active.click();
      return;
    }
    if(["up","down","left","right"].includes(action)){
      const step=action==="right"||action==="down"?1:-1;
      if(active===select&&["left","right"].includes(action)){select.selectedIndex=(select.selectedIndex+step+select.options.length)%select.options.length;describe();return;}
      available[index<0?0:(index+step+available.length)%available.length]?.focus();
    }
  }
  requestAnimationFrame(frame);
}
