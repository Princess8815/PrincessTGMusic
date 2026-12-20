import {guestSaveKey,readGuestSlot,rpgSlotId,RPG_SLOT_IDS} from "./character-slots.js?v=email-required-1";
import {canPlayRpg,requireRpgEmail} from "./email-access.mjs";
import {canCharacterFastTravel,canUsePurchasedStarCoins,characterMode} from "./character-modes.js";
import {acquireRpgSession} from "../../script/session-handoff.js";
import {bankPrice,BANK_MAX,BANK_STEP} from "./bank.js";
import {captureSave} from "./save-state.js";
import {farmLoss,archiveFarmSnapshot,readFarmSnapshots} from "./save-protection.js";
import {saveDiagnostics} from "./save-diagnostics.js";
import {inventoryPrice} from "./inventory-capacity.js";
import {GROVE_AXOLOTL} from "../../script/gilded-grove-collectible.mjs";
import {verifyStaff} from "../../script/staff-auth.js";
export const TEST_MODE_KEY="axolotl-rpg:admin-test-mode-v1";
export const TEST_REENTER_KEY="axolotl-rpg:admin-test-reenter-v1";
export const TEST_START_COINS=1000000;
export function testSaveKey(uid,emulator){return "axolotl-rpg:admin-test-save-v1:"+(emulator?"emulator:":"live:")+uid;}
import {isLocalPreview,getLocalFirebaseMode} from "../../script/firebase-mode.js";
export const AUTOSAVE_MS=5*60*1000;
export const DEFEAT_RETRY_MS=30000;
export function saveErrorMessage(error,emulator=false){
 const code=String(error?.code??"").replace(/^firestore\//,"");
 if(code==="permission-denied")return emulator?"Save denied by emulator. See console for validation details.":"Save rejected by Firestore. See console for validation details.";
 if(code==="unauthenticated")return "Save failed: account authentication expired. Check your sign-in.";
 if(code==="invalid-argument")return "Save data rejected (invalid argument). See browser console.";
 if(code==="resource-exhausted")return "Save unavailable: Firebase quota or resource limit. Retrying.";
 if(code==="unavailable"||code==="deadline-exceeded")return "Save connection unavailable. Retry with Save now or next autosave.";
 if(error?.name==="QuotaExceededError")return "Browser storage is full. Free space before saving.";
 return "Save failed"+(code?" ("+code+")":"")+". Retry with Save now or next autosave.";
}
const LIVE_ORIGINS=new Set(["https://princesstgcreations.pages.dev","https://princesstg-creations.com"]);
export function deathDebitEnabled(uid,origin,localMode,emulator){
  if(!uid)return false;
  if(LIVE_ORIGINS.has(origin))return !emulator;
  // Only explicit local Live Firebase selection can reach a real wallet.
  if(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))return emulator===true||localMode==="production"&&emulator===false;
  return false;
}
export function cappedLoss(balance,penalty){return Number.isSafeInteger(balance)&&balance>=0&&Number.isInteger(penalty)&&penalty>=0?Math.min(balance,penalty,50):0;}
export class SaveManager{
  constructor(game){
    this.game=game;this.timer=null;this.pending=null;this.deathPending=null;this.resetting=false;this.blocked=false;this.revision=null;this.last=null;
    this.status=document.getElementById("rpg-save-status");this.optionsStatus=document.getElementById("rpg-options-save-status");this.diagnosticButton=document.getElementById("rpg-save-diagnostic");if(this.diagnosticButton){this.diagnosticButton.hidden=true;this.diagnosticButton.onclick=()=>this.downloadSaveReport();}
  }
  message(text){const label=(this.testMode?"TEST · ":"")+text;this.status.textContent=label;this.optionsStatus.textContent=label;}
  async load(choice=this.game.characterSelection){
    const [{auth,db,usingLocalFirebaseEmulators},sdk,authSdk]=await Promise.all([
      import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")
    ]);
    const initial=await requireRpgEmail(auth);
    this.releaseSession=await acquireRpgSession(()=>this.handoff());
    if(!canPlayRpg(auth.currentUser)||auth.currentUser.uid!==initial.uid)throw Error("Your account changed. Try again.");
    this.auth=auth;this.db=db;this.sdk=sdk;this.uid=initial.uid;this.emulator=usingLocalFirebaseEmulators;this.deathDebitAllowed=deathDebitEnabled(this.uid,location.origin,isLocalPreview()?getLocalFirebaseMode():null,this.emulator);
    this.slotId=choice&&choice.ownerUid===this.uid?rpgSlotId(choice.slotId):"character";
    this.guestKey=guestSaveKey(this.slotId);
    let record;
    let requested=null;try{requested=sessionStorage.getItem(TEST_MODE_KEY);}catch{}
    this.testMode=Boolean(requested);
    if(this.testMode){
      this.slotId="character";
      if(!this.uid||requested!==this.uid||!await verifyStaff()){sessionStorage.removeItem(TEST_MODE_KEY);throw Error("Admin test access expired; select Play again.");}
      this.testKey=testSaveKey(this.uid,this.emulator);this.deathDebitAllowed=true;
      record=JSON.parse(localStorage.getItem(this.testKey)||"null");
      this.testCoins=Number.isSafeInteger(record?.testCoins)&&record.testCoins>=0?record.testCoins:TEST_START_COINS;
    }else{
      this.ref=sdk.doc(db,"users",this.uid,"rpgSaves",this.slotId);
      const snap=await sdk.getDocFromServer(this.ref);record=snap.exists()?snap.data():null;
    }
    if(!canPlayRpg(auth.currentUser)||auth.currentUser.uid!==this.uid)throw Error("Your account changed. Try again.");
    if(record?.state?.features?.hardcoreDeath?.at)throw Error("That Hardcore character died permanently. Return to Characters and choose another slot.");
    if(record?.state&&choice?.create&&choice.ownerUid===this.uid&&this.slotId===choice.slotId)throw Error("This slot was created in another tab. Reopen Characters to load it.");
    if(record&&record.version!==1)throw Error("Unsupported RPG save version");
    this.revision=record?.revision??null;
    this.last=record?.state?JSON.stringify(record.state):null;
    this.backupKey="axolotl-rpg:farm-backups:v1:"+String(this.db?.app?.options?.projectId??"local")+":"+(this.emulator?"emulator":"live")+":"+(this.testMode?"test:":"")+(this.uid??"guest")+":"+this.slotId;
    archiveFarmSnapshot(this.backupKey,record?.state,record?.revision);
    if(isLocalPreview())globalThis.downloadRpgFarmBackups=()=>{const blob=new Blob([JSON.stringify(readFarmSnapshots(this.backupKey),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="rpg-farm-backups.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    this.message(this.testMode?"Separate test save loaded (this browser)":this.uid?"Account save loaded":"Guest progress saves on this browser");
    this.watchWallet();
    this.unwatch=authSdk.onIdTokenChanged(auth,user=>{
      if(canPlayRpg(user)&&user.uid===this.uid)return;
      this.walletUnwatch?.();this.blocked=true;this.stop();
      const g=this.game;
      g.active=false;g.clearKeys();g.idleLogout?.stop();g.desktopMouse?.release();
      if(g.frame!=null){cancelAnimationFrame(g.frame);g.frame=null;}
      for(const dialog of document.querySelectorAll("dialog[open]"))dialog.close();
      g.audio?.updateSoundscape(null,null,null,false,false);
      g.loading.hidden=false;g.loadingMessage.textContent="Sign in with a confirmed email, then reload to play.";g.retry.hidden=false;
    });
    return record?.state??null;
  }
  async handoff(){
    const g=this.game;
    if(this.blocked||this.resetting||this.bankPending||g.entering||g.sleeping||g.dying||g.developer?.active||g.developer?.busy||g.adminTest?.busy||!g.world||!g.player)return false;
    const active=g.active;
    g.active=false;g.clearKeys();this.stop();
    if(g.frame!==null){cancelAnimationFrame(g.frame);g.frame=null;}
    // Cancel only uncommitted work; save the real current inventory, XP and position.
    g.workQueue?.cancel("");
    for(const d of document.querySelectorAll("dialog[open]"))try{d.close();}catch{}
    let saved=false;
    try{saved=await this.flush();}catch(e){console.error("Handoff save failed",e);}
    if(!saved){
      g.active=active;
      if(active){this.start();g.lastTime=performance.now();if(g.frame===null)g.frame=requestAnimationFrame(t=>g.tick(t));}
      this.message("Account switch blocked: save failed. Retry after saving.");
      return false;
    }
    this.blocked=true;g.sessionTakenOver=true;g.confirmedReload=true;this.walletUnwatch?.();
    this.message("Saved. This RPG session moved to another tab. Reload to play.");
    g.audio?.updateSoundscape(null,null,null,false,false);g.desktopMouse?.release();
    g.loading.hidden=false;g.loadingMessage.textContent="Your character was saved and this session was signed out. Reload this tab to play again.";
    g.retry.hidden=false;
    return true;
  }
  watchWallet(){
    this.walletUnwatch?.();const label=document.getElementById("rpg-star-balance");if(this.testMode){this.renderTestWallet();return;}if(!this.uid){label.textContent="Sign in for Star Coins";return;}
    label.textContent="Loading Star Coins…";const wallet=this.sdk.doc(this.db,"users",this.uid,"wallets","starCoins");
    this.walletUnwatch=this.sdk.onSnapshot(wallet,snap=>{if(this.auth.currentUser?.uid!==this.uid)return;const n=snap.data()?.balance??0;label.textContent=Number.isSafeInteger(n)&&n>=0?n.toLocaleString()+" Star Coins":"Star Coins unavailable";},()=>{if(this.auth.currentUser?.uid===this.uid)label.textContent="Star Coins unavailable";});
  }
  renderTestWallet(){document.getElementById("rpg-star-balance").textContent=this.testCoins.toLocaleString()+" TEST Star Coins";}
  writeTest(state,debit=0){
    if(!this.testMode||!this.testKey||this.blocked||this.auth.currentUser?.uid!==this.uid)throw Error("Test account changed");
    const current=JSON.parse(localStorage.getItem(this.testKey)||"null");
    if((current?.revision??null)!==this.revision)throw Error("SAVE_CONFLICT");
    if(!Number.isSafeInteger(debit)||debit<0||debit>this.testCoins)throw Error("Not enough Star Coins");
    const revision=crypto.randomUUID(),testCoins=this.testCoins-debit;
    localStorage.setItem(this.testKey,JSON.stringify({version:1,revision,state,testCoins,updatedAt:Date.now()}));
    this.revision=revision;this.testCoins=testCoins;this.renderTestWallet();
    return debit;
  }
  idleWriteClosed(idleExit=false){return !idleExit&&this.game.idleLogout?.expired?.()===true;}
  start(){
    if(this.idleWriteClosed())return;
    if(this.timer!==null||this.blocked)return;
    this.timer=setInterval(()=>{if(this.game.active&&!this.game.leaving&&!this.game.sleeping&&!this.deathPending)void this.save();},AUTOSAVE_MS);
    this.defeatTimer=setInterval(()=>{if(this.game.active&&this.deathPending&&!this.pending&&!this.blocked)void this.save();},DEFEAT_RETRY_MS);
  }
  stop(){if(this.timer!==null)clearInterval(this.timer);if(this.defeatTimer!=null)clearInterval(this.defeatTimer);this.timer=null;this.defeatTimer=null;}
  async buyTestGroveCollectible(){
    if(!this.testMode||!this.game.player.paidMembership||this.blocked||this.resetting||this.bankPending||this.deathPending)return "Test purchase unavailable.";
    if(this.game.testGroveOwned)return "Already owned in test mode.";
    this.bankPending=true;try{
      await this.pending;
      if(!this.testMode||this.blocked||!this.game.player.paidMembership||this.auth.currentUser?.uid!==this.uid)return "Account or membership changed.";
      if(this.game.testGroveOwned)return "Already owned in test mode.";
      const inv=this.game.inventory,original=structuredClone(inv.slots),originalCoins=inv.coins;
      if(!inv.exchange([{id:"coin",quantity:GROVE_AXOLOTL.price}],[]))return "Not enough village coins.";
      try{const state=captureSave(this.game);state.position.testGroveOwned=true;
       this.writeTest(state);this.game.testGroveOwned=true;this.last=JSON.stringify(state);return "";
      }catch(e){inv.slots=original;inv.coins=originalCoins;inv.render();throw e;}
    }catch(e){if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();}return e.message==="Not enough village coins"?e.message:"Test purchase failed. Reload and try again.";}finally{this.bankPending=false;}
  }
  async buyLiveGroveCollectible(endpoint,user){
    const g=this.game,inv=g.inventory,item=GROVE_AXOLOTL;
    if(this.testMode||this.emulator||!this.deathDebitAllowed||this.bankPending||this.deathPending||this.blocked||this.resetting||!g.player.paidMembership||user?.uid!==this.uid||!user.emailVerified)return {error:"Purchase unavailable."};
    if(inv.count("coin")<item.price)return {error:"Not enough village coins."};
    await this.pending;if(!await this.save()||this.blocked||this.bankPending)return {error:"Save your character and try again."};
    this.bankPending=true;
    let sent=false;
    try{
      if(this.auth.currentUser!==user||!g.player.paidMembership||inv.count("coin")<item.price||!this.revision)throw Error("Character or membership changed.");
      const idToken=await user.getIdToken();if(this.auth.currentUser!==user||!g.player.paidMembership)throw Error("Account changed.");
      sent=true;
      const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,itemId:item.id,expectedPrice:item.price,expectedRevision:this.revision,saveId:this.slotId})});
      const data=await res.json();
      if(!res.ok){if(res.status<500&&res.status!==409)sent=false;throw Error(data.error||"Purchase unavailable.");}
      if(data.alreadyOwned)return {alreadyOwned:true};
      if((this.slotId!=="character"&&data.saveId!==this.slotId)||data.currency!=="villageCoins"||data.charged!==item.price||typeof data.revision!=="string"||!data.revision||this.auth.currentUser!==user)throw Error("Purchase response not confirmed.");
      if(!inv.exchange([{id:"coin",quantity:item.price}],[]))throw Error("Reload to synchronize the purchase.");
      this.revision=data.revision;this.last=JSON.stringify(captureSave(g));return {alreadyOwned:false};
    }catch(e){
      if(sent){this.blocked=true;this.stop();this.message("Reload to synchronize the collectible purchase.");return {error:(e.message||"Purchase could not be confirmed.")+" Reload the RPG before continuing."};}
      return {error:e.message||"Purchase unavailable."};
    }finally{this.bankPending=false;}
  }
  walletDebit(balance){
    return this.slotId!=="character"||this.game.featureState?.characterMode?
      {balance,rpgSpendSlot:this.slotId,rpgSpendAt:this.sdk.serverTimestamp()}:{balance};
  }
  async teleportHome(){
    const g=this.game,p=g.player;
    if(!canCharacterFastTravel(g))return "Traveler characters cannot fast travel.";
    if(!canUsePurchasedStarCoins(g))return "Iron characters cannot spend the shared Star Coin balance.";
    if(!this.uid||this.blocked||this.resetting||this.bankPending||this.deathPending)return "Teleport unavailable. Sign in or finish saving first.";
    if(p.mapId==="house")return "You are already home.";
    if(g.combat.hostile()||g.scene.dungeon)return "Leave combat and the dungeon before teleporting.";
    this.bankPending=true;
    try{
      await this.pending;
      if(this.blocked||this.auth.currentUser?.uid!==this.uid)throw Error("Account changed.");
      const staff=await verifyStaff(),cost=staff?0:500;
      if(this.auth.currentUser?.uid!==this.uid)throw Error("Account changed.");
      if(!confirm(cost?"Teleport home for 500 Star Coins?":"Teleport home for free (staff)?"))return "";
      const h=g.world.interiors.house,t=h.tileSize,state=captureSave(g);
      const next={...state,position:{...state.position,mapId:"house",x:(h.spawn.x+.5)*t,y:(h.spawn.y+.5)*t,facing:"down",elevation:0}};
      if(this.testMode){if(!staff)throw Error("Staff access expired.");this.writeTest(next,0);}
      else{
        const sdk=this.sdk,revision=crypto.randomUUID(),expected=this.revision,wallet=sdk.doc(this.db,"users",this.uid,"wallets","starCoins"),user=sdk.doc(this.db,"users",this.uid);
        await sdk.runTransaction(this.db,async tx=>{
          const snap=await tx.get(this.ref),account=await tx.get(user);
          const a=account.data();if(!a||(a.status??"active")!=="active"||a.role==="banned")throw Error("Active account required.");
          const actualStaff=["admin","owner"].includes(a.role);
          if(actualStaff!==staff)throw Error("Role changed. Try again.");
          if((snap.exists()?snap.data().revision:null)!==expected)throw Error("SAVE_CONFLICT");
          if(cost){const w=await tx.get(wallet),balance=w.data()?.balance;if(!Number.isSafeInteger(balance)||balance<cost)throw Error("Not enough Star Coins.");tx.update(wallet,this.walletDebit(balance-cost));}
          tx.set(this.ref,{version:1,revision,state:{...next,position:{...next.position,homeTeleportDebit:cost}},updatedAt:sdk.serverTimestamp()});
        });this.revision=revision;
      }
      g.combat.clearEncounter();g.workQueue.cancel("");g.clearKeys();Object.assign(p,{mapId:"house",x:next.position.x,y:next.position.y,facing:"down",elevation:0,moving:false});this.last=JSON.stringify(next);g.canvas.focus();return cost?"Teleported home for 500 Star Coins.":"Teleported home for free.";
    }catch(e){if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();}console.error("Home teleport failed",e);return e.message||"Teleport failed.";}finally{this.bankPending=false;}
  }
  async buyBankSlots(){
    if(!canUsePurchasedStarCoins(this.game))return "Iron characters cannot spend the shared Star Coin balance.";
    if(this.slotId!=="character"&&!this.game.featureState?.characterMode)return "This slot does not support Star Coin purchases.";
    if(!this.testMode&&(!this.uid||!LIVE_ORIGINS.has(location.origin)))return "Bank expansion is available on the live site with a signed-in account.";
    if(this.bankPending||this.deathPending||this.blocked||this.resetting)return "Another save is in progress.";
    this.bankPending=true;try{await this.pending;if(this.blocked||this.auth.currentUser?.uid!==this.uid)return "Account changed; reload.";
    const b=this.game.bank;if(b.capacity>=BANK_MAX)return "Maximum capacity reached.";const state=captureSave(this.game),cost=bankPrice(b.capacity);
    const next={...state,bank:{...b,capacity:b.capacity+BANK_STEP}};
    if(this.testMode){this.writeTest(next,cost);b.capacity=next.bank.capacity;this.last=JSON.stringify(next);return "Purchased 25 bank slots with TEST Star Coins.";}
    const revision=crypto.randomUUID(),expected=this.revision,sdk=this.sdk,wallet=sdk.doc(this.db,"users",this.uid,"wallets","starCoins");
    await sdk.runTransaction(this.db,async tx=>{const snap=await tx.get(this.ref),coins=await tx.get(wallet);if((snap.exists()?snap.data().revision:null)!==expected)throw Error("SAVE_CONFLICT");const balance=coins.data()?.balance;if(!Number.isSafeInteger(balance)||balance<cost)throw Error("Not enough Star Coins");if((snap.data()?.state?.bank?.capacity??100)!==b.capacity)throw Error("Bank capacity changed");tx.update(wallet,this.walletDebit(balance-cost));tx.set(this.ref,{version:1,revision,state:next,updatedAt:sdk.serverTimestamp()});});
    b.capacity=next.bank.capacity;this.revision=revision;this.last=JSON.stringify(next);return "Purchased 25 bank slots.";
    }catch(e){if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();}return e.message==="Not enough Star Coins"?e.message:"Bank purchase failed. Reload and try again.";}finally{this.bankPending=false;}
  }
  async buyInventorySlots(){
    if(!canUsePurchasedStarCoins(this.game))return "Iron characters cannot spend the shared Star Coin balance.";
    if(!this.testMode&&(!this.uid||!this.deathDebitAllowed))return "Inventory expansion requires a signed-in live account or emulator.";
    if(this.bankPending||this.deathPending||this.blocked||this.resetting)return "Another save is in progress.";
    this.bankPending=true;
    try{
      await this.pending;if(this.blocked||this.auth.currentUser?.uid!==this.uid)return "Account changed; reload.";
      const inv=this.game.inventory,old=inv.unlockedSlots,cost=inventoryPrice(old);
      if(cost===null)return "Inventory fully unlocked.";
      const state=captureSave(this.game),slots=inv.slots.slice(0,Math.max(30,old+10)).map(s=>s?{...s}:null),next={...state,inventory:{...state.inventory,slots,unlockedSlots:old+10}};
      if(this.testMode)this.writeTest(next,cost);
      else{
        const sdk=this.sdk,revision=crypto.randomUUID(),expected=this.revision,wallet=sdk.doc(this.db,"users",this.uid,"wallets","starCoins");
        await sdk.runTransaction(this.db,async tx=>{const snap=await tx.get(this.ref),coins=await tx.get(wallet);if((snap.exists()?snap.data().revision:null)!==expected)throw Error("SAVE_CONFLICT");if((snap.data()?.state?.inventory?.unlockedSlots??10)!==old)throw Error("Inventory capacity changed");const balance=coins.data()?.balance;if(!Number.isSafeInteger(balance)||balance<cost)throw Error("Not enough Star Coins");tx.update(wallet,this.walletDebit(balance-cost));tx.set(this.ref,{version:1,revision,state:next,updatedAt:sdk.serverTimestamp()});});
        this.revision=revision;
      }
      inv.unlockedSlots=old+10;this.last=JSON.stringify(next);return "Purchased 10 inventory slots.";
    }catch(e){if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();}return e.message==="Not enough Star Coins"?e.message:"Inventory purchase failed. Check deployed rules or reload.";}finally{this.bankPending=false;}
  }
  async saveDeath(penalty){
    if(this.deathPending)return this.save();
    if(penalty<=0){this.game.notify("No Star Coins lost: safe village or non-dungeon interior.");return true;}
    if(!this.deathDebitAllowed){this.game.notify("Guest or protected preview: no Star Coins deducted (would lose "+penalty+").");return true;}
    this.game.notify("Defeat penalty: up to "+penalty+" "+(this.testMode||this.emulator?"test ":"")+"Star Coins. Saving…");
    this.deathPending={amount:Math.min(50,Math.max(0,Math.floor(penalty)))};
    this.message("Saving defeat and Star Coin loss…");await this.pending;return this.save();
  }
  async write(state,death=null,{idleExit=false}={}){
    const checkDeadline=()=>{if(this.idleWriteClosed(idleExit))throw Error("RPG_IDLE_DEADLINE");};
    checkDeadline();
    if(this.blocked||(this.auth.currentUser?.uid??null)!==this.uid)throw Error("Account changed");
    if(state){const previous=this.last?JSON.parse(this.last):null;const problems=farmLoss(previous,state);if(problems.length){archiveFarmSnapshot(this.backupKey,previous,this.revision);throw Error("FARM_DATA_LOSS: "+problems.join(", "));}}
    if(this.testMode)return this.writeTest(state,death?cappedLoss(this.testCoins,death.amount):0);
    const revision=crypto.randomUUID(),expected=this.revision;let loss=0;this.lastValidation=[];
    if(this.uid){
      const {runTransaction,serverTimestamp}=this.sdk;
      loss=await runTransaction(this.db,async tx=>{
        const snap=await tx.get(this.ref);
        checkDeadline();
        if((snap.exists()?snap.data().revision:null)!==expected)throw Error("SAVE_CONFLICT");
        this.lastValidation=saveDiagnostics(state,snap.data()?.state);
        const problems=state?farmLoss(snap.data()?.state,state):[];if(problems.length)throw Error("FARM_DATA_LOSS: "+problems.join(", "));
        let amount=0,savedState=state;
        if(death&&state){
          const wallet=this.sdk.doc(this.db,"users",this.uid,"wallets","starCoins"),walletSnap=await tx.get(wallet);
          if(walletSnap.exists()){
            const balance=walletSnap.data().balance;
            if(!Number.isSafeInteger(balance)||balance<0)throw Error("Invalid Star Coin balance");
            amount=cappedLoss(balance,death.amount);
            if(amount>0){
              savedState={...state,position:{...state.position,deathDebit:amount}};
              checkDeadline();tx.update(wallet,{balance:balance-amount});
            }
          }
        }
        // Local-only reproduction fixture: no tokens, account identifiers or wallet data.
        if(isLocalPreview()){
          const prior=structuredClone(snap.data()?.state??null),attempt=structuredClone(savedState);
          globalThis.downloadRpgSaveDiagnostic=()=>{
            const blob=new Blob([JSON.stringify({prior,attempt},null,2)],{type:"application/json"});
            const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="rpg-save-diagnostic.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
          };
        }
        checkDeadline();tx.set(this.ref,{version:1,revision,state:savedState,updatedAt:serverTimestamp()});
        return amount;
      });
    }else{
      const current=readGuestSlot(this.slotId);
      if((current?.revision??null)!==expected)throw Error("SAVE_CONFLICT");
      localStorage.setItem(this.guestKey??guestSaveKey(this.slotId),JSON.stringify({version:1,revision,state,updatedAt:Date.now()}));
    }
    this.revision=revision;return loss;
  }
  hasUnsavedProgress(){return Boolean(this.game.world&&this.game.player&&(this.deathPending||JSON.stringify(captureSave(this.game))!==this.last));}
  downloadSaveReport(){
    if(!isLocalPreview()||!this.failedSaveReport)return;
    const blob=new Blob([JSON.stringify(this.failedSaveReport,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="rpg-save-error.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async flush(options){
    // An earlier in-flight autosave may contain an older snapshot. Capture again after it finishes.
    if(this.pending)await this.pending;
    return this.save(options);
  }
  save({idleExit=false}={}){
    if(this.idleWriteClosed(idleExit))return Promise.resolve(false);
    if(this.game.developer?.active)return Promise.resolve(false);
    if(this.blocked||this.resetting||this.bankPending||!this.game.world||!this.game.player)return Promise.resolve(false);
    if(this.pending)return this.pending;
    const death=this.deathPending,state=captureSave(this.game),serialized=JSON.stringify(state);
    if(!death&&serialized===this.last)return Promise.resolve(true);
    this.message("Saving…");
    this.pending=this.write(state,death,{idleExit}).then(loss=>{
      if(death&&this.deathPending===death){this.deathPending=null;this.game.notify(loss?"Lost "+loss+" Star Coin"+(loss===1?"":"s")+" after defeat.":"No Star Coins lost; wallet is empty or does not exist.");}
      if(this.diagnosticButton)this.diagnosticButton.hidden=true;this.failedSaveReport=null;
      archiveFarmSnapshot(this.backupKey,state,this.revision);this.last=serialized;this.message("Saved at "+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit",second:"2-digit"}));return true;
    }).catch(e=>{
      if(e.message==="RPG_IDLE_DEADLINE")return false;
      if(isLocalPreview()){
        this.failedSaveReport={code:e?.code??null,name:e?.name??null,message:String(e?.message??e).slice(0,1000),checks:this.lastValidation??[],questStage:state.fisherQuest?.stage,dungeonClear:state.fisherQuest?.highestClear};
        if(this.diagnosticButton)this.diagnosticButton.hidden=false;
      }
      if(String(e.message).includes("FARM_DATA_LOSS")){this.blocked=true;this.stop();this.message("Save blocked: farm data would be lost. Keep your backups and reload.");this.game.notify("Save protection stopped an unsafe farm update. Do not reset your character.");console.error(e);}
      else if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();this.message("Save conflict. Reload before continuing.");this.game.notify("Progress changed in another tab. Reload to resume saving.");}
      else{const detail=saveErrorMessage(e,this.emulator);this.message(death?"Defeat recovery: "+detail:String(e.code??"").replace(/^firestore\//,"")==="permission-denied"&&this.lastValidation?.length?"Save rejected by Firestore. Check: "+this.lastValidation.join(", ")+".":detail);if(death)this.game.notify("Defeat recovery is paused until the save succeeds.");console.error("RPG save failed", {code:e?.code??null,name:e?.name??null,message:e?.message??String(e),validation:this.lastValidation??[],diagnostic:isLocalPreview()?"Run downloadRpgSaveDiagnostic() in console to export a local reproduction fixture.":undefined,project:this.db?.app?.options?.projectId??null,emulator:this.emulator===true});}
      return false;
    }).finally(()=>{this.pending=null;});
    return this.pending;
  }
  async reserveLegacyHardcoreName(character){
    if(!this.uid||this.testMode||this.game.featureState.characterNameKey)return;
    const [{app},{getFunctions,httpsCallable}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js")]);
    const {data}=await httpsCallable(getFunctions(app,"us-central1"),"rpgClaimCharacterName")({saveId:this.slotId,revision:this.revision,character,registerLegacy:true});
    if(this.auth.currentUser?.uid!==this.uid||typeof data?.revision!=="string")throw Error("Could not verify the Hardcore name reservation.");
    if(data.legacyDuplicate)return; // An existing registry claim already prevents any new reuse.
    if(typeof data.nameKey!=="string")throw Error("Could not reserve this Hardcore character name.");
    this.game.featureState.characterNameKey=data.nameKey;
    this.revision=data.revision;this.last=JSON.stringify(captureSave(this.game));
  }
  async claimInitialName(character){
    if(this.testMode)return;
    if(!this.uid){
      const key=character.name.normalize("NFKC").toLowerCase();
      if(RPG_SLOT_IDS.some(id=>id!==this.slotId&&readGuestSlot(id)?.state?.character?.name?.normalize("NFKC").toLowerCase()===key))throw Error("That character name is already in use in this browser.");
      return;
    }
    if(!this.game.featureState?.characterMode)return; // Legacy save on the old backend.
    if(!await this.flush()||!this.revision)throw Error("Could not save the unnamed character slot.");
    this.bankPending=true;
    try{
      const [{app},{getFunctions,httpsCallable}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js")]);
      const {data}=await httpsCallable(getFunctions(app,"us-central1"),"rpgClaimCharacterName")({saveId:this.slotId,revision:this.revision,character});
      if(typeof data?.revision!=="string"||this.auth.currentUser?.uid!==this.uid)throw Error("The name reservation was not confirmed. Reopen this character.");
      if(typeof data.nameKey!=="string")throw Error("Missing character name reservation. Reopen Characters to continue.");
      this.game.featureState.characterNameKey=data.nameKey;
      this.revision=data.revision;
    }finally{this.bankPending=false;}
  }
  async reset(){
    if(this.game.featureState?.characterMode||this.game.featureState?.hardcoreDeath){this.game.notify("Characters with permanent rules cannot reset their save.");return false;}
    if(this.resetting||this.blocked||this.deathPending)return false;
    this.resetting=true;this.stop();
    try{
      await this.pending;
      if(this.blocked)throw Error("Save conflict");
      await this.write(null);
      this.last=null;this.blocked=true;this.message("RPG progress reset.");return true;
    }catch(e){this.message("Reset failed. Progress was not cleared.");console.error(e);return false;}
    finally{this.resetting=false;if(!this.blocked&&this.game.active)this.start();}
  }
  dispose(){this.stop();this.unwatch?.();this.walletUnwatch?.();this.releaseSession?.();this.releaseSession=null;}
}
