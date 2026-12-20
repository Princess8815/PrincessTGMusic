import assert from "node:assert/strict";
import {readFileSync,mkdtempSync,existsSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {tmpdir} from "node:os";
import {join,resolve,sep} from "node:path";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Chrome is required.");
const html=readFileSync("pages/axolotl-civilisation-city.html","utf8");
const dialog=html.match(/<dialog id="marketplace-panel"[\s\S]*?<\/dialog>/)?.[0];assert(dialog);
const test=()=>{
 const d=document.querySelector("dialog"),q=s=>d.querySelector(s);
 const rows=()=>[...d.querySelectorAll("[data-market-listing]")];
 const check=(condition,what)=>{if(!condition)throw Error(what);};
 const qty=q("[data-market-amount]"),page=q("[data-market-page]"),send=q("[data-market-place]");
 const offers=[];for(const side of ["buy","sell"])for(let i=0;i<13;i++)offers.push({id:side+i,side,resource:i===0?"wood":"food",merchant:"Riverwatch",unitGold:2,stock:20});
 const snapshot={level:2,slots:2,offers,shipments:[],now:1,stock:{gold:100},cap:10,expressItems:1,blocked:false};
 const trades=[];
 const ui=mountMarketplace(d,{quote:({quantity})=>({ok:true,gold:quantity*2}),place:request=>(trades.push(request),true)});
 ui.render(snapshot);ui.open();
 check(rows().length===10&&page.textContent.includes("Page 1 of 2"),"buy first ten");
 check(rows()[0].dataset.marketListing==="buy0"&&send.disabled,"no trade until selected");
 q("[data-market-next]").click();check(rows().length===3&&page.textContent.includes("Page 2 of 2"),"buy remaining three");
 q('[data-market-side="sell"]').click();
 check(rows().length===10&&rows()[0].dataset.marketListing==="sell0","direction resets pagination");
 q('[data-market-resource="wood"]').click();
 check(rows().length===1&&q("[data-market-next]").disabled,"wood filter");
 rows()[0].click();qty.value="2";qty.dispatchEvent(new Event("input",{bubbles:true}));
 check(q("[data-market-preview]").textContent.includes("Sell 2 Wood for 4 Gold"),"sell quote");
 q("[data-market-order]").requestSubmit();check(trades[0]?.offerId==="sell0"&&trades[0]?.quantity===2,"specific offer sent");
 ui.render({...snapshot,offers:offers.filter(o=>o.id!=="sell0")});check(rows().length===0&&send.disabled,"expired offer clears");
 document.querySelector("output").textContent="PASS";
};
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 if(url.pathname.startsWith("/script/")){
  const root=resolve("script"),file=resolve("."+url.pathname);
  if(!file.startsWith(root+sep)||!existsSync(file))return res.writeHead(404).end();
  return res.writeHead(200,{"Content-Type":"text/javascript"}).end(readFileSync(file));
 }
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end('<!doctype html><meta charset="utf-8">'+dialog+'<output>pending</output><script type="module">import {mountMarketplace} from "/script/axolotl-civilisation-marketplace-ui.mjs";try{('+test.toString()+')()}catch(e){document.querySelector("output").textContent=e.message;}</script>');
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const prefix=join(tmpdir(),"civ-market-test-"),profile=mkdtempSync(prefix);
try{
 const args=["--headless=new","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=2500","http://127.0.0.1:"+server.address().port+"/"];
 const {stdout}=await promisify(execFile)(chrome,args,{windowsHide:true,timeout:20000,maxBuffer:1_000_000});
 assert.equal(stdout.match(/<output>([^<]+)<\/output>/)?.[1],"PASS");
 console.log("Chrome verified Buy/Sell, resource filters, 10/3 pages, and the chosen sale.");
}finally{server.close();try{if(resolve(profile).startsWith(resolve(prefix))&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
