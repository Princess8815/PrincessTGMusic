// Local live chat sends invalidation events, never messages or account data.
// Use Authorization headers, not a token in an EventSource URL.
export function watchChatEvents({url,getToken,onChange,onState=()=>{},fetcher=fetch}){
 const controller=new AbortController(),signal=controller.signal;
 let timer=null,tries=0;
 const retry=()=>{
  if(signal.aborted)return;
  timer=setTimeout(run,Math.min(10000,600*2**Math.min(tries++,4)));
 };
 async function run(){
  try{
   const token=await getToken();
   if(signal.aborted)return;
   const r=await fetcher(url,{cache:"no-store",headers:{Authorization:"Bearer "+token},signal});
   if(!r.ok||!r.headers.get("Content-Type")?.startsWith("text/event-stream")||!r.body){
    void r.body?.cancel().catch(()=>{});throw new Error("Live chat stream unavailable.");
   }
   tries=0;onState(true);onChange();
   const reader=r.body.getReader(),decoder=new TextDecoder();
   let pending="";
   try{
    while(!signal.aborted){
     const {done,value}=await reader.read();if(done)break;
     pending+=decoder.decode(value,{stream:true});
     let end=pending.indexOf("\n\n");
     while(end>=0){
      if(/^event: change$/m.test(pending.slice(0,end)))onChange();
      pending=pending.slice(end+2);end=pending.indexOf("\n\n");
     }
     if(pending.length>4096)throw new Error("Invalid live chat stream.");
    }
   }finally{
    void reader.cancel().catch(()=>{});reader.releaseLock();
   }
  }catch{}
  if(!signal.aborted){onState(false);retry();}
 }
 void run();
 return ()=>{controller.abort();clearTimeout(timer);};
}
