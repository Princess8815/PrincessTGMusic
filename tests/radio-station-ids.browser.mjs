import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(),profile=fs.mkdtempSync(path.join(os.tmpdir(),'radio-station-ids-qa-'));
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<html><body>Radio station audio fixture</body></html>');
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 const contentType=file.endsWith('.mp3')?'audio/mpeg':'text/javascript';
 res.writeHead(200,{'Content-Type':contentType}).end(fs.readFileSync(file));
});
server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const dev=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(dev);i++)await pause(100);
 const port=Number(fs.readFileSync(dev,'utf8').split(/\r?\n/)[0]);
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
 const c=async(method,params={})=>{const i=++id,m=await new Promise(r=>{pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});if(m.error)throw Error(JSON.stringify(m.error));return m.result};
 await c('Network.enable');await c('Network.setBlockedURLs',{urls:['https://*']});
 await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});await pause(200);
 const m=await c('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
  const {RADIO_STATION_IDS:ids}=await import('/rpg/script/radio-ads.js');
  const {radioMusicSlot,RADIO_MUSIC_EPOCH:epoch}=await import('/rpg/script/radio-music-clock.js');
  const {stationPresentation,assignedStationPresentation,SANCTUARY_STATION_ADS}=await import('/rpg/script/radio-station-ads.js');
  const ctx=new AudioContext(),base={ids,ads:[]},car=assignedStationPresentation(SANCTUARY_STATION_ADS),results=[];
  for(const [id,clip] of Object.entries(ids)){
   const response=await fetch(clip.path);if(!response.ok)throw Error(id+' missing audio');
   const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
   if(Math.abs(buffer.duration-clip.durationSeconds)>.055)throw Error(id+' duration mismatch');
   if(buffer.getChannelData(0).every(v=>Math.abs(v)<.0001))throw Error(id+' silent audio');
   const station={id,tracks:[{path:'audio/a.mp3',title:'A',durationSeconds:30},{path:'audio/b.mp3',title:'B',durationSeconds:40}]};
   const p=id==='harbor-drive'||id==='summit-sessions'||id==='grandtour-afterhours'?car(id,base):stationPresentation(id,base);
   let t=epoch,seen=0;
   for(let n=0;n<40;n++){
    const s=radioMusicSlot(station,t,p);if(s.start!==t||s.end<=t)throw Error(id+' gap or overlap');
    if(s.track.stationId){if(s.track.path!==clip.path||s.end-s.start!==Math.round(clip.durationSeconds*1000))throw Error(id+' wrong station ID or clipped length');seen++;}
    t=s.end;
   }
   if(!seen)throw Error(id+' no ID slot');
   results.push({id,seconds:buffer.duration,slots:seen});
  }
  await ctx.close();return results;
 })()`});
 if(m.exceptionDetails)throw Error(JSON.stringify(m.exceptionDetails));
 const results=m.result.value;assert.equal(results.length,23);
 console.log('Muted Chrome decoded all 23 recordings; all station IDs occupy full, contiguous slots:',results.map(x=>x.id+' '+x.seconds.toFixed(2)+'s').join(', '));
}finally{ws?.close();chrome.kill();server.close();}
