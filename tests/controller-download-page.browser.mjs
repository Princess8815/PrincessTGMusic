import assert from "node:assert/strict";
import {existsSync,mkdtempSync,readFileSync,writeFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
const rel="/downloads/minecraft/controller/";
const expected={
 "PrincessTG-Java-Controller-Pack-26.4.1-r2.mrpack":"5fc5ff544caa090ebd671ba65486cd6258091295b714d06fc94cae7d430a123d",
 "PrincessTG-Java-Controller-Pack-26.4.1-r2-Windows.zip":"c7ee89323b952555daa049ccf39c7d8ce64e93bd0384874efa8ffd7fe6e332f4"
};
const profile=mkdtempSync(join(tmpdir(),"ptg-controller-web-"));
let server=null,base="https://princesstg-creations.com",chrome=null,ws=null;
const loc=resolve("dist/downloads/minecraft/controller");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,label)=>{for(let i=0;i<250;i++){try{if(await fn())return}catch{}await sleep(80)}throw Error(label)};
const hash=b=>createHash("sha256").update(b).digest("hex");
try{
 if(!process.argv.includes("--live")){
  server=createServer((req,res)=>{
   const name=req.url===rel?"index.html":req.url.startsWith(rel)?req.url.slice(rel.length):"";
   if(!["index.html","SHA256SUMS.txt",...Object.keys(expected)].includes(name)){res.writeHead(404);return res.end()}
   const body=readFileSync(join(loc,name));
   const archive=Object.hasOwn(expected,name);
   const header={"Content-Type":archive?"application/zip":name.endsWith(".html")?"text/html; charset=utf-8":"text/plain; charset=utf-8","Content-Length":body.length};
   if(archive)header["Content-Disposition"]='attachment; filename="'+name+'"';
   res.writeHead(200,header);res.end(body);
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  base="http://127.0.0.1:"+server.address().port;
 }
 for(const [name,h] of Object.entries(expected)){
  const response=await fetch(base+rel+name,{cache:"no-store"});
  assert.equal(response.status,200,name);assert.match(response.headers.get("content-type")||"",/application\/zip/i);
  assert.ok((response.headers.get("content-disposition")||"").includes(name));
  const bytes=Buffer.from(await response.arrayBuffer());assert.equal(hash(bytes),h,name);
 }
 const sums=await (await fetch(base+rel+"SHA256SUMS.txt",{cache:"no-store"})).text();
 for(const [name,h] of Object.entries(expected))assert.ok(sums.includes(h+"  "+name));
 const marker=join(profile,"DevToolsActivePort");
 chrome=spawn(process.env.CHROME_EXE||"C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless","--disable-background-networking","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore",windowsHide:true});
 await until(()=>existsSync(marker),"Chrome startup");
 const port=readFileSync(marker,"utf8").split(/\r?\n/)[0];
 const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 ws=new WebSocket(tabs.find(t=>t.type==="page").webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0;const pending=new Map(),errors=[];
 ws.onmessage=({data})=>{const p=JSON.parse(data),v=pending.get(p.id);if(p.method==="Runtime.exceptionThrown")errors.push(p.params.exceptionDetails.text);if(v){pending.delete(p.id);p.error?v.reject(p.error):v.resolve(p.result)}};
 const c=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++seq,{resolve,reject});ws.send(JSON.stringify({id:seq,method,params}))});
 const e=async expression=>{const r=await c("Runtime.evaluate",{expression,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 await c("Runtime.enable");await c("Page.enable");
 for(const [width,height,mobile] of [[1280,900,false],[390,844,true],[320,568,true]]){
  await c("Emulation.setDeviceMetricsOverride",{width,height,mobile,deviceScaleFactor:1});
  await c("Page.navigate",{url:base+rel});await until(()=>e('document.readyState==="complete"&&document.title.includes("Controller Pack")'),"page ready");
  const result=await e('({w:innerWidth,scroll:document.documentElement.scrollWidth,buttons:Array.from(document.querySelectorAll("a.button"),a=>({download:a.download,w:a.getBoundingClientRect().width,h:a.getBoundingClientRect().height,x:a.getBoundingClientRect().x,right:a.getBoundingClientRect().right})),grid:getComputedStyle(document.querySelector(".grid")).gridTemplateColumns})');
  assert.ok(result.scroll<=result.w+1,"horizontal overflow "+width+" "+JSON.stringify(result));assert.equal(result.buttons.length,2);
  for(const b of result.buttons){assert.ok(b.h>=44&&b.w>=160&&b.x>=0&&b.right<=result.w+1);assert.ok(Object.hasOwn(expected,b.download))}
  assert.equal(result.grid.trim().split(/\s+/).length,mobile?1:2);
  const snap=await c("Page.captureScreenshot",{format:"png"});writeFileSync(join(profile,width+".png"),Buffer.from(snap.data,"base64"));
  console.log("PASS responsive "+width+"px "+result.grid);
 }
 await c("Page.setDownloadBehavior",{behavior:"allow",downloadPath:profile});
 for(const [name,h] of Object.entries(expected)){
  await e('document.querySelector('+JSON.stringify('a[download="'+name+'"]')+').click()');
  const target=join(profile,name);
  await until(()=>existsSync(target)&&hash(readFileSync(target))===h,"browser download "+name);
  console.log("PASS browser download "+name);
 }
 assert.deepEqual(errors,[]);
 console.log("CONTROLLER DOWNLOAD PAGE PASS "+base+" screenshots "+profile);
}finally{if(ws)ws.close();if(chrome)chrome.kill();if(server)server.close();}
