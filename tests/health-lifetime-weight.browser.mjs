import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {extname,join,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";

const chrome=process.env.HEALTH_TEST_CHROME??[
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome","/usr/bin/chromium"
].find(existsSync);
if(!chrome)throw Error("Set HEALTH_TEST_CHROME to a local Chrome executable.");
const root=fileURLToPath(new URL("..",import.meta.url)).replace(/[\\/]+$/,"");
const stub=`
export const auth={currentUser:{uid:"synthetic-owner"}},db={};
const today=new Date().toLocaleDateString("en-CA");
const snap=(id,w)=>({id,data:()=>({date:id,weightLb:w,foods:[],plans:[],workouts:[]}),exists:()=>true});
const archive=Array.from({length:252},(_,i)=>{
 const d=new Date(Date.UTC(2018,0,1+i));return snap(d.toISOString().slice(0,10),180);
}).concat(snap(today,160));
let authChange;window.archiveReads=0;window.rejectArchive=false;
export const onAuthStateChanged=(_,fn)=>{authChange=fn;Promise.resolve().then(()=>fn(auth.currentUser));};
window.signOut=()=>{auth.currentUser=null;authChange(null);};
export const collection=(_, ...path)=>({path}),doc=(_, ...path)=>({path});
export const query=(base,...clauses)=>({...base,clauses}),where=(...args)=>({where:args}),orderBy=(...args)=>({order:args}),limit=n=>({limit:n}),startAfter=doc=>({cursor:doc});
export const getDocFromServer=async()=>({exists:()=>false});
export async function getDocsFromServer(q){
 if(q.path[0]!=="users"||q.path[1]!=="synthetic-owner"||q.path[2]!=="healthDays")throw Error("Unexpected read path");
 if(!q.clauses?.some(c=>c.where?.[0]==="weightLb"))return {docs:[]};
 window.archiveReads++;
 if(window.rejectArchive)throw Error("synthetic outage");
 const cursor=q.clauses.find(c=>c.cursor)?.cursor;
 const size=q.clauses.find(c=>c.limit)?.limit??archive.length;
 const start=cursor?archive.indexOf(cursor)+1:0;
 return {docs:archive.slice(start,start+size)};
}
export const runTransaction=async()=>{throw Error("Unexpected write");};
export const setDoc=runTransaction,serverTimestamp=runTransaction,writeBatch=runTransaction,deleteDoc=runTransaction;
export const publicError=()=>"Test error",withErrorCode=s=>s,showGuestReef=()=>{};
`;
const scenario=`<script type="module">
const $=id=>document.getElementById(id);
const check=(ok,message)=>{if(!ok)throw Error(message);};
async function until(fn){for(let n=0;n<150;n++){if(fn())return;await new Promise(r=>setTimeout(r,40));}throw Error("Timed out");}
const choose=(id,value)=>{const el=$(id);el.value=value;el.dispatchEvent(new Event("change"));};
try{
 await until(()=>$("health-private").hidden===false);
 check(window.archiveReads===0,"Loaded archive before user selected it");
 choose("health-weight-range","days90");
 check(window.archiveReads===0,"Loaded archive for recent-only chart");
 window.rejectArchive=true;choose("health-weight-range","lifetime");
 await until(()=>!$("health-weight-retry").hidden);
 check($("health-lifetime-grid").hidden,"Error exposed a partial history");
 window.rejectArchive=false;$("health-weight-retry").click();
 await until(()=>$("health-lifetime-grid").hidden===false);
 check(window.archiveReads===3,"Expected one failed call and two private pages");
 check($("health-weight-summary").textContent.includes("253 saved weigh-ins"),"History count lost old data");
 check($("health-lifetime-table").textContent.includes("2018"),"No lifetime monthly grid");
 choose("health-weight-group","year");
 check($("health-lifetime-table").querySelectorAll("tbody tr").length===2,"Annual groups incorrect");
 check($("health-lifetime-table").textContent.includes("252"),"Lost equal-value dates at page boundary");
 check($("health-weight-chart").querySelectorAll("circle").length>1,"No plotted lifetime trend");
 check(document.documentElement.scrollWidth<=innerWidth+1,"Dashboard overflows viewport");
 window.signOut();
 await until(()=>$("health-private").hidden);
 check($("health-weight-summary").textContent===""&&!$("health-lifetime-table").textContent.includes("2018"),"Prior account history leaked on sign-out");
 document.body.dataset.lifetimeResult="PASS";
}catch(error){document.body.dataset.lifetimeResult="FAIL";document.body.dataset.lifetimeError=error.message;}
</script>`;
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  if(path==="/test-stub.js"){res.setHeader("content-type","text/javascript");return res.end(stub);}
  const file=resolve(root,"."+path);
  if(!file.startsWith(root+sep)){res.writeHead(404);return res.end();}
  let content=await readFile(file);
  if(path==="/pages/health.html"){
   content=content.toString().replace(/<script type="module" src="\.\.\/script\/(?:site-shell|auth)\.js"><\/script>/g,"").replace("</body>",scenario+"</body>");
  }
  if(path==="/script/health-tracker.js"){
   content=content.toString().replace(/from "(?:\.\/(?:site-errors|reef-collection|firebase)\.js|https:\/\/www\.gstatic\.com\/firebasejs\/[^"]+)";/g,'from "/test-stub.js";');
  }
  res.setHeader("content-type",({".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml"})[extname(file)]??"application/octet-stream");
  res.end(content);
 }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>server.listen(0,"127.0.0.1",ok).once("error",fail));
try{
 for(const size of ["1200,850","412,915"]){
  const profile=await mkdtemp(join(tmpdir(),"ptg-health-preview-"));
  const output=await new Promise((ok,fail)=>{
   const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run",
    "--user-data-dir="+profile,"--window-size="+size,"--virtual-time-budget=14000","--dump-dom",
    "http://127.0.0.1:"+server.address().port+"/pages/health.html"],{windowsHide:true});
   let data="";
   const wait=setTimeout(()=>{child.kill();fail(Error("Chrome timed out"));},45000);
   child.stdout.setEncoding("utf8").on("data",s=>data+=s);
   child.once("error",e=>{clearTimeout(wait);fail(e);});
   child.once("close",status=>{clearTimeout(wait);status===0?ok(data):fail(Error("Chrome exited "+status));});
  });
  if(!/data-lifetime-result="PASS"/.test(output))throw Error(output.match(/data-lifetime-error="[^"]+"/)?.[0]??"Expected browser scenario to finish");
  console.log("HEALTH_LIFETIME_BROWSER_OK "+size+": recent views, lazy private paging, retry, annual grid and sign-out");
 }
}finally{server.close();}
