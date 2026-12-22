import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'civ-commercial-qa-'));
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<button data-civ-radio>Radio</button><div id="civ-radio-panel" hidden><select data-radio-station></select><audio data-radio-audio></audio><button data-radio-toggle>Play</button><input data-radio-volume type="range" value="40"><div data-radio-status></div><button data-radio-close>Close</button></div>');
 const file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
 const bytes=fs.readFileSync(file),type=file.endsWith('.mp3')?'audio/mpeg':'text/javascript';
 const range=req.headers.range?.match(/bytes=(\d+)-(\d*)/);
 if(range){const from=Number(range[1]),to=range[2]?Number(range[2]):bytes.length-1;return res.writeHead(206,{'Content-Type':type,'Content-Range':`bytes ${from}-${to}/${bytes.length}`,'Accept-Ranges':'bytes','Content-Length':to-from+1}).end(bytes.subarray(from,to+1));}
 res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'Accept-Ranges':'bytes'}).end(bytes);
});
server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--disable-popup-blocking','--no-first-run','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const dp=path.join(dir,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(dp);i++)await pause(100);
 const port=Number(fs.readFileSync(dp,'utf8').split(/\r?\n/)[0]);
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
 const c=async(method,params={})=>{const i=++id;const m=await new Promise(r=>{pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});if(m.error)throw Error(JSON.stringify(m.error));return m.result};
 const v=async(expression)=>{const m=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.exceptionDetails)throw Error(JSON.stringify(m.exceptionDetails));return m.result.value;};
 const ready=async(check)=>{for(let i=0;i<150;i++){if(await v(check))return;await pause(70);}throw Error(check+' '+JSON.stringify(await v('({src:a.src,time:a.currentTime,duration:a.duration,error:a.error?.message,wall})')))};
 await c('Network.enable');await c('Network.setBlockedURLs',{urls:['https://*']});
 await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});await pause(200);
 await v(`(async()=>{
   const {mountCityRadio}=await import('/script/axolotl-civilisation-radio.mjs');
   const {radioMusicSlot,RADIO_MUSIC_EPOCH}=await import('/rpg/script/radio-music-clock.js');
   const {stationPresentation}=await import('/rpg/script/radio-station-ads.js');
   window.a=document.querySelector('[data-radio-audio]');window.sel=document.querySelector('select');
   window.toggle=document.querySelector('[data-radio-toggle]');window.wall=RADIO_MUSIC_EPOCH;
   const music={path:'fixture-song',title:'Song',durationSeconds:10};
   const ad={path:'/rpg/assets/radio/ad-axkea.mp3',title:'Axkea',durationSeconds:1,ad:true};
   const station={id:'custom-ptg-pop-7hj3ud',name:'Pop',tracks:[music]};
   const other={id:'custom-ptg-metal-wcgyg5',name:'Metal',tracks:[music]};
   const base={ads:[ad]},presentation=stationPresentation(station.id,base);
   window.findSlot=(predicate,target=station)=>{let t=RADIO_MUSIC_EPOCH;for(let i=0;i<30;i++){const s=radioMusicSlot(target,t,stationPresentation(target.id,base));if(predicate(s))return s;t=s.end;}throw Error('Not found')};
   window.short=findSlot(s=>s.track.title==='Axkea');window.assigned=findSlot(s=>s.track.title==='PTG Pop commercial');window.metal=findSlot(s=>s.track.title==='PTG Metal commercial',other);
   window.radio=mountCityRadio(document.body,{catalog:async()=>[station,other],clock:()=>wall,trackURL:()=>'/rpg/assets/radio/ad-willowfin-weather.mp3',presentation:async()=>[[base,base,base],[base,base,base]],sync:async()=>{}});
   await radio.open();sel.value=station.id;sel.dispatchEvent(new Event('change'));wall=short.start-400;toggle.click();})();
 `);
 await ready('a.src.endsWith("ad-willowfin-weather.mp3")');
 await v('wall=short.start+120');
 await ready('a.src.endsWith("ad-axkea.mp3")&&a.currentTime>0.1');
 assert.ok(await v('a.currentTime<1'),'scheduled transition starts ad at the beginning');
 await v('wall=short.end+100');
 await pause(800);
 assert.ok(await v('a.src.endsWith("ad-axkea.mp3")&&a.currentTime>0.8&&a.duration>5'),'advert survives its scheduled end');
 await ready('!a.src.endsWith("ad-axkea.mp3")');
 await v('toggle.click();wall=assigned.start+55000;toggle.click()');
 await ready('a.src.endsWith("ad-ptg-pop-01.mp3")&&a.currentTime>54');
 assert.ok(await v('a.currentTime<57'),'live tune-in retains offset');
 await v('sel.value="custom-ptg-metal-wcgyg5";sel.dispatchEvent(new Event("change"))');
 await ready('!a.src.endsWith("ad-ptg-pop-01.mp3")');
 await v('toggle.click()');assert.ok(await v('a.paused'));
 // Open a competing same-site song tab, using the same ownership binding as the real players.
 await v("window.other=open('/?music=1','musicFixture');true");
 await ready('other.document.readyState==="complete"');
 await v(`other.eval(\`(async()=>{const {bindSiteMusic}=await import('/script/site-music-tabs.mjs');window.song=document.createElement('audio');song.src='/rpg/assets/radio/ad-willowfin-weather.mp3';document.body.append(song);window.music=bindSiteMusic(song,{title:()=> 'Fixture song'});window.startSong=()=>{music.claim();return song.play()};})();\`)`);
 await ready('!!other.song&&!!other.music');
 assert.ok(await v('other.song.paused'),'opening a competing tab must not autoplay');
 await v('other.startSong()');await ready('!other.song.paused&&other.song.currentTime>0');
 await v('wall=assigned.start;sel.value="custom-ptg-pop-7hj3ud";sel.dispatchEvent(new Event("change"));toggle.click()');
 await ready('!a.paused&&other.song.paused&&a.currentTime>0');
 // Model an already queued media play event delivered after a new tab claimed ownership, before the storage event.
 assert.ok(await v('other.music.claim();a.dispatchEvent(new Event("play"));other.music.owns()'),'a stale radio play event must not reclaim the other tab');
 await v('other.startSong()');await ready('a.paused&&!other.song.paused&&toggle.textContent==="Play"');
 await pause(700);assert.ok(await v('a.paused&&!other.song.paused'),'stale radio interval/promise cannot reclaim music ownership');
 await v('other.close()');
 // Repeated actual PTG Metal commercial endings; no independent media element or orphan playback.
 for(let i=0;i<4;i++){
  await v('wall=metal.end-2300;sel.value="custom-ptg-metal-wcgyg5";sel.dispatchEvent(new Event("change"));toggle.click()');
  await ready('a.src.endsWith("ad-ptg-metal-01.mp3")&&a.currentTime>67');
  assert.ok(await v('Math.abs(a.duration-70.19)<.05'));
  await v('wall=metal.end+80');
  await pause(500);
  assert.ok(await v('a.src.endsWith("ad-ptg-metal-01.mp3")&&document.querySelectorAll("audio").length===1'));
  await ready('a.src.endsWith("ad-willowfin-weather.mp3")&&!a.paused');
  assert.ok(await v('document.querySelectorAll("audio").length===1&&document.querySelector("[data-radio-status]").textContent.includes("Song")'));
  await v('toggle.click()');
 }
 // Rapid selection during the same tick invalidates old async metadata/play jobs.
 await v('wall=metal.start;toggle.click();sel.value="custom-ptg-pop-7hj3ud";sel.dispatchEvent(new Event("change"));sel.value="custom-ptg-metal-wcgyg5";sel.dispatchEvent(new Event("change"))');
 await ready('a.src.endsWith("ad-ptg-metal-01.mp3")&&!a.paused&&a.currentTime>.1');
 assert.ok(await v('document.querySelectorAll("audio").length===1'));
 await v('toggle.click()');
 console.log('Actual MP3 playback: ad scheduled for 1s but file 5.68s finishes naturally; live tune-in offset and assigned PTG Pop commercial, station switch and pause passed.');
}finally{ws?.close();chrome.kill();server.close();}
