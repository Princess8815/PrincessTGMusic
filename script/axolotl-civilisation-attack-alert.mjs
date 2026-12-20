export const CIV_ATTACK_ALERT_PREF="ptg:civ:attack-alert";
const SEEN_KEY="ptg:civ:attack-alert:played", LOCK="ptg:civ:attack-alert", LAST=256;
const validId=value=>(typeof value==="string"&&value.length>0&&value.length<=100)||Number.isSafeInteger(value);
export function attackAlertKey(scope,order){
  if(!validId(scope)||!validId(order?.id)||!validId(order?.attacker)||!validId(order?.cityId)
      ||!Number.isSafeInteger(order?.issuedAt)||order.issuedAt<0)return null;
  return JSON.stringify([scope,String(order.id),String(order.attacker),String(order.cityId),order.issuedAt]);
}

function playBeep(audio){
  const start=audio.currentTime+.01;
  for(let i=0;i<2;i++){
    const at=start+i*.14, oscillator=audio.createOscillator(), volume=audio.createGain();
    oscillator.type="sine";oscillator.frequency.setValueAtTime(i?760:620,at);
    volume.gain.setValueAtTime(.001,at);
    volume.gain.exponentialRampToValueAtTime(.12,at+.012);
    volume.gain.exponentialRampToValueAtTime(.001,at+.095);
    oscillator.connect(volume);volume.connect(audio.destination);
    oscillator.onended=()=>{oscillator.disconnect();volume.disconnect();};
    oscillator.start(at);oscillator.stop(at+.10);
  }
}

/** Input is hostile incoming marches only. No background service worker is used. */
export function mountCivilisationAttackAlert(root,{
  scope=()=>"solo",paused=()=>false,now=Date.now,win=globalThis,sound=playBeep,
}={}){
  const doc=root?.ownerDocument;
  if(!doc)return {observe(){},destroy(){}};
  let storage;
  try{storage=win.localStorage;}catch{/* Sound can still work for this tab. */}
  const read=(key)=>{try{return storage?.getItem(key)??null;}catch{return null;}};
  const write=(key,value)=>{try{storage?.setItem(key,value);}catch{/* This session retains its own state. */}};
  const getSeen=()=>{
    try{
      const parsed=JSON.parse(read(SEEN_KEY)??"[]");
      return Array.isArray(parsed)?parsed.filter(k=>typeof k==="string"&&k.length<500).slice(-LAST):[];
    }catch{return [];}
  };
  let enabled=read(CIV_ATTACK_ALERT_PREF)==="on",audio=null,unlocking=false,closed=false;
  let current=new Map();
  const ignored=new Set(),localSeen=new Set(),inFlight=new Set();
  const existing=root.querySelector("[data-civ-attack-alert]");
  const button=existing??doc.createElement("button");
  if(!existing){
    button.type="button";button.setAttribute("data-civ-attack-alert","");
    (root.querySelector(".civ-heading")??root).append(button);
  }
  const refreshButton=()=>{
    button.textContent="Attack beep: "+(enabled?"On":"Off");
    button.setAttribute("aria-pressed", String(enabled));
    button.title=enabled&&audio?.state!=="running"
      ?"Sound is on. Click or press a key in the game to allow browser audio."
      :"Beep when a new enemy march targets one of your cities, while the game is open.";
  };
  function ignoreCurrent(){
    for(const key of current.keys())ignored.add(key);
    while(ignored.size>LAST)ignored.delete(ignored.values().next().value);
  }
  function canPlay(key){
    const order=current.get(key);
    return !closed&&enabled&&!paused()&&audio?.state==="running"&&order&&order.arrivesAt>now()&&!ignored.has(key)&&!localSeen.has(key);
  }
  function claim(key){
    if(!canPlay(key))return;
    const list=getSeen();
    if(list.includes(key)){
      localSeen.add(key);
      while(localSeen.size>LAST)localSeen.delete(localSeen.values().next().value);
      return;
    }
    try{
      sound(audio);
      localSeen.add(key);
      while(localSeen.size>LAST)localSeen.delete(localSeen.values().next().value);
      write(SEEN_KEY,JSON.stringify([...list,key].slice(-LAST)));
    }catch{/* Keep future dispatch and mute working if audio becomes unavailable. */}
  }
  function flush(){
    if(!enabled||paused()||audio?.state!=="running"||closed)return;
    for(const key of current.keys()){
      if(inFlight.has(key)||!canPlay(key))continue;
      inFlight.add(key);
      const locks=win.navigator?.locks;
      try{
        if(locks?.request){
          // Only the first live tab that actually plays can mark this wave heard.
          void locks.request(LOCK,()=>claim(key)).catch(()=>claim(key)).finally(()=>inFlight.delete(key));
        }else{
          // Where Web Locks are unavailable, the shared storage ledger is best effort.
          claim(key);inFlight.delete(key);
        }
      }catch{claim(key);inFlight.delete(key);}
    }
  }
  async function unlock(event){
    if(!enabled||closed||unlocking||event?.isTrusted===false)return;
    unlocking=true;
    try{
      const Audio=win.AudioContext??win.webkitAudioContext;
      if(!audio&&Audio)audio=new Audio();
      if(audio&&audio.state!=="running"&&audio.state!=="closed")await audio.resume();
    }catch{/* Some browsers disallow background audio or lack Web Audio. */}
    finally{unlocking=false;refreshButton();flush();}
  }
  const gesture=event=>{if(audio?.state!=="running")void unlock(event);};
  const toggle=event=>{
    if(closed)return;
    enabled=!enabled;
    write(CIV_ATTACK_ALERT_PREF,enabled?"on":"off");
    if(!enabled)ignoreCurrent();
    refreshButton();
    if(enabled)void unlock(event);
  };
  const storageChanged=event=>{
    if(event.key!==CIV_ATTACK_ALERT_PREF)return;
    enabled=event.newValue==="on";
    if(!enabled)ignoreCurrent();
    refreshButton();flush();
  };
  button.addEventListener("click",toggle);
  doc.addEventListener("pointerdown",gesture,{passive:true});
  doc.addEventListener("keydown",gesture);
  win.addEventListener("storage",storageChanged);
  refreshButton();
  return {
    observe(orders){
      if(closed)return;
      const at=now(),campaign=scope(),next=new Map();
      for(const order of Array.isArray(orders)?orders:[]){
        const key=attackAlertKey(campaign,order);
        if(key&&Number.isSafeInteger(order.arrivesAt)&&order.arrivesAt>at)next.set(key,order);
      }
      current=next;
      if(!enabled)ignoreCurrent();
      if(!paused())flush();
    },
    destroy(){
      closed=true;current.clear();button.removeEventListener("click",toggle);
      doc.removeEventListener("pointerdown",gesture);
      doc.removeEventListener("keydown",gesture);
      win.removeEventListener("storage",storageChanged);
      if(audio?.close)void audio.close().catch(()=>{});
      if(!existing)button.remove();
    }
  };
}
