// Loaded before a game's audio code. Ordinary website tabs are unaffected.
(()=>{
  let host=window;
  try{
    while(host!==host.parent){
      host=host.parent;
      if(host.location.origin!==location.origin)return;
      if(/^\/app(?:\.html)?\/?$/.test(host.location.pathname))break;
    }
    if(host===window||!/^\/app(?:\.html)?\/?$/.test(host.location.pathname))return;
  }catch{return;}
  const active=()=>host.document.documentElement.dataset.ptgMusicPriority==="on";
  const media=HTMLMediaElement.prototype,play=media.play,pause=media.pause;
  const playing=new Set();
  const contexts=new Map();
  const pausedContexts=new Set();
  media.play=function(){
    if(active())return Promise.resolve();
    // Track programmatically played media too: e.g. detached new Audio().
    playing.add(this);
    const clear=()=>{playing.delete(this);this.removeEventListener("pause",clear);this.removeEventListener("ended",clear);};
    this.addEventListener("pause",clear);this.addEventListener("ended",clear);
    const result=play.call(this);
    result?.catch(clear);
    return result;
  };
  document.addEventListener("play",e=>{if(active()&&e.target instanceof HTMLMediaElement)pause.call(e.target);},true);

  for(const name of ["AudioContext","webkitAudioContext"]){
    const Native=window[name];
    if(!Native)continue;
    window[name]=new Proxy(Native,{construct(Ctor,args,newTarget){
      const ctx=Reflect.construct(Ctor,args,newTarget),resume=ctx.resume.bind(ctx);
      contexts.set(ctx,resume);
      ctx.resume=()=>{
        if(!active())return resume();
        pausedContexts.add(ctx);return Promise.resolve();
      };
      ctx.addEventListener("statechange",()=>{
        if(ctx.state==="closed"){contexts.delete(ctx);pausedContexts.delete(ctx);}
        else if(active()&&ctx.state==="running"){pausedContexts.add(ctx);void ctx.suspend().catch(()=>{});}
      });
      if(active()){
        if(ctx.state==="running")pausedContexts.add(ctx);
        void ctx.suspend().catch(()=>{});
      }
      return ctx;
    }});
  }
  function sync(){
    if(active()){
      for(const el of new Set([...playing,...document.querySelectorAll("audio,video")]))if(!el.paused)pause.call(el);
      for(const ctx of contexts.keys())if(ctx.state==="running"){pausedContexts.add(ctx);void ctx.suspend().catch(()=>{});}
    }else{
      for(const ctx of pausedContexts)if(ctx.state!=="closed")void contexts.get(ctx)?.().catch(()=>{});
      pausedContexts.clear();
    }
  }
  const listen=()=>{host.addEventListener("ptg:music-priority",sync);sync();};
  window.addEventListener("pagehide",()=>host.removeEventListener("ptg:music-priority",sync));
  window.addEventListener("pageshow",listen);
  listen();
})();
