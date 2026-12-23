import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,normalize,resolve,sep} from "node:path";
const chrome=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Chrome is required.");
const fixture=`<script type="module">
import {mountSongRadio} from "/script/admin-song-radio.js";
import {buildFixedRadioStations,applyRadioSongSettings} from "/rpg/script/radio-catalog.js";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 const file="audio/Fixture.mp3",title="Fixture",name="Willowfin After Dark";
 const fixed=buildFixedRadioStations({version:1,tracks:[{path:file,title,genres:["Rock"],durationSeconds:123}]});
 const stub={loadFixed:async()=>fixed,loadRows:async()=>[]};
 const add=document.querySelector("#add-song-form"), edit=document.querySelector("#edit-song-form")??document.querySelector("#edit-song-editor");
 const genreAdd=document.querySelector("#song-genre"),genreEdit=document.querySelector("#edit-song-genre");
 const a=mountSongRadio(add,genreAdd,stub),e=mountSongRadio(edit??genreEdit.closest("form"),genreEdit,stub);
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const [first,second]=document.querySelectorAll("fieldset legend");
 const root=legend=>legend.closest("fieldset");
 const select=legend=>root(legend).querySelector("select");
 const pick=(legend,value)=>{const control=select(legend);control.value=value;control.dispatchEvent(new Event("change"));};
 const audio={hasNewUpload:()=>false};
 check(!select(first).disabled,"Add Song station picker did not load");
 pick(first,"new");
 const input=root(first).querySelector("input");
 check(!input.disabled&&input.closest("label").hidden===false,"New station name is not editable");
 input.value=name;
 const hint=root(first).querySelector("input[placeholder*=Industrial]");check(hint&&!hint.disabled,"New station hover text missing");hint.value="Fixture rock";
 const fields=await a.prepare(a.intent("Rock"),{file},audio,title);
 check(fields.radio.genreHint==="Fixture rock","Hover text not saved with new station");
 check(fields.radio.name===name&&fields.radio.durationSeconds===123,"Creation did not use the song and audio length");
 const song={pageId:"fixture",title,file,genre:"Rock",releaseDate:"2026-12-16"};
 a.savedSong(song,fields.radio);e.reset(song);
 check(select(second).selectedOptions[0].text===name,"Edit Song did not restore the assigned station");
 check(select(second).selectedOptions[0].title==="Fixture rock","Genre tooltip not shown in Edit Song");
 let stations=applyRadioSongSettings(fixed,[{...song,...fields}],new Map(),"2026-12-17");
 check(stations.some(s=>s.label===name&&s.tracks[0].title===title),"New station did not get a playable track");
 pick(second,"pop");
 const moved=await e.prepare(e.intent("Rock"),{},audio,title);
 stations=applyRadioSongSettings(fixed,[{...song,...moved}],new Map(),"2026-12-17");
 check(stations.some(s=>s.id==="pop")&&!stations.some(s=>s.label===name),"Edit Song could not move track");
 pick(second,"off");
 check((await e.prepare(e.intent("Rock"),{},audio,title)).radio.mode==="off","Edit Song could not remove track from radio");
 document.body.dataset.radioResult="PASS";
}catch(error){document.body.dataset.radioResult="FAIL: "+error.message;}
</script>`;
const root=process.cwd();
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  const pathname=url.pathname==="/"?"/pages/admin.html":url.pathname;
  const path=normalize(join(root,pathname));
  if(!path.startsWith(root))throw Error("outside");
  let body=await readFile(path);
  if(pathname.endsWith(".html"))body=body.toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace("</body>",fixture+"</body>");
  res.setHeader("Content-Type",pathname.endsWith(".html")?"text/html":pathname.endsWith(".js")?"text/javascript":"text/plain");
  res.end(body);
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const profile=await mkdtemp(join(tmpdir(),"ptg-radio-test-"));
try{
 for(const size of ["1200,850","412,915"]){
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--window-size="+size,"--dump-dom","--timeout=12000","http://127.0.0.1:"+server.address().port+"/"],{windowsHide:true});
  let dom="";child.stdout.on("data",chunk=>dom+=chunk);
  await new Promise((r,j)=>{child.once("close",r);child.once("error",j)});
  const result=dom.match(/data-radio-result="([^"]+)"/)?.[1];
  if(result!=="PASS")throw Error(result??"Browser did not finish.");
  console.log("PASS "+size+": Add Song, create station, Edit Song move and removal using fixture audio.");
 }
}finally{
 server.close();
 if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-radio-test-"))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150});
}
