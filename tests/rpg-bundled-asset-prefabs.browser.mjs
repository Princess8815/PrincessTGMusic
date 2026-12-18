import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {join,resolve,sep} from "node:path";
import {tmpdir} from "node:os";
const chromePath=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chromePath)throw Error("Chrome is required.");
const root=resolve("."),profile=await mkdtemp(join(tmpdir(),"ptg-prefab-test-"));
const page=`<!doctype html><body><canvas></canvas><script type="module">
import * as T from "/rpg/vendor/three/three.module.min.js";
import {addDevImportedAsset,addFurniturePrefab} from "/rpg/script/asset-prefab-3d.js";
try{
 const warnings=[];const warn=console.warn.bind(console);console.warn=(...args)=>{warnings.push(args.map(a=>a?.message??String(a)).join(" "));warn(...args);};
 const assert=(ok,message)=>{if(!ok)throw Error(message)};
 const view={T,renderer:new T.WebGLRenderer({canvas:document.querySelector("canvas")}),scene:new T.Scene(),doorRoot:new T.Group(),previewRoot:new T.Group(),perspective:new T.PerspectiveCamera(45,4/3,.1,20)};
 view.scene.add(view.doorRoot,view.previewRoot,new T.HemisphereLight(0xffffff,0x667766,2));
 assert(addFurniturePrefab(view,view.doorRoot,"pocket_radio",.7,0,0,0),"Radio not recognized");
 assert(addFurniturePrefab(view,view.doorRoot,"willowfin_axolotl_statue",-.7,0,0,1),"Statue not recognized");
 assert(addFurniturePrefab(view,view.previewRoot,"pocket_radio",0,0,-.8,0,undefined,true),"Ghost not recognized");
 const radio=view.doorRoot.children[0],statue=view.doorRoot.children[1],ghost=view.previewRoot.children[0];
 const imported=URL.createObjectURL(await fetch("/rpg/assets/models/Willowfin%20Pocket%20Radio.glb").then(r=>r.blob()));
 assert(addDevImportedAsset(view,view.doorRoot,{type:"prop",name:"Draft prop",url:imported,x:0,y:.2,z:1,scale:.5,rotation:2}),"Local draft was refused");
 const draft=view.doorRoot.children[2];
 const mesh=(group,name)=>{let found;group.traverse(part=>{if(!found&&part.name.toLowerCase().replace(/[^a-z0-9]/g,"").startsWith(name))found=part;});return found;};
 const ready=()=>[radio,statue,ghost,draft].every(group=>group.children.length===1);
 for(let i=0;i<200&&!ready();i++)await new Promise(r=>setTimeout(r,100));
 assert(ready(),"GLB models did not replace their fallbacks: "+[radio,statue,ghost,draft].map(x=>x.children.length).join(",")+" "+warnings.join("; "));
 const shell=mesh(radio,"seaglassgreenmainshell"),speaker=mesh(radio,"blackclothspeakergrille");
 assert(shell&&speaker,"Expected radio shell and speaker meshes");
 const s=new T.Box3().setFromObject(shell).getCenter(new T.Vector3()),c=new T.Box3().setFromObject(speaker).getCenter(new T.Vector3());
 assert(c.z>s.z,"Speaker must face +Z at zero rotation");
 for(const m of [radio,statue,draft]){
  const b=new T.Box3().setFromObject(m), size=b.getSize(new T.Vector3());
  assert(Math.abs(b.min.y-m.position.y)<.001,"Object is not grounded");
  assert(Math.max(size.x,size.z)<=.85,"Asset exceeds its tile");
  let painted=false;m.traverse(p=>{if(p.isMesh&&p.material?.map?.image)painted=true;});
  assert(painted,"Texture did not decode");
 }
 view.renderer.setSize(400,300);view.perspective.position.set(0,1.1,2.6);view.perspective.lookAt(0,.35,0);
 view.renderer.render(view.scene,view.perspective);assert(view.renderer.info.render.triangles>100,"No geometry was drawn");
 URL.revokeObjectURL(imported);view.renderer.dispose();document.body.dataset.result="PASS";
}catch(e){document.body.dataset.result="FAIL "+e.message;}
</script></body>`;
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,"http://localhost").pathname;
  if(pathname==="/"){res.setHeader("Content-Type","text/html");res.end(page);return;}
  const file=resolve(root,"."+decodeURIComponent(pathname));if(!file.startsWith(root+sep))throw Error("path");
  res.setHeader("Content-Type",pathname.endsWith(".js")?"text/javascript":"application/octet-stream");
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const url="http://127.0.0.1:"+server.address().port;
const chrome=spawn(chromePath,["--headless=new","--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,url],{windowsHide:true});
try{
 let port;
 for(let i=0;i<40&&!port;i++){try{port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).trim().split(/\r?\n/)[0];}catch{await new Promise(r=>setTimeout(r,150));}}
 if(!port)throw Error("Chrome didn't start");
 let tabs;
 for(let i=0;i<20;i++){tabs=await fetch("http://127.0.0.1:"+port+"/json/list").then(r=>r.json());if(tabs.some(t=>t.url.startsWith(url)))break;await new Promise(r=>setTimeout(r,150));}
 const ws=new WebSocket(tabs.find(t=>t.url.startsWith(url)).webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true});});
 let eventId=0;
 for(let i=0;i<150;i++){
  const id=++eventId;
  const result=await new Promise(r=>{const f=e=>{const v=JSON.parse(e.data);if(v.id===id){ws.removeEventListener("message",f);r(v.result?.result?.value);}};ws.addEventListener("message",f);ws.send(JSON.stringify({id,method:"Runtime.evaluate",params:{expression:"document.body?.dataset.result",returnByValue:true}}));});
  if(result){ws.close();if(result!=="PASS")throw Error(result);console.log("PASS: textured Pocket Radio, statue, rotated/grounded furniture, placement ghost and imported GLB through the game’s shared prefab renderer.");break;}
  if(i===149)throw Error("Browser verification timed out.");
  await new Promise(r=>setTimeout(r,200));
 }
}finally{
 if(chrome.exitCode===null){chrome.kill();await new Promise(r=>chrome.once("close",r));}
 server.close();
 if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-prefab-test-"))await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});
}
