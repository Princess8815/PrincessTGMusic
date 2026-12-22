import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import {spawn} from 'node:child_process';
import assert from 'node:assert/strict'; import {pathToFileURL} from "node:url";
import {encodeSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";
import {freshCampaign} from "../script/axolotl-civilisation-solo-campaign.mjs";
const pause=(ms=100)=>new Promise(r=>setTimeout(r,ms));
const root=process.cwd(), dir=fs.mkdtempSync(path.join(os.tmpdir(),"civ-fields-test-"));
const main='/pages/axolotl-civilisation-city.html';
const seed={economyVersion:17,city:{plan:{hall:15,roads:[7]},base:{townHall:1,tavern:1}},resources:{wood:100,stone:100,food:100,iron:100,gold:90},buildings:{tavern:1},population:0};
const {verifiedWithStorage,verifiedRankWithStorage}=await import(pathToFileURL(path.join(root,"workers/cd-store/civilisation-verified.mjs")));
const {civilisationWithStorage}=await import(pathToFileURL(path.join(root,'workers/cd-store/civilisation.mjs')));
let buildReplyDelay=0,buildCommands=0,rejectBuild=false;
let serverClock=1_800_000_000_000, serial=0, dropBuildReply=false, verifiedReads=0, holdVerifiedRead=null,lastVerifiedReadCampaign=null;const rootPath="projects/test/databases/(default)/documents", database=new Map();
for(const uid of ["alice","bob"])database.set("users/"+uid,{fields:{status:{stringValue:"active"}},updateTime:"account"});
const server=http.createServer(async(req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname;
 if(route==="/__verified"){
  try{
   const bytes=[];for await(const chunk of req)bytes.push(chunk);
   const input=JSON.parse(Buffer.concat(bytes)),uid=input.idToken;
   if(input.action==="verified-read"){verifiedReads++;if(holdVerifiedRead)await holdVerifiedRead;}
   if(rejectBuild&&input.action==="verified-command"&&input.command==="build"){
    rejectBuild=false;buildCommands++;await pause(300);return res.writeHead(400,{"Content-Type":"application/json"}).end(JSON.stringify({error:"Fixture rejected construction"}));
   }
   const handler=input.action==='buy-portable'?civilisationWithStorage:input.action.startsWith('verified-rank-')?verifiedRankWithStorage:verifiedWithStorage;
   const result=await handler({read:async p=>database.get(p)??null,root:rootPath,uid,input,clock:()=>serverClock,
    commit:async writes=>{
     for(const write of writes){
      const name=(write.verify??write.update.name).slice(rootPath.length+1),old=database.get(name),expected=write.currentDocument;
      if(expected.exists===false?old:old?.updateTime!==expected.updateTime)return false;
     }
     for(const write of writes)if(write.update)database.set(write.update.name.slice(rootPath.length+1),{fields:structuredClone(write.update.fields),updateTime:String(++serial)});
     return true;
    }});
   if(input.action==="verified-read")lastVerifiedReadCampaign=result.campaign;
   if(input.action==="verified-command"&&input.command==="build"){buildCommands++;if(buildReplyDelay)await pause(buildReplyDelay);}
   if(dropBuildReply&&input.command==="build"){dropBuildReply=false;return res.writeHead(503,{"Content-Type":"application/json"}).end(JSON.stringify({error:"Fixture lost the successful response"}));}
   return res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(result));
  }catch(e){return res.writeHead(e.status??500,{"Content-Type":"application/json"}).end(JSON.stringify({error:e.message}));}
 }
 if(route==="/__legacy-doc"){
   const path=new URL(req.url,"http://localhost").searchParams.get("key");
   const fields=database.get(path)?.fields;
   const row=fields?Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.stringValue??Number(v.integerValue)])):null;
   return res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(row));
 }
 if(route==="/script/firebase.js"||route.startsWith("/__mock/")){
   const scripts={
    "/script/firebase.js":"export const auth={get currentUser(){return {uid:localStorage.verifiedTestUid||\'alice\',emailVerified:true,isAnonymous:false,getIdToken:async()=>localStorage.verifiedTestUid||\'alice\'}}},db={},app={options:{projectId:'fixture'}},usingLocalFirebaseEmulators=false;",
    "/__mock/firebase-auth.js":"export function onIdTokenChanged(a,fn){fn({uid:localStorage.verifiedTestUid||'alice',emailVerified:true,isAnonymous:false,getIdToken:async()=>localStorage.verifiedTestUid||'alice'});} export const onAuthStateChanged=onIdTokenChanged;",
    "/__mock/firebase-firestore.js":"export const doc=(...x)=>x; export async function getDocFromServer(key){if(key.includes('civilisationSoloBackups')){const row=await (await fetch('/__legacy-doc?key='+encodeURIComponent(key.slice(1).join('/')))).json();return {exists:()=>!!row,data:()=>row};}return {exists:()=>true,data:()=>({balance:5000})};}",
   };
   return res.writeHead(200,{"Content-Type":"text/javascript"}).end(scripts[route]??"");
 }
 const filename=path.resolve(root,"."+route);
 if(!filename.startsWith(root+path.sep))return res.writeHead(403).end();
 try{
  const ext=path.extname(filename);const type={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml'}[ext]||'application/octet-stream';
  let body=fs.readFileSync(filename);
  if(filename.endsWith("axolotl-civilisation-rank-cutover.mjs"))body=body.toString().replace("NORMAL_SOLO_AUTHORITY=false","NORMAL_SOLO_AUTHORITY=true");
  if(filename.endsWith("axolotl-civilisation-firebase-session.mjs"))body=body.toString().replace("hostname=>[","hostname=>[\"127.0.0.1\",");
  if(filename.endsWith("axolotl-civilisation-verified-session.mjs"))body=body.toString().replace("https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation","/__verified");
  if(filename.endsWith('axolotl-civilisation-portable-shop.mjs'))body=body.toString().replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation-verified-rankings.mjs'))body=body.toString().replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation-verified.mjs'))body=body.toString().replaceAll('https://www.gstatic.com/firebasejs/13.2.0/','/__mock/').replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation.mjs')||filename.endsWith('axolotl-civilisation-launcher.mjs'))body=body.toString().replaceAll('https://www.gstatic.com/firebasejs/13.2.0/','/__mock/').replaceAll('"princesstg-creations.com","www.princesstg-creations.com"','"127.0.0.1"');
  if(ext==='.html'&&filename.endsWith('city.html')){
   body=body.toString().replace('<div id="auth-container"></div>','<div id="auth-container"><div class="auth-bar"><span>Welcome, Preview!</span><div class="auth-bar-actions"><button>Log Out</button></div></div></div>').replace('<head>', '<head><script>window.ts=Math.max(Date.now(), JSON.parse(localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")||"null")?.savedAt||0);Date.now=()=>window.ts; if(!sessionStorage.seed){localStorage.setItem("ptg:axolotl-civilisation:resources:v1:fresh-solo",JSON.stringify({...'+JSON.stringify(seed)+',lastTickAt:ts}));sessionStorage.seed="1";}</script><link rel="stylesheet" href="../styles/site-theme.css">');
  }
  res.writeHead(200,{'Content-Type':type}).end(body);
 }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:'ignore'});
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



 if(process.env.CIV_FACILITY_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const seed=()=>{const f=freshCampaign("easy",serverClock),c=f.capital;c.buildings.townHall=2;c.buildings.school=1;c.buildings.tavern=1;c.city.lots={19:{id:"school",level:1},20:{id:"feastingHall",level:2},21:{id:"tavern",level:1}};c.city.levels.feastingHall=2;c.heroes={reed:{role:"idle",xp:0}};c.resources={food:50000,wood:50000,stone:50000,iron:50000,gold:50000};return f;};
  const acad=q('#tech-panel'),hall=q('#tavern-panel'),heroTitle=q('[data-hero-dialog-title]');
  const close=async selector=>{await click(selector+' .civ-building-dialog-bar button');await ready('!'+q(selector)+'.open');};
  const checkOpen=async(sel,dialog)=>{await click(sel);await ready(dialog+'.open&&!'+q('.civ-plot-dialog')+'.open');};
  const checkPages=async()=>{
    await checkOpen('[data-facility-open=school]',acad);await ready(q('[data-academy-facility] [data-facility-status]')+'.textContent.includes("Level 1")');await ready(q('[data-tech=agriculture]')+'!==null');await close('#tech-panel');
    await checkOpen('[data-plan-cell="18"]',acad);await close('#tech-panel');
    await checkOpen('[data-facility-open=feastingHall]',hall);await ready(heroTitle+'.textContent==="Feasting Hall"');await ready(q('[data-hero-facility] [data-facility-status]')+'.textContent.includes("Level 2")');assert.equal(await v(q('[data-civ-heroes]')+'.dataset.mode'),"hall");
    await click('[data-hero-switch][data-facility-open=tavern]');await ready(heroTitle+'.textContent==="Inn"');await ready(q('[data-hero-facility] [data-facility-status]')+'.textContent.includes("Level 1")');assert.equal(await v(q('[data-civ-heroes]')+'.dataset.mode'),"inn");
    await click('[data-hero-switch][data-facility-open=feastingHall]');await ready(heroTitle+'.textContent==="Feasting Hall"');await close('#tavern-panel');
    await checkOpen('[data-plan-cell][aria-label^="Feasting Hall,"]',hall);await ready(heroTitle+'.textContent==="Feasting Hall"');await close('#tavern-panel');
    await checkOpen('[data-plan-cell][aria-label^="Inn / Tavern,"]',hall);await ready(heroTitle+'.textContent==="Inn"');await close('#tavern-panel');
  };
  await c("Page.navigate",{url:title});await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");await v(q("[data-solo-difficulty]")+".value='easy'");await click("[data-solo-new] button[type=submit]");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const f=seed(),raw=stored();raw.city=f.capital;database.get(key).fields.payload.stringValue=JSON.stringify(raw);await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await checkPages();
  await checkOpen('[data-facility-open=school]',acad);await ready('!'+q('[data-academy-facility] [data-facility-upgrade]')+'.disabled');await click('[data-academy-facility] [data-facility-upgrade]');await ready(q('[data-academy-facility] [data-facility-quote]')+'.textContent.includes("Construction finishes")');assert.equal(stored().city.construction.id,"school");
  console.log("Verified Solo: dedicated Academy and Feasting Hall shortcuts, built model single dialog, Inn/Hall quick switch and actual in-page Academy upgrade.");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});const local=seed();const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await checkPages();
  await c('Emulation.setFocusEmulationEnabled',{enabled:true});await v(`window.facilityPad={id:'QA Xbox',mapping:'standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[facilityPad]});window.dispatchEvent(new Event('gamepadconnected'));document.querySelector('[data-facility-open=feastingHall]').focus();`);await pause(200);
  await v('facilityPad.buttons[0].pressed=true;facilityPad.buttons[0].value=1');await ready(hall+'.open');await v('facilityPad.buttons[0].pressed=false;facilityPad.buttons[0].value=0');await pause(180);
  await v(q('[data-hero-switch][data-facility-open=tavern]')+'.focus()');await v('facilityPad.buttons[0].pressed=true;facilityPad.buttons[0].value=1');await ready(heroTitle+'.textContent==="Inn"');await v('facilityPad.buttons[0].pressed=false;facilityPad.buttons[0].value=0');await pause(180);
  await v('facilityPad.buttons[1].pressed=true;facilityPad.buttons[1].value=1');await ready('!'+hall+'.open');
  console.log("Local mobile facilities: dedicated shortcuts, direct tile pages, same-page switch, simulated Xbox open/switch/back passed.");
 } else if(process.env.CIV_DUNGEON_HERO_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const hero="reed",inf=q('[data-infinity-commander]'),normal=q('[data-dungeon-commander]');
  const val=(s,value)=>v('(()=>{const el='+q(s)+';el.value='+JSON.stringify(String(value))+';el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));})()');
  const fixture=()=>{const seed=freshCampaign("easy",serverClock),c=seed.capital;c.buildings.rallyStation=1;c.city.base.rallyStation=1;c.buildings.tavern=1;c.city.base.tavern=1;c.city.levels.feastingHall=2;c.heroes={reed:{xp:0,role:"idle"},lotus:{xp:0,role:"mayor"}};c.troops.warrior=100;c.resources.food=50000;return seed;};
  const dungeon=async()=>{await click('[data-civ-view=dungeon]');await ready(normal+'?.getClientRects().length>0');};
  const openInfinity=async()=>{await ready(q('[data-infinity-dungeon]')+'?.hidden===false');if(!await v(q('[data-infinity-dungeon]')+'.open'))await click('[data-infinity-dungeon] summary');};
  const available=sel=>ready(sel+'?.querySelector("option[value=reed]")&&!'+sel+'.querySelector("option[value=lotus]")');
  await c("Page.navigate",{url:title});await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");await v(q("[data-solo-difficulty]")+".value='easy'");await click("[data-solo-new] button[type=submit]");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const seed=fixture(),raw=stored();raw.city=seed.capital;database.get(key).fields.payload.stringValue=JSON.stringify(raw);await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await dungeon();await openInfinity();await available(inf);await available(normal);
  await val('[data-infinity-commander]',hero);await val('[data-infinity-troop=warrior]',20);await click('[data-infinity-send]');await ready(q('[data-infinity-waves] li')+'?.textContent.includes("Commander:")');
  await ready('!'+inf+'.querySelector("option[value=reed]")&&!'+normal+'.querySelector("option[value=reed]")');
  await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await dungeon();await openInfinity();await ready(q('[data-infinity-waves] li')+'?.textContent.includes("Commander:")');
  serverClock+=60000;await click('[data-solo-account-save]');await ready(q('[data-infinity-result]')+'.textContent.includes("Commander:")');assert.ok((await v(q('[data-infinity-result]')+'.textContent')).includes('XP'));
  await ready('!'+inf+'.querySelector("option[value=reed]")');serverClock+=60000;await click('[data-solo-account-save]');await available(inf);await available(normal);
  await val('[data-dungeon-commander]',hero);await val('[data-dungeon-unit=warrior]',30);await click('.civ-exp-order button[type=submit]');await ready(normal+'.disabled');assert.equal(stored().city.expeditions.march.hero,hero);assert.equal(stored().city.expeditions.march.arrivesAt-serverClock,60000);
  await ready('!'+inf+'.querySelector("option[value=reed]")');serverClock+=60000;await click('[data-solo-account-save]');await ready('document.querySelector(".civ-exp-results")?.textContent.includes("XP")||'+q('[data-dungeon-commander]')+'.disabled');
  assert.equal(lastVerifiedReadCampaign.city.expeditions.lastBattle.hero,hero);assert.ok(lastVerifiedReadCampaign.city.expeditions.lastBattle.heroXp>0);
  console.log("Verified Solo regular + Infinity hero pickers, mayors excluded, cross-wave reservation, reload, battle XP and fixed 60-second travel.");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});const local=fixture();const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await dungeon();await available(normal);
  await c('Emulation.setFocusEmulationEnabled',{enabled:true});await v(`window.heroPad={id:'QA Xbox',mapping:'standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[heroPad]});window.dispatchEvent(new Event('gamepadconnected'));document.querySelector('[data-dungeon-commander]').focus();`);await pause(200);
  await v('heroPad.buttons[15].pressed=true;heroPad.buttons[15].value=1');await ready(normal+'.value==="reed"');await v('heroPad.buttons[15].pressed=false;heroPad.buttons[15].value=0');
  await val('[data-dungeon-unit=warrior]',20);await click('.civ-exp-order button[type=submit]');await ready(normal+'.disabled');
  const saved=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')"));assert.equal(saved.capital.expeditions.march.hero,hero);assert.equal(saved.capital.expeditions.march.route.travelMs,60000);
  await v('window.ts='+saved.capital.expeditions.march.arrivesAt);await ready('JSON.parse(localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")).capital.expeditions.lastBattle?.hero==="reed"');
  await v('window.ts='+(saved.capital.expeditions.march.arrivesAt+60000));await available(normal);
  console.log("Local mobile regular dungeon: simulated Xbox commander selection, actual march, 60-second return and release passed.");
 } else if(process.env.CIV_ALLIANCE_RANK_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const rank=q('[data-alliance-rankings]'),dialog=q('[data-solo-alliance-dialog]'),own=q('[data-alliance-rankings] tr[data-you]');
  const open=async()=>{await click('[data-solo-alliance]');await ready(dialog+'.open&&'+rank+'.querySelectorAll("tbody tr").length>=3');};
  const close=async()=>{await click('[data-solo-alliance-close]');await ready('!'+dialog+'.open');};
  const button=label=>v(`(()=>{const b=[...document.querySelectorAll('[data-solo-alliance-body] button')].find(b=>b.textContent===${JSON.stringify(label)});if(!b||b.disabled)return false;b.click();return true;})()`);
  const make=()=>{const seed=freshCampaign("easy",serverClock);seed.capital.prestige=2000;seed.capital.city.base.townHall=2;seed.capital.buildings.townHall=2;seed.capital.city.base.embassy=1;seed.capital.city.levels.embassy=2;const other=structuredClone(seed.capital);other.prestige=1000;seed.empire={cityCapacity:2,cities:[{id:2,x:17,y:16,region:1,state:other}]};return seed;};
  const readRows=()=>v(`Array.from(document.querySelectorAll('[data-alliance-rankings] tbody tr'),r=>({id:r.dataset.allianceId,mine:r.hasAttribute('data-you'),rank:Number(r.cells[0].textContent.slice(1)),members:Number(r.cells[2].textContent),prestige:Number(r.cells[3].textContent.replaceAll(',',''))}))`);
  async function check(game,playerScore){
   const actual=await readRows();assert.equal(actual.length,game.alliances.length);
   for(const a of actual){const row=game.alliances.find(x=>x.id===a.id),members=[...new Set(row.members)];const mine=a.id===game.playerAlliance;let sum=members.reduce((n,id)=>n+(game.rivals.find(r=>r.id===id)?.prestige??0),mine?playerScore:0);assert.equal(a.prestige,sum,a.id);assert.equal(a.members,members.length+Number(mine));assert.equal(a.mine,mine);}
   for(let i=0;i<actual.length;i++){if(i)assert.ok(actual[i-1].prestige>=actual[i].prestige);assert.equal(actual[i].rank,1+actual.filter(a=>a.prestige>actual[i].prestige).length);}return actual;
  }
  await c("Page.navigate",{url:title});await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");await v(q("[data-solo-difficulty]")+".value='easy'");await click("[data-solo-new] button[type=submit]");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const seed=make(),raw=stored();raw.city=seed.capital;raw.empire={...raw.empire,...seed.empire};database.get(key).fields.payload.stringValue=JSON.stringify(raw);
  await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await open();const first=await check(stored().ai,3000);
  const reed=first.find(r=>r.id==="reed-pact");assert.ok(await button("Apply to join Reed Pact"));await ready(own+'?.dataset.allianceId==="reed-pact"');const joined=await check(stored().ai,3000);assert.equal(joined.find(r=>r.mine).prestige,reed.prestige+3000);
  await close();await click('[data-empire-next]');await ready(q('[data-empire-name]')+'.textContent.includes("City 2")');await open();await check(stored().ai,3000);
  await close();serverClock+=8*60_000;await click('[data-solo-account-save]');await ready('!'+q('[data-solo-account-save]')+'.disabled');await open();const grown=await check({...lastVerifiedReadCampaign.world.alliancePanel,rivals:lastVerifiedReadCampaign.world.rivals,playerAlliance:lastVerifiedReadCampaign.world.playerAlliance},lastVerifiedReadCampaign.totals.prestige);assert.ok(grown.some(r=>r.prestige>(joined.find(a=>a.id===r.id)?.prestige??0)),"NPC growth updates alliance totals");
  assert.ok(await button("Leave alliance"));await ready('!'+own);await check(stored().ai,3000);
  await v(`(()=>{const input=document.querySelector('[data-solo-alliance-body] form input');input.value='Axolotl League';input.dispatchEvent(new Event('input'));})()`);assert.ok(await button("Found Alliance"));await ready(own+'?.dataset.allianceId==="player-alliance"');assert.equal((await check(stored().ai,3000)).find(r=>r.mine).prestige,3000);
  await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await open();assert.equal((await check(stored().ai,3000)).find(r=>r.mine).prestige,3000);
  assert.ok(![...database.keys()].some(k=>k.startsWith('civilisationVerifiedPrestige/')),"private standings never publish a public score");
  console.log("Verified Solo alliance standings: real rank sums, two-city empire total, join/leave/found, NPC growth and reload; no public score writes.");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});const local=make();const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await open();
  const localSave=async()=>JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')"));await check((await localSave()).ai,3000);
  assert.ok(await button("Apply to join Reed Pact"));await ready(own+'?.dataset.allianceId==="reed-pact"');await check((await localSave()).ai,3000);
  const bounds=await v(`(()=>{const d=document.querySelector('[data-solo-alliance-dialog]'),t=document.querySelector('[data-alliance-rankings] table');return {width:d.clientWidth,scroll:d.scrollWidth,table:t.getBoundingClientRect().width,viewport:innerWidth}})()`);assert.ok(bounds.scroll<=bounds.width+1&&bounds.table<=bounds.viewport);
  await v(q('[data-solo-alliance-close]')+'.focus()');await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});assert.ok(await v(dialog+'.contains(document.activeElement)'));
  await close();await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");await open();await check((await localSave()).ai,3000);
  await close();await c('Emulation.setFocusEmulationEnabled',{enabled:true});
  await v(`window.alliancePad={id:'QA Xbox',mapping:'standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[alliancePad]});window.dispatchEvent(new Event('gamepadconnected'));document.querySelector('[data-solo-alliance]').focus();`);
  await pause(200);
  await v('alliancePad.buttons[0].pressed=true;alliancePad.buttons[0].value=1');await ready(dialog+'.open');await v('alliancePad.buttons[0].pressed=false;alliancePad.buttons[0].value=0');await pause(180);
  await check((await localSave()).ai,3000);
  await v('alliancePad.buttons[1].pressed=true;alliancePad.buttons[1].value=1');await ready('!'+dialog+'.open');await v('alliancePad.buttons[1].pressed=false;alliancePad.buttons[1].value=0');
  console.log("Local mobile Solo alliance standings, membership, keyboard focus, simulated Xbox open/close, viewport fit and reload passed.");
 } else if(process.env.CIV_BUILD_LAG_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const row=q('[data-city-queues] [data-city-queue=building]'),timer=row+'.querySelector("[data-queue-time]").textContent',choice='[data-building-choice="house"] button';
  await c("Page.navigate",{url:title});await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");
  await v(q("[data-solo-difficulty]")+".value='peaceful'");await click("[data-solo-new] button[type=submit]");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const seed=freshCampaign("peaceful",serverClock);seed.capital.resources={food:10000,wood:10000,stone:10000,iron:10000,gold:10000};seed.capital.population=0;seed.capital.city.lots={};
  const raw=stored();raw.city=seed.capital;database.get(key).fields.payload.stringValue=JSON.stringify(raw);await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const stats=await v(`(()=>{window.longTasks=[];new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(x=>x.duration))).observe({type:'longtask'});return true;})()`);
  await click('[data-plan-cell="19"]');await ready(q(".civ-plot-dialog")+".open");
  buildReplyDelay=1400;const revision=stored().revision,readsBefore=verifiedReads;const start=Date.now();
  const clickMs=await v('(()=>{const t=performance.now();'+q(choice)+'.click();return performance.now()-t;})()');
  const initial=await v(timer);console.log(JSON.stringify({verifiedClickMs:clickMs,initial,elapsed:Date.now()-start}));
  assert.equal(initial,"Submitting");assert.equal(await v(q('[data-plan-cell="19"]')+'.dataset.pending'),"false","not fake construction before confirmation");
  await click(choice);await pause(150);assert.ok(buildCommands<=1);assert.equal(await v(timer),"Submitting");
  await ready(timer+'!=="Submitting"&&'+timer+'!=="Idle"'); const acknowledgement=Date.now()-start;
  const job=stored().city.construction;assert.equal(job.finishesAt-serverClock,7500);assert.equal(stored().revision,revision+1);assert.equal(buildCommands,1);assert.equal(verifiedReads,readsBefore,"a build command does not perform a redundant read");
  console.log(JSON.stringify({acknowledgementMs:acknowledgement,timer:await v(timer),longTasks:await v('longTasks')}));
  serverClock=job.finishesAt;await v('(()=>{const raw=performance.now.bind(performance);performance.now=()=>raw()+7500;})()');await ready(timer+'==="Idle"');
  await v('performance.now=Performance.prototype.now.bind(performance)');
  // The same order ID is retried if Firebase accepted the job but the reply was lost.
  const unknownRevision=stored().revision;dropBuildReply=true;buildReplyDelay=0;
  const empty=await v('[...document.querySelectorAll("[data-plan-cell]")].find(x=>x.dataset.terrain==="empty").getAttribute("data-plan-cell")');
  await click('[data-plan-cell="'+empty+'"]');await ready(q(".civ-plot-dialog")+".open");await click(choice);
  await ready(timer+'==="Confirm order"');assert.equal(stored().revision,unknownRevision+1);
  assert.equal(await v(q('[data-plan-cell="'+empty+'"]')+'.dataset.pending'),"false");
  await click('[data-solo-account-save]');await ready(timer+'!=="Confirm order"&&'+timer+'!=="Submitting"&&'+timer+'!=="Idle"');assert.equal(stored().revision,unknownRevision+1,"same order retry does not double charge");
  console.log("Lost build response remains visibly unconfirmed and same-order retry does not duplicate the paid order.");
  serverClock=stored().city.construction.finishesAt;await click('[data-solo-account-save]');await ready(timer+'==="Idle"');
  const beforeRejection=stored().revision;rejectBuild=true;
  const nextEmpty=await v('[...document.querySelectorAll("[data-plan-cell]")].find(x=>x.dataset.terrain==="empty").getAttribute("data-plan-cell")');
  await click('[data-plan-cell="'+nextEmpty+'"]');await ready(q(".civ-plot-dialog")+".open");await click(choice);await ready(timer+'==="Submitting"');await ready(timer+'==="Idle"');
  assert.equal(stored().revision,beforeRejection);assert.equal(await v(q('[data-plan-cell="'+nextEmpty+'"]')+'.dataset.pending'),"false");
  assert.ok((await v(q('[data-solo-account-status]')+'.textContent')).includes("Fixture rejected construction"));
  console.log("Rejected build clears submitting state and no resources/revision change occurs.");
  const local=structuredClone(seed);local.savedAt=serverClock;local.capital.lastTickAt=serverClock;local.ai.updatedAt=serverClock;
  const file=JSON.stringify(encodeSoloFile(local));await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  await v(`(()=>{window.longTasks=[];new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(x=>x.duration))).observe({type:'longtask'});return true;})()`);
  await click('[data-plan-cell="19"]');await ready(q(".civ-plot-dialog")+".open");
  const localMs=await v('(()=>{const t=performance.now();'+q(choice)+'.click();return performance.now()-t;})()');await ready(row+'.dataset.idle==="false"');
  console.log(JSON.stringify({localClickMs:localMs,timer:await v(timer),longTasks:await v('longTasks')}));
  const localJob=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')")).capital.construction;await v('window.ts='+localJob.finishesAt);await ready(timer+'==="Idle"');
 } else if(process.env.CIV_LOYALTY_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const tax=q("#civ-tax"),loyal=q('[data-village="loyalty"]'),target=q('[data-village="loyalty-target"]'),pop=q('[data-village="population"]'),growth=q('[data-village="growth"]'),grievance=q('[data-village="grievance"]');
  const actual=(l,p)=>ready(loyal+'?.textContent==='+JSON.stringify(l+"%")+'&&'+pop+'.textContent==='+JSON.stringify(p+" / 100"));
  const input=async n=>{await v(tax+'.value='+n+';'+tax+'.dispatchEvent(new Event("input",{bubbles:true}));'+tax+'.dispatchEvent(new Event("change",{bubbles:true}))');await ready('!'+tax+'.disabled');};
  const step=async (dir,l,p)=>{await ready('!'+q('[data-empire-'+dir+']')+'.disabled');await click('[data-empire-'+dir+']');await actual(l,p);};
  await c("Page.navigate",{url:title});
  await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");
  await v(q("[data-solo-difficulty]")+".value='peaceful'");await click("[data-solo-new] button[type=submit]");
  await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const fixture=freshCampaign("peaceful",serverClock),first=fixture.capital;
  first.buildings.house=1;first.city.lots={19:{id:"house",level:1}};first.population=100;first.taxRate=0;first.loyalty={value:100,grievance:0,seconds:0};
  const second=structuredClone(first);second.taxRate=10;second.population=85;second.loyalty={value:85,grievance:15,seconds:0};
  fixture.empire.cityCapacity=2;fixture.empire.cities=[{id:2,x:17,y:16,region:1,state:second}];
  const raw=stored();raw.city=first;raw.empire={...raw.empire,...fixture.empire};database.get(key).fields.payload.stringValue=JSON.stringify(raw);
  await c("Page.reload");await actual(100,100);await input(20);await actual(100,100);
  await ready(target+'.textContent.includes("Tax target 80%")&&'+target+'.textContent.includes("Next -1")&&'+target+'.textContent.includes("Population target: 100 / 100")');
  const revision=stored().revision,at=serverClock;
  await v('(()=>{const raw=performance.now.bind(performance);window.loyaltyOffset=58000;performance.now=()=>raw()+window.loyaltyOffset;})()');
  await actual(100,100); // no client projection of loyalty or population
  serverClock=at+60000;await v('window.loyaltyOffset=60000');
  await actual(99,100);await ready(growth+'.textContent.includes("Leaving -1")&&'+growth+'.textContent.includes("Target 99")');
  assert.equal(stored().revision,revision,"loyalty refresh does not place a player order");
  serverClock=at+119000;await v('window.loyaltyOffset=119000');
  await actual(99,99);
  serverClock=at+120000;await v('window.loyaltyOffset=120000');
  await actual(98,99); // second loyalty tick; next population batch remains gradual
  serverClock=at+1260000;await click('[data-solo-account-save]');await actual(80,80);
  await ready(target+'.textContent.includes("Population target: 80 / 100")&&!'+target+'.textContent.includes("Next -1")');
  await step("next",85,85);assert.equal(await v(grievance+'.textContent'),"15");await ready(target+'.textContent.includes("Max 85%")&&'+target+'.textContent.includes("Tax target 85%")');
  await step("prev",80,80);await c("Page.reload");await actual(80,80);
  console.log("Verified Solo loyalty: 20% tax changes target without instant loss; actual 99 at 60s, pop 99 at 119s, converges to 80/100, independent grievance-limited City 2 and reload.");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const local=structuredClone(fixture);local.savedAt=serverClock;local.capital.lastTickAt=serverClock;local.ai.updatedAt=serverClock;
  const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await actual(100,100);await input(20);await actual(100,100);
  const localAt=await v('window.ts');await v('window.ts='+ (localAt+60000));await actual(99,100);await v('window.ts='+ (localAt+119000));await actual(99,99);
  await v('window.ts='+ (localAt+1260000));await actual(80,80);await step("next",85,85);await step("prev",80,80);await c("Page.reload");await actual(80,80);
  console.log("Local touch-width Solo loyalty and population: same gradual timing, separate cities, reload persistence.");
 } else if(process.env.CIV_TAX_SMOKE==="1"){
  const key="civilisationVerified/alice",q=s=>"document.querySelector("+JSON.stringify(s)+")",stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const tax=q("#civ-tax"),label=q('[data-village="tax"]');
  const readTax=n=>ready(tax+'?.value==='+JSON.stringify(String(n))+'&&'+label+'.textContent==='+JSON.stringify(n+"%"));
  const input=async n=>{await v(tax+'.focus();'+tax+'.value='+n+';'+tax+'.dispatchEvent(new Event("input",{bubbles:true}))');await readTax(n);};
  const commit=()=>v(tax+'.dispatchEvent(new Event("change",{bubbles:true}))');
  const step=async (dir,n)=>{await ready('!'+q('[data-empire-'+dir+']')+'.disabled');await click('[data-empire-'+dir+']');await readTax(n);};
  await c("Page.navigate",{url:title});
  await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");
  await v(q("[data-solo-difficulty]")+".value='peaceful'");await click("[data-solo-new] button[type=submit]");
  await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const fixture=freshCampaign("peaceful",serverClock);fixture.capital.taxRate=20;
  const second=structuredClone(fixture.capital);second.taxRate=35;
  fixture.empire.cityCapacity=2;fixture.empire.cities=[{id:2,x:17,y:16,region:1,state:second}];
  const raw=stored();raw.city=fixture.capital;raw.empire={...raw.empire,...fixture.empire};database.get(key).fields.payload.stringValue=JSON.stringify(raw);
  await c("Page.reload");await readTax(20);
  const revision=stored().revision;
  await input(42);await pause(650);await readTax(42);
  assert.equal(stored().city.taxRate,20);assert.equal(stored().revision,revision,"drag previews do not submit a tax command");
  await commit();await ready('!'+tax+'.disabled');await readTax(42);assert.equal(stored().city.taxRate,42);assert.equal(stored().revision,revision+1);
  await step("next",35);await input(68);await commit();await ready('!'+tax+'.disabled');await readTax(68);assert.equal(stored().empire.cities[0].state.taxRate,68);
  await step("prev",42);await c("Page.reload");await readTax(42);await step("next",68);
  console.log("Verified Solo tax: restored 20%, live drag 42%, one committed command, separate City 2 68%, selected city and reload persistence.");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const local=structuredClone(fixture);local.savedAt=serverClock;local.capital.lastTickAt=serverClock;local.ai.updatedAt=serverClock;
  const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost'&&!localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign'))localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});await readTax(20);
  await input(51);await step("next",35);await input(72);await step("prev",51);await c("Page.reload");await readTax(51);await step("next",72);
  console.log("Local touch-width Solo: live tax values, city switch and persisted rates after reload.");
 } else if(process.env.CIV_COMPLETION_SMOKE==="1"){
  const key="civilisationVerified/alice", q=s=>"document.querySelector("+JSON.stringify(s)+")", stored=()=>JSON.parse(database.get(key).fields.payload.stringValue);
  const building='[data-city-queues] [data-city-queue=building]', research='[data-city-queues] [data-city-queue=research]';
  const timer=kind=>q(kind+" [data-queue-time]")+".textContent";
  await c("Page.navigate",{url:title});
  await ready(q("[data-solo-title-status]")+".textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");
  await v(q("[data-solo-difficulty]")+".value='peaceful'");await click("[data-solo-new] button[type=submit]");
  await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  const seed=freshCampaign("peaceful",serverClock);
  seed.capital.resources={food:10000,wood:10000,stone:10000,iron:10000,gold:10000};
  seed.capital.city.base.townHall=2;seed.capital.buildings.townHall=2;seed.capital.city.base.school=1;seed.capital.buildings.school=1;
  seed.capital.taxRate=0;seed.capital.population=0;seed.capital.city.lots={};
  const second=structuredClone(seed.capital);second.resources.wood=1234;
  seed.empire.cityCapacity=2;seed.empire.cities=[{id:2,x:17,y:16,region:1,state:second}];
  const raw=stored();raw.city=seed.capital;raw.empire={...raw.empire,...seed.empire};database.get(key).fields.payload.stringValue=JSON.stringify(raw);
  await c("Page.reload");await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  // Actual 10x house build, with no manual account refresh.
  await click('[data-plan-cell="19"]');await ready(q(".civ-plot-dialog")+".open");
  await click('[data-building-choice="house"] button');
  await ready(q(building)+'.dataset.idle==="false"&&'+timer(building)+'!=="Submitting"');
  let job=stored().city.construction;assert.equal(job.id,"house");assert.equal(job.finishesAt-serverClock,7500);
  const fixedOther=stored().empire.cities[0].state.buildings.house??0,initialRevision=stored().revision;
  // The completion read is held in flight, proving no local completion or duplicate request.
  const reads=verifiedReads;
  await v('(()=>{const raw=performance.now.bind(performance);window.completionOffset=5000;performance.now=()=>raw()+window.completionOffset;})()');
  await ready(timer(building)+'!=="Idle"&&'+timer(building)+'!=="Confirming"');
  assert.equal(verifiedReads,reads);assert.ok(stored().city.construction);
  let release;holdVerifiedRead=new Promise(resolve=>release=resolve);
  serverClock=job.finishesAt;await v('window.completionOffset=7500');
  try{
   await ready(timer(building)+'==="Confirming"');
   for(let i=0;i<10&&verifiedReads===reads;i++)await pause(100);
   assert.equal(verifiedReads,reads+1,"one immediate deadline read, before 15s heartbeat");
   assert.ok(stored().city.construction);
   await pause(700);assert.equal(verifiedReads,reads+1,"no duplicate request while read is in flight");
   assert.equal(await v(q('[data-plan-cell="19"]')+'.dataset.pending'),"true");
  }finally{holdVerifiedRead=null;release();}
  await ready(timer(building)+'==="Idle"');
  assert.equal(await v(q('[data-plan-cell="19"]')+'.dataset.terrain'),"building");
  assert.equal(lastVerifiedReadCampaign.city.construction,null);
  assert.equal(stored().revision,initialRevision,"completion is not a new player command");
  assert.equal(stored().empire.cities[0].state.buildings.house??0,fixedOther);
  // A real research queue, near its deadline after an authoritative reload.
  await v(q("#tech-panel")+".showModal()");
  await ready(q("[data-tech=agriculture]")+".getAttribute('aria-disabled')!=='true'");await click("[data-tech=agriculture]");
  await ready(q(research)+'.dataset.idle==="false"');
  const tech=stored().city.research;assert.equal(tech.id,"agriculture");
  serverClock=tech.finishesAt-3000;await c("Page.reload");
  await ready(q(research)+'.dataset.idle==="false"');
  const researchReads=verifiedReads;
  // First response is stale (server time is 1 ms before deadline), then retries once due.
  serverClock=tech.finishesAt-1;
  await v('(()=>{const raw=performance.now.bind(performance);window.completionOffset=3000;performance.now=()=>raw()+window.completionOffset;})()');
  for(let i=0;i<25&&verifiedReads===researchReads;i++)await pause(100);
  assert.equal(verifiedReads,researchReads+1);assert.ok(stored().city.research);
  await pause(250);assert.equal(verifiedReads,researchReads+1,"stale response does not spam refreshes");
  serverClock=tech.finishesAt;
  await ready(timer(research)+'==="Idle"');
  assert.equal(lastVerifiedReadCampaign.city.techLevels.agriculture,1);
  assert.equal(verifiedReads,researchReads+2,"one bounded retry confirmed research");
  console.log("Verified 10x build and research: prompt coalesced deadline reads, held response, stale retry, no fake completion or other-city mutation.");
  // Local Solo actual build settles itself on the model deadline, including touch cadence.
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const local=structuredClone(seed);local.savedAt=serverClock;local.capital.lastTickAt=serverClock;local.ai.updatedAt=serverClock;
  const file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost')localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});
  await ready(q("[data-plan-cell]")+"&&!"+q("#civilisation")+".hidden");
  await click('[data-plan-cell="19"]');await ready(q(".civ-plot-dialog")+".open");await click('[data-building-choice="house"] button');
  await ready(q(building)+'.dataset.idle==="false"&&'+timer(building)+'!=="Submitting"');
  job=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')")).capital.construction;
  await v("window.ts="+job.finishesAt);
  await ready(timer(building)+'==="Idle"');
  assert.equal(await v(q('[data-plan-cell="19"]')+'.dataset.terrain'),"building");
  console.log("Local touch-width Solo completes actual build on model deadline.");
 } else if(process.env.CIV_CITY_TRANSFER_SMOKE==="1"){
  const key="civilisationVerified/alice";
  const make=()=>{
   const game=freshCampaign("peaceful",serverClock);
   const a=game.capital;a.buildings.rallyStation=1;a.city.base.rallyStation=1;
   a.resources={food:500,wood:1000,stone:0,iron:0,gold:0};a.troops.worker=8;
   const b=structuredClone(a);b.resources.wood=450;b.troops.worker=11;
   game.empire.cityCapacity=2;game.empire.cities=[{id:2,x:17,y:16,region:1,state:b}];return game;
  };
  const open="[data-city-transfer-open]", dialog="[data-city-transfer-dialog]", target="[data-city-transfer-target]",
    wood="[data-city-transfer-cargo=wood]", worker="[data-city-transfer-troop=worker]", send="[data-city-transfer-submit]";
  const q=s=>"document.querySelector("+JSON.stringify(s)+")";
  const value=(s,value)=>v(q(s)+".value="+JSON.stringify(String(value))+"; "+q(s)+".dispatchEvent(new Event('input',{bubbles:true}))");
  const owned=()=>v("Array.from("+q(target)+".options).filter(o=>o.value).map(o=>[o.value,o.textContent])");
  const armyCount=q("[data-army-unit=worker] dd")+"?.textContent";
  const marchRail='[data-city-queues] [data-city-queue=march]';
  async function assertShipmentRail(name,direction,rail=marchRail){
   await ready(q(rail)+'.dataset.idle==="false"&&'+q(rail+' [data-shipment-label]')+'.textContent.includes('+JSON.stringify(name)+')');
   assert.equal(await v(q(rail+' [data-march-heading]')+'.textContent'),direction);
   assert.notEqual(await v(q(rail+' [data-queue-time]')+'.textContent'),"Idle");
   assert.equal(await v(q("[data-incoming-marches]")+".hidden"),true,"friendly shipment cannot trigger enemy alert");
  }
  async function cityStep(side){await ready("!"+q("[data-empire-"+side+"]")+".disabled");await click("[data-empire-"+side+"]");await ready(q("[data-empire-name]")+".textContent.includes('"+(side==="next"?"City 2":"City 1")+"')");}
  async function bothRails(name){
   await assertShipmentRail(name+" to City 2","Marching");
   await cityStep("next");
   await assertShipmentRail(name+" from City 1","Receiving");
   await cityStep("prev");await assertShipmentRail(name+" to City 2","Marching");
  }

  async function launch(){
   await click(open);await ready(q(dialog)+".open");
   const destinations=await owned();assert.equal(destinations.length,1);assert.equal(destinations[0][1],"City 2");
   await value(target,destinations[0][0]);await value(wood,500);
   assert.equal(await v(q(send)+".disabled"),true,"cannot send without troops");
   await value(worker,2);
   assert.equal(await v(q(send)+".disabled"),true,"too much for two Workers");
   await value(worker,3);
   await ready("!"+q(send)+".disabled");
   assert.match(await v(q("[data-city-transfer-quote]")+".textContent"),/Carry.*each way.*food for rations/);
   await click(send);
   await ready(q("[data-city-transfer-status]")+".textContent.includes('Transport sent')");
   await click(dialog+" header button");
   await click("#army-tab");await ready(armyCount+"===\"5\"");
   await assertShipmentRail("Resource transfer to City 2","Marching");
   await click("[data-empire-next]");
   await ready(q("[data-empire-name]")+".textContent.includes('City 2')");
   await click("#army-tab");await ready(armyCount+"===\"11\"");
   await assertShipmentRail("Resource transfer from City 1","Receiving");
   await click("[data-empire-prev]");
   await ready(q("[data-empire-name]")+".textContent.includes('City 1')");
  }
  await c("Page.navigate",{url:title});
  await ready(q("[data-solo-title-status]")+"?.textContent.includes('No Solo game in your Firebase account')&&!"+q("[data-solo-new] button[type=submit]")+".disabled");
  await v(q("[data-solo-difficulty]")+".value='peaceful'");
  await click("[data-solo-new] button[type=submit]");
  await ready(q(open));
  const initial=JSON.parse(database.get(key).fields.payload.stringValue),seed=make();
  initial.city=seed.capital;initial.empire={...initial.empire,...seed.empire};
  database.get(key).fields.payload.stringValue=JSON.stringify(initial);
  await c("Page.reload");await ready(q(open)+"&&"+q("#civilisation")+".hidden===false");
  await launch();
  let record=JSON.parse(database.get(key).fields.payload.stringValue), march=record.cityTransfers.orders[0];
  assert.equal(record.empire.cities[0].state.resources.wood,450);
  await click("[data-civ-view=dungeon]");
  await ready(q("[data-dungeon-queues] [data-city-queue=march]")+".title.includes('Resource transfer')");
  serverClock=march.arrivesAt;
  await ready("!"+q("[data-solo-account-save]")+".disabled");await click("[data-solo-account-save]");
  await ready(q("[data-city-queue=march]")+".title.includes('Resource transfer')");
  for(let i=0;i<30&&JSON.parse(database.get(key).fields.payload.stringValue).empire.cities[0].state.resources.wood<950;i++)await pause(100);
  record=JSON.parse(database.get(key).fields.payload.stringValue);
  assert.ok(record.empire.cities[0].state.resources.wood>=950);assert.equal(record.city.troops.worker,5);
  await assertShipmentRail("Resource transfer to City 2","Returning");
  await cityStep("next");
  await ready(q(marchRail)+'.dataset.idle==="true"');
  await cityStep("prev");await assertShipmentRail("Resource transfer to City 2","Returning");
  serverClock=march.arrivesAt+march.route.travelMs;
  await ready("!"+q("[data-solo-account-save]")+".disabled");await click("[data-solo-account-save]");
  for(let i=0;i<30&&JSON.parse(database.get(key).fields.payload.stringValue).city.troops.worker!==8;i++)await pause(100);
  assert.equal(JSON.parse(database.get(key).fields.payload.stringValue).city.troops.worker,8);
  const receivedWood=JSON.parse(database.get(key).fields.payload.stringValue).empire.cities[0].state.resources.wood;assert.ok(receivedWood>=950,"transfer retains cargo above passive cap");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click(open);await ready(q(dialog)+".open");
  assert.ok(await v("(()=>{const b="+q(dialog)+".getBoundingClientRect();return b.width>0&&b.left>=0&&b.right<=390;})()"));
  await click(dialog+" header button");

  // Open both modes from the actual owned-city map marker on portrait.
  await click("[data-civ-view=map]");
  const destMarker='[data-owned-city][aria-label*="City 2"]', sourceMarker='[data-owned-city][aria-label*="City 1"]';
  const transferBtn='[data-city-shipment-mode=transport]', reinforceBtn='[data-city-shipment-mode=reinforce]';
  await ready(q(destMarker));await click(destMarker);
  await ready("!"+q(transferBtn)+".hidden&&!"+q(reinforceBtn)+".hidden");
  await click(transferBtn);await ready(q(dialog)+".open");
  assert.equal(await v(q(target)+".selectedOptions[0].textContent"),"City 2");
  assert.match(await v(q("#civ-city-transfer-title")+".textContent"),/Transfer/);
  await click(dialog+" header button");
  await click(sourceMarker);assert.equal(await v(q(reinforceBtn)+".hidden"),true);
  await click(destMarker);await click(reinforceBtn);await ready(q(dialog)+".open");
  assert.equal(await v(q(target)+".selectedOptions[0].textContent"),"City 2");
  await value(worker,2);await value(wood,25);
  await ready("!"+q(send)+".disabled");
  assert.match(await v(q("[data-city-transfer-quote]")+".textContent"),/available cargo.*one way.*food for rations/);
  await click(send);await ready(q("[data-city-transfer-status]")+".textContent.includes('Reinforcements sent')");
  await click(dialog+" header button");
  const reinforce=JSON.parse(database.get(key).fields.payload.stringValue).cityTransfers.orders[0];
  assert.equal(reinforce.kind,"reinforce");
  await assertShipmentRail("Reinforcement to City 2","Marching",'[data-selected-city-queues=map] [data-city-queue=march]');
  await click("[data-civ-view=city]");await bothRails("Reinforcement");
  serverClock=reinforce.arrivesAt;
  await ready("!"+q("[data-solo-account-save]")+".disabled");await click("[data-solo-account-save]");
  for(let i=0;i<30&&JSON.parse(database.get(key).fields.payload.stringValue).empire.cities[0].state.troops.worker!==13;i++)await pause(100);
  let station=JSON.parse(database.get(key).fields.payload.stringValue);
  assert.equal(station.city.troops.worker,6);assert.equal(station.empire.cities[0].state.troops.worker,13);
  assert.equal(station.empire.cities[0].state.resources.wood,receivedWood+25,"reinforcement adds cargo to existing above-cap stock");
  assert.deepEqual(station.cityTransfers.orders,[]);
  await ready(q(marchRail)+'.dataset.idle==="true"');
  await cityStep("next");await ready(q(marchRail)+'.dataset.idle==="true"');
  await cityStep("prev");
  serverClock+=reinforce.route.travelMs;
  await ready("!"+q("[data-solo-account-save]")+".disabled");await click("[data-solo-account-save]");
  station=JSON.parse(database.get(key).fields.payload.stringValue);
  assert.equal(station.city.troops.worker,6);

  // Recall an authoritative shipment before arrival; no destination countdown after recall.
  await click("[data-civ-view=map]");await ready(q(destMarker));await click(destMarker);await click(transferBtn);await ready(q(dialog)+".open");
  await value(worker,1);await value(wood,5);await ready("!"+q(send)+".disabled");await click(send);
  await ready(q("[data-city-transfer-status]")+".textContent.includes('Transport sent')");
  const pendingRecall=JSON.parse(database.get(key).fields.payload.stringValue).cityTransfers.orders[0];
  serverClock=pendingRecall.route.departedAt+Math.floor(pendingRecall.route.travelMs/2);
  await ready(q("[data-city-transfer-recall]")+"&&!"+q("[data-city-transfer-recall]")+".disabled");
  await click("[data-city-transfer-recall]");
  for(let i=0;i<30&&!JSON.parse(database.get(key).fields.payload.stringValue).cityTransfers.orders[0]?.returnsAt;i++)await pause(100);
  const returned=JSON.parse(database.get(key).fields.payload.stringValue).cityTransfers.orders[0];
  assert.ok(returned.returnsAt>serverClock);
  await click(dialog+" header button");await click("[data-civ-view=city]");
  await assertShipmentRail("Resource transfer to City 2","Returning");
  await cityStep("next");await ready(q(marchRail)+'.dataset.idle==="true"');
  await cityStep("prev");await assertShipmentRail("Resource transfer to City 2","Returning");
  serverClock=returned.returnsAt;
  await ready("!"+q("[data-solo-account-save]")+".disabled");await click("[data-solo-account-save]");await ready(q(marchRail)+'.dataset.idle==="true"');
  console.log("Verified transport + actual map Transfer and Reinforce: both city countdowns, recall, arrival, permanent destination troops, mobile dialog passed.");
  await c("Emulation.setDeviceMetricsOverride",{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  const local=make(), file=JSON.stringify(encodeSoloFile(local));
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"if(location.hostname==='localhost')localStorage.setItem('ptg:axolotl-civilisation:resources:v1:campaign',"+file+");"});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});
  await ready(q(open)+"&&"+q("#civilisation")+".hidden===false");await launch();
  const pendingLocal=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')"));
  assert.equal(pendingLocal.cityTransfers.orders[0].troops.worker,3);
  assert.equal(pendingLocal.capital.troops.worker,5);
  await v("window.ts="+(pendingLocal.cityTransfers.orders[0].arrivesAt+pendingLocal.cityTransfers.orders[0].route.travelMs));
  await click("#army-tab");await ready(q("[data-army-unit=worker] dd")+"?.textContent==='8'");

  await click("[data-civ-view=map]");await ready(q(destMarker));await click(destMarker);await click(reinforceBtn);
  await ready(q(dialog)+".open");await value(worker,2);await value(wood,25);await ready("!"+q(send)+".disabled");await click(send);
  await ready(q("[data-city-transfer-status]")+".textContent.includes('Reinforcements sent')");
  await click(dialog+" header button");
  const localOrder=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')")).cityTransfers.orders[0];
  assert.equal(localOrder.kind,"reinforce");
  await assertShipmentRail("Reinforcement to City 2","Marching",'[data-selected-city-queues=map] [data-city-queue=march]');
  await click("[data-civ-view=city]");await bothRails("Reinforcement");
  await v("window.ts="+(localOrder.arrivesAt+localOrder.route.travelMs));await click("#army-tab");
  await ready("JSON.parse(localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')).cityTransfers.orders.length===0");
  const localStation=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')"));
  assert.equal(localStation.capital.troops.worker,6);assert.equal(localStation.empire.cities[0].state.troops.worker,13);
  assert.ok(localStation.empire.cities[0].state.resources.wood>=975,"local transfer and reinforce retain cargo above cap");
  await ready(q(marchRail)+'.dataset.idle==="true"');await cityStep("next");await ready(q(marchRail)+'.dataset.idle==="true"');await cityStep("prev");
  // Actual local recall changes the friendly shipment countdown to Returning,
  // then clears both source and destination when the army gets home.
  await click("[data-civ-view=map]");await ready(q(destMarker));await click(destMarker);await click(reinforceBtn);await ready(q(dialog)+".open");
  await value(worker,1);await ready("!"+q(send)+".disabled");await click(send);await ready(q("[data-city-transfer-status]")+".textContent.includes('Reinforcements sent')");
  const recallOrder=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')")).cityTransfers.orders[0];
  await v("window.ts="+(recallOrder.route.departedAt+Math.floor(recallOrder.route.travelMs/2)));
  await ready(q("[data-city-transfer-recall]")+"&&!"+q("[data-city-transfer-recall]")+".disabled");await click("[data-city-transfer-recall]");
  await ready("JSON.parse(localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')).cityTransfers.orders[0]?.returnsAt!=null");
  await click(dialog+" header button");await click("[data-civ-view=city]");
  await assertShipmentRail("Reinforcement to City 2","Returning");
  await cityStep("next");await ready(q(marchRail)+'.dataset.idle==="true"');
  await cityStep("prev");await assertShipmentRail("Reinforcement to City 2","Returning");
  const recalled=JSON.parse(await v("localStorage.getItem('ptg:axolotl-civilisation:resources:v1:campaign')")).cityTransfers.orders[0];
  await v("window.ts="+(recalled.returnsAt+1));await ready(q(marchRail)+'.dataset.idle==="true"');

  console.log("Offline Solo transport and map reinforcement persist across save snapshots.");
 } else if(process.env.CIV_GROWTH_SMOKE==="1"){
  const key="civilisationVerified/alice";
  await c("Page.navigate",{url:title});
  await ready('document.querySelector("[data-solo-title-status]")?.textContent.includes("No Solo game in your Firebase account")&&!document.querySelector("[data-solo-new] button[type=submit]").disabled');
  await v('document.querySelector("[data-solo-difficulty]").value="peaceful"');
  await click("[data-solo-new] button[type=submit]");
  await ready('document.querySelector("#civilisation")?.hidden===false');
  const doc=database.get(key), stored=JSON.parse(doc.fields.payload.stringValue);
  const citySeed=freshCampaign("peaceful",serverClock).capital;
  citySeed.buildings.house=1;citySeed.city.lots={19:{id:"house",level:1}};
  citySeed.population=35;citySeed.lastTickAt=serverClock;citySeed.growthSeconds=55;citySeed.populationTrend=1;
  citySeed.taxRate=0;citySeed.loyalty={value:100,grievance:0,seconds:0};citySeed.resources.food=0;
  stored.empire={...stored.empire,cityCapacity:2,cities:[{id:2,x:17,y:16,region:1,state:citySeed}]};stored.active=2;
  doc.fields.payload.stringValue=JSON.stringify(stored);
  await c("Page.reload");
  const pop='document.querySelector(\'[data-village="population"]\')';
  const trend='document.querySelector(\'[data-village="growth"]\')';
  await ready('document.querySelector("#civilisation")?.hidden===false&&!!document.querySelector("[data-plan-cell]")');
  const city2=()=>v('document.querySelector("[data-empire-name]")?.textContent.includes("City 2")');
  if(!await city2()){await ready('document.querySelector("[data-empire-next]")?.disabled===false');await click("[data-empire-next]");}
  await ready('document.querySelector("[data-empire-name]")?.textContent.includes("City 2")');
  assert.equal(await v(pop+'.textContent'),"35 / 100",await v(trend+'.textContent'));
  await ready(trend+'.textContent.includes("Arriving +5 in")&&'+trend+'.dataset.sign==="positive"');
  const reads=verifiedReads;
  const round=JSON.parse(database.get(key).fields.payload.stringValue).revision;
  await v('(()=>{const raw=performance.now.bind(performance); window.growthOffset=2000;performance.now=()=>raw()+window.growthOffset;})()');
  await ready(trend+'.textContent.includes("in 3s")');
  assert.equal(await v(pop+'.textContent'),"35 / 100");
  assert.equal(verifiedReads,reads,"no early server read or unconfirmed population increase");
  serverClock+=5000;
  await v('window.growthOffset=5000');
  await ready(pop+'.textContent==="40 / 100"');
  await ready(trend+'.textContent.includes("Arriving +5 in")');
  assert.equal(verifiedReads,reads+1,"one bounded read refreshes population as the batch arrives");
  assert.equal(JSON.parse(database.get(key).fields.payload.stringValue).revision,round,"timer refresh is not a player order");
  console.log("Verified City 2: 35/100, 100% loyalty and zero food show +5 growth countdown; an idle bounded read displays 40/100 at the existing 60-second batch.");
 } else if(process.env.CIV_FULLSCREEN_SMOKE==="1"){
  await c("Page.bringToFront"); await c("Emulation.setFocusEmulationEnabled",{enabled:true});
  const toggle="[data-civ-display-tools] button";
  const revision=()=>JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision;
  const bounds=(...selectors)=>v(`(()=>{const q=s=>document.querySelector(s), rect=s=>{const e=q(s),r=e.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom,client:e.clientHeight,scroll:e.scrollHeight}};
    return {w:innerWidth,h:innerHeight,page:document.scrollingElement.scrollHeight,screen:document.fullscreenElement===document.body,nodes:Object.fromEntries(${JSON.stringify(selectors)}.map(s=>[s,rect(s)]))};})()`);
  async function trustedClick(selector){
   const {nodes:{[selector]:{l,t,w,h}}}=await bounds(selector);
   assert.ok(w&&h,`${selector} is visible`);
   const pointer={x:l+w/2,y:t+h/2,button:"left",clickCount:1};
   await c("Input.dispatchMouseEvent",{...pointer,type:"mousePressed"});
   await c("Input.dispatchMouseEvent",{...pointer,type:"mouseReleased"});
  }
  const visible=(box,b,label)=>{
    assert.ok(b?.h>0&&b.w>0&&b.l>=-1&&b.t>=-1&&b.r<=box.w+1&&b.b<=box.h+1,`${label} outside ${box.w}x${box.h}: ${JSON.stringify(b)}`);
  };
  await c("Page.navigate",{url:title});
  await ready('document.querySelector("[data-solo-title-status]")?.textContent.includes("No Solo game in your Firebase account")&&!document.querySelector("[data-solo-new] button[type=submit]").disabled');
  await v('document.querySelector("[data-solo-difficulty]").value="easy"');
  await click("[data-solo-new] button[type=submit]");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
  const initialRevision=revision();
  for(const [width,height] of [[1920,1080],[1366,768],[1024,600]]){
   await c("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
   await ready("innerWidth==="+width);
   assert.ok(await v('document.querySelector(".ptg-sidebar").checkVisibility()'),"outside fullscreen, site navigation remains");
   await trustedClick(toggle);
   await ready(`document.fullscreenElement===document.body && document.querySelector(${JSON.stringify(toggle)}).getAttribute("aria-pressed")==="true"`);
   assert.equal(await v(`document.querySelector(${JSON.stringify(toggle)}).textContent.trim()`),"Exit fullscreen");
   const cityNodes=[".civ-world-header",toggle,".civ-city-shortcuts",".civ-save-row",".civ-planner-board","[data-city-resources]","[data-city-queues]"];
   await pause(170);
   const actual=await bounds(...cityNodes);
   if(process.env.CIV_FULLSCREEN_SCREENSHOTS){const shot=await c("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(process.env.CIV_FULLSCREEN_SCREENSHOTS,`civ-fullscreen-${width}x${height}.png`),Buffer.from(shot.data,"base64"));}
   assert.ok(actual.page<=actual.h+1,"No document-level scroll in fullscreen");
   for(const s of cityNodes)visible(actual,actual.nodes[s],s);
   assert.ok(actual.nodes["[data-city-resources]"].r<=actual.nodes[".civ-planner-board"].l+1&&actual.nodes["[data-city-queues]"].l>=actual.nodes[".civ-planner-board"].r-1,"City has real side rails");
   assert.ok(Math.abs(actual.nodes[".civ-planner-board"].w/actual.nodes[".civ-planner-board"].h-1.6)<.015,"City art and targets keep their aspect ratio");
   await click("#resources-tab");
   const fields=await bounds(".civ-field-grid");
   visible(fields,fields.nodes[".civ-field-grid"],"Resource Fields board");
   assert.ok(Math.abs(fields.nodes[".civ-field-grid"].w/fields.nodes[".civ-field-grid"].h-1.6)<.015);
   await click("#city-grid-tab");
   await click("[data-army-inventory-open]");
   await ready('document.querySelector("[data-army-inventory]").open');
   await click("[data-army-inventory-close]");
   assert.ok(await v('document.querySelector("[data-army-inventory]").open===false'));
   for(const area of ["map","dungeon","reports","quests"]){
    await click("[data-civ-view="+area+"]");
    const selector="#civ-"+area+"-view";
    const rail='[data-selected-city-queues='+area+']';
    const frame=await bounds(selector,toggle,rail,...area==="map"?[".civ-exp-world-grid"]:[]);
    visible(frame,frame.nodes[rail],area+" selected-city queue bars");
    visible(frame,frame.nodes[selector],area+" view");
    visible(frame,frame.nodes[toggle],"Exit remains available in "+area);
    assert.ok(frame.page<=frame.h+1);
    if(area==="map")visible(frame,frame.nodes[".civ-exp-world-grid"],"world map grid");
    if(area==="quests")assert.ok(await v('getComputedStyle(document.querySelector("#civ-quests-view")).overflowY==="auto"'),"long lists scroll inside the current view");
   }
   await click("[data-civ-view=city]");
   await trustedClick(toggle);
   await ready(`document.fullscreenElement===null && document.querySelector(${JSON.stringify(toggle)}).getAttribute("aria-pressed")==="false"`);
   assert.equal(await v(`document.querySelector(${JSON.stringify(toggle)}).textContent.trim()`),"Fullscreen");
   console.log(`Fullscreen ${width}x${height} (measured ${actual.w}x${actual.h}): city, fields, map, queues, controls and in-game tabs passed.`);
  }
  assert.equal(revision(),initialRevision,"Display mode and navigation did not alter the saved campaign");
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await c("Emulation.setTouchEmulationEnabled",{enabled:true});
  await c("Page.reload");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
  assert.equal(await v(`document.querySelector(${JSON.stringify(toggle)}).checkVisibility()`),false,"Desktop button does not change the mobile toolbar");
  assert.ok(await v('document.querySelector(".civ-planner-board").getBoundingClientRect().right<=390&&getComputedStyle(document.querySelector("#civilisation")).position!=="fixed"'),"mobile keeps the existing board and document flow");
  console.log("390px mobile and ordinary desktop presentation unchanged; fullscreen did not write the campaign.");
  await c("Emulation.setDeviceMetricsOverride",{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await c("Emulation.setTouchEmulationEnabled",{enabled:false});
  const local=freshCampaign("normal",serverClock);local.capital.prestige=321;local.capital.troops.warrior=64;
  await c("Page.addScriptToEvaluateOnNewDocument",{source:`if(location.hostname==="localhost")localStorage.setItem("ptg:axolotl-civilisation:resources:v1:campaign", ${JSON.stringify(encodeSoloFile(local))});`});
  await c("Page.navigate",{url:city.replace("127.0.0.1","localhost")});
  await ready('document.querySelector("[data-city-grid] [data-plan-cell]") && document.querySelector("[data-village=prestige]").textContent.includes("321")');
  await trustedClick(toggle);
  await ready(`document.fullscreenElement===document.body && document.querySelector(${JSON.stringify(toggle)}).getAttribute("aria-pressed")==="true"`);
  const localView=await bounds(".civ-planner-board","[data-city-resources]","[data-city-queues]");
  for (const s in localView.nodes)visible(localView,localView.nodes[s],"Offline Solo "+s);
  await click("#army-tab");
  await ready('document.querySelector("[data-army-unit=warrior] dd")?.textContent==="64"&&!document.querySelector("#army-panel").hidden');
  const localArmy=await bounds("#army-panel","[data-city-queues]");
  visible(localArmy,localArmy.nodes["#army-panel"],"Offline Solo Army");
  await v("document.exitFullscreen()");
  await ready(`document.fullscreenElement===null && document.querySelector(${JSON.stringify(toggle)}).getAttribute("aria-pressed")==="false"`);
  assert.match(await v('document.querySelector("[data-village=prestige]").textContent'),/321/);
  console.log("Offline Solo 1280×720 also fits; external fullscreen exit restores the button label.");
 } else if(process.env.CIV_MIGRATION_SMOKE==="1"){
  const header="users/alice/civilisationSoloBackups/continue";
  const legacy=freshCampaign("easy",serverClock);
  legacy.capital.prestige=838;legacy.capital.troops.warrior=27;
  legacy.capital.buildings.rallyStation=1;legacy.capital.city.base.rallyStation=1;
  database.set(header,{updateTime:"fixture-head",fields:{format:{stringValue:"axolotl-solo-cloud-1"},campaignId:{stringValue:legacy.id},revision:{integerValue:"2"},parts:{integerValue:"1"}}});
  database.set(header+"/parts/00",{updateTime:"fixture-part",fields:{revision:{integerValue:"2"},text:{stringValue:encodeSoloFile(legacy)}}});
  await c("Page.addScriptToEvaluateOnNewDocument",{source:"window.confirm=()=>true;"});
  await c("Page.navigate",{url:title});
  await ready('document.querySelector("[data-solo-move-earlier]")?.hidden===false && !document.querySelector("[data-solo-move-earlier]").disabled');
  await click("[data-solo-move-earlier]");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
  assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).city.prestige,838);
  assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).city.troops.warrior,27);
  await click("[data-civ-view=dungeon]");
  await ready('document.querySelector("[data-infinity-dungeon]")?.hidden===false && document.querySelector("[data-infinity-floor]").textContent==="Floor 1"');
  assert.equal(database.get(header).fields.revision.integerValue,"2");
  console.log("Live entry fixture: earlier Firebase city migrated without reset, original untouched, Infinity available.");
 } else if(process.env.CIV_DUNGEON_PRESETS_SMOKE==="1"||process.env.CIV_RALLY_SMOKE==="1"||process.env.CIV_INFINITY_SMOKE==="1"||process.env.CIV_DUNGEON_QUEUES_SMOKE==="1"){
  await c("Page.navigate",{url:title});
  await ready('document.querySelector("[data-solo-title-status]")?.textContent.includes("No Solo game in your Firebase account")&&!document.querySelector("[data-solo-new] button[type=submit]").disabled');
  await v('document.querySelector("[data-solo-difficulty]").value="easy"');
  await click("[data-solo-new] button[type=submit]");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
  const saved=database.get("civilisationVerified/alice"), payload=JSON.parse(saved.fields.payload.stringValue);
  payload.city.city.base.rallyStation=1;payload.city.buildings.rallyStation=1;
  Object.assign(payload.city.troops,{warrior:30,worker:10});payload.city.resources.food=10000;
  const dungeonQueues=process.env.CIV_DUNGEON_QUEUES_SMOKE==="1";
  if(dungeonQueues){
    payload.city.buildings.townHall=2;payload.city.city.base.school=1;payload.city.buildings.school=1;
    payload.city.construction={id:"house",plot:20,finishesAt:serverClock+90_000};
    payload.city.research={id:"agriculture",targetLevel:1,finishesAt:serverClock+80_000};
  }
  saved.fields.payload.stringValue=JSON.stringify(payload);
  await c("Page.reload");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-dungeon-last-army]")');
  if(process.env.CIV_INFINITY_SMOKE==="1"){
    await click("[data-civ-view=dungeon]");
    await ready('document.querySelector("[data-infinity-floor]")?.textContent==="Floor 1"');
    assert.match(await v('document.querySelector("[data-infinity-defenders]").textContent'),/2 Warrior/);
    await click("[data-infinity-dungeon] summary");
    await v('(()=>{const e=document.querySelector("[data-infinity-troop=warrior]");e.value="20";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await ready('!document.querySelector("[data-infinity-send]").disabled');
    await click("[data-infinity-send]");
    await ready('document.querySelector("[data-infinity-waves] li")?.textContent.includes("20 troops")');
    await ready('document.querySelector("[data-dungeon-queues] [data-city-queue=march] [data-queue-time]")?.textContent!=="Idle" && document.querySelector("[data-dungeon-queues] [data-city-queue=march]")?.title.includes("Infinity Dungeon floor 1")');
    assert.ok(await v('document.querySelector("[data-city-queues] [data-city-queue=march] [data-queue-time]").textContent!=="Idle" && document.querySelector("[data-city-queues] [data-city-queue=march] [data-queue-time]").textContent===document.querySelector("[data-dungeon-queues] [data-city-queue=march] [data-queue-time]").textContent'));
    serverClock+=60_000;
    await v('(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+60_000;})()');
    await ready('document.querySelector("[data-infinity-floor]")?.textContent==="Floor 2"');
    await c("Page.reload");
    await ready('document.querySelector("[data-infinity-floor]")?.textContent==="Floor 2"');
    await click("[data-civ-view=dungeon]");
    await click("[data-infinity-dungeon] summary");
    await ready('document.querySelector("[data-infinity-result]")?.textContent.includes("Floor 1 cleared.")');
    await click("[data-infinity-inventory]");
    await ready('document.querySelector("[data-army-inventory]")?.open && !!document.querySelector("[data-infinity-crate=loot]")');
    await click("[data-infinity-crate=loot] button");
    await ready('document.querySelector("[data-army-inventory-status]")?.textContent.includes("Infinity reward opened.")');
    assert.equal(await v('document.querySelector("[data-infinity-crate=loot]")'),null);
    await click("[data-army-inventory-close]");
    await ready('document.querySelector("[data-civ-view=reports]").getAttribute("aria-label").includes("Your attacks: 1 unread")');
    await click("[data-civ-view=reports]");
    await ready('[...document.querySelectorAll(".civ-report-open")].some(n=>n.textContent.includes("Infinity Dungeon")&&n.textContent.includes("Floor 1"))');
    await v('[...document.querySelectorAll(".civ-report-open")].find(n=>n.textContent.includes("Infinity Dungeon")).click()');
    await ready('[...document.querySelectorAll("dialog[open]")].some(n=>n.textContent.includes("Defenders defeated")&&n.textContent.includes("Floor loot crate"))');
    console.log("Normal Solo path: Infinity wave, floor survived reload, inventory crate opened, private attack report with battle details.");
  } else {
  await click("[data-civ-view=dungeon]");
  const q=selector=>"document.querySelector("+JSON.stringify(selector)+")";
  const input=id=>'.civ-exp-unit input[data-dungeon-unit="'+id+'"]';
  const val=(s,value)=>v('(()=>{const el='+q(s)+';el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const last='[data-dungeon-last-army]', submit='.civ-exp-order button[type=submit]', chooser='[data-dungeon-preset]';
  const clear='[data-dungeon-clear]', presetName='[data-dungeon-preset-name]';
  await ready(q(last)+'.disabled');
  await val(input("warrior"),"12");
  await val(input("worker"),"3");
  await click("[data-dungeon-loadouts] summary");
  await val(presetName,"Loot mix");
  const before=JSON.parse(saved.fields.payload.stringValue).revision;
  await click("[data-dungeon-preset-save]");
  await ready(q(chooser)+'.value==="Loot mix"');
  assert.equal(JSON.parse(saved.fields.payload.stringValue).revision,before);
  await click(clear);
  assert.equal(await v(q(input("warrior"))+".value"),"0");
  await click("[data-dungeon-preset-load]");
  assert.equal(await v(q(input("warrior"))+".value"),"12");
  assert.equal(await v(q(input("worker"))+".value"),"3");
  await click(submit);
  await ready('document.querySelector("[data-solo-account-status]").textContent==="Saved to Firebase." && '+q(input("warrior"))+'.value==="0" && !'+q(last)+'.disabled');
  const marched=JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue);
  assert.equal(marched.city.expeditions.march.troops.warrior,12);
  assert.equal(marched.city.expeditions.march.troops.worker,3);
  const lastRevision=marched.revision;
  if(dungeonQueues){
    await click("[data-civ-view=city]");
    assert.equal(await v('document.querySelector("#prestige-tab").nextElementSibling.id'),"army-tab");
    await click("#army-tab");
    await ready('!document.querySelector("#army-panel").hidden&&document.querySelectorAll("[data-army-unit]").length===12');
    assert.equal(await v('Number(document.querySelector("[data-army-unit=warrior] dd").textContent)'),marched.city.troops.warrior);
    assert.equal(await v('Number(document.querySelector("[data-army-unit=worker] dd").textContent)'),marched.city.troops.worker);
    assert.equal(await v('document.querySelector("#army-panel").querySelectorAll("button,input,form").length'),0);
    assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision,lastRevision);
    await click("#village-tab");
    await click('[data-city-grid] [data-plan-cell][data-terrain=empty][data-pending=false]');
    await ready('document.querySelector(".civ-plot-dialog")?.open');
    const housing=await v(`(()=>{const d=document.querySelector(".civ-plot-dialog"), house=d.querySelector("[data-building-choice=house]");return {title:d.querySelector("h2")?.textContent, houseHidden:!house?.checkVisibility(), house:house?.textContent, retired:["hut","bigHouse","mansion","castle"].map(id=>{const el=d.querySelector("[data-building-choice="+id+"]");return !el||!el.checkVisibility();})};})()`);
    assert.ok(!housing.houseHidden&&housing.house.includes("100 base housing")&&housing.retired.every(Boolean),JSON.stringify(housing));
    await v('document.querySelector(".civ-plot-dialog").close()');
    await click("[data-civ-view=dungeon]");
    await ready(`(()=>{const rail=document.querySelector("[data-dungeon-queues]"),content=document.querySelector("#civ-dungeon-view .civ-exp-content");return rail&&rail.getBoundingClientRect().left>content.getBoundingClientRect().right;})()`);
    assert.ok(await v(`(()=>{const rail=document.querySelector("[data-dungeon-queues]"),city=document.querySelector("[data-city-queues]");return [...rail.querySelectorAll("[data-city-queue]")].every(row=>row.querySelector("[data-queue-time]").textContent!=="Idle"&&row.querySelector("[data-queue-time]").textContent===city.querySelector("[data-city-queue="+row.dataset.cityQueue+"] [data-queue-time]").textContent)&&[...rail.querySelectorAll("[aria-describedby]")].every(row=>document.querySelectorAll("#"+row.getAttribute("aria-describedby")).length===1);})()`));
    await click("[data-civ-view=city]");
    await ready(`document.querySelector("[data-city-queues]").getBoundingClientRect().width>0 && !document.querySelector("[data-dungeon-queues]").getBoundingClientRect().width`);
    await click("[data-civ-view=dungeon]");
    await c("Emulation.setDeviceMetricsOverride",{width:1280,height:672,deviceScaleFactor:1,mobile:false});
    await v('document.body.style.setProperty("--civ-shell-left","300px")');
    await ready(`(()=>{const rail=document.querySelector("[data-dungeon-queues]"),content=document.querySelector("#civ-dungeon-view .civ-exp-content");return getComputedStyle(rail).position==="sticky"&&rail.getBoundingClientRect().left>content.getBoundingClientRect().right;})()`);
    const pinned=await v(`(()=>{const view=document.querySelector("#civ-dungeon-view"),rail=document.querySelector("[data-dungeon-queues]"); view.scrollTop=450;
      const a=view.getBoundingClientRect(),b=rail.getBoundingClientRect();return {scroll:view.scrollTop,offset:b.top-a.top,right:b.right,screen:innerWidth,count:rail.querySelectorAll("[data-city-queue]").length,position:getComputedStyle(rail).position,dh:document.documentElement.scrollHeight,sh:view.scrollHeight,ch:view.clientHeight,pad:getComputedStyle(view).paddingTop};})()`);
    assert.ok(pinned.scroll>100&&pinned.offset>=0&&pinned.offset<34&&pinned.right<=pinned.screen&&pinned.count===3,JSON.stringify(pinned));
    await v('document.body.style.removeProperty("--civ-shell-left")');
    for(const view of ["map","reports","quests"]){
      await click("[data-civ-view="+view+"]");
      const times=await v(`(()=>{const rows=s=>[...document.querySelector(s).querySelectorAll("[data-queue-time]")].map(x=>x.textContent);return {actual:rows("[data-selected-city-queues=${view}]"),expected:rows("[data-city-queues]")};})()`);
      assert.deepEqual(times.actual,times.expected,view+" uses the selected city's three queue timers");
      assert.ok(times.actual.every(time=>time!=="Idle"));
    }
    await click("[data-civ-view=dungeon]");
    assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision,lastRevision);
  }
  await click(last);
  assert.equal(await v(q(input("warrior"))+".value"),"12");
  assert.equal(await v(q(input("worker"))+".value"),"3");
  assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision,lastRevision);
  await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await c("Page.reload");
  await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-dungeon-last-army]")');
  await click("[data-civ-view=dungeon]");
  await click(last);
  await click("[data-dungeon-loadouts] summary");
  if(dungeonQueues){
    assert.ok(await v(`(()=>{const rail=document.querySelector("[data-dungeon-queues]").getBoundingClientRect(),content=document.querySelector("#civ-dungeon-view .civ-exp-content").getBoundingClientRect();return rail.height>0&&rail.bottom<=content.top&&rail.right<=390;})()`));
    console.log("Normal Solo: active building, research and march timers match City on desktop, stack above Dungeon on mobile, and never write saves.");
  }
  assert.equal(await v(q(input("warrior"))+".value"),"12");
  assert.ok(await v(q(chooser)+'.querySelector(\'option[value="Loot mix"]\')'));
  assert.ok(await v('(()=>{const a=document.querySelector("[data-dungeon-loadouts]").getBoundingClientRect();return a.width>0&&a.right<=390;})()'));
  await v(q(chooser)+'.value="Loot mix";'+q(chooser)+'.dispatchEvent(new Event("change"))');
  await click("[data-dungeon-preset-remove]");
  await ready('!'+q(chooser)+'.querySelector(\'option[value="Loot mix"]\')');
  const armyTest=process.env.CIV_RALLY_SMOKE==="1";
  if(armyTest){
    assert.equal(await v(q("#rally-panel")+'.querySelector("[data-fort-form]")'),null);
    assert.equal(await v(q("#defenses-panel")+'.querySelector("[data-rally-groups]")'),null);
    await click("[data-civ-view=city]");
    await v(q("#defenses-panel")+".showModal()");
    await ready(q("[data-wall-status]")+'.textContent.includes("Wall level")');
    assert.equal(await v(q("[data-fort-roster]")+".children.length"),5);
    await v(q("#defenses-panel")+".close()");
    const departure=marched.city.expeditions.march.route.departedAt;
    serverClock=departure+15_000;
    await click("[data-solo-account-save]");
    await ready(q("[data-solo-account-save]")+".disabled===false");
    await v(q("#rally-panel")+".showModal()");
    await ready(q('[data-rally-group="outgoing"] [data-rally-recall]')+"?.disabled===false");
    assert.match(await v(q('[data-rally-group="outgoing"] li')+'.textContent'),/Dungeon.*The Mudgate.*15 troops/);
    assert.ok(await v(q("#rally-panel")+".getBoundingClientRect().right<=390"));
    await click('[data-rally-group="outgoing"] [data-rally-recall]');
    await ready(q('[data-rally-group="returning"] li')+'?.textContent.includes("Home in")');
    assert.equal(await v(q('[data-rally-group="returning"] [data-rally-recall]')),null);
    assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).city.expeditions.march.returnsAt,departure+30_000);
    const oldReads=verifiedReads;
    let allowRead;
    holdVerifiedRead=new Promise(resolve=>{allowRead=resolve;});
    try {
      await v('(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+16_000;})()');
      await ready(q('[data-rally-group="returning"] li')+'?.textContent.includes("Resolving")');
      await ready(q('[data-city-queues] [data-city-queue=march] [data-queue-time]')+'.textContent==="Resolving"');
      await pause(200);
      assert.ok(verifiedReads>oldReads,"Should read the server when the march comes due");
      serverClock=departure+30_000;
    } finally {holdVerifiedRead=null;allowRead();}
    await ready(q('[data-city-queues] [data-city-queue=march] [data-queue-time]')+'.textContent==="Idle"');
    await ready('!'+q('[data-rally-group="returning"] li'));
    console.log("Rally recall, shared resolving state, and automatic server-confirmed return passed.");
  }
  console.log("Normal Solo: exact refill from a successful authenticated order, presets survive reload, no campaign writes from presets, controls fit phone width.");
  }
 } else
 {
 const beta=origin+"/pages/axolotl-civilisation-verified.html";
 await c("Page.navigate",{url:beta});
 await ready('document.querySelector("[data-start]")?.hidden===false');
 assert.ok(await v('document.querySelector("[data-rank-publication]").hidden'));
 await click("[data-start] button");
 await ready('document.querySelector("[data-campaign]")?.hidden===false');
 assert.ok(await v('[...document.querySelectorAll("[data-resources] span")].some(el=>el.textContent.startsWith("Gold:") && el.textContent.includes(" / 1T") && el.title.endsWith("1,000,000,000,000"))'));
 assert.equal(await v('localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")'),null);
 await click('[data-plan-cell="19"]');
 await ready('document.querySelector(".civ-plot-dialog")?.open');
 dropBuildReply=true;
 await click('[data-building-choice="house"] button');
 await ready('document.querySelector("[data-read]").textContent==="Confirm last order"');
 const committed=JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue);
 await click("[data-read]");
 await ready('document.querySelector("[data-read]").textContent==="Refresh from Firebase"');
 const retried=JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue);
 assert.equal(retried.revision,committed.revision);
 assert.deepEqual(retried.city.resources,committed.city.resources);
 await ready('document.querySelector("[data-orders]").textContent.includes("House")');
 const job=JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).city.construction;
 assert.equal(job.plot,20);
 serverClock=job.finishesAt+1000;
 await click("[data-read]");
 await ready('document.querySelector("[data-plan-cell=\\"19\\"]").dataset.terrain==="building"');
 await c("Page.reload");
 await ready('document.querySelector("[data-plan-cell=\\"19\\"]")?.dataset.terrain==="building"');
 await ready('!document.querySelector("[data-claim]").disabled');
 await click("[data-claim]");
 await ready('document.querySelector("[data-quest]").textContent.toLowerCase().includes("farm")');
 await ready('!document.querySelector("[data-rank-difficulty]").disabled');
 const chooseRank=mode=>v('(()=>{const select=document.querySelector("[data-rank-difficulty]");select.value='+JSON.stringify(mode)+';select.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await chooseRank("hard");
 await ready('document.querySelector("[data-rank-status]").textContent.includes("No verified scores")');
 await v('document.querySelector("[data-rank-name]").value="Alice Axolotl"');
 await click("[data-rank-publish]");
 await ready('document.querySelector("[data-rank-difficulty]").value==="normal" && document.querySelector("[data-verified-rankings] tbody").textContent.includes("Alice Axolotl (you)")');
 assert.ok(database.has("civilisationVerifiedPrestige/solo-board-normal"));
 assert.ok(!database.has("civilisationVerifiedPrestige/solo-board-hard"));
 await chooseRank("hard");
 await ready('document.querySelector("[data-rank-status]").textContent.includes("No verified scores")');
 assert.equal(await v('document.querySelector("[data-verified-rankings] table").hidden'),true);
 const stored=database.get("civilisationVerified/alice");
 const decoded=JSON.parse(stored.fields.payload.stringValue);
 Object.assign(decoded.ai,{protectionActive:false,protectionEndedBy:"attack",protectionEndedAt:serverClock,
   nextAttack:serverClock+60000,nextTick:serverClock+1200000,nextPlan:serverClock+1200000,nextAlliance:serverClock+1200000});
 Object.assign(decoded.ai.rivals[0],{tier:6,power:2400});
 stored.fields.payload.stringValue=JSON.stringify(decoded);
 serverClock+=60_001;
 await click("[data-read]");
 await ready('document.querySelector("[data-read]")?.disabled===false');
 assert.equal(await v('document.querySelector("[data-incoming]").textContent'),"");
 serverClock+=30_000;
 await click("[data-read]");
 await ready('document.querySelector("[data-reports]").textContent.includes("Enemy Scouts sent")');
 assert.match(await v('document.querySelector("[data-incoming]").textContent'),/marching to City 1/);
 assert.doesNotMatch(await v('document.querySelector("[data-incoming]").textContent'),/troops/);
 await v('localStorage.verifiedTestUid="bob"');
 await c("Page.reload");
 await ready('document.querySelector("[data-start]")?.hidden===false');
 assert.equal(await v('document.querySelector("[data-campaign]").hidden'),true);
 assert.ok(!database.has("civilisationVerified/bob"));
 await c("Page.navigate",{url:title});
 await ready('document.querySelector("[data-solo-title-status]")?.textContent.includes("No Solo game in your Firebase account")&&!document.querySelector("[data-solo-new] button[type=submit]").disabled');
 await v('document.querySelector("[data-solo-difficulty]").value="easy"');
 await click("[data-solo-new] button[type=submit]");
 await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
 const reportSave=database.get("civilisationVerified/bob");
 const reportRecord=JSON.parse(reportSave.fields.payload.stringValue);
 const reportCity=reportRecord.active;
 reportRecord.ai.events.push({id:String(++reportRecord.ai.serial),at:serverClock,type:"raid",cityId:reportCity,
   message:"Fixture raid repelled.",attackerLocation:{x:80,y:81,region:1},defenderLocation:{x:82,y:82,region:1}});
 reportSave.fields.payload.stringValue=JSON.stringify(reportRecord);
 await click("[data-solo-account-save]");
 await ready('document.querySelector("[data-civ-view=reports]").getAttribute("aria-label").includes("Enemy attacks")');
 await click("[data-civ-view=reports]");
 await click(".civ-report-open");
 await ready('document.querySelector("[data-report-location=attacker]")?.textContent==="80, 81" && document.querySelector("[data-report-location=defender]")?.textContent==="82, 82"');
 await click("[data-report-location=attacker]");
 await ready('document.querySelector("#civilisation").dataset.civWorldView==="map" && document.activeElement.dataset.worldX==="80" && document.activeElement.dataset.worldY==="81"');
 await click("[data-civ-view=reports]");
 await click(".civ-report-open");
 await click("[data-report-location=defender]");
 await ready('document.querySelector("#civilisation").dataset.civWorldView==="map" && document.activeElement.dataset.worldX==="82" && document.activeElement.dataset.worldY==="82"');
 await click("[data-civ-view=city]");
 await c("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await v('document.querySelector("#tech-panel").showModal()');
 await click("#military-tree-tab");
 await ready('!document.querySelector("#military-tree-panel").hidden');
 await click("[data-tech=militaryTradition]");
 assert.match(await v('document.querySelector("[data-research-prerequisites]").textContent'),/Academy Lv 2.*Military Science Lv 1/);
 await ready('document.querySelector("[data-tech-label=militaryTradition]").textContent==="Military Tradition" && document.querySelector("[data-tech=militaryTradition]").getAttribute("aria-disabled")==="true"');
 await v('document.querySelector("#tech-panel").close()');
 await ready('document.querySelector("[data-city-grid]").getBoundingClientRect().width<=390');
 await v('document.querySelector("#management-panel").showModal()');
 await ready('!document.querySelector("[data-town-build-time]").hidden && document.querySelector("[data-town-build-time]").textContent.endsWith("3m.")');
 await v('document.querySelector("#management-panel").close()');
 await click("[data-solo-alliance]");
 await ready('document.querySelector("[data-solo-alliance-dialog]").open');
 await click("[data-solo-alliance-close]");
 await ready('!document.querySelector("[data-solo-alliance-dialog]").open');
 await c("Emulation.setDeviceMetricsOverride",{width:1920,height:1000,deviceScaleFactor:1,mobile:false});
 await click('[data-plan-cell="19"]');
 await ready('document.querySelector(".civ-plot-dialog")?.open');
 await click('[data-building-choice="house"] button');
 await ready('document.querySelector("[data-solo-account-status]").textContent==="Saved to Firebase."');
 const normalBuild=JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue);
 assert.equal(normalBuild.city.construction.id,"house");
 assert.equal(normalBuild.city.construction.plot,20);
 serverClock=normalBuild.city.construction.finishesAt+1000;
 await click("[data-solo-account-save]");
 await ready('document.querySelector("[data-plan-cell=\\\"19\\\"]").dataset.terrain==="building"');
 await ready('!document.querySelector("[data-starter-quest] button").disabled');
 await click("[data-starter-quest] button");
 await ready('document.querySelector("[data-starter-quest]").dataset.questId!=="first-home"');
 assert.ok(JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).claims.includes("first-home"));
 await click("#resources-tab");
 await click("[data-field-key=empty]");
 await ready('document.querySelector("[data-field-dialog]").open');
 await click('[data-place-kind="farm"]');
 await ready('document.querySelector("[data-solo-account-status]").textContent==="Saved to Firebase."');
 const normalField=JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue);
 assert.equal(normalField.city.construction.id,"farm");
 await click("#prestige-tab");
 await ready('!document.querySelector("[data-rank-publication]").hidden&&!document.querySelector("[data-rank-publish]").disabled');
 await v('document.querySelector("[data-rank-name]").value="Bob Axolotl"');
 await click("[data-rank-publish]");
 await ready('document.querySelector("[data-verified-rankings] tbody").textContent.includes("Bob Axolotl (you)")');
 assert.ok(database.has("civilisationVerifiedPrestige/solo-board-easy"));
 await click("[data-solo-alliance]");
 await ready('document.querySelector("[data-solo-alliance-dialog]").open && document.querySelector("[data-solo-alliance-body]").textContent.includes("Rival alliances")');
 await click("[data-solo-pause]");
 await ready('document.querySelector("[data-solo-pause-dialog]").open');
 assert.ok(JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).clock.pausedAt);
 await click("[data-solo-resume]");
 await ready('!document.querySelector("[data-solo-pause-dialog]").open');
 assert.equal(await v('localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")'),null);
 database.set("users/bob/wallets/starCoins",{updateTime:"mock-wallet",fields:{balance:{integerValue:"1000"}}});
 await v("window.confirm=()=>true");
 await click(".civ-cart-link");
 await ready('document.querySelector("[data-solo-shop]")?.open');
 const purchasedBefore=JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).empire.builderScripts;
 await v('Array.from(document.querySelectorAll("[data-portable-shop-items] button")).find(b=>b.textContent.includes("Script")).click()');
 try{ await ready('document.querySelector("[data-portable-shop-status]").textContent.includes("added to this campaign")');}catch(error){throw Error(error.message+" | "+await v('JSON.stringify({shop:document.querySelector("[data-portable-shop-status]").textContent,save:document.querySelector("[data-solo-account-status]").textContent,first:[...document.querySelectorAll("[data-portable-shop-items] button")].slice(0,3).map(e=>[e.textContent,e.disabled]),wallet:document.querySelector("[data-portable-balance]").textContent})'));}
 const oldBob=JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue);
 assert.equal(oldBob.empire.builderScripts,purchasedBefore+1);
 assert.equal(oldBob.shopStock.portableShopReceipts.length,1);
 assert.ok(Number(database.get("users/bob/wallets/starCoins").fields.balance.integerValue)<1000);
 await c("Page.addScriptToEvaluateOnNewDocument",{source:"window.confirm=()=>true;"});
 await c("Page.navigate",{url:title});
 await ready('document.querySelector("[data-solo-title-status]")?.textContent.includes("Continue: Easy")');
 await v('document.querySelector("[data-solo-difficulty]").value="hard"');
 await click("[data-solo-new] button[type=submit]");
 await ready('document.querySelector("#civilisation")?.hidden===false && document.querySelector("[data-city-grid] [data-plan-cell]")');
 assert.equal(JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).difficulty,"hard");
 assert.equal(JSON.parse(database.get("civilisationVerified/bob/saves/previous").fields.payload.stringValue).city.prestige,oldBob.city.prestige);
 await c("Page.navigate",{url:title});
 await ready('document.querySelector("[data-solo-previous-cloud]")?.hidden===false&&!document.querySelector("[data-solo-previous-cloud]").disabled');
 await click("[data-solo-previous-cloud]");
 await ready('document.querySelector("[data-solo-pause-dialog]")?.open');
 assert.equal(JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).city.prestige,oldBob.city.prestige);
 assert.equal(JSON.parse(database.get("civilisationVerified/bob").fields.payload.stringValue).difficulty,"easy");
 console.log("Original Solo City, Resource Fields, and Prestige controls complete server commands and publish to the matching difficulty in an isolated fixture.");
 console.log("Chrome through actual command service with test storage: campaign starts, server charges for House, only server time completes it, reload carries it and a second account sees its own empty slot. Scout report precedes incoming combat and no strength is shown without the Observation Tower.");

 }
} finally {ws?.close();chrome.kill();server.close();}
