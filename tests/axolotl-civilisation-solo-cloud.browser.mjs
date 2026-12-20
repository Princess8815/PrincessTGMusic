import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const firebaseOnly=process.env.CIV_TEST_FIREBASE_ONLY==="1";
const pause=(ms=100)=>new Promise(r=>setTimeout(r,ms));
const root=process.cwd(), dir=fs.mkdtempSync(path.join(os.tmpdir(),"civ-fields-test-"));
const main='/pages/axolotl-civilisation-city.html';
const seed={economyVersion:17,city:{plan:{hall:15,roads:[7]},base:{townHall:1,tavern:1}},resources:{wood:100,stone:100,food:100,iron:100,gold:90},buildings:{tavern:1},population:0};
const docs=new Map();
const players=new Set();
const server=http.createServer(async(req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname;
 if(route==="/__presence"){
   const frames=[];for await(const chunk of req)frames.push(chunk);
   const input=JSON.parse(Buffer.concat(frames));
   if(input.action==="presence-heartbeat")players.add(input.idToken);
   res.writeHead(200,{"Content-Type":"application/json"});
   return res.end(JSON.stringify(input.action==="presence-heartbeat"?{ok:true}:{playing:players.size,played24h:players.size,allTime:players.size}));
 }
 if(route==="/__authority"){
   const frames=[];for await(const chunk of req)frames.push(chunk);
   const value=JSON.parse(Buffer.concat(frames));
   if(value.action!=="verified-read"){res.writeHead(400);return res.end();}
   res.writeHead(200,{"Content-Type":"application/json"});
   return res.end(JSON.stringify({campaign:null,serverNow:Date.now()}));
 }
 if(route==="/__mockdata"){
   const frames=[];for await(const chunk of req)frames.push(chunk);
   const {op,key,rows}=JSON.parse(Buffer.concat(frames));
   if(op==="set")for(const [k,v] of rows)docs.set(k,v);
   res.writeHead(200,{"Content-Type":"application/json"});
   return res.end(JSON.stringify(op==="get"?docs.get(key)??null:{ok:true}));
 }
 if(route==="/script/firebase.js"||route.startsWith("/__mock/")){
   const scripts={
    "/script/firebase.js":"export const fixtureUser={uid:'fixture',get emailVerified(){return "+(!firebaseOnly)+"||localStorage.fixtureEmailConfirmed==='1';},isAnonymous:false,getIdToken:async()=>localStorage.testRole||'owner-token'};export const auth={get currentUser(){return fixtureUser}},db={},app={options:{projectId:'fixture'}},usingLocalFirebaseEmulators=false;",
    "/__mock/firebase-auth.js":"export function onIdTokenChanged(a,fn){fn(a.currentUser);} export const onAuthStateChanged=onIdTokenChanged;",
    "/__mock/firebase-firestore.js":"export const doc=(_,...keys)=>keys.join(\"/\");\nconst nx=async data=>{const response=await fetch(\"/__mockdata\",{method:\"POST\",body:JSON.stringify(data)});return response.json();};\nexport const serverTimestamp=()=>Date.now();\nexport async function getDocFromServer(key){if(localStorage.cloudUnavailable==='1')throw Error('Fixture offline');const value=await nx({op:\"get\",key});return {exists:()=>value!==null,data:()=>value};}\nexport async function runTransaction(_,run){\n const rows=[];const result=await run({get:getDocFromServer,set:(key,value)=>rows.push([key,value])});await nx({op:\"set\",rows});return result;\n}",
   };
   return res.writeHead(200,{"Content-Type":"text/javascript"}).end(scripts[route]??"");
 }
 const filename=path.resolve(root,"."+route);
 if(!filename.startsWith(root+path.sep))return res.writeHead(403).end();
 try{
  const ext=path.extname(filename);const type={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml'}[ext]||'application/octet-stream';
  let body=fs.readFileSync(filename);
  if(filename.endsWith('axolotl-civilisation.mjs')||filename.endsWith('axolotl-civilisation-launcher.mjs'))body=body.toString().replaceAll('https://www.gstatic.com/firebasejs/13.2.0/','/__mock/').replaceAll('"princesstg-creations.com","www.princesstg-creations.com"','"127.0.0.1"');
  if(firebaseOnly&&filename.endsWith("axolotl-civilisation-firebase-session.mjs"))body=body.toString().replace("hostname=>[","hostname=>[\"127.0.0.1\",");
  if(filename.endsWith("axolotl-civilisation-verified-session.mjs"))body=body.toString().replace("https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation","/__authority");
  if(filename.endsWith("axolotl-civilisation-presence.mjs"))body=body.toString().replace("https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation","/__presence");
  if(ext==='.html'&&filename.endsWith('city.html')){
   body=body.toString().replace('<div id="auth-container"></div>','<div id="auth-container"><div class="auth-bar"><span>Welcome, Preview!</span><div class="auth-bar-actions"><button>Log Out</button></div></div></div>').replace('<head>', '<head><script>window.ts=Math.max(Date.now(), JSON.parse(localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")||"null")?.savedAt||0);Date.now=()=>window.ts; if(!sessionStorage.seed){localStorage.setItem("ptg:axolotl-civilisation:resources:v1:fresh-solo",JSON.stringify({...'+JSON.stringify(seed)+',lastTickAt:ts}));sessionStorage.seed="1";}</script><link rel="stylesheet" href="../styles/site-theme.css">');
  }
  res.writeHead(200,{'Content-Type':type}).end(body);
 }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try {
 const dp=path.join(dir,'DevToolsActivePort');
 for(let i=0;i<70&&!fs.existsSync(dp);i++)await pause();
 const port=Number(fs.readFileSync(dp,'utf8').split(/\r?\n/)[0]);const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let id=0;const pending=new Map(), errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
 const c=async(method,params={})=>{const i=++id;const m=await new Promise(r=>{pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});if(m.error)throw Error(JSON.stringify(m.error));return m.result};
 const v=async(expression)=>{const m=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.exceptionDetails)throw Error(JSON.stringify(m.exceptionDetails));return m.result.value;};
 const ready=async(check)=>{for(let i=0;i<40;i++){if(await v(check))return; await pause();}throw Error(check+JSON.stringify(errors));};
 await c('Runtime.enable');await c('Page.enable');await c('Network.enable');
 await c('Network.setBlockedURLs',{urls:['https://*','http://www.*']});
 await c('Emulation.setDeviceMetricsOverride',{width:1920,height:1000,deviceScaleFactor:1,mobile:false});

 const origin="http://127.0.0.1:"+server.address().port, title=origin+"/pages/axolotl-civilisation.html?solo=1", city=origin+main+"?server=solo";
 await c("Page.addScriptToEvaluateOnNewDocument",{source:`window.showSaveFilePicker=async options=>({name:options.suggestedName,createWritable:async()=>({write:async text=>sessionStorage.setItem("file-contents",text),close:async()=>{}})});`});
 const click=s=>v('document.querySelector('+JSON.stringify(s)+').click()');



 await c("Page.addScriptToEvaluateOnNewDocument",{source:'try{sessionStorage.seed="1"}catch{}'});



 const key="ptg:axolotl-civilisation:resources:v1:campaign"; const oldKey=key+":previous";
 if(firebaseOnly){
  await c("Page.navigate",{url:title});
  await ready('document.querySelector("[data-solo-title-status]").textContent.includes("No Solo game in your Firebase account")');
  const cloudPath="users/fixture/civilisationSoloBackups/continue";
  const {freshCampaign}=await import("../script/axolotl-civilisation-solo-campaign.mjs");
  const {encodeSoloFile,decodeSoloFile}=await import("../script/axolotl-civilisation-solo-files.mjs");
  const cloud=freshCampaign("easy",Date.now());cloud.capital.prestige=746;cloud.capital.resources.gold=3000;cloud.capital.buildings.farm=13;
  docs.set(cloudPath,{format:"axolotl-solo-cloud-1",campaignId:cloud.id,parts:1,revision:1});
  docs.set(cloudPath+"/parts/00",{revision:1,text:encodeSoloFile(cloud)});
  const local=freshCampaign("easy",Date.now());const sentinel=encodeSoloFile(local);
  await v("localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(sentinel)+")");
  await c("Page.reload");
  await ready('document.querySelector("[data-solo-title-status]").textContent.includes("746 Prestige")');
  await click("[data-solo-continue]");
  try{await ready('document.querySelector("#civilisation")?.textContent.includes("Prestige 746") && !document.querySelector("#civilisation").hidden');}catch(e){throw Error(e.message+" | "+await v('JSON.stringify({url:location.href,gate:document.querySelector("[data-firebase-solo-message]")?.textContent,save:document.querySelector("[data-solo-account-status]")?.textContent})'));}
  await ready('document.querySelector("#civilisation").textContent.includes("Prestige 746")');
  assert.ok(await v('document.querySelector("#civ-save").hidden'));
  await c("Emulation.setDeviceMetricsOverride",{width:320,height:568,deviceScaleFactor:1,mobile:true});
  await click("[data-solo-alliance]");
  await ready('document.querySelector("[data-solo-alliance-dialog]").open');
  const close=await v(`(()=>{const dlg=document.querySelector("[data-solo-alliance-dialog]"), b=dlg.querySelector("[data-solo-alliance-close]"), body=dlg.querySelector("[data-solo-alliance-body]"); body.style.minHeight="2200px";dlg.scrollTop=dlg.scrollHeight;const r=b.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,scroll:dlg.scrollTop,visible:document.elementFromPoint(x,y)===b};})()`);
  assert.ok(close.scroll>100&&close.visible,"Embassy Close must be reachable when scrolled on a phone");
  await c("Input.dispatchMouseEvent",{type:"mousePressed",x:close.x,y:close.y,button:"left",clickCount:1});
  await c("Input.dispatchMouseEvent",{type:"mouseReleased",x:close.x,y:close.y,button:"left",clickCount:1});
  await ready('!document.querySelector("[data-solo-alliance-dialog]").open');
  await click("[data-solo-alliance]");
  await c("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
  await c("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
  await ready('!document.querySelector("[data-solo-alliance-dialog]").open');
  await c("Emulation.setDeviceMetricsOverride",{width:1920,height:1000,deviceScaleFactor:1,mobile:false});
  await v('document.querySelector("#military-panel").showModal()');
  await click('[aria-describedby="civ-troop-archer"]');
  assert.equal(await v('document.querySelector("[data-training-requirements]").textContent'),"Requires Barracks Lv 4 · Archery Lv 1");
  await click('[aria-describedby="civ-troop-ballista"]');
  assert.equal(await v('document.querySelector("[data-training-requirements]").textContent'),"Requires Barracks Lv 9 · Archery Lv 6 · Metal Casting Lv 5");
  await v('document.querySelector("#military-panel").close()');
  await click("#resources-tab");
  await ready('document.querySelector("[data-field-page]").textContent.includes("13 / 13")');
  await click("[data-field-key=empty]");
  await ready('document.querySelector("[data-field-dialog]").open && document.querySelector("[data-field-details]").textContent.includes("Upgrade Town Hall to level 2")');
  assert.ok(await v('Array.from(document.querySelectorAll("[data-place-kind]")).every(el=>el.disabled)'));
  await v('document.querySelector("[data-field-dialog]").close()');
  await click("#city-grid-tab");
  await click(".civ-wall-keyboard");
  await ready('document.querySelector(".civ-plot-dialog").open');
  const wallQuote=await v('document.querySelector(".civ-plot-dialog").textContent');
  assert.match(wallQuote,/30m/);
  assert.doesNotMatch(wallQuote,/1,800s/);
  await v('document.querySelector(".civ-plot-dialog").close()');
  await v('document.querySelector("#management-panel").showModal()');
  await ready('document.querySelector("[data-town-build-time]").textContent==="Upgrade time: 30m." && !document.querySelector("[data-town-build-time]").hidden');
  await v('document.querySelector("#management-panel").close()');
  await click("#prestige-tab");
  await ready('document.querySelector("[data-campaign-rank]").textContent.includes("of")');
  await click("[data-campaign-standings] summary");
  assert.ok(await v('document.querySelector("[data-campaign-standings]").open && document.querySelector("[data-campaign-standings] [data-you]").textContent.includes("746") && document.querySelectorAll("[data-campaign-standings] tbody tr").length>10'));
  await click("#village-tab");
  await v('(()=>{const el=document.querySelector("#civ-tax");el.value="13";el.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click("[data-solo-account-save]");
  await ready('document.querySelector("[data-solo-account-status]").textContent==="Saved to Firebase."');
  const persisted=decodeSoloFile(docs.get(cloudPath+"/parts/00").text);
  assert.equal(persisted.id,cloud.id);assert.equal(persisted.capital.taxRate,13);
  assert.equal(await v("localStorage.getItem("+JSON.stringify(key)+")"),sentinel);
  await v('localStorage.cloudUnavailable="1"');await c("Page.reload");
  await ready('!document.querySelector("[data-firebase-solo-gate]").hidden && document.querySelector("[data-firebase-solo-message]").textContent.includes("No new game was started")');
  assert.equal(await v('document.querySelector("#civilisation").hidden'),true);
  assert.equal(decodeSoloFile(docs.get(cloudPath+"/parts/00").text).id,cloud.id);
  await v('delete localStorage.cloudUnavailable');await c("Page.reload");
  await ready('document.querySelector("#civilisation").hidden===false && document.querySelector("#civ-tax").value==="13"');
  assert.equal(await v('document.querySelector("[data-rank-status]").textContent'),"Confirm your email to see verified scores.");
  await v('localStorage.fixtureEmailConfirmed="1"');await c("Page.reload");
  await ready('document.querySelector("[data-rank-status]").textContent==="Refresh to see the verified leaderboard."&&!document.querySelector("[data-rank-refresh]").disabled');
  assert.ok(await v('document.querySelector("[data-rank-publication]").hidden && document.querySelector("[data-rank-publish]").disabled'));
  console.log("The signed-in Firebase session reaches the rankings panel, with the right email confirmation message.");
  console.log("Firebase-only launch uses the account city, commits changes, leaves browser saves untouched, and fails closed offline.");
 }else{
 await c("Page.navigate",{url:title});
 await ready('document.querySelector("[data-solo-account-load]")?.hidden===false');
 const plan={hall:8,roads:[0,7,21,28]};
 await v(`(async()=>{
  const {freshCampaign,SOLO_CONTINUE}=await import("/script/axolotl-civilisation-solo-campaign.mjs");
  const old=freshCampaign("normal",Date.now(),${JSON.stringify(plan)});
  old.capital.resources.wood=712;old.capital.buildings.farm=1;old.capital.fieldLevels={farm:{0:2}};old.capital.population=45;old.capital.troops.warrior=120;old.capital.resources.food=14000;old.capital.buildings.rallyStation=1;old.capital.city.base.rallyStation=1;old.capital.buildings.house=1;old.capital.city.lots[28]={id:"house",level:3};
  const {createSoloAi}=await import("/script/axolotl-civilisation-solo-ai.mjs");
  const {BARBARIAN_TILES}=await import("/script/axolotl-civilisation-world-map.mjs");
  const {transferNpcCity}=await import("/script/axolotl-civilisation-npc-world.mjs");
  old.ai=createSoloAi("normal",Date.now());
  Object.assign(old.ai.rivals[0],{tier:4,prestige:500});
  const site=BARBARIAN_TILES.find(t=>t.level===1);
  if(!transferNpcCity(old.ai,"rival-1",{...site,region:1,name:"Marshwatch Captured Fort"},Date.now()))throw Error("fixture did not capture");
  localStorage.setItem(SOLO_CONTINUE,JSON.stringify(old));return true;
 })()`);
 await c("Page.navigate",{url:city});
 await ready('document.querySelector("[data-solo-account-save]")?.hidden===false');
 await click("[data-solo-account-save]");
 await ready('document.querySelector("[data-solo-account-status]").textContent.includes("Saved to Firebase")');
 assert.ok(docs.has("users/fixture/civilisationSoloBackups/continue"));
 assert.equal([...docs.values()].find(row=>row.text&&row.text.includes('"wood":712'))!==undefined,true);
 await c("Page.navigate",{url:title});
 await ready('document.querySelector("[data-solo-account-load]")?.hidden===false');
 await v('localStorage.removeItem('+JSON.stringify(key)+');localStorage.removeItem('+JSON.stringify(oldKey)+');');
 await click("[data-solo-account-load]");
 await ready('document.querySelector("[data-solo-mode]")?.textContent==="Normal"');
 const restored=await v('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital');
 assert.equal(restored.resources.wood,712);
 assert.deepEqual(restored.city.plan,plan);
 assert.equal(restored.city.lots[28].level,3);
 assert.equal(await v('document.querySelector(".civ-heading h1").textContent.includes("Beta 1.0.0")'),true);
 // Exercise the original tabs and dialogs, and keep both rails within the viewport.
 await v('document.body.classList.add("ptg-shell-ready"); if(!document.querySelector(".ptg-sidebar")){const nav=document.createElement("aside");nav.className="ptg-sidebar";document.body.append(nav)}');
 for(const width of [1920,1280,1152,1024,900,390,320]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await ready('window.innerWidth==='+width);
  if(width>=1024)await ready(`(()=>{const board=document.querySelector(".civ-planner-board").getBoundingClientRect();const res=document.querySelector("[data-city-resources]").getBoundingClientRect(),queue=document.querySelector("[data-city-queues]").getBoundingClientRect();const village=document.querySelector("#village-panel").getBoundingClientRect();return Math.abs(queue.top-board.top)<2&&Math.abs(res.top-village.top)<2&&board.top-res.top>40;})()`);
  await pause(100);
  const geometry=await v("(()=>{const bound=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.right,r.top]};return {client:document.documentElement.clientWidth,body:document.documentElement.scrollWidth,city:bound(\".civ-planner-board\"),village:bound(\"#village-panel\"),res:bound(\"[data-city-resources]\"),queue:bound(\"[data-city-queues]\"),shop:bound(\".civ-cart-link\"),radio:bound(\".civ-radio-link\"),servers:bound(\".civ-back-server\"),nav:bound(\".civ-city-shortcuts\")}})()");
  assert.ok(geometry.body<=geometry.client+1,JSON.stringify({width,geometry}));
  assert.ok(Math.abs(geometry.shop[2]-geometry.radio[2])<=1,JSON.stringify(geometry));
  assert.ok(Math.abs(geometry.shop[0]-geometry.nav[0])<=1&&Math.abs(geometry.radio[1]-geometry.nav[1])<=1,JSON.stringify(geometry));
  assert.ok(geometry.shop[1]<geometry.servers[0]&&geometry.radio[0]>geometry.servers[1],JSON.stringify(geometry));
  const totals=await v("(()=>{const nodes=[...document.querySelectorAll(\"[data-city-resources] :is(dt,[data-resource],[data-village=population],[data-rate])\")];return nodes.map(n=>{const r=document.createRange();r.selectNodeContents(n);return {label:n.textContent,lines:r.getClientRects().length}})})()");
  assert.ok(totals.length>10&&totals.every(row=>row.lines===1&&!/\d\.\d/.test(row.label)),JSON.stringify({width,totals}));
  if(width>=1024){
   assert.ok(geometry.res[1]<geometry.city[0]&&geometry.queue[0]>geometry.city[1],JSON.stringify({width,geometry}));
   // Resource totals start at the City / Resource Fields panel, not at the map.
   assert.ok(Math.abs(geometry.res[2]-geometry.village[2])<=2&&geometry.city[2]-geometry.res[2]>40&&Math.abs(geometry.queue[2]-geometry.city[2])<=2,JSON.stringify({width,geometry}));
  }else if(width<=390){
   assert.ok(geometry.city[2]<geometry.queue[2]&&geometry.queue[2]<geometry.res[2],JSON.stringify({width,geometry}));
   assert.ok(geometry.city[1]-geometry.city[0]>geometry.client*.85,JSON.stringify({width,geometry}));
   assert.ok(await v('getComputedStyle(document.querySelector(".civ-starter-strip")).display==="none"'));
   assert.ok(await v('getComputedStyle(document.querySelector("#civ-save-controls")).display==="none"'));
   await click("[data-mobile-game-toggle]");
   assert.ok(await v('getComputedStyle(document.querySelector("#civ-save-controls")).display!=="none"'));
   await click("[data-mobile-game-toggle]");
   assert.ok(await v('document.querySelector("[data-civ-view=quests]").hasAttribute("data-starter-quest-cue")'));
  }
  for(const r of [geometry.city,geometry.res,geometry.queue,geometry.shop,geometry.radio])assert.ok(r[0]>=-1&&r[1]<=geometry.client+1,JSON.stringify({width,geometry}));
 }

 await c('Emulation.setDeviceMetricsOverride',{width:390,height:850,deviceScaleFactor:1,mobile:true});
 await c("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
 await click("[data-civ-view=map]");
 const mapPoint=await v(`(()=>{const grid=document.querySelector(".civ-exp-world-grid");grid.scrollIntoView({block:"center"});const b=grid.getBoundingClientRect();return {x:b.left+b.width*.6,y:b.top+b.height*.5};})()`);
 const beforeDrag=await v('document.querySelector(".civ-map-coordinate-search + p").textContent');
 await c("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[mapPoint]});
 for(const n of [14,42,76])await c("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:mapPoint.x-n,y:mapPoint.y}]});
 await c("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await ready('document.querySelector(".civ-map-coordinate-search + p").textContent!=='+JSON.stringify(beforeDrag));
 assert.equal(await v('document.querySelector(".civ-map-tile-popup").hidden'),true);
 await c("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[mapPoint]});
 await c("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await ready('!document.querySelector(".civ-map-tile-popup").hidden');
 await click(".civ-map-tile-close");
 await click("[data-civ-view=city]");
 await c("Emulation.setTouchEmulationEnabled",{enabled:false});
 await c("Emulation.setDeviceMetricsOverride",{width:1152,height:900,deviceScaleFactor:1,mobile:false});
 await ready("window.innerWidth===1152");
 await click("#resources-tab");
 await ready(`(()=>{const field=document.querySelector(".civ-field-grid").getBoundingClientRect(),res=document.querySelector("[data-city-resources]").getBoundingClientRect(),queue=document.querySelector("[data-city-queues]").getBoundingClientRect();return field.width>0&&res.right<field.left&&queue.left>field.right&&Math.abs(res.top-document.querySelector("#village-panel").getBoundingClientRect().top)<2&&Math.abs(queue.top-field.top)<2;})()`);
 await click('[data-field-key="farm:0"]');
 await ready('document.querySelector("[data-field-details]").textContent.includes("300/h before bonuses")');
 assert.equal(await v('document.querySelector("[data-rate=food]").textContent'),"+8/min");
 await ready('document.querySelector("[data-army-upkeep]").textContent==="Army upkeep: 360 food/h"');
 await v('document.querySelector("[data-field-dialog]").close()');
 await click("#city-grid-tab");
 await ready('!document.querySelector("#city-grid-panel").hidden');
 for(const page of ["map","dungeon","reports","quests","city"]){
  await click("[data-civ-view="+page+"]");
  await ready('!document.querySelector("[data-civ-view-panel='+page+']").hidden');
 }
 await click("[data-civ-view=map]");
 const mapJump=async(x,y)=>await v('(()=>{const form=document.querySelector(".civ-map-coordinate-search");form.querySelector("input").value='+JSON.stringify(x+", "+y)+';form.requestSubmit();})()');
 const testTile=await v('(async()=>{const {BARBARIAN_TILES}=await import("/script/axolotl-civilisation-world-map.mjs");return BARBARIAN_TILES.find(t=>t.level===1);})()');
 const mapTile=(x,y)=>'.civ-exp-world-tile[data-world-x="'+x+'"][data-world-y="'+y+'"]';
 assert.deepEqual(await v('[...document.querySelectorAll(".civ-exp-map-legend optgroup")].map(g=>g.label)'),["Dungeons"]);
 assert.equal(await v('[...document.querySelectorAll(".civ-exp-map-legend select option")].some(o=>o.textContent.includes("Marshwatch Captured Fort"))'),false);
 await mapJump(testTile.x,testTile.y);
 assert.equal(await v('document.querySelector(".civ-map-tile-popup").hidden'),true);
 await click(mapTile(testTile.x,testTile.y));
 await ready('document.querySelector("#civ-map-tile-title").textContent==="Marshwatch Captured Fort"');
 assert.ok(await v('document.querySelector('+JSON.stringify(mapTile(testTile.x,testTile.y))+').hasAttribute("data-rival-city")'));
 await click(".civ-map-tile-close");

 const protectedUi='document.querySelector("[data-solo-truce]").hidden===false';
 const sendExpedition=async qty=>{
  await v('(()=>{const f=document.querySelector(".civ-exp-order"),i=f.querySelectorAll("input")[1];i.value='+qty+';i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await ready('document.querySelector(".civ-exp-order button[type=submit]").disabled===false');
  await click(".civ-exp-order button[type=submit]");
  await ready('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.expeditions.march?.arrivesAt>0');
  assert.ok(await v(protectedUi));
  assert.equal(await v('window.confirmCount'),0);
 };
 await c("Page.addScriptToEvaluateOnNewDocument",{source:"window.confirmCount=0;window.confirm=()=>{window.confirmCount++;return false;};"});
 await c("Page.reload");
 await ready(protectedUi);
 await ready('!document.querySelector("[data-civ-player-counts]").hidden && [...document.querySelectorAll("[data-civ-player-counts] strong")].map(n=>n.textContent).join(",")==="1,1,1"');
 const mudgate='document.querySelector(".civ-exp-level:first-child small")';
 const badge='document.querySelector("[data-dungeon-restock]")';
 assert.ok(await v(badge+".hidden"));
 await click("[data-civ-view=dungeon]");
 await ready('document.querySelectorAll(".civ-exp-map-legend optgroup")[0].children.length===10');
 await ready('document.querySelector(".civ-exp-encounter").textContent.includes("1 hour after the last attack, or 5 minutes after being fully looted")');
 await click(".civ-exp-level:last-child");
 await ready('document.querySelector(".civ-exp-encounter").textContent.includes("Defenders: 350,000 total")');
 assert.ok(await v('document.querySelector(".civ-exp-encounter").textContent.includes("all research maxed")'));
 await click(".civ-exp-level:first-child");
 await ready('document.querySelector(".civ-exp-encounter").textContent.includes("No defender technology")');
 await click("[data-dungeon-track]");
 await ready('document.querySelector("[data-dungeon-track]").getAttribute("aria-pressed")==="true"');
 await sendExpedition(20);
 await c("Page.reload");
 await ready(protectedUi);
 const dungeonReturn=await v('(()=>{const m=JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.expeditions.march;return m.arrivesAt+m.route.travelMs+2000;})()');
 await v('window.ts='+(dungeonReturn-30000));
 await ready('document.querySelector("[data-march-heading]").textContent==="Returning"');
 await click("[data-civ-view=city]");
 await ready(badge+'.textContent==="59:28" && !'+badge+'.hidden');
 await v('window.ts='+dungeonReturn);
 await ready('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.expeditions.march===null');
 await ready(badge+'.textContent==="58:58" && !'+badge+'.hidden');
 assert.match(await v(badge+".title"),/Level 1/);
 assert.ok(await v(protectedUi));

 await click("[data-civ-view=dungeon]");
 await ready(mudgate+'.textContent==="Resets in 58:58"');
 await click("[data-dungeon-track]");
 assert.ok(await v(badge+".hidden"));
 await sendExpedition(10);
 const recallDeparture=await v('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.expeditions.march.route.departedAt');
 await v('window.ts='+(recallDeparture+20000));
 await v('document.querySelector("#defenses-panel").showModal()');
 await click("[data-rally-refresh]");
 await ready('!document.querySelector("[data-rally-recall]").disabled');
 await click("[data-rally-recall]");
 await ready('document.querySelector("[data-rally-march]").textContent.startsWith("Returning")');
 assert.equal(await v('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.expeditions.march.returnsAt'),recallDeparture+40000);
 await click("[data-rally-refresh]");
 await v('window.ts='+(recallDeparture+40000));
 await ready('document.querySelector("[data-rally-march]").textContent==="No active march from this city."');
 await v('document.querySelector("#defenses-panel").close()');
 await click("[data-civ-view=map]");
 const barbarian=await v('(async()=>{const {BARBARIAN_TILES}=await import("/script/axolotl-civilisation-world-map.mjs");return BARBARIAN_TILES.filter(t=>t.level===1)[1];})()');
 await mapJump(barbarian.x,barbarian.y);
 await click(mapTile(barbarian.x,barbarian.y));
 await v('Array.from(document.querySelectorAll(".civ-map-tile-popup button")).find(b=>b.textContent==="Attack"&&!b.hidden).click()');
 await sendExpedition(20);
 await c("Page.reload");
 await ready(protectedUi);

 await click("[data-civ-view=city]");
 assert.equal(await v('document.querySelector("[data-civ-view=quests]").hasAttribute("data-starter-quest-cue")'),false);
 await click("[data-solo-alliance]");
 await ready('document.querySelector("#solo-alliance-dialog").open');
 await v('document.querySelector("#solo-alliance-dialog").close()');
 await click('[data-plan-cell="1"]');
 await ready('!!document.querySelector("dialog.civ-building-dialog[open]")');
 for(const id of ["school","embassy"]){
  const choice="[data-building-choice="+id+"]";
  assert.ok(await v("(()=>{const choice=document.querySelector("+JSON.stringify(choice)+");return choice?.textContent.includes("+JSON.stringify("Town Hall level 2")+")&&choice.querySelector("+JSON.stringify("button")+")?.disabled})()"),id);
 }
 await v('document.querySelector("dialog.civ-building-dialog[open]").close()');
 await click(".civ-city-shortcuts .civ-back-server");
 await ready('document.querySelector("[data-solo-difficulty]")?.options.length===4');
 assert.equal(await v('location.search'),"");
 assert.equal(await v('document.querySelector("[data-solo-menu]").open'),false);
 assert.equal(await v('document.querySelectorAll("[data-server]").length'),3);
 assert.equal(await v('document.querySelector("#civ-launcher a[href*=axolotl-civilisation-verified]")!==null'),false);
 await click('[data-server="solo"]');
 await ready('document.querySelector("[data-solo-menu]")?.open');
 docs.clear();
 await v("localStorage.clear(); window.confirm=()=>true;");
 await click("[data-solo-new] button");
 await ready('document.querySelector("[data-solo-account-status]")?.textContent.includes("Saved to Firebase")');
 assert.equal(await v('[...document.querySelectorAll("[data-terrain=road]")].map(b=>b.dataset.planCell).join(",")'),"17,21,22,23,24,25,26,27,31,38,45");
 assert.equal(await v('document.querySelectorAll("[data-terrain=hall]").length'),6);
 assert.equal(docs.get("users/fixture/civilisationSoloBackups/continue").revision,1);
 await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(sessionStorage.dungeonFixture===\"pending\"){sessionStorage.dungeonFixture=\"done\";(()=>{const key=\"ptg:axolotl-civilisation:resources:v1:campaign\";const game=JSON.parse(localStorage.getItem(key));game.capital.expeditions.stages={1:{clears:1,readyAt:0,troops:{},forts:{},wallHp:0}};localStorage.setItem(key,JSON.stringify(game));})();}"});
 await v('sessionStorage.dungeonFixture="pending"');
 await c("Page.reload");
 await ready('!!document.querySelector(".civ-planner-board")');
 await click("[data-civ-view=quests]");
 await v('document.querySelector("[data-age-two-quests=dungeons]").parentElement.open=true');
 await ready('document.querySelector("[data-expansion-id=dungeon-clear-i]")?.dataset.status==="ready"');
 await click("[data-expansion-id=dungeon-clear-i] button");
 await ready('document.querySelector("[data-expansion-id=dungeon-clear-i]")?.dataset.status==="claimed"');
 assert.equal(await v("JSON.parse(localStorage.getItem(\"ptg:axolotl-civilisation:resources:v1:campaign\")).empire.medals.cross"),1);
 await c("Page.reload");
 await ready('!!document.querySelector(".civ-planner-board")');
 await click("[data-civ-view=quests]");
 await ready('document.querySelector("[data-expansion-id=dungeon-clear-i]")?.dataset.status==="claimed"');
 assert.equal(await v('document.querySelector("[data-expansion-id=dungeon-clear-i] button")===null'),true);
 assert.equal(await v("JSON.parse(localStorage.getItem(\"ptg:axolotl-civilisation:resources:v1:campaign\")).empire.medals.cross"),1);
 await click("[data-civ-view=city]");
 await click(".civ-cart-link");
 await ready("(()=>{const nodes=[...document.querySelectorAll(\"[data-portable-item]\")];return nodes.length>=20&&nodes.every(n=>n.textContent.includes(\"Star Coins\"))&&nodes.some(n=>n.dataset.portableItem===\"dynamite\")&&nodes.some(n=>n.dataset.portableItem===\"wheelTicket\")})()");
 await click("[data-open-prize-wheel]");
 await ready('document.querySelector("[data-prize-wheel]").open');
 assert.ok(await v('document.querySelector(".civ-prize-wheel-odds").textContent.includes("Hero XP Bottle")'));
 await c("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
 await v("(async()=>{const {WHEEL_PRIZES}=await import(\"/script/axolotl-civilisation-prize-wheel.mjs\");const pick=WHEEL_PRIZES.findIndex(p=>p.item===\"heroXp250\");const n=WHEEL_PRIZES.slice(0,pick).reduce((sum,p)=>sum+p.odds,0)+WHEEL_PRIZES[pick].odds/2;Math.random=()=>n;})()");
 await click(".civ-prize-wheel-actions button");
 await ready('document.querySelector(".civ-prize-wheel-result").textContent.includes("You won: Hero XP Bottle")');
 await v('document.querySelector("[data-prize-wheel]").close()');
 await click("[data-army-inventory-open]");
 await ready('document.querySelector("[data-army-inventory-items]").textContent.includes("Hero XP Bottle (1 owned)")');

 const currentCityId=await v('(async()=>{const {cityWorldId}=await import("/script/axolotl-civilisation-world-navigation.mjs");return cityWorldId(JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).home);})()');
 await c("Page.addScriptToEvaluateOnNewDocument",{source:`if(sessionStorage.incomingFixture==="pending"){
  sessionStorage.incomingFixture="done";
  const game=JSON.parse(localStorage.getItem(${JSON.stringify(key)}));
  const alertClock=Math.max(Date.now(),game.savedAt??0);
  Object.assign(game.ai,{protectionActive:false,protectionEndedBy:"attack",protectionEndedAt:game.ai.startedAt,
    incoming:[{id:"alert-test",kind:"raid",cityId:${currentCityId},attacker:"rival-1",attackerName:"Marshwatch",issuedAt:alertClock,arrivesAt:alertClock+60000,troops:{warrior:20},support:{}}]});
  localStorage.setItem(${JSON.stringify(key)},JSON.stringify(game));
 }`});
 await v('sessionStorage.incomingFixture="pending"');
 await c("Page.reload");
 await ready('document.querySelector("[data-incoming-marches] li")?.textContent.includes("Marshwatch")');
 assert.equal(await v('getComputedStyle(document.querySelector("[data-incoming-marches] li")).animationName'),"none");
 await c("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 assert.equal(await v('getComputedStyle(document.querySelector("[data-incoming-marches] li")).animationName'),"civ-queue-incoming-pulse");
 assert.equal(await v('document.querySelector("[data-incoming-time]").textContent'),"1m");
 await v('window.ts+=60_000');
 await ready('document.querySelector("[data-incoming-marches]").hidden');
 await c("Page.navigate",{url:origin+"/pages/axolotl-civilisation-shop.html?server=solo"});
 await ready('location.pathname.endsWith("axolotl-civilisation-city.html")&&document.querySelector("[data-solo-shop]")?.open');
 await v('window.ts+=3_600_000');
 await ready(badge+".hidden");
 await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(sessionStorage.emptyMudgate==='pending'){sessionStorage.emptyMudgate='done';const key="+JSON.stringify(key)+";const game=JSON.parse(localStorage.getItem(key));const deadline=Math.max(Date.now(),game.savedAt??0)+300000;game.capital.expeditions.sites={s1:{readyAt:deadline,resetAt:deadline,stock:{},troops:{},forts:{},wallHp:0,captured:true}};localStorage.setItem(key,JSON.stringify(game));}"});
 await v('sessionStorage.emptyMudgate="pending"');
 await c("Page.navigate",{url:city});
 await ready(protectedUi+" || !!document.querySelector('.civ-planner-board')");
 await click("[data-civ-view=dungeon]");
 await ready(mudgate+'.textContent==="Restocking 5:00"');
 await v("window.ts+=1_000");
 await ready(mudgate+'.textContent==="Restocking 4:59"');
 await v("window.ts+=299_000");
 await ready(mudgate+'.textContent==="Ready"');
 await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(sessionStorage.goldFixture==='pending'){sessionStorage.goldFixture='done';const key="+JSON.stringify(key)+";const game=JSON.parse(localStorage.getItem(key));Object.assign(game.capital,{population:1000,taxRate:10,loyalty:{value:90,grievance:0,seconds:0},lastTickAt:game.savedAt});game.capital.resources.gold=90000;game.capital.resources.food=500000;game.capital.troops.warrior=60;game.capital.buildings.rallyStation=1;game.capital.city.base.rallyStation=1;game.capital.buildings.tavern=1;game.capital.city.base.tavern=1;game.capital.city.levels.feastingHall=1;localStorage.setItem(key,JSON.stringify(game));}"});
 await v('sessionStorage.goldFixture="pending"');
 await c("Page.navigate",{url:city});
 await ready('document.querySelector("[data-rate=gold]")?.textContent==="+100/h"');
 assert.equal(await v('document.querySelector("[data-resource=gold]").textContent'),"90K / 1T");
 assert.equal(await v('document.querySelector("[data-resource=gold]").title'),"90,000 / 1,000,000,000,000");
 await v('document.querySelector("#tavern-panel").showModal()');
 const recruits='[...document.querySelectorAll("[data-civ-heroes] article:not([hidden])")].sort((a,b)=>Number(a.style.order)-Number(b.style.order)).map(el=>el.dataset.heroId)';
 await ready(recruits+".length===3");
 const first=await v(recruits);
 assert.doesNotMatch(await v('document.querySelector("#tavern-panel").textContent'),/points already assigned/);
 assert.match(await v('document.querySelector("[data-civ-heroes] article:not([hidden])").textContent'),/Politics [0-9]+.*Attack [0-9]+.*Intelligence [0-9]+Level [0-9]+/);
 const hireButton="[data-hero-id="+first[1]+"] button:nth-of-type(2)";
 await ready("!document.querySelector("+JSON.stringify(hireButton)+").disabled");
 await click(hireButton);
 await ready("!("+recruits+").includes("+JSON.stringify(first[1])+")&&"+recruits+".length===3");
 const replacement=await v(recruits);assert.equal(replacement[0],first[0]);assert.equal(replacement[2],first[2]);
 await v("window.ts+=300000");
 await ready("JSON.stringify("+recruits+")!=="+JSON.stringify(JSON.stringify(replacement))+"&&"+recruits+".length===3");
 assert.deepEqual(await v('[...document.querySelector("#tavern-panel [data-civ-heroes] select").options].map(option=>option.textContent)'),["Unassigned","Mayor"]);
 await v('document.querySelector("#tavern-panel").close();window.confirm=()=>true;');
 await click("[data-civ-view=map]");
 await mapJump(0,0);
 await click(mapTile(0,0));
 await ready('document.querySelector("#civ-map-tile-title").textContent==="Ancient Capital"');
 await click(".civ-map-tile-actions button:first-child");
 await ready('!document.querySelector("[data-attack-commander]").parentElement.hidden && document.querySelector("[data-attack-commander]").options.length===2');
 await v('(()=>{const f=document.querySelector("[data-attack-commander]").closest("form");const unit=f.querySelectorAll("input")[1];unit.value="2";f.querySelector("[data-attack-commander]").value='+JSON.stringify(first[1])+';unit.dispatchEvent(new Event("input",{bubbles:true}));})()');
 assert.ok(await v('!document.querySelector("form:has([data-attack-commander]) button[type=submit]").disabled'),await v('document.querySelector("[data-attack-commander]").closest("form").textContent'));
 await click("form:has([data-attack-commander]) button[type=submit]");
 await ready('Object.values(JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).rivalMarches??{}).some(order=>order.hero==='+JSON.stringify(first[1])+')');
 assert.ok(await v('JSON.parse(localStorage.getItem('+JSON.stringify(key)+')).capital.heroes['+JSON.stringify(first[1])+'].role==="idle"'));
 console.log("A hero selected on a map attack marched while remaining Unassigned in the city roster.");
 console.log("Inn shows only three recruits, fills a hire vacancy, and rotates after five minutes.");
 console.log("Gold counter shows hourly taxes and the existing 1 trillion capacity.");
 console.log("Mudgate shows its own countdown and returns to Ready on restock.");
 console.log("The Dungeon tab counts down a real restock from City and clears at expiry.");
 console.log("Star Coin shop and daily wheel share the usable Solo inventory.");
 console.log("Dungeon Quest: a saved real clear qualifies, claiming grants one Cross Medal, and reload cannot claim it again.");
 console.log("Original Solo: raw old save opens, account save uploads, and a browser with no local copy recovers the same roads, Town Hall location, House, and resources.");
 }
} finally {ws?.close();chrome.kill();server.close();}
