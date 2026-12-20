import {firestoreSoloBackup} from "./axolotl-civilisation-solo-cloud.mjs?v=auto-dungeon-reports-1";
import {freshCampaign,repairFreshSoloPlan,savedSoloPlan,currentCampaign} from "./axolotl-civilisation-solo-campaign.mjs?v=auto-dungeon-reports-1";

export const useFirebaseSolo=hostname=>["princesstg-creations.com","www.princesstg-creations.com","princesstgcreations.pages.dev"].includes(hostname);
export const firebaseSoloUser=user=>!!user?.uid&&!user.isAnonymous;
export const soloAccountChanged=()=>Object.assign(new Error("Your account changed. Reopen Solo to continue."),{code:"solo-account-changed"});
const conflict=error=>error?.code==="solo-cloud-conflict"||error?.code==="solo-account-changed";
export function memorySoloStorage(){
  const entries=new Map();
  return {get length(){return entries.size;},key:i=>[...entries.keys()][i]??null,getItem:k=>entries.get(String(k))??null,
    setItem:(k,v)=>{entries.set(String(k),String(v));},removeItem:k=>{entries.delete(String(k));}};
}

/** In-memory staging; Firestore revisions are the only persistent source of truth. */
export function firebaseSoloSession({store,uid,loaded,accountMatches=()=>true,onStatus=()=>{}}){
  let revision=loaded.manifest.revision,current=loaded.snapshot,pending=null,working=null,blocked=false,failed=false;
  function queue(snapshot){
    if(blocked||!accountMatches()||snapshot?.id!==current.id)return false;
    const wasClean=!pending&&!working&&!failed;
    pending=snapshot;
    if(wasClean)onStatus("dirty");
    return true;
  }
  function save(){
    if(working)return working;
    if(blocked)return Promise.resolve(false);
    if(!accountMatches()){blocked=true;onStatus("conflict");return Promise.resolve(false);}
    if(!pending)return Promise.resolve(true);
    working=Promise.resolve().then(async()=>{
      while(pending){
        const saving=pending;pending=null;
        if(!accountMatches()){blocked=true;onStatus("conflict");return false;}
        onStatus("saving");
        try{
          const result=await store.save(uid,saving,revision);
          if(!accountMatches())throw soloAccountChanged();
          revision=result.revision;current=saving;
          failed=false;
        }catch(error){
          pending??=saving;
          blocked=conflict(error);failed=true;
          onStatus(blocked?"conflict":"retry");
          return false;
        }
      }
      onStatus("saved");return true;
    }).finally(()=>{working=null;});
    return working;
  }
  return {queue,save,get pending(){return !!(pending||working);},get blocked(){return blocked||!accountMatches();},get failed(){return failed;}};
}

export function firebaseSoloAccess(sdk,db,auth){
  const store=firestoreSoloBackup(sdk,db),previous=firestoreSoloBackup(sdk,db,"previous");
  const check=uid=>{if(!firebaseSoloUser(auth.currentUser)||auth.currentUser.uid!==uid)throw soloAccountChanged();};
  return {
    store,previous,check,
    async load(uid){check(uid);const found=await store.load(uid);check(uid);return found;},
    async moveLegacy(uid,storage,known=null){
      check(uid);
      const legacy=repairFreshSoloPlan(storage,currentCampaign(storage));
      if(!legacy)throw Error("No earlier game was found in this browser.");
      const now=Date.now();
      const snapshot={...legacy,id:legacy.id??crypto.randomUUID(),savedAt:legacy.savedAt??now};
      if(known){
        if(snapshot.id!==known.snapshot.id||snapshot.savedAt<=known.snapshot.savedAt)throw Error("The browser copy no longer matches this newer-save recovery.");
        await store.replace(uid,known,snapshot);
      }else await store.save(uid,snapshot,0);
      check(uid);
      return snapshot;
    },
    async start(uid,difficulty,confirmed,known){
      check(uid);
      if(known&&!confirmed)throw Error("Open the confirmation before replacing an existing game.");
      const fresh=freshCampaign(difficulty,Date.now(),known?savedSoloPlan(memorySoloStorage(),{latest:known.snapshot}):undefined);
      if(known)await store.replace(uid,known,fresh);
      else await store.save(uid,fresh,0);
      check(uid);return fresh;
    },
    async restorePrevious(uid,active,prior){
      check(uid);
      // Swapping is explicitly requested. Keep both revision checks and writes in one transaction.
      await store.swap(uid,active,prior);
      check(uid);
    },
  };
}
