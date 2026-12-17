// Serve only this extracted client bundle on loopback. Ctrl+C closes it.
import {createServer} from "node:http";
import {createReadStream} from "node:fs";
import {realpath,stat} from "node:fs/promises";
import {extname,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {spawn} from "node:child_process";
const root=await realpath(fileURLToPath(new URL("../../",import.meta.url)));
const port=Number(process.env.PTG_WEB_PORT||5503);
const entry="http://127.0.0.1:"+port+"/rpg/index.html";
const types={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".mp4":"video/mp4",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wav":"audio/wav",".woff2":"font/woff2",".zip":"application/zip",".exe":"application/octet-stream"};
const allowed=/^\/(?:rpg|script|styles|assets|data|images|audio|audioPlayer|pages)(?:\/|$)|^\/index\.html$/;
const server=createServer(async(req,res)=>{
 const fail=status=>{res.writeHead(status);res.end();};
 if(req.headers.host!=="127.0.0.1:"+port||!["GET","HEAD"].includes(req.method))return fail(403);
 try{
  let name=decodeURIComponent(new URL(req.url,entry).pathname);
  if(name==="/")name="/rpg/index.html";
  if(!allowed.test(name)||name.split("/").some(s=>s.startsWith(".")||s.includes("\\")||s.includes(":")))return fail(403);
  const file=await realpath(resolve(root,"."+name));
  if(!file.startsWith(root+sep))return fail(403);
  const info=await stat(file);if(!info.isFile())return fail(404);
  const headers={"Content-Type":types[extname(file).toLowerCase()]??"application/octet-stream","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff"};
  let start=0,end=info.size-1,code=200;
  if(req.headers.range){
   const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
   if(!match||!(match[1]||match[2])||!info.size){res.writeHead(416,{"Content-Range":"bytes */"+info.size});return res.end();}
   start=match[1]?Number(match[1]):Math.max(0,info.size-Number(match[2]));
   end=match[1]&&match[2]?Math.min(end,Number(match[2])):end;
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end){res.writeHead(416,{"Content-Range":"bytes */"+info.size});return res.end();}
   headers["Content-Range"]="bytes "+start+"-"+end+"/"+info.size;code=206;
  }
  headers["Content-Length"]=Math.max(0,end-start+1);
  res.writeHead(code,headers);
  if(req.method==="HEAD"||!info.size)return res.end();
  const body=createReadStream(file,{start,end});body.on("error",()=>res.destroy());res.on("close",()=>body.destroy());body.pipe(res);
 }catch{if(!res.headersSent)fail(404);else res.destroy();}
});
server.on("error",e=>{console.error("Could not open the local preview server:",e.message);process.exitCode=1;});
server.listen(port,"127.0.0.1",()=>{
 console.log("Open "+entry+" (Ctrl+C to close). Local Firebase defaults are unchanged.");
 if(process.platform==="win32"&&!process.argv.includes("--no-open")){const launch=spawn("rundll32.exe",["url.dll,FileProtocolHandler",entry],{windowsHide:true,stdio:"ignore"});launch.on("error",()=>{});}
});
