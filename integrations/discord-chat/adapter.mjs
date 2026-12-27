import {readFileSync,writeFileSync,renameSync,mkdirSync} from "node:fs";
import {dirname} from "node:path";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
const RULES="2026-12-universal-v1",GUILD="1563932523799773295",CHANNEL="1586633438549516299";
const BASE="https://discord.com/api/v10";
const WORKER="https://princesstg-rpg-chat.transgirl1991.workers.dev/chat/bridge";
const id=x=>typeof x==="string"&&/^[0-9]{17,20}$/.test(x);
const hash=x=>createHash("sha256").update(x).digest("hex");
export function safe(body){
 return typeof body==="string"&&body.trim()===body&&body.length>0&&[...body].length<=250&&!/^[!/]/.test(body)&&!/\b[0-9a-f]{32}\b|(?:^|\s)\/(?:ptglink|ptgchat|msg|tell|w|whisper|r|reply)\b/i.test(body)&&!/[\p{Cc}\p{Cf}]/u.test(body)&&!/<[@#]|@everyone|@here/i.test(body);
}
export function uuid(s){
 const h=hash("ptg-discord:"+s);
 return h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-a"+h.slice(17,20)+"-"+h.slice(20,32);
}
export function createAdapter({discord,worker,preferences={},save=()=>{},relayRpg=false}){
 let discordAfter=null,workerAfter=null;
 const enabled=author=>preferences[author]===RULES;
 async function initialize(){
 const channel=await discord("GET","/channels/"+CHANNEL);
 if(channel.id!==CHANNEL||channel.guild_id!==GUILD||channel.type!==0)throw Error("Discord channel verification failed.");
 const last=await discord("GET","/channels/"+CHANNEL+"/messages?limit=1");
 discordAfter=last.length?last[0].id:"0";
 const feed=await worker("GET","/feed");if(!/^\d{1,15}$/.test(feed.cursor))throw Error("Worker cursor unavailable.");
 workerAfter=feed.cursor;
 }
 async function inbound(){
 if(discordAfter===null)throw Error("Initialize before polling.");
 const messages=await discord("GET","/channels/"+CHANNEL+"/messages?limit=100&after="+discordAfter);
 for(const m of messages.sort((a,b)=>BigInt(a.id)<BigInt(b.id)?-1:1)){
 if(!id(m.id)||BigInt(m.id)<=BigInt(discordAfter))continue;
 if(m.channel_id===CHANNEL&&m.author&&!m.author.bot&&!m.webhook_id&&id(m.author.id)&&[0,19].includes(m.type)){
 const body=String(m.content||"").trim(),who=m.author.id;
 if(body==="!ptgchat on"||body==="!ptgchat off"){
   const old=preferences[who]; if(body.endsWith("on"))preferences[who]=RULES;else delete preferences[who];
   try{save(preferences);}catch(e){if(old)preferences[who]=old;else delete preferences[who];throw e;}
   await discord("POST","/channels/"+CHANNEL+"/messages",{content:body.endsWith("on")?"Public chat sharing enabled for your Discord account. New messages you post in this channel may also appear on the website and Minecraft after moderation. !ptgchat off disables future sharing.":"Public chat sharing disabled for your Discord account.",allowed_mentions:{parse:[]},nonce:hash("rule"+m.id).slice(0,24),enforce_nonce:true});
 }else if(enabled(who)&&safe(body)&&!m.attachments?.length&&!m.embeds?.length) {
   const name=m.author.username;
   if(typeof name==="string"&&name.length<=32)await worker("POST","/publish",{id:uuid(m.id),actorId:who,name,body,acceptedRules:true});
 }
 }
 discordAfter=m.id;
 }
 }
 async function outbound(){
 if(workerAfter===null)throw Error("Initialize before polling.");
 const feed=await worker("GET","/feed?after="+workerAfter);
 if(!/^\d{1,15}$/.test(feed.cursor)||!Array.isArray(feed.messages))throw Error("Invalid relay feed.");
 for(const m of feed.messages){
 if(!["website","minecraft",...(relayRpg?["rpg"]:[])].includes(m.source)||typeof m.id!=="string"||!safe(m.body)||typeof m.name!=="string"||m.name.length>64||/[\p{Cc}\p{Cf}]/u.test(m.name))continue;
 const label=m.source==="website"?"Website":m.source==="minecraft"?"Minecraft":"RPG";
 // Discord markdown and mentions never trigger. Literal source label on every message.
 const literal=s=>s.replace(/[\\*_~\x60>|]/g,c=>"\\"+c);
 await discord("POST","/channels/"+CHANNEL+"/messages",{content:"["+label+"] "+literal(m.name)+": "+literal(m.body),allowed_mentions:{parse:[],users:[],roles:[],replied_user:false},nonce:hash(m.id).slice(0,24),enforce_nonce:true});
 }
 workerAfter=feed.cursor;
 }
 return {initialize,inbound,outbound};
}
function request(base,key,prefix){
 return async (method,path,data)=>{
 const response=await fetch(base+path,{method,redirect:"error",headers:{Authorization:prefix+" "+key,...(data?{"Content-Type":"application/json"}:{})},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(15000)});
 // API refusals from the Worker are expected moderation/conflict decisions; never publish locally as accepted.
 if(base===WORKER&&method==="POST"&&[400,403,409,413,415,429].includes(response.status))return {held:true};
 if(!response.ok){let delay=Number(response.headers.get("Retry-After"));throw Object.assign(Error("Bridge service temporarily unavailable ("+response.status+")."),{delay:Math.max(5000,Number.isFinite(delay)?Math.min(120000,delay*1000):5000)});}
 return response.json();
 };
}
async function main(){
 const bot=process.env.PTG_DISCORD_BOT_TOKEN,secret=process.env.PTG_DISCORD_CHAT_SECRET;
 if(process.env.PTG_DISCORD_CHAT_ENABLED!=="yes"||typeof bot!=="string"||!/^[A-Za-z0-9_.-]{40,200}$/.test(bot)||!(/^[a-f0-9]{64}$/i.test(secret||"")))throw Error("Discord bridge is disabled pending authorised configuration.");
 const file=process.env.PTG_DISCORD_CHAT_STATE||"./config/ptg-discord-chat-consent.json";
 let prefs={};
 try{const data=JSON.parse(readFileSync(file,"utf8"));prefs=Object.fromEntries(Object.entries(data).filter(([k,v])=>id(k)&&v===RULES));}catch{}
 const save=data=>{mkdirSync(dirname(file),{recursive:true});writeFileSync(file+".tmp",JSON.stringify(data),{mode:0o600});renameSync(file+".tmp",file);};
 const adapter=createAdapter({discord:request(BASE,bot,"Bot"),worker:request(WORKER,secret,"Bearer"),preferences:prefs,save,relayRpg:process.env.PTG_DISCORD_CHAT_RPG==="yes"});
 await adapter.initialize();console.log("PrincessTG universal relay connected to dedicated channel; no historical messages relayed.");
 while(true){
 let delay=3000;
 try{await adapter.inbound();await adapter.outbound();}catch(e){delay=Math.max(delay,e.delay||10000);console.warn("Bridge polling will retry; no credentials or chat text logged.");}
 await new Promise(resolve=>setTimeout(resolve,delay));
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error("Discord relay not started; check authorised configuration and channel permissions.");process.exitCode=1;});

