// Offline production renderer. Chromium draws the local authored frames; FFmpeg encodes them.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import {spawn} from "node:child_process";
import os from "node:os";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const [audio,out,chrome="C:/Program Files/Google/Chrome/Application/chrome.exe",ffmpeg="C:/ffmpeg/bin/ffmpeg.exe"]=process.argv.slice(2);
if(!audio||!out)throw Error("Usage: node scripts/render-willowfin-opening.mjs approved.mp3 output.mp4 [chrome] [ffmpeg]");
const args=["-hide_banner","-loglevel","error","-y","-f","image2pipe","-framerate","16","-vcodec","mjpeg","-i","pipe:0","-i",audio,"-map","0:v:0","-map","1:a:0","-vf","scale=out_color_matrix=bt709,format=yuv420p","-c:v","libx264","-preset","veryfast","-crf","21","-pix_fmt","yuv420p","-color_primaries","bt709","-colorspace","bt709","-color_trc","bt709","-g","40","-c:a","aac","-b:a","160k","-movflags","+faststart",out];
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"willowfin-film-"));
const ff=spawn(ffmpeg,args,{stdio:["pipe","ignore","inherit"],windowsHide:true});
let browser,ended=false,failed=false,batches=0;
const stop=(error)=>{if(failed||ended)return;failed=true;console.error(error);ff.kill();browser?.kill();server.close();process.exitCode=1;};
ff.stdin.on("error",e=>{if(!ended)stop(e);});
ff.on("error",stop);
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1");
 if(req.method==="POST"&&url.pathname.startsWith("/__render/")){
  if(url.pathname.endsWith("/done")){ended=true;ff.stdin.end();res.end("ok");return;}
  if(url.pathname.endsWith("/error")){req.on("data",d=>console.error(d.toString()));req.on("end",()=>{res.end("error");stop("Render page reported an error");});return;}
  if(url.pathname.endsWith("/frames")){
   req.on("error",stop);
   req.on("data",d=>{if(!ff.stdin.write(d)){req.pause();ff.stdin.once("drain",()=>req.resume());}});
   req.on("end",()=>{if(++batches===1||batches%24===0)console.log("Rendered about "+(batches*12/16).toFixed(0)+" seconds");res.end("ok");});return;
  }
 }
 const rel=path.resolve(root,"."+url.pathname);
 if(!rel.startsWith(path.resolve(root)+path.sep)||!/\.(html|mjs|js)$/.test(rel)){res.writeHead(404);res.end();return;}
 const f=fs.createReadStream(rel);f.once("error",()=>{res.writeHead(404);res.end();});
 f.once("open",()=>{res.writeHead(200,{"Content-Type":rel.endsWith(".html")?"text/html":"text/javascript","Cache-Control":"no-store"});f.pipe(res);});
});
server.listen(0,"127.0.0.1",()=>{
 const url="http://127.0.0.1:"+server.address().port+"/scripts/willowfin-opening-film.html?export";
 console.log("Renderer ready at "+url);browser=spawn(chrome,["--headless","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking","--disable-features=Translate,MediaRouter","--disable-background-timer-throttling","--disable-renderer-backgrounding","--no-first-run","--user-data-dir="+profile,url],{windowsHide:true,stdio:"ignore"});
 browser.on("error",stop);browser.on("exit",code=>{if(!ended)stop("Renderer closed early ("+code+")");});
});
ff.on("exit",code=>{browser?.kill();server.close();if(code||!ended){process.exitCode=1;return;}console.log("Encoded "+out);});
setTimeout(()=>stop("Renderer timeout"),600000).unref();
