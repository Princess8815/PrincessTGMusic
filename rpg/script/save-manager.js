import {captureSave} from "./save-state.js";
export const AUTOSAVE_MS=30000;
const GUEST_KEY="axolotl-rpg:guest-save-v1";
export class SaveManager{
  constructor(game){
    this.game=game;this.timer=null;this.pending=null;this.resetting=false;this.blocked=false;this.revision=null;this.last=null;
    this.status=document.getElementById("rpg-save-status");this.optionsStatus=document.getElementById("rpg-options-save-status");
  }
  message(text){this.status.textContent=text;this.optionsStatus.textContent=text;}
  async load(){
    const [{auth,db},sdk,authSdk]=await Promise.all([
      import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")
    ]);
    await auth.authStateReady();
    this.auth=auth;this.db=db;this.sdk=sdk;this.uid=auth.currentUser?.uid??null;
    let record;
    if(this.uid){
      this.ref=sdk.doc(db,"users",this.uid,"rpgSaves","character");
      const snap=await sdk.getDocFromServer(this.ref);record=snap.exists()?snap.data():null;
    }else{
      try{record=JSON.parse(localStorage.getItem(GUEST_KEY)||"null");}catch{record=null;}
    }
    if(record&&record.version!==1)throw Error("Unsupported RPG save version");
    this.revision=record?.revision??null;
    this.last=record?.state?JSON.stringify(record.state):null;
    this.message(this.uid?"Account save loaded":"Guest progress saves on this browser");
    this.unwatch=authSdk.onAuthStateChanged(auth,user=>{
      if((user?.uid??null)!==this.uid){this.blocked=true;this.stop();this.message("Account changed. Reload to continue saving.");this.game.notify("Account changed. Reload the RPG before continuing.");}
    });
    return record?.state??null;
  }
  start(){
    if(this.timer!==null||this.blocked)return;
    this.timer=setInterval(()=>{if(this.game.active)void this.save();},AUTOSAVE_MS);
  }
  stop(){if(this.timer!==null)clearInterval(this.timer);this.timer=null;}
  async write(state){
    if(this.blocked||(this.auth.currentUser?.uid??null)!==this.uid)throw Error("Account changed");
    const revision=crypto.randomUUID(),expected=this.revision;
    if(this.uid){
      const {runTransaction,serverTimestamp}=this.sdk;
      await runTransaction(this.db,async tx=>{
        const snap=await tx.get(this.ref);
        if((snap.exists()?snap.data().revision:null)!==expected)throw Error("SAVE_CONFLICT");
        tx.set(this.ref,{version:1,revision,state,updatedAt:serverTimestamp()});
      });
    }else{
      const current=JSON.parse(localStorage.getItem(GUEST_KEY)||"null");
      if((current?.revision??null)!==expected)throw Error("SAVE_CONFLICT");
      localStorage.setItem(GUEST_KEY,JSON.stringify({version:1,revision,state,updatedAt:Date.now()}));
    }
    this.revision=revision;
  }
  save(){
    if(this.blocked||this.resetting||!this.game.world||!this.game.player)return Promise.resolve(false);
    if(this.pending)return this.pending;
    const state=captureSave(this.game),serialized=JSON.stringify(state);
    if(serialized===this.last)return Promise.resolve(true);
    this.message("Saving…");
    this.pending=this.write(state).then(()=>{
      this.last=serialized;this.message("Saved at "+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit",second:"2-digit"}));return true;
    }).catch(e=>{
      if(String(e.message).includes("SAVE_CONFLICT")){this.blocked=true;this.stop();this.message("Save conflict. Reload before continuing.");this.game.notify("Progress changed in another tab. Reload to resume saving.");}
      else{this.message("Save failed. Will retry in 30 seconds.");console.error(e);}
      return false;
    }).finally(()=>{this.pending=null;});
    return this.pending;
  }
  async reset(){
    if(this.resetting||this.blocked)return false;
    this.resetting=true;this.stop();
    try{
      await this.pending;
      if(this.blocked)throw Error("Save conflict");
      await this.write(null);
      this.last=null;this.blocked=true;this.message("RPG progress reset.");return true;
    }catch(e){this.message("Reset failed. Progress was not cleared.");console.error(e);return false;}
    finally{this.resetting=false;if(!this.blocked&&this.game.active)this.start();}
  }
  dispose(){this.stop();this.unwatch?.();}
}
