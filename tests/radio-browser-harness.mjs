import {spawn} from "node:child_process";
import {readFile,mkdir} from "node:fs/promises";
import {join} from "node:path";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export async function runMutedRadioBrowser({chrome,url,size="1200,900",profile,resultKey,timeout=120000}){
 const runProfile=join(profile,"run-"+crypto.randomUUID());await mkdir(runProfile);
 const child=spawn(chrome,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--disable-background-timer-throttling","--disable-renderer-backgrounding","--no-first-run","--remote-debugging-port=0","--user-data-dir="+runProfile,"--window-size="+size,url],{windowsHide:true});
 let stderr="",socket,seq=0,closed=false;const calls=new Map(),errors=[];
 child.stderr.on("data",x=>stderr+=String(x));child.on("exit",()=>closed=true);
 const start=Date.now();let page,port;
 try{
  while(Date.now()-start<60000&&!page&&!closed){
   try{port=(await readFile(join(runProfile,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];
    const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
    page=tabs.find(t=>t.type==="page"&&t.url.startsWith(new URL(url).origin))??tabs.find(t=>t.type==="page");
   }catch{}if(!page)await delay(100);
  }
  if(!page)throw Error("Muted Chrome did not expose a test page. "+stderr.slice(-1500));
  socket=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no;});
  socket.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
   if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")errors.push(m.params.args.map(a=>a.value??a.description).join(" "));
   const c=calls.get(m.id);if(c){calls.delete(m.id);m.error?c.no(Error(m.error.message)):c.ok(m.result);}
  };
  const command=(method,params={})=>new Promise((ok,no)=>{const id=++seq;calls.set(id,{ok,no});socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const r=await command("Runtime.evaluate",{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await command("Runtime.enable");const [width,height]=size.split(",").map(Number);await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
  if(width<500)await command("Emulation.setTouchEmulationEnabled",{enabled:true});
  let result;const end=Date.now()+timeout;
  while(Date.now()<end&&!closed){
   try{result=await evaluate("document.body?.dataset?.["+JSON.stringify(resultKey)+"]??null");if(result)break;}catch{}
   await delay(150);
  }
  let diagnostics="";try{diagnostics=await evaluate("JSON.stringify({url:location.href,status:[...document.querySelectorAll('[role=status]')].map(e=>e.textContent),body:document.body?.outerHTML?.slice(0,3500)})");}catch{}
  if(result!=="PASS")throw Error((result??"Real-time browser fixture timed out")+" | "+diagnostics+" | "+errors.join(" / ")+" | "+stderr.slice(-1500));
  return {result,errors};
 }finally{
  if(socket?.readyState===1){try{socket.send(JSON.stringify({id:++seq,method:"Browser.close"}));}catch{}socket.close();}
  await delay(250);if(!closed)child.kill();
 }
}
