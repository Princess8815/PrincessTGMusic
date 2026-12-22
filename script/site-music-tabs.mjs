// Same-origin tabs share transport controls; the original tab owns the media element.
export const MUSIC_STATE_KEY="ptg-site-music-state-v1";
export const MUSIC_COMMAND_KEY="ptg-site-music-command-v1";
const TTL=180_000;
const newId=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);

export function createMusicTabs(host,{now=Date.now}={}) {
  const subscribers=new Set();
  let player=null, fallback=null;
  function read(key){
    try{return JSON.parse(host.localStorage.getItem(key)||"null");}catch{return key===MUSIC_STATE_KEY?fallback:null;}
  }
  function state(){
    const value=read(MUSIC_STATE_KEY);
    return value && typeof value.id==="string" && typeof value.title==="string" &&
      typeof value.playing==="boolean" && Number.isFinite(value.at) && now()-value.at<TTL ? value:null;
  }
  function redraw(){const current=state(); for(const callback of subscribers)callback(current);}
  function write(value){
    fallback=value;
    try{if(value)host.localStorage.setItem(MUSIC_STATE_KEY,JSON.stringify(value));else host.localStorage.removeItem(MUSIC_STATE_KEY);}catch{}
    redraw();
  }
  function handle(action){
    if(!player || state()?.id!==player.id)return;
    const active=player;
    if(action==="pause"){active.pause();publish(active,false);}
    else if(action==="resume")Promise.resolve(active.resume()).catch(()=>{if(player===active)publish(active,false);});
  }
  function publish(active,playing){
    if(active!==player || read(MUSIC_STATE_KEY)?.id!==active.id)return;
    const raw=active.title();
    write({id:active.id,title:(typeof raw==="string"?raw.trim().slice(0,120):"")||"Site music",playing,at:now()});
  }
  function stop(active,reason){
    if(player!==active)return;
    player=null;
    active.yield(reason);
    if(read(MUSIC_STATE_KEY)?.id===active.id)write(null);
  }
  function reconcile(){
    if(player && read(MUSIC_STATE_KEY)?.id!==player.id)stop(player,"superseded");
    redraw();
  }
  host.addEventListener("storage",e=>{
    if(e.key===MUSIC_STATE_KEY||e.key===null)reconcile();
    if(e.key===MUSIC_COMMAND_KEY && e.newValue && player) {
      try{const cmd=JSON.parse(e.newValue);if(cmd.id===player.id && Math.abs(now()-cmd.at)<30_000)handle(cmd.action);}catch{}
    }
  });
  host.addEventListener("pagehide",()=>{if(player)stop(player,"leave");});
  host.addEventListener("pageshow",reconcile);
  host.setInterval?.(()=>{
    if(player)publish(player,player.isPlaying());
    else if(subscribers.size)redraw();
  },15_000);
  return {
    state,
    subscribe(callback){subscribers.add(callback);callback(state());return ()=>subscribers.delete(callback);},
    send(action){
      const current=state();
      if(!current || !["pause","resume"].includes(action))return false;
      if(player?.id===current.id)handle(action);
      else try{host.localStorage.setItem(MUSIC_COMMAND_KEY,JSON.stringify({id:current.id,action,at:now(),nonce:newId()}));}catch{return false;}
      return true;
    },
    bind({title,isPlaying,pause,resume,yield:yieldPlayback}){
      const owner={id:newId(),title,isPlaying,pause,resume,yield:yieldPlayback};
      return {
        claim(){
          if(player && player!==owner)stop(player,"superseded");
          player=owner;
          const raw=title();
          write({id:owner.id,title:(typeof raw==="string"?raw.trim().slice(0,120):"")||"Site music",playing:true,at:now()});
        },
        update:(playing=isPlaying())=>publish(owner,playing),
        release:()=>{if(player===owner){player=null;if(read(MUSIC_STATE_KEY)?.id===owner.id)write(null);}},
        owns:()=>player===owner && read(MUSIC_STATE_KEY)?.id===owner.id,
      };
    },
  };
}

const bus=typeof window!=="undefined" && window.top===window ? createMusicTabs(window) : null;
const noop={claim(){},update(){},release(){},owns(){return true;}};
export function bindSiteMusic(audio,{title,pause=()=>audio.pause(),resume=()=>audio.play(),onYield=()=>{},autoClaim=true}={}){
  if(!bus)return noop;
  const owner=bus.bind({title:title??(()=>document.title.split(" | ")[0]),isPlaying:()=>!audio.paused,
    pause,resume,yield:reason=>{onYield(reason);audio.pause();}});
  // Native media controls can start playback without the surrounding play button.
  audio.addEventListener("play",()=>{
    if(audio.paused||owner.owns())return;
    if(autoClaim)owner.claim();
    else {pause();audio.pause();} // A queued play event cannot steal ownership from a new listener.
  });
  audio.addEventListener("playing",()=>owner.update(true));
  audio.addEventListener("pause",()=>{if(audio.paused)owner.update(false);});
  audio.addEventListener("ended",()=>owner.update(false));
  audio.addEventListener("emptied",()=>{if(!audio.getAttribute("src"))owner.release();});
  audio.addEventListener("error",()=>{if(audio.error && audio.paused)owner.update(false);});
  return owner;
}

export function mountMusicTabControl(container,{compact=false}={}){
  if(!bus||!container)return;
  const doc=container.ownerDocument, control=doc.createElement("button");
  control.type="button";
  control.className="ptg-music-tab-control ptg-theme-exempt";
  control.dataset.compact=String(compact);
  control.hidden=true;
  const icon=doc.createElement("span"), label=doc.createElement("span");
  icon.setAttribute("aria-hidden","true"); label.className="ptg-music-tab-label";
  control.append(icon,label);
  container.append(control);
  let current=null;
  bus.subscribe(track=>{
    current=track;
    control.hidden=!track;
    if(!track)return;
    const name=(track.playing?"Pause":"Resume")+" music: "+track.title;
    control.title=name;
    control.setAttribute("aria-label",name);
    icon.textContent=track.playing?"⏸":"▶";
    label.textContent=track.title;
  });
  control.addEventListener("click",()=>{if(current)bus.send(current.playing?"pause":"resume");});
}
