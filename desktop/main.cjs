const {app,BrowserWindow,session,shell,dialog}=require("electron");
const {createServer}=require("node:http");
const fs=require("node:fs"),path=require("node:path");
const port=47683, host="127.0.0.1:"+port, origin="http://"+host;
const root=path.join(__dirname,"dist"),entry=origin+"/rpg/console.html";
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".webmanifest":"application/manifest+json",".woff2":"font/woff2",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".avif":"image/avif",".jpeg":"image/jpeg",".jpg":"image/jpeg",".ogg":"audio/ogg",".mp3":"audio/mpeg",".wav":"audio/wav",".mp4":"video/mp4",".webm":"video/webm",".wasm":"application/wasm"};
function localAsset(request){
 const u=new URL(request,origin), decoded=decodeURIComponent(u.pathname);
 if(u.origin!==origin||!/^\/(?:rpg\/|script\/|scripts\/|styles\/|assets\/|images\/|data\/|ptg-app-icon)/.test(decoded))return null;
 if(decoded.includes("\\")||decoded.split("/").some(piece=>piece===".."||piece==="."||piece.startsWith(".")))return null;
 const file=path.resolve(root,"."+decoded);
 return file.startsWith(root+path.sep)?file:null;
}
const server=createServer((req,res)=>{
 const fail=(status)=>{res.writeHead(status);res.end();};
 if(req.headers.host!==host||!["GET","HEAD"].includes(req.method)||req.headers["sec-fetch-site"]==="cross-site")return fail(403);
 let file, stat;
 try {file=localAsset(req.url);if(!file)return fail(404);stat=fs.statSync(file);if(!stat.isFile())return fail(404);} catch{return fail(404);}
 const headers={"Content-Type":mime[path.extname(file).toLowerCase()]||"application/octet-stream","X-Content-Type-Options":"nosniff","Cache-Control":"no-cache","Accept-Ranges":"bytes","Referrer-Policy":"no-referrer"};
 let start=0,end=stat.size-1,status=200;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(!m||(!m[1]&&!m[2]))return fail(416);
  if(m[1]){start=Number(m[1]);end=m[2]?Math.min(end,Number(m[2])):end;}
  else start=Math.max(0,stat.size-Number(m[2]));
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end)return fail(416);
  headers["Content-Range"]="bytes "+start+"-"+end+"/"+stat.size;status=206;
 }
 headers["Content-Length"]=Math.max(0,end-start+1);res.writeHead(status,headers);
 if(req.method==="HEAD"||stat.size===0)return res.end();
 fs.createReadStream(file,{start,end}).on("error",()=>res.destroy()).pipe(res);
});
function external(raw){
 try { const u=new URL(raw);if(u.origin==="https://princesstg-creations.com"&&["/","/index.html","/pages/upgrade-membership","/pages/upgrade-membership.html","/pages/membership-store","/pages/membership-store.html"].includes(u.pathname))void shell.openExternal(u.href); } catch {}
}
function sameOrigin(url){try{return new URL(url).origin===origin;}catch{return false;}}
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(async()=>{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
 // Grant pointer lock only to the local game, never any page opened externally.
 const allowed=(permission,url)=>permission==="pointerLock"&&sameOrigin(url);
 session.defaultSession.setPermissionCheckHandler((_wc,permission,requestingOrigin)=>allowed(permission,requestingOrigin));
 session.defaultSession.setPermissionRequestHandler((wc,permission,callback,details)=>callback(allowed(permission,details.requestingUrl||wc.getURL())));
 const win=new BrowserWindow({show:false,width:1360,height:840,backgroundColor:"#101e20",title:"Axolotl RPG",autoHideMenuBar:true,webPreferences:{contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true,webviewTag:false,preload:path.join(__dirname,"preload.cjs")}});
 win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:"deny"};});
 win.webContents.on("will-navigate",(event,url)=>{if(!sameOrigin(url)){event.preventDefault();external(url);}});
 win.webContents.on("will-redirect",(event,url)=>{if(!sameOrigin(url))event.preventDefault();});
 win.webContents.on("will-attach-webview",event=>event.preventDefault());
 win.once("ready-to-show",()=>win.show());
 app.on("second-instance",()=>{if(win.isMinimized())win.restore();win.focus();});
 await win.loadURL(entry);
}).catch(error=>{dialog.showErrorBox("Axolotl RPG could not start",error.code==="EADDRINUSE"?"Port 47683 is already in use. Close the other app and restart Axolotl RPG.":String(error.message));app.quit();});
app.on("window-all-closed",()=>app.quit());
app.on("before-quit",()=>server.close());
