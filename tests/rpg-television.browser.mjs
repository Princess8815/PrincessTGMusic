import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,sep} from 'node:path';
const chromePath=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chromePath)throw Error('Chrome required for the TV smoke test');
const html="<!doctype html><body><script type=\"module\">\nimport {openTelevision,nearbyTV} from '/rpg/script/television.js';\nimport {GamepadControls,BUTTON} from '/rpg/script/gamepad-controls.js';\nconst assert=(value,message)=>{if(!value)throw Error(message);};\ntry{\n const g={world:{tileSize:48},scene:{furniture:[{x:8,y:3,rotation:0,tvKind:\"bargain_tv\"}]},player:{mapId:\"shop\",x:408,y:216,facing:\"up\"},renderer:{mode:\"third\",yaw:2,pitch:.2,setMode(mode){this.mode=mode;}},clearKeys(){}};\n assert(openTelevision(g,nearbyTV(g)),\"TV failed to open\");\n const d=document.querySelector(\"#rpg-tv-dialog\"),remote=d.querySelector(\".rpg-tv-remote\");\n const pad=Object.assign(Object.create(GamepadControls.prototype),{game:g,keys:new Set(),clearFocus(){},help:{hidden:false}});\n function press(id){pad.update(100,.02,i=>i===id,[],0,0,0,0);}\n assert(g.renderer.mode===\"first\"&&g.renderer.yaw===0&&document.body.classList.contains(\"rpg-watching-tv\"),\"TV did not align camera and hide messages\");\n assert(remote.hidden,\"remote visible initially\");press(BUTTON.a);\n assert(!remote.hidden&&remote.querySelectorAll(\"li\").length===6,\"A didn't open timed guide\");\n press(BUTTON.up);press(BUTTON.down);assert(d.querySelector(\"h2\").textContent.startsWith(\"CH 1\"),\"channel 1 should remain with one channel\");\n press(BUTTON.b);\n assert(!document.getElementById(\"rpg-tv-dialog\")&&g.renderer.mode===\"third\"&&g.renderer.yaw===2&&!document.body.classList.contains(\"rpg-watching-tv\"),\"B didn't restore previous view\");\n document.body.dataset.result=\"PASS\";\n}catch(e){document.body.dataset.result=\"FAIL \"+e.message;}\n</script></body>",root=resolve('.');
const temp=resolve(tmpdir()),dir=await mkdtemp(join(temp,'ptg-tv-browser-'));
if(!resolve(dir).startsWith(temp+sep))throw Error('Unexpected test path');
const server=createServer(async (req,res)=>{try{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end(html);}
 const file=resolve(root,'.'+decodeURIComponent(pathname));if(!file.startsWith(root+sep))throw Error();
 res.setHeader('Content-Type',file.endsWith('.glb')?'model/gltf-binary':'text/javascript');res.end(await readFile(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const chrome=spawn(chromePath,['--headless','--no-first-run','--disable-gpu','--window-size=720,680','--virtual-time-budget=2000','--dump-dom','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port],{windowsHide:true,stdio:['ignore','pipe','ignore']});
 let output='';chrome.stdout.on('data',chunk=>output+=chunk);
 await new Promise((r,j)=>{chrome.on('close',r);chrome.on('error',j);});
 const result=output.match(/<body[^>]*data-result="([^"]+)"/)?.[1];
 if(result!=='PASS')throw Error(result??'No browser result');
 console.log('PASS: TV aligns the camera, A opens the timed guide, channel inputs work, and B restores the previous view.');
}finally{server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});}
