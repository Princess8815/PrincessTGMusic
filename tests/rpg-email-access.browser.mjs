import assert from "node:assert/strict";
import {existsSync,readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {tmpdir} from "node:os";
import {join} from "node:path";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Set RPG_TEST_CHROME to Chrome's path.");
const read=p=>readFileSync(p,"utf8");
const roster=read("rpg/index.html").match(/<dialog id="rpg-character-roster"[\s\S]*?<\/dialog>/)?.[0];
assert(roster?.includes('id="rpg-character-account-link"'));
const imports=new Set(["character-roster.js","character-slots.js","character-modes.js","email-access.mjs"]);
const server=createServer((req,res)=>{
 const p=new URL(req.url,"http://localhost").pathname;
 const mod=(body)=>res.writeHead(200,{"Content-Type":"text/javascript"}).end(body);
 if(p==="/script/firebase.js")return mod('export const auth={currentUser:window.fixtureUser,authStateReady:async()=>{}};export const db={};');
 if(p==="/mock-firestore.js")return mod('export const doc=(_db,...parts)=>parts.at(-1);export async function getDocFromServer(id){window.reads++;return {exists:()=>id==="character",data:()=>({state:{character:{name:"Scout"},features:{characterMode:{difficulty:"easy"}}}})};}');
 if(p.startsWith("/rpg/script/")&&imports.has(p.split("/").at(-1)))return mod(read(p.slice(1)).replaceAll("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js","/mock-firestore.js"));
 const type=p.split("/").at(-1);
 if(!["guest","unconfirmed","verified"].includes(type))return res.writeHead(404).end();
 const ready=type==="verified";
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
 res.end('<!doctype html><meta charset="utf-8"><button id="play-button">Play Now</button>'+roster+'<output id="result">pending</output><script type="module">'+
 'import {CharacterRoster} from "/rpg/script/character-roster.js";window.reads=0;window.fixtureUser='+ (type==="guest"?"null":'{uid:"fake",isAnonymous:false,emailVerified:'+ready+',reload:async()=>{},getIdTokenResult:async()=>({claims:{email_verified:'+ready+'}})}')+';'+
 'const play=new CharacterRoster({entering:false,enter(){window.entered=true;}});const button=document.querySelector("#play-button");button.addEventListener("click",async()=>{await play.open({auto:true});const link=document.querySelector("#rpg-character-account-link");document.querySelector("#result").textContent=[window.entered===true,window.reads,!link.hidden].join(":");});button.click();</script>');
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const temp=mkdtempSync(join(tmpdir(),"rpg-email-entry-"));
try{
 for(const [type,expected] of Object.entries({guest:"false:0:true",unconfirmed:"false:0:true",verified:"true:3:false"})){
  const opts=["--headless=new","--no-first-run","--disable-background-networking","--user-data-dir="+temp,"--dump-dom","--virtual-time-budget=3500","http://127.0.0.1:"+server.address().port+"/rpg/"+type];
  const {stdout}=await promisify(execFile)(chrome,opts,{windowsHide:true,timeout:20000,maxBuffer:1_000_000});
  assert.equal(stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],expected,type);
 }
 console.log("RPG Play Now: guests and unconfirmed players see the account link; confirmed players load and enter.");
}finally{server.close();try{rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
