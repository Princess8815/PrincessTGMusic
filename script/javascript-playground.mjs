// Student code only runs inside an opaque-origin iframe, never the host.
const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'; media-src data:";
const encode=value=>JSON.stringify(value).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
function bootstrap(payload){
 const send=(type,data)=>parent.postMessage({channel:"ptg-js-preview",nonce:payload.nonce,type,data},"*");
 const logs=[];
 const printable=x=>{try{return typeof x==="string"?x:JSON.stringify(x)??String(x);}catch{return String(x);}};
 for(const name of ["log","info","warn","error"]){
  const original=console[name].bind(console);
  console[name]=(...args)=>{original(...args);const line=args.map(printable).join(" ").slice(0,1000);if(logs.length<150)logs.push(line);send("console",name+": "+line);};
 }
 addEventListener("error",e=>send("console","Error: "+String(e.message).slice(0,1000)));
 addEventListener("unhandledrejection",e=>send("console","Rejected: "+printable(e.reason).slice(0,1000)));
 const style=document.createElement("style");style.textContent=payload.css;document.head.append(style);
 document.body.innerHTML=payload.html;
 const script=document.createElement("script");script.textContent=payload.js;document.body.append(script);
 if(payload.checks){
  setTimeout(async()=>{
   try{
    const results=[];
    for(const check of payload.checks){
     if(check.click){const target=document.querySelector(check.click);if(!target){results.push(false);continue;}target.click();await new Promise(r=>setTimeout(r,25));}
     const node=check.selector?document.querySelector(check.selector):null;
     let actual;
     if(check.kind==="log")actual=logs.includes(check.value);
     else if(check.kind==="exists")actual=!!node;
     else if(!node){results.push(false);continue;}
     else if(check.kind==="text")actual=String(node.textContent??"").trim();
     else if(check.kind==="attr")actual=node.getAttribute(check.property);
     else if(check.kind==="style")actual=getComputedStyle(node)[check.property];
     results.push(check.kind==="log"?actual===true:actual===check.value);
    }
    send("practice",results);
   }catch(error){send("practice-error",String(error.message).slice(0,500));}
  },0);
  return;
 }
 if(!payload.cases)return;
 setTimeout(async()=>{
  try{
   const a=document.querySelector("#a"),b=document.querySelector("#b"),mode=document.querySelector("#mode"),out=document.querySelector("#result");
   if(!a||!b||!mode||!out||!["INPUT","TEXTAREA"].includes(a.tagName)||!["INPUT","TEXTAREA"].includes(b.tagName)||mode.tagName!=="SELECT")throw Error("Use inputs #a and #b, select #mode, and result #result.");
   if(!Array.from(mode.options).some(o=>o.value==="deg")||!Array.from(mode.options).some(o=>o.value==="rad"))throw Error("The mode select needs options deg and rad.");
   const values=[];
   for(const c of payload.cases){
    const button=document.querySelector('button[data-op="'+c.op+'"]');
    if(!button||button.disabled)throw Error("Missing enabled calculator button: "+c.op);
    a.value=c.a;b.value=c.b;mode.value=c.mode;
    for(const node of [a,b,mode]){node.dispatchEvent(new Event("input",{bubbles:true}));node.dispatchEvent(new Event("change",{bubbles:true}));}
    button.click();
    await new Promise(resolve=>setTimeout(resolve,20));
    values.push(String(("value" in out?out.value:out.textContent)??"").trim().slice(0,100));
   }
   send("project",values);
  }catch(error){send("project-error",String(error.message).slice(0,500));}
 },0);
}
export function previewDocument(source,nonce,cases=null,checks=null){
 const payload=encode({html:source.html,css:source.css,js:source.js,nonce,cases,checks});
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isolated student preview</title></head><body><script>('+bootstrap.toString()+')('+payload+');<\/script></body></html>';
}
export function createPreview(container,source,{cases=null,checks=null,onConsole=()=>{},onProject=()=>{},onPractice=()=>{}}={}){
 const nonce=crypto.randomUUID(),frame=document.createElement("iframe");
 frame.setAttribute("sandbox","allow-scripts");frame.setAttribute("credentialless","");
 frame.referrerPolicy="no-referrer";frame.title="Isolated coding preview";
 let active=true,loads=0,projectFinished=false,timer=null;
 const stop=()=>{if(!active)return;active=false;clearTimeout(timer);window.removeEventListener("message",receive);frame.remove();};
 const complete=(error,results)=>{if(projectFinished)return;projectFinished=true;clearTimeout(timer);(checks?onPractice:onProject)(error,results);};
 function receive(event){
  if(!active||event.source!==frame.contentWindow||event.origin!=="null")return;
  const m=event.data;if(!m||m.channel!=="ptg-js-preview"||m.nonce!==nonce)return;
  if(m.type==="console"&&typeof m.data==="string")onConsole(m.data.slice(0,1000));
  if(cases&&m.type==="project"&&Array.isArray(m.data)&&m.data.length===cases.length&&m.data.every(v=>typeof v==="string"&&v.length<=100))complete(null,m.data);
  if(checks&&m.type==="practice"&&Array.isArray(m.data)&&m.data.length===checks.length&&m.data.every(v=>typeof v==="boolean"))complete(null,m.data);
  if(checks&&m.type==="practice-error"&&typeof m.data==="string")complete(m.data.slice(0,500));
  if(cases&&m.type==="project-error"&&typeof m.data==="string")complete(m.data.slice(0,500));
 }
 window.addEventListener("message",receive);
 frame.addEventListener("load",()=>{if(++loads>1){if(cases||checks)complete("Preview navigation interrupted the code check.");stop();onConsole("Preview closed after attempting navigation.");}});
 frame.srcdoc=previewDocument(source,nonce,cases,checks);
 container.replaceChildren(frame);
 if(cases||checks)timer=setTimeout(()=>{complete("Code check timed out. Fix the code and retry.");stop();},12000);
 return stop;
}
