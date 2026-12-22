// Standalone transport for a fully authoritative Solo interface. It never sends local game state.
const fields=Object.freeze({gather:["resource"],build:["plot","id"],downgrade:["plot","id"],field:["id","index"],
  research:["id"],train:["id","qty","slot"],claim:["id"],ageQuest:["id"],dailyClaim:["id"],wheelSpin:[],grantReceipt:["id"],inventoryUse:["id","selection"],heal:["id","qty"],dismiss:["id","qty"],levy:["resource"],comfort:[],fieldDowngrade:["id","index"],teardown:["id","index","field","destroy","level"],relief:["targetId","resource","amount"],recall:[],recallOrder:["cityId","slot","arrivesAt"],dungeon:["level","troops"],autoDungeonStart:["level","troops"],autoDungeonStop:[],rival:["id","kind","troops"],rivalLead:["id","hero","troops"],rivalTile:["x","y","kind","hero","troops"],ancientAttack:["x","y","hero","troops"],valleyAttack:["x","y","hero","troops"],valleyGather:["x","y","troops"],expedition:["id","hero","troops"],
  infinitySend:["troops"],infinityRecall:["id"],infinityOpen:["id"],
  cityTransfer:["sourceId","targetId","cargo","troops"],cityReinforce:["sourceId","targetId","cargo","troops"],selectCity:["id"],unlockCity:[],foundCity:["x","y"],diplomacy:["command","value"],gates:["open"],fort:["id","qty"],
  tax:["rate"],production:["resource","rate"],pause:[],resume:[],marketOrder:["offerId","quantity"],tradeExpress:["id"],"hire-hero":["id"],"assign-hero":["id","role"],"invest-hero-point":["id","attribute"],"reward-hero":["id"]});
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
const difficulties=new Set(["peaceful","easy","normal","hard"]);
const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const validRevision=value=>Number.isSafeInteger(value)&&value>=1&&value<Number.MAX_SAFE_INTEGER;
const failure=(code,message)=>({ok:false,code,message});

function encodeArguments(command,args){
  if(!Object.hasOwn(fields,command)||!record(args))return null;
  const keys=[...fields[command],...((command==="dungeon"||command==="infinitySend")&&Object.hasOwn(args,"hero")?["hero"]:[])];
  if(Object.keys(args).length!==keys.length||!keys.every(key=>Object.hasOwn(args,key)))return null;
  const output={};
  for(const key of keys){
    const value=args[key];
    if(key==="troops"||key==="cargo"){
      if(!record(value)||Object.keys(value).length>(key==="troops"?20:5))return null;
      const entries=Object.entries(value).sort(([a],[b])=>a.localeCompare(b));
      if((!entries.length&&!(command==="cityReinforce"&&key==="cargo"))||!entries.every(([id,n])=>/^[a-zA-Z][a-zA-Z0-9]{0,40}$/.test(id)&&Number.isSafeInteger(n)&&n>=0))return null;
      output[key]=Object.fromEntries(entries);
    }else if(["plot","index","qty","quantity","amount","slot","level","x","y","rate","cityId","arrivesAt","sourceId","targetId"].includes(key)||key==="id"&&["selectCity","infinityRecall"].includes(command)){
      if(!(Number.isSafeInteger(value)||(key==="index"&&value===null)||(key==="slot"&&command==="train"&&value==="split")))return null;
      output[key]=value;
    }else if(["open","field","destroy"].includes(key)){
      if(typeof value!=="boolean")return null;
      output[key]=value;
    }else{
      if(typeof value!=="string"||value.length>80)return null;
      output[key]=value;
    }
  }
  return output;
}

/** A session belongs to one verified Firebase UID. Close and recreate it on account change. */
export function verifiedSoloSession({currentUser,fetchRequest=globalThis.fetch,randomId=()=>globalThis.crypto.randomUUID(),
  timeout=()=>AbortSignal.timeout(12_000)}={}){
  const first=currentUser?.();
  if(!first?.uid||first.isAnonymous)throw TypeError("A signed-in Firebase account is required.");
  const uid=first.uid;
  const connection=new AbortController();
  let busy=false,pending=null,campaign=null,serverNow=null;
  const account=()=>{
    const user=currentUser();
    return !connection.signal.aborted&&user?.uid===uid&&!user.isAnonymous?user:null;
  };
  const close=()=>{connection.abort();campaign=null;serverNow=null;pending=null;};
  function disconnected(){if(account())return false;close();return true;}
  async function exchange(data,{isCommand=false}={}){
    if(disconnected())return failure("account-changed","Reopen Solo with your Firebase account.");
    if(busy)return failure("busy","Waiting for Firebase.");
    busy=true;
    try{
      const user=account(), idToken=await user.getIdToken();
      if(disconnected())return failure("account-changed","Your account changed.");
      const response=await fetchRequest(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
        signal:AbortSignal.any([connection.signal,timeout()]),body:JSON.stringify({...data,idToken})});
      const json=await response.json();
      if(disconnected())return failure("account-changed","Your account changed.");
      if(!response.ok){
        if(isCommand&&response.status>=400&&response.status<500&&![408,425,429].includes(response.status)){
          pending=null;
          if(response.status===409){campaign=null;serverNow=null;}
        }
        return failure(response.status===409?"refresh":"rejected",typeof json?.error==="string"?json.error:"Firebase did not accept the request.");
      }
      if(["verified-archive-read","verified-migration-archive"].includes(data.action)){
        const previous=json?.previous;
        return previous===null||record(previous)&&validRevision(previous.revision)&&difficulties.has(previous.difficulty)&&Number.isSafeInteger(previous.prestige)?
          {ok:true,previous:structuredClone(previous)}:failure("response","The server did not return valid archive information.");
      }
      if(!Number.isSafeInteger(json?.serverNow)||!(json.campaign===null||record(json.campaign)&&record(json.campaign.city)&&validRevision(json.campaign.revision))||
        (data.action!=="verified-read"&&json.campaign===null)||
        (isCommand&&json.campaign.revision<=data.revision)||
        (campaign&&(json.campaign===null||json.campaign.revision<campaign.revision)))
        return failure("response","Firebase did not return valid verified progress.");
      if(isCommand)pending=null;
      campaign=json.campaign;serverNow=json.serverNow;
      return {ok:true,campaign:structuredClone(campaign),serverNow};
    }catch{
      if(disconnected())return failure("account-changed","Your account changed.");
      return failure("network",isCommand?"Retry the same order to confirm it with Firebase.":"Couldn't reach Firebase.");
    }finally{busy=false;}
  }
  return {
    read:()=>exchange({action:"verified-read"}),
    archive:()=>exchange({action:"verified-archive-read"}),
    migrationArchive:()=>exchange({action:"verified-migration-archive"}),
    migrateSaved({legacyRevision,timeZone="UTC"}={}){
      if(!Number.isSafeInteger(legacyRevision)||legacyRevision<1||pending)return Promise.resolve(failure("invalid","Wait for the earlier Firebase city to finish saving."));
      return exchange({action:"verified-migrate-saved",revision:campaign?.revision??0,legacyRevision,timeZone});
    },
    restoreMigration(archiveRevision){
      if(!validRevision(archiveRevision)||!campaign||pending)return Promise.resolve(failure("invalid","Load both campaigns and confirm pending orders first."));
      return exchange({action:"verified-migration-restore",revision:campaign.revision,archiveRevision});
    },
    reset(difficulty){
      if(!difficulties.has(difficulty)||!campaign||pending)return Promise.resolve(failure("invalid","Load the campaign and confirm pending orders first."));
      return exchange({action:"verified-reset",revision:campaign.revision,difficulty});
    },
    restore(archiveRevision){
      if(!validRevision(archiveRevision)||!campaign||pending)return Promise.resolve(failure("invalid","Load both campaigns and confirm pending orders first."));
      return exchange({action:"verified-restore",revision:campaign.revision,archiveRevision});
    },
    start(difficulty,plan,timeZone){
      if(!difficulties.has(difficulty))return Promise.resolve(failure("invalid","Choose a valid difficulty."));
      if(pending)return Promise.resolve(failure("pending","Confirm your previous order first."));
      return exchange({action:"verified-start",difficulty,...(plan?{plan}:{}),...(timeZone?{timeZone}:{})});
    },
    command(command,args={}){
      if(disconnected())return Promise.resolve(failure("account-changed","Reopen Solo with your verified Firebase account."));
      if(busy)return Promise.resolve(failure("busy","Waiting for Firebase."));
      const payload=encodeArguments(command,args);
      if(!payload)return Promise.resolve(failure("invalid","Unsupported order or invalid arguments."));
      const signature=JSON.stringify([command,payload]);
      if(pending){
        if(signature!==pending.signature)return Promise.resolve(failure("pending","Confirm your previous order first."));
        return exchange(pending.data,{isCommand:true});
      }
      if(!campaign)return Promise.resolve(failure("load","Load the verified campaign before issuing an order."));
      if(campaign.catchingUp||campaign.world?.gameOver)return Promise.resolve(failure("unavailable","This campaign can't take orders right now."));
      pending={signature,data:{action:"verified-command",revision:campaign.revision,requestId:randomId(),command,args:payload}};
      return exchange(pending.data,{isCommand:true});
    },
    retry:()=>pending?exchange(pending.data,{isCommand:true}):Promise.resolve(failure("no-order","No order is waiting for confirmation.")),
    close,
    get snapshot(){return disconnected()||serverNow===null?null:{campaign:structuredClone(campaign),serverNow};},
    get awaitingConfirmation(){return !disconnected()&&pending!==null;},
  };
}
