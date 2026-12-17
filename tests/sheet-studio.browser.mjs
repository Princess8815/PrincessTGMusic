import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {deflateRawSync,crc32} from "node:zlib";
import {extname,join,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
const chrome=process.env.SHEET_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Set SHEET_TEST_CHROME to a local Chrome executable.");
const root=fileURLToPath(new URL("..",import.meta.url)).replace(/[\\/]+$/,"");
const scenario=String.raw`<script type="module">
import {importXlsx,exportXlsx} from "/script/sheet-studio-xlsx.mjs";
import {evaluator} from "/script/sheet-studio-core.mjs";
const $=id=>document.getElementById("ss-"+id),q=id=>document.getElementById(id);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const pick=a=>{$("address").value=a;$("address").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))};
const write=(a,v)=>{pick(a);$("inline").value=v;$("apply").click()};
const edit=(a,mode,value,id="",classes="")=>{
 pick(a);$("edit").click();$("mode").value=mode;$("mode").dispatchEvent(new Event("change"));
 $("source").value=value;$("id").value=id;$("classes").value=classes;
 $("cell-form").requestSubmit();check(!$("cell-dialog").open,$("cell-error").textContent);
};
try{
 if(location.search.includes("reload")){
  check(q("myData")?.closest("td")?.id==="B4"&&q("B5")?.textContent==="6"&&q("F2")?.querySelector("img")&&q("C11")?.querySelector("button")?.textContent==="Roll die","Autosave did not restore workbook on reload");
  document.body.dataset.sheetResult="RELOAD";
 }else{
 check(q("A1"),"Grid not rendered");
 const key=(node,key,extra={})=>node.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true,...extra}));
 const type=v=>{$("inline").focus();$("inline").value=v;$("inline").setSelectionRange(v.length,v.length);$("inline").dispatchEvent(new Event("input",{bubbles:true}))};
 pick("H1");type("12");key($("inline"),"ArrowDown");
 check(q("H1").textContent==="12"&&document.activeElement===q("H2"),"Down did not save and move");
 key(q("H2"),"7");key($("inline"),"ArrowRight");
 check(q("H2").textContent==="7"&&document.activeElement===q("I2"),"Right did not save typed value");
 type("=");q("H1").click();check($("inline").value==="=H1"&&$("address").value==="I2","First pick changed the formula owner");
 type($("inline").value+"+");q("H2").click();check($("inline").value==="=H1+H2","Operator did not retain both picked references");
 key($("inline"),"Enter");check(q("I2").textContent==="19"&&document.activeElement===q("I3"),"Enter did not save and move");
 type("=SUM(");q("H1").click();q("H2").dispatchEvent(new MouseEvent("click",{bubbles:true,shiftKey:true}));
 check($("inline").value==="=SUM(H1:H2","Shift-click did not extend the picked range");
 type($("inline").value+")*50%");key($("inline"),"Tab");
 check(q("I3").textContent==="9.5"&&document.activeElement===q("J3"),"Tab did not save percentage math and move");
 type("discarded");key($("inline"),"Escape");check(q("J3").textContent===""&&document.activeElement===q("J3"),"Escape did not cancel");
 pick("H2");type("8");q("J3").click();
 check(q("I2").textContent==="20"&&q("I3").textContent==="10"&&document.activeElement===q("J3"),"Mouse selection lost edit or failed to recalculate");
 pick("I2");key(q("I2"),"F2");check(document.activeElement===$("inline")&&$("inline").value==="=H1+H2","F2 did not edit the formula");key($("inline"),"Escape");
 check([...document.querySelectorAll(".ptg-nav-link")].some(a=>a.textContent.includes("Sheet Studio")),"Missing Productivity navigation");
 write("A1","4");write("A2","6");write("B1","=SUM(A1:A2)");check(q("B1").textContent==="10","SUM did not compute");
 edit("B4","code",'{name:"Willowfin", values:[2,4,6]}',"myData","summary blue");
 check(q("B4").classList.contains("sheet-sheet-1")&&q("B4").classList.contains("row-4")&&q("B4").classList.contains("col-b")&&q("B4").classList.contains("summary")&&q("myData").closest("td").id==="B4","Sheet/row/column/custom hooks did not render");
 write("B5",'=CELLID("myData").values[2]');check(q("B5").textContent==="6"&&q("myData"),"Custom ID lost on rerender");
 edit("A7","code","[[1,2],[3,4]]");$("edit").click();$("expand").click();check(q("B9").textContent==="4","Expand array failed");
 $("add").click();check($("grid").dataset.sheetName==="Sheet 2","Add sheet didn't open it");
 const first=()=>[...$("tabs").querySelectorAll("button")].find(b=>b.textContent==="Sheet 1").click();
 first();edit("C1","action",'openSheet("Sheet 2")');q("C1").querySelector("button").click();check($("grid").dataset.sheetName==="Sheet 2","Open sheet action failed");
 first();edit("C2","action",'hideSheet("Sheet 2")');q("C2").querySelector("button").click();
 check(!$("tabs").textContent.includes("Sheet 2"),"Hide sheet action failed");
 $("manage").click();const show=[...$("sheet-list").querySelectorAll("button")].find(x=>x.textContent==="Show");check(show,"Hidden sheet not listed");show.click();$("manage-dialog").close();
  check($("tabs").textContent.includes("Sheet 2"),"Show sheet failed");
 edit("C3","action",'setCell("Sheet 2","D4",{total:42})');
 q("C3").querySelector("button").click();
 write("C4",'=CELL("Sheet 2","D4").total');
 check(q("C4").textContent==="42","Scripted write to another sheet failed");
 $("manage").click();const second=$("sheet-list").children[1];
 second.querySelector("input").value="Project notes";
 second.querySelector("button").click();$("manage-dialog").close();
 check(q("C4").textContent==="42","Renaming a sheet broke its literal reference");
 q("C1").querySelector("button").click();
 check($("grid").classList.contains("sheet-project-notes"),"Renamed sheet class or action not updated");first();
 pick("B4");$("size").click();$("width").value=164;$("height").value=56;$("size-form").requestSubmit();
 check(q("B4").getBoundingClientRect().height>=56&&q("B4").getBoundingClientRect().width===164,"Resize failed");
 pick("D2");$("paste").click();$("paste-text").value="one\ttwo\nthree\tfour";$("paste-form").requestSubmit();
 check(q("E3").textContent==="four","Paste did not fill cells");$("undo").click();check(!q("E3").textContent,"Undo failed");$("redo").click();
 check(q("E3").textContent==="four","Redo failed");
 pick("F2");$("edit").click();$("mode").value="image";$("mode").dispatchEvent(new Event("change"));
 const transfer=new DataTransfer();transfer.items.add(new File([Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV2kAAAAASUVORK5CYII="),c=>c.charCodeAt(0))],"pixel.png",{type:"image/png"}));
 $("image").files=transfer.files;$("image").dispatchEvent(new Event("change"));let attempts=0;
 while($("view-image").hidden&&attempts++<50)await new Promise(r=>setTimeout(r,20));
 $("fit").value="cover";$("cell-form").requestSubmit();check(q("F2").querySelector("img")?.style.objectFit==="cover","Image didn't fit its cell");
 $("full").click();check($("app").classList.contains("ss-full"),"Full screen did not enter");$("full").click();
 check(document.documentElement.scrollWidth<=innerWidth+1,"Page overflows viewport");
 const b=JSON.parse(localStorage.getItem("ptg.sheet-studio.v1"));check(b.sheets[0].cells.B4.domId==="myData"&&b.sheets[0].cells.F2.mode==="image","Browser storage missing edits");
 const excel=await exportXlsx(b);const imported=await importXlsx(new File([excel],"Preview.xlsx"));
 check(imported.book.sheets.length===2&&imported.book.sheets[0].cells.B1.raw==="10"&&imported.book.sheets[0].cells.B5.raw==="6","Excel round-trip lost sheets or computed values");
 const fromFixture=await importXlsx(new File([await (await fetch("/tests/fixtures/sheet-studio-excel.xlsx")).blob()],"External.xlsx"));
 check(fromFixture.book.sheets[0].cells.A1.raw==="001"&&fromFixture.book.sheets[0].cells.A1.mode==="text"&&fromFixture.book.sheets[0].cells.A2.raw==="=SUM($B$1:B2)"&&evaluator(fromFixture.book).cell(fromFixture.book.sheets[0],"A2")===5,"Compressed Excel import lost text or common formula");
 const rules=(a,hide,lock)=>{pick(a);$("rules").click();$("hide-if").value=hide;$("lock-if").value=lock;$("rules-form").requestSubmit();check(!$("rules-dialog").open,$("rules-error").textContent)};
 write("A11","0");write("B11","treasure");
 rules("B11","A11 === 0","A11 < 2");
 check(!q("B11").textContent&&!$("inline").value&&$("edit").disabled&&q("B11").getAttribute("aria-readonly")==="true","Hidden content leaked or could be edited");
 write("A11","1");pick("B11");check(q("B11").textContent==="treasure"&&$("inline").disabled,"Reveal failed or edit lock was lost");
 $("clear").click();check(q("B11").textContent==="treasure","Clear bypassed a locked cell");
 $("paste").click();$("paste-text").value="overwrite";$("paste-form").requestSubmit();
 check($("paste-dialog").open&&$("paste-error").textContent.includes("read-only"),"Paste bypassed a locked cell");$("paste-dialog").close();
 write("A11","2");write("B11","opened");check(q("B11").textContent==="opened","Unlock did not restore editing");
 edit("C11","action",'setCell("Sheet 1","D11",ROLL(6))');$("edit").click();$("button-label").value="Roll die";$("cell-form").requestSubmit();
 check(q("C11").querySelector("button").textContent==="Roll die","Custom button label missing");
 rules("C11","A11 === 0","A11 === 1");
 write("A11","0");check(!q("C11").querySelector("button"),"Hidden button was still mounted");
 write("A11","1");check(q("C11").querySelector("button").disabled,"Conditional lock did not disable a game button");
 write("A11","2");q("C11").querySelector("button").click();check(/^[1-6]$/.test(q("D11").textContent),"Enabled dice button didn't roll");
 const native=JSON.parse(localStorage.getItem("ptg.sheet-studio.v1"));
 check(native.sheets[0].cells.C11.buttonLabel==="Roll die"&&native.sheets[0].cells.C11.hideIf,"Native workbook did not save rules and label");
 edit("E11","action",'generateSheet("Board",makeGrid(3,3,{text:"Tile "+COORD,id:"tile-"+COORD,classes:["play-tile"],background:"#45325e"}))');
 $("edit").click();$("button-label").value="Generate Board";$("cell-form").requestSubmit();
 q("E11").querySelector("button").click();
 check($("grid").classList.contains("sheet-board")&&q("B2").textContent==="Tile B2"&&q("B2").classList.contains("play-tile")&&q("tile-B2")?.closest("td").id==="B2","Generated board content, class or ID missing");
 $("undo").click();check(!$("tabs").textContent.includes("Board"),"Undo did not remove generated board");
 $("redo").click();check(q("tile-C3"),"Redo didn't restore generated board");
 first();
 document.body.dataset.sheetResult="PASS";
 }
}catch(e){document.body.dataset.sheetResult="FAIL";document.body.dataset.sheetError=e.message;}
</script>`;
// Independent deflated Excel-shaped fixture, including shared strings and a common formula.
const fixture=(()=>{
 const rel=(name,to)=>'<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/'+name+'" Target="'+to+'"/>';
 const main="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
 const files={
  "_rels/.rels":"<Relationships>"+rel("officeDocument","xl/workbook.xml")+"</Relationships>",
  "xl/workbook.xml":'<workbook xmlns="'+main+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="From Excel" sheetId="1" r:id="r1"/></sheets></workbook>',
  "xl/_rels/workbook.xml.rels":"<Relationships>"+rel("worksheet","worksheets/sheet1.xml")+rel("sharedStrings","sharedStrings.xml").replace('Id="r1"','Id="r2"')+"</Relationships>",
  "xl/sharedStrings.xml":'<sst xmlns="'+main+'"><si><t>001</t></si></sst>',
  "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+main+'"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>2</v></c></row><row r="2"><c r="A2"><f>SUM($B$1:B2)</f><v>5</v></c><c r="B2"><v>3</v></c></row></sheetData></worksheet>'
 };
 const records=[],central=[];let at=0;
 for(const [name,xml] of Object.entries(files)){
   const key=Buffer.from(name),plain=Buffer.from(xml),packed=deflateRawSync(plain),crc=crc32(plain),h=Buffer.alloc(30),c=Buffer.alloc(46);
   h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(plain.length,22);h.writeUInt16LE(key.length,26);
   c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(plain.length,24);c.writeUInt16LE(key.length,28);c.writeUInt32LE(at,42);
   records.push(h,key,packed);central.push(c,key);at+=h.length+key.length+packed.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length/2,8);end.writeUInt16LE(central.length/2,10);end.writeUInt32LE(central.reduce((a,b)=>a+b.length,0),12);end.writeUInt32LE(at,16);
 return Buffer.concat([...records,...central,end]);
})();
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname),file=resolve(root,"."+path);
  if(path==="/tests/fixtures/sheet-studio-excel.xlsx")return res.end(fixture);
  if(!file.startsWith(root+sep)){res.writeHead(404);return res.end();}
  let content=await readFile(file);
  if(path==="/pages/sheet-studio.html")content=content.toString().replace("</body>",scenario+"</body>");
  res.setHeader("content-type",({".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml"})[extname(file)]??"application/octet-stream");
  res.end(content);
 }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>server.listen(0,"127.0.0.1",ok).once("error",fail));
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=22000){
 const end=Date.now()+ms;
 while(Date.now()<end){const value=await fn();if(value)return value;await pause(40)}
 throw Error("Browser scenario timed out.");
}
async function debugSocket(url){
 const ws=new WebSocket(url),waiters=new Map();let id=0;
 await new Promise((ok,fail)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",fail,{once:true})});
 ws.addEventListener("message",event=>{const msg=JSON.parse(event.data);const waiting=waiters.get(msg.id);if(!waiting)return;waiters.delete(msg.id);clearTimeout(waiting.timer);if(msg.error)waiting.fail(Error(msg.error.message));else waiting.ok(msg.result)});
 return {ws,send(method,params={}){return new Promise((ok,fail)=>{const current=++id;const timer=setTimeout(()=>{waiters.delete(current);fail(Error("CDP timed out for "+method))},5000);waiters.set(current,{ok,fail,timer});ws.send(JSON.stringify({id:current,method,params}))})}};
}
try{
 for(const [width,height] of [[1200,850],[412,915]]){
  const profile=await mkdtemp(join(tmpdir(),"ptg-sheet-studio-"));
  let socket;
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true});
  let port,failed,errors="";
  child.once("error",e=>{failed=e});
  child.stderr.setEncoding("utf8").on("data",s=>{errors=(errors+s).slice(-4000);port=errors.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//)?.[1]??port});
  try{
   await until(()=>{if(failed)throw failed;return port},10000);
   const endpoint=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
   socket=await debugSocket(endpoint.find(p=>p.type==="page").webSocketDebuggerUrl);
   const send=socket.send;
   await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<600});
   await send("Network.enable");
   await send("Network.setBlockedURLs",{urls:["https://*","http://*.google.com/*"]});
   const page="http://127.0.0.1:"+server.address().port+"/pages/sheet-studio.html";
   await send("Page.navigate",{url:page});
   const read=()=>send("Runtime.evaluate",{expression:"({result:document.body?.dataset.sheetResult,error:document.body?.dataset.sheetError,width:innerWidth})",returnByValue:true}).then(x=>x.result.value);
   let observed=await until(async()=>{const x=await read();return x?.result?x:null});
   if(observed.result!=="PASS")throw Error(observed.error||"Browser scenario failed.");
   if(observed.width!==width)throw Error("Expected CSS viewport "+width+"; got "+observed.width);
   await send("Page.navigate",{url:page+"?reload=1"});
   observed=await until(async()=>{const x=await read();return x?.result==="RELOAD"||x?.result==="FAIL"?x:null});
   if(observed.result!=="RELOAD")throw Error(observed.error||"Browser autosave reload failed.");
   console.log("PASS "+width+"x"+height+": navigation, grid hooks, formulas, actions, resizing, clipboard, images, Excel, autosave reload");
  }finally{
   socket?.ws.close();if(child.exitCode===null){child.kill();await Promise.race([pause(2000),new Promise(ok=>child.once("close",ok))])}
   if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-sheet-studio-"))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100}).catch(()=>{})
  }
 }
}finally{server.close()}
