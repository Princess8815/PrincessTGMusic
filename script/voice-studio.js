import {auth} from "./firebase.js";
import {watchStaffRole} from "./staff-auth.js";
const $=id=>document.getElementById(id);
const API="https://princesstg-voice-studio.transgirl1991.workers.dev";
let allowed=false,busy=false,objectURL;
watchStaffRole(value=>{allowed=value===true;$("studio").hidden=!allowed;$("status").textContent=allowed?"Staff preview ready.":"Coming Soon";if(!allowed){$("preview").pause();$("preview").removeAttribute("src");$("library").replaceChildren();$("voice").replaceChildren();$("model").replaceChildren();$("script").value="";$("episode").value="";$("credits").textContent="";$("submit").disabled=true;if(objectURL)URL.revokeObjectURL(objectURL);}});
async function api(path,body){
 if(!allowed||!auth.currentUser)throw Error("Staff access required");
 const r=await fetch(API+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+await auth.currentUser.getIdToken(),...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||"Request failed");
 if(!allowed)throw Error("Staff access changed");
 return r;
}
function run(fn){return async()=>{if(busy||!allowed)return;busy=true;$("status").textContent="Working…";try{await fn();$("status").textContent=allowed?"Ready.":"Coming Soon";}catch(e){$("status").textContent=allowed?e.message:"Coming Soon";}finally{busy=false;}}}
function options(el,items,key){el.replaceChildren();for(const item of items){const o=document.createElement("option");o.value=item[key];o.textContent=item.name||item[key];el.append(o);}}
async function audio(id,download=false){const blob=await (await api("/audio/"+encodeURIComponent(id))).blob();if(download){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=id+".mp3";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}else{if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(blob);$("preview").src=objectURL;}}
async function refresh(){const data=await (await api("/recordings")).json();$("library").replaceChildren();for(const row of data.results||[]){const a=document.createElement("article"),t=document.createElement("p");t.textContent=row.id+" · "+row.script;a.append(t);for(const [name,download] of [["Preview",false],["Download",true]]){const b=document.createElement("button");b.textContent=name;b.onclick=run(()=>audio(row.id,download));a.append(b);}$("library").append(a);}}
$("connect").onclick=run(async()=>{const [v,m,c]=await Promise.all(["/voices","/models","/credits"].map(async p=>(await api(p)).json()));options($("voice"),v.voices||[],"voice_id");options($("model"),m.filter(x=>x.can_do_text_to_speech),"model_id");$("credits").textContent="Credits used: "+c.character_count+" / "+c.character_limit;$("submit").disabled=!$("voice").value||!$("model").value;await refresh();});
$("script").oninput=()=>{$("count").textContent=$("script").value.length+" characters";};
$("generate").onsubmit=e=>{e.preventDefault();run(async()=>{const id=$("id").value.trim()||crypto.randomUUID();await api("/generate",{id,voiceId:$("voice").value,modelId:$("model").value,script:$("script").value});$("id").value=id;await audio(id);await refresh();})()};
$("refresh").onclick=run(refresh);
$("export").onclick=()=>{if(!allowed)return;const u=URL.createObjectURL(new Blob([$("episode").value],{type:"text/plain"})),a=document.createElement("a");a.href=u;a.download="starlight-episode.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
