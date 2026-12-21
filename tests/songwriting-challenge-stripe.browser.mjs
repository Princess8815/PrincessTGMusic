import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {CHALLENGE_LINKS} from "../script/challenge-stripe.mjs";
const root=process.cwd(),profile=fs.mkdtempSync(path.join(os.tmpdir(),"challenge-stripe-"));
const routes=new Set(["/pages/challenges.html","/pages/Accidental-Songwriters-Challenge.html","/script/form.js","/script/genres.js","/script/challenge-stripe.mjs","/script/site-errors.js","/styles/challenge.css"]);
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost"), name=url.pathname;
 if(!routes.has(name))return res.writeHead(404).end();
 const data=fs.readFileSync(path.join(root,"."+name));
 const html=name.endsWith(".html");
 let out=data.toString("utf8");
 if(html) out=out.replace("<head>",'<head><script>globalThis.sent=[]; const nativeFetch=globalThis.fetch.bind(globalThis);globalThis.fetch=(url,options)=>{if(!String(url).startsWith("https://formspree.io/f/"))return nativeFetch(url,options);sent.push(Object.fromEntries(options.body));if(globalThis.failSubmission)return Promise.resolve(new Response(JSON.stringify({error:"Fixture rejected"}),{status:400}));return Promise.resolve(new Response(JSON.stringify({ok:true}),{status:200}));};</script>');
 res.writeHead(200,{"Content-Type":html?"text/html; charset=utf-8":name.endsWith(".css")?"text/css":"text/javascript; charset=utf-8"}).end(out);
});
server.listen(0,"127.0.0.1");await new Promise(resolve=>server.once("listening",resolve));
const chrome=spawn(process.env.CHROME_EXE??"C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--remote-debugging-port=0","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let ws;
const wait=(ms=80)=>new Promise(r=>setTimeout(r,ms));
try{
 const portFile=path.join(profile,"DevToolsActivePort");
 for(let i=0;i<100&&!fs.existsSync(portFile);i++)await wait();
 const port=Number(fs.readFileSync(portFile,"utf8").split(/\r?\n/)[0]);
 const [target]=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const pending=new Map();let id=0;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
 const call=async(method,params={})=>{
  const n=++id;
  const m=await new Promise(r=>{pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}));});
  if(m.error)throw Error(JSON.stringify(m.error));return m.result;
 };
 const ev=async expression=>{
  const r=await call("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;
 };
 const ready=async probe=>{for(let i=0;i<50;i++){if(await ev(probe))return;await wait();}throw Error(probe);};
 await call("Network.enable");await call("Network.setBlockedURLs",{urls:["https://*"]});
 await call("Emulation.setDeviceMetricsOverride",{width:390,height:850,deviceScaleFactor:1,mobile:true});
 const origin="http://127.0.0.1:"+server.address().port;
 for(const [kind,page,price] of [["regular","challenges.html","$5"],["accidental","Accidental-Songwriters-Challenge.html","$10"]]){
  await call("Page.navigate",{url:origin+"/pages/"+page});
  await ready('document.querySelector("#payment-confirmation")?.hidden===true');
  const form='document.querySelector(".challenge-form")';
  await ev('(()=>{globalThis.failSubmission=true;const form='+form+';for(const e of form.querySelectorAll("[required]")){if(e.type==="checkbox")e.checked=true;else if(e.tagName==="SELECT")e.value=[...e.options].find(o=>o.value&&!o.disabled).value;else e.value=e.type==="email"?"fixture@example.test":"Fixture";}form.requestSubmit();})()');
  await ready('sent.length===1&&!document.getElementById("submit-error").hidden');
  assert.equal(await ev('document.querySelector("#payment-confirmation").hidden'),true);
  await ev('globalThis.failSubmission=false;'+form+'.requestSubmit()');
  await ready('sent.length===2&&!document.querySelector("#payment-confirmation").hidden');
  const formData=await ev("sent.at(-1)");
  const url=new URL(await ev('document.querySelector("#stripe-pay-button").href'));
  assert.equal(url.origin+url.pathname,CHALLENGE_LINKS[kind]);
  assert.equal(url.searchParams.get("client_reference_id"),formData["Payment Reference"]);
  assert.equal(formData["Minimum Payment"],price);
  assert.equal(url.searchParams.size,1);
  await call("Page.reload");
  await ready('document.querySelector("#payment-confirmation")?.hidden===false');
  assert.equal(await ev('document.querySelector("#stripe-pay-button").href'),url.href);
 }
 console.log("Verified both real forms at phone width: rejected form has no payment prompt; successful form passes the matching reference to the correct Stripe link and survives reload. No submissions or charges left the fixture.");
}finally{
 if(ws)ws.close();
 chrome.kill();
 await new Promise(resolve=>server.close(resolve));
}
