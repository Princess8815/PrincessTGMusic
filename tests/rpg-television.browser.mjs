import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,sep} from 'node:path';
const chromePath=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chromePath)throw Error('Chrome required for the TV smoke test');
const html="<!doctype html><style>.game-dialog::backdrop{backdrop-filter:blur(5px)}</style><link rel=\"stylesheet\" href=\"/rpg/styles/television.css\"><body><script type=\"module\">\nimport {openTelevision,nearbyTV} from '/rpg/script/television.js';\nimport {GamepadControls,BUTTON} from '/rpg/script/gamepad-controls.js';\nconst assert=(value,message)=>{if(!value)throw Error(message);};\ntry{\n Date.now=()=>Date.parse(\"2026-12-18T06:00:27Z\");\n const g={world:{tileSize:48},scene:{furniture:[{x:8,y:3,rotation:0,tvKind:\"bargain_tv\"}]},player:{mapId:\"shop\",x:408,y:216,facing:\"up\"},renderer:{view:{height(){return 0;}},mode:\"third\",yaw:2,pitch:.2,setMode(mode){this.mode=mode;}},clearKeys(){}};\n assert(openTelevision(g,nearbyTV(g)),\"TV failed to open\");\n const d=document.querySelector(\"#rpg-tv-dialog\"),remote=d.querySelector(\".rpg-tv-remote\");\n assert(getComputedStyle(d,\"::backdrop\").backdropFilter===\"none\",\"TV bezel is blurred\");\n const frame=d.querySelector(\"iframe\");\n assert(frame&&new URL(frame.src).searchParams.get(\"autoplay\")===\"1\"&&new URL(frame.src).searchParams.get(\"start\")===\"27\",\"TV did not start live without a menu\");\n assert(!d.querySelector(\"a\")&&!d.textContent.includes(\"Play scheduled broadcast\"),\"old tune-in menu still present\");\n frame.setAttribute(\"data-original-src\",frame.src);\n const rect=d.querySelector(\".rpg-tv-stage\").getBoundingClientRect();\n assert(rect.width>=200&&rect.height>=200,\"player viewport below YouTube minimum\");\n const camera=g.renderer.view.televisionView(g.scene,{left:0,top:0,width:innerWidth,height:innerHeight});\n assert(camera&&Math.abs(camera.position[2]-camera.target[2]-.2)<.001&&Math.abs((-camera.left/(camera.right-camera.left))*innerWidth-(rect.left+rect.width/2))<.01,\"TV camera does not center the real glass on the iframe\");\n const pad=Object.assign(Object.create(GamepadControls.prototype),{game:g,keys:new Set(),clearFocus(){},help:{hidden:false}});\n function press(id){pad.update(100,.02,i=>i===id,[],0,0,0,0);}\n assert(g.renderer.mode===\"first\"&&g.renderer.yaw===0&&document.body.classList.contains(\"rpg-watching-tv\"),\"TV did not align camera and hide messages\");\n assert(remote.hidden,\"remote visible initially\");press(BUTTON.a);\n assert(!remote.hidden&&remote.querySelectorAll(\"li\").length===6,\"A didn't open timed guide\");\n press(BUTTON.up);const music=d.querySelector(\"iframe\");\n assert(music&&music!==frame&&music.title.includes(\"PrincessTG\")&&remote.querySelector(\"h3\").textContent.startsWith(\"CH 2\"),\"D-pad Up did not switch program and guide to Channel 2\");\n press(BUTTON.down);assert(d.querySelector(\"iframe\")?.src===frame.getAttribute(\"data-original-src\"),\"D-pad Down did not return to Channel 1\");\n press(BUTTON.b);\n assert(!document.getElementById(\"rpg-tv-dialog\")&&g.renderer.mode===\"third\"&&g.renderer.yaw===2&&!g.renderer.view.televisionView&&!document.body.classList.contains(\"rpg-watching-tv\"),\"B didn't restore previous view\");\n document.body.dataset.result=\"PASS\";\n}catch(e){document.body.dataset.result=\"FAIL \"+e.message;}\n</script></body>",root=resolve('.');
const temp=resolve(tmpdir()),dir=await mkdtemp(join(temp,'ptg-tv-browser-'));
if(!resolve(dir).startsWith(temp+sep))throw Error('Unexpected test path');
const server=createServer(async (req,res)=>{try{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end(html);}
 const file=resolve(root,'.'+decodeURIComponent(pathname));if(!file.startsWith(root+sep))throw Error();
 res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.glb')?'model/gltf-binary':'text/javascript');res.end(await readFile(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const chrome=spawn(chromePath,['--headless','--no-first-run','--disable-gpu','--host-resolver-rules=MAP www.youtube-nocookie.com ~NOTFOUND','--window-size=720,680','--virtual-time-budget=2000','--dump-dom','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port],{windowsHide:true,stdio:['ignore','pipe','ignore']});
 let output='';chrome.stdout.on('data',chunk=>output+=chunk);
 await new Promise((r,j)=>{chrome.on('close',r);chrome.on('error',j);});
 const result=output.match(/<body[^>]*data-result="([^"]+)"/)?.[1];
 if(result!=='PASS')throw Error(result??'No browser result');
 console.log('PASS: TV mounts the live Channel 1 embed directly on the glass, A opens the guide, and B restores the world view.');
}finally{server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});}
