let apiPromise;
const embedOrigins=new Set(["https://www.youtube-nocookie.com","https://www.youtube.com"]);
function youtubeApi(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(apiPromise)return apiPromise;
 apiPromise=new Promise((resolve,reject)=>{
  const before=window.onYouTubeIframeAPIReady,script=document.createElement("script");
  const timeout=setTimeout(()=>reject(Error("Player API timed out")),10000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);try{before?.();}finally{resolve(window.YT);}};
  script.src="https://www.youtube.com/iframe_api";script.async=true;
  script.onerror=()=>{clearTimeout(timeout);reject(Error("Player API unavailable"));};document.head.append(script);
 });
 return apiPromise;
}
export function tvEmbedUrl(id,elapsed,origin,{muted=false}={}){
 const query=new URLSearchParams({autoplay:"1",start:String(Math.max(0,Math.floor(elapsed))),playsinline:"1",enablejsapi:"1"});
 if(muted)query.set("mute","1");
 if(origin.startsWith("https://")||origin.startsWith("http://"))query.set("origin",origin);
 return "https://www.youtube-nocookie.com/embed/"+id+"?"+query;
}
export function watchYouTubeFrame(frame,onError,{muted=false}={}){
 let alive=true,player;
 // Listen for the official IFrame API, retaining the native player's controls.
 void youtubeApi().then(YT=>{if(alive&&frame.isConnected&&embedOrigins.has(new URL(frame.src).origin))player=new YT.Player(frame,{events:{...(muted?{onReady:e=>e.target.mute()}:{}),onError:e=>{if(alive)onError(Number(e.data));}}});}).catch(()=>{});
 return ()=>{alive=false;if(player)player.destroy();else frame.removeAttribute("src");};
}
export function tvReplacementIds(state,failed){
 const current=state.guide.indexOf(state.slot),ids=new Set();
 for(let i=1;i<state.guide.length&&ids.size<3;i++){
  const q=state.guide[(current+i)%state.guide.length];
  if(q.kind==="video"&&!q.local&&q.id!==state.slot.id&&!failed.has(q.id))ids.add(q.id);
 }
 return [...ids];
}
