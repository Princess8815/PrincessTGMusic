import {isLocalCommunity,localCommunityAPI,localCommunityAuth,onLocalCommunityAuth} from "./community-local-auth.mjs";
const auth=isLocalCommunity?localCommunityAuth:(await import("./firebase.js")).auth;
const {onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithEmailAndPassword}=isLocalCommunity
 ?{onAuthStateChanged:onLocalCommunityAuth}:await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js");
import {pcm,wav} from "./episode-studio.mjs";
import {withPrincessTGMusicCredit} from "./member-music-credit.mjs";
import {listDeviceMusic,getDeviceMusic,isDeviceMusicId} from "./device-local-music.mjs";
const $=id=>document.getElementById(id);
$("real-rehearsal").hidden=!isLocalCommunity;
const API=isLocalCommunity?localCommunityAPI:"https://princesstg-member-voice-preview.transgirl1991.workers.dev";
const FIXTURE_TOKEN="demo-elevenlabs-test-account";
let user=null, config=null, catalog=null, connected=null, quote=null, sequence=0, job=0,busy=false, audioBlob=null,audioURL=null,mixURL=null,tracks=[];
const status=(txt)=>{$("status").textContent=txt;};
const setOptions=(node,rows,empty="")=>{
 node.replaceChildren();
 if(empty)node.add(new Option(empty,""));
 for(const x of rows)node.add(new Option(x.name,x.id));
};
async function request(path,body,expected=user){
 if(!expected||expected!==auth.currentUser)throw Error("Sign in to the preview first.");
 const token=await expected.getIdToken();
 if(expected!==user)throw Error("Your sign-in changed. Try again.");
 const r=await fetch(API+path,{cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{method:"POST",body:JSON.stringify(body)}:{})});
 if(!r.ok){const info=await r.json().catch(()=>null);throw Error(info?.error||"The preview could not complete this request.");}
 if(expected!==user)throw Error("Your sign-in changed. Try again.");
 return r;
}
function clearQuote(){
 quote=null;$("generate").disabled=true;$("quoteInfo").textContent="";
}
function clearMix(){
 if(mixURL)URL.revokeObjectURL(mixURL);
 mixURL=null;$("export").hidden=true;$("export").removeAttribute("href");
}
function clearAudio(){
 if(audioURL)URL.revokeObjectURL(audioURL);
 audioURL=null;audioBlob=null;$("audio").pause();$("audio").hidden=true;$("audio").removeAttribute("src");
 $("recording").hidden=true;$("recording").removeAttribute("href");$("mix").disabled=true;clearMix();
}
function mode(){
 const personal=$("billing").value==="fixture";
 setOptions($("voice"),personal?(connected?.voices??[]).map(v=>({id:v.voice_id,name:v.name})):catalog?.voices??[]);
 $("quote").textContent=personal&&!connected?"Connect test account":personal?"Continue without test credits":"Get test quote";
 $("presetBox").hidden=personal;
 $("billingNote").textContent=personal?"Simulated member account only. No API key, provider calls, or charges.":config?.mode==="owner_smoke"?"Owner test: this calls ElevenLabs and uses your ElevenLabs balance. Your site wallet remains a test wallet.":"This generates a short test tone. No real Creative Credits or ElevenLabs usage.";
 clearQuote();
}
function run(fn){return async e=>{
 e?.preventDefault();if(busy)return;
 const active=++job;
 busy=true;const button=e?.currentTarget;
 if(button instanceof HTMLButtonElement)button.disabled=true;
 try{await fn();}catch(error){if(active===job)status(error.message||"Try again.");}
 finally{if(active===job){busy=false;if(button instanceof HTMLButtonElement&&button!==$("generate"))button.disabled=false;}}
};}
async function readPresets(expected=user){
 const data=await (await request("/member/presets",undefined,expected)).json();if(expected!==user)return;
 const list=$("presets");list.replaceChildren();
 for(const p of data.voices){
  const li=document.createElement("li");li.append(p.name+(p.active?"":" (inactive)"));
  if(p.active){const use=document.createElement("button");use.textContent="Use";use.onclick=()=>{$("voice").value=p.voice_id;clearQuote();};li.append(use);}
  const remove=document.createElement("button");remove.textContent="Remove";remove.onclick=run(async()=>{await request("/member/presets",{id:p.id,remove:true});await readPresets();});li.append(remove);
  list.append(li);
 }
}
async function refreshMusic(expected=user){
 const rows=(await listDeviceMusic(expected.uid).catch(()=>[])).map(x=>({id:x.id,name:"On this device: "+x.title}));
 if(expected!==user)return;
 tracks=config.music?await request("/member-music",undefined,expected).then(r=>r.json()).then(data=>data.tracks).catch(()=>[]):[];
 if(expected!==user)return;
 setOptions($("music"),[...rows,...tracks.map(x=>({id:"princess:"+x.id,name:"PrincessTG: "+x.title}))],"No background music");
 $("musicNote").textContent=config.music?"Local tracks stay on this device. Only approved PrincessTG tracks appear here.":"Local tracks stay on this device. The PrincessTG catalog requires Aqualily+ and is not enabled on this preview unless a verified copy is available.";
}
async function refresh(expected,serial){
 const data=await (await request("/member/status",undefined,expected)).json();
 if(serial!==sequence||expected!==user)return;
 config=data;
 if(!data.voiceLimit){status("Bubbles membership does not include Voice Studio. Preview a Flowey, Aqualily, or Marina tier.");return;}
 catalog=await (await request("/member/catalog",undefined,expected)).json();
 if(serial!==sequence||expected!==user)return;
 $("wallet").textContent=catalog.balance.toLocaleString()+" test credits";
 $("line").maxLength=catalog.maxCharacters;
 $("studio").hidden=false;$("billing").value="studio";$("billing").options[1].disabled=!data.byok.available;
 $("presetLabel").textContent="Saved voices · up to "+data.voiceLimit;
 mode();
 status("Preview ready · "+data.tier.charAt(0).toUpperCase()+data.tier.slice(1));
 await Promise.all([readPresets(expected),refreshMusic(expected)]);
}
onAuthStateChanged(auth,newUser=>{
 const serial=++sequence;job++;busy=false;user=newUser;config=null;catalog=null;connected=null;tracks=[];clearQuote();clearAudio();
 $("studio").hidden=true;$("signin").hidden=!!newUser;
 if(!newUser){status("Sign in to check preview access.");return;}
 status("Checking your preview access…");
 refresh(newUser,serial).catch(e=>{if(serial===sequence)status(e.message==="Failed to fetch"?"The private preview service is not reachable from this page.":e.message);});
});
$("signinForm").onsubmit=run(async()=>{
 const password=$("password").value;$("password").value="";
 try{await signInWithEmailAndPassword(auth,$("email").value,password);}catch{status("Could not sign in. Check your email and password.");}
});
$("google").onclick=run(async()=>{
 try{await signInWithPopup(auth,new GoogleAuthProvider());}catch(err){status(err.code==="auth/unauthorized-domain"?"Google sign-in is not authorized on this preview domain. Use your site email sign-in if available.":"Google sign-in did not complete.");}
});
$("billing").onchange=mode;
$("line").oninput=clearQuote;$("voice").onchange=clearQuote;$("music").onchange=clearMix;$("gain").oninput=clearMix;
$("quote").onclick=run(async()=>{
 const active=user;
 if($("billing").value==="fixture"&&!connected){
  connected=await (await request("/member/byok/voices",{fixtureToken:FIXTURE_TOKEN})).json();if(user!==active)return;
  mode();$("quoteInfo").textContent="Test account connected.";return;
 }
 const draft={billing:$("billing").value,voiceId:$("voice").value,script:$("line").value.trim()};
 if(!draft.voiceId||!draft.script)throw Error("Select a voice and enter a script.");
 const q=draft.billing==="fixture"?{credits:0}:await (await request("/member/quote",{voiceId:draft.voiceId,script:draft.script})).json();
 if(active!==user||draft.billing!==$("billing").value||draft.voiceId!==$("voice").value||draft.script!==$("line").value.trim())return;
 quote={...draft,credits:q.credits,requestId:crypto.randomUUID()};
 $("quoteInfo").textContent=draft.billing==="fixture"?"0 test credits.":q.credits+" test credit"+(q.credits===1?"":"s")+" for this recording.";
 $("generate").disabled=false;
});
$("generate").onclick=run(async()=>{
 const q=quote,expected=user;if(!q)return;clearQuote();
 const r=q.billing==="fixture"?await request("/member/byok/generate",{fixtureToken:FIXTURE_TOKEN,voiceId:q.voiceId,modelId:connected.models[0].model_id,script:q.script}):await request("/member/generate",{voiceId:q.voiceId,script:q.script,confirmedCredits:q.credits,requestId:q.requestId});
 const blob=await r.blob();if(user!==expected)return;
 clearAudio();audioBlob=blob;audioURL=URL.createObjectURL(blob);$("audio").src=audioURL;$("audio").hidden=false;
 $("recording").href=audioURL;$("recording").download="starlight-recording."+(blob.type==="audio/mpeg"?"mp3":"wav");$("recording").hidden=false;$("mix").disabled=false;
 status(q.billing==="fixture"?"Test recording ready. No credits charged.":"Recording ready. "+q.credits+" test credit"+(q.credits===1?"":"s")+" used.");
 const c=await (await request("/member/catalog",undefined,expected)).json();
 if(user===expected)$("wallet").textContent=c.balance.toLocaleString()+" test credits";
});
$("save").onclick=run(async()=>{
 await request("/member/presets",{id:crypto.randomUUID(),name:$("presetName").value,voiceId:$("voice").value});
 $("presetName").value="";await readPresets();status("Voice preset saved.");
});
$("mix").onclick=run(async()=>{
 const expected=user,raw=audioBlob;if(!raw)return;
 const pick=$("music").value,volume=Number($("gain").value)/100;
 let song=null, attribution=[];
 if(isDeviceMusicId(pick)){
  song=(await getDeviceMusic(expected.uid,pick))?.blob;if(!song)throw Error("This track is no longer on this device.");
 }else if(pick.startsWith("princess:")){
  const t=tracks.find(x=>x.id===pick.slice(9));if(!t)throw Error("This track is not available.");
  song=await (await request("/member-music/"+encodeURIComponent(t.id),undefined,expected)).blob();attribution=[t];
 }
 if(expected!==user)return;
 const ctx=new OfflineAudioContext(2,44100,44100);
 const narration=await ctx.decodeAudioData(await raw.arrayBuffer());
 const music=song?await ctx.decodeAudioData(await song.arrayBuffer()):null;
 const frames=Math.ceil(Math.max(narration.duration,music?.duration??0)*44100);
 if(!Number.isSafeInteger(frames)||frames>44100*600)throw Error("Preview mixes are limited to 10 minutes.");
 const render=new OfflineAudioContext(2,frames,44100);
 const add=(buffer,gain)=>{const src=render.createBufferSource(),level=render.createGain();src.buffer=buffer;level.gain.value=gain;src.connect(level).connect(render.destination);src.start();};
 add(narration,music?0.9:1);if(music)add(music,volume);
 const rendered=await render.startRendering();
 const blob=await withPrincessTGMusicCredit(wav([pcm(rendered)],44100,0),attribution);
 if(expected!==user||pick!==$("music").value||volume!==Number($("gain").value)/100)return;
 clearMix();mixURL=URL.createObjectURL(blob);$("export").href=mixURL;$("export").hidden=false;status("Your WAV mix is ready to download.");
});
