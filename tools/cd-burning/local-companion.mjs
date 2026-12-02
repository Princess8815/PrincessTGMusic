// Local-only, dependency-free Windows companion. Node 18+.
// Run from the owner-cd-burning checkout; never expose this port to the network.
import http from 'node:http';
import {randomBytes,timingSafeEqual,createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rename,rm,mkdir,readdir,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const port=47821,host='127.0.0.1';
const origins=new Set(['http://127.0.0.1:5502','http://localhost:5502','https://princesstg-creations.com']);
const home=join(process.env.LOCALAPPDATA||tmpdir(),'PrincessTG-CD-Burning');
await mkdir(home,{recursive:true});
const pairPath=join(home,'pairing.txt');
let secret;
try{secret=(await readFile(pairPath,'utf8')).trim();if(!/^[a-f0-9]{32}$/.test(secret))throw Error('Invalid pairing file');}
catch(e){if(e.code!=='ENOENT')throw e;secret=randomBytes(16).toString('hex');await writeFile(pairPath,secret,{flag:'wx'});}
const cache=join(home,'audio-cache');
await mkdir(cache,{recursive:true});
const masters=join(home,'prepared-albums');await mkdir(masters,{recursive:true});
const masterKey=j=>createHash('sha256').update(JSON.stringify(j)).digest('hex');
async function library(){const items=[];for(const id of await readdir(masters)){if(!/^[a-f0-9]{64}$/.test(id))continue;try{const dir=join(masters,id),j=JSON.parse(await readFile(join(dir,'job.json'),'utf8'));await stat(join(dir,'album.toc'));let size=0;for(const f of await readdir(dir))size+=(await stat(join(dir,f))).size;items.push({id,album:j.album,tracks:j.tracks.length,size});}catch{}}return items;}
async function pruneCache(){
 const entries=[];
 for(const name of await readdir(cache)){if(!/^[A-F0-9]{64}\.wav$/.test(name))continue;const file=join(cache,name);const s=await stat(file);if(s.mtimeMs<Date.now()-86400000)await rm(file,{force:true});else entries.push({file,time:s.mtimeMs,size:s.size});}
 let size=entries.reduce((sum,x)=>sum+x.size,0);
 for(const item of entries.sort((a,b)=>a.time-b.time)){if(size<=2*1024**3)break;await rm(item.file,{force:true});size-=item.size;}
}
const project='music-and-poetry';
const apiKey='AIzaSyCwvrTr8JBvk1YC9uTNeXjGLZmH9G1zKig';
const script=join(dirname(fileURLToPath(import.meta.url)),'Burn-Album.ps1');
let active=null, starting=false;
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function paired(value){return typeof value==='string'&&/^[a-f0-9]{32}$/.test(value)&&timingSafeEqual(Buffer.from(value,'utf8'),Buffer.from(secret,'utf8'));}
async function owner(req){
 if(!paired(req.headers['x-ptg-pair']))fail('Invalid local pairing code.',403);
 const h=req.headers.authorization||'';
 if(!/^Bearer [A-Za-z0-9._-]{100,8192}$/.test(h))fail('Owner sign-in required.',401);
 const token=h.slice(7);
 const signal=AbortSignal.timeout(15000);
 const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal});
 if(!response.ok)fail('Firebase session rejected. Sign in again.',401);
 const account=(await response.json()).users?.[0];
 if(!account?.localId||account.disabled)fail('Active owner required.',403);
 const profile=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/users/'+encodeURIComponent(account.localId),{headers:{Authorization:h},signal});
 if(!profile.ok)fail('Unable to verify live owner role.',403);
 const fields=(await profile.json()).fields||{};
 if(fields.role?.stringValue!=='owner'||(fields.status&&fields.status.stringValue!=='active'))fail('Active owner required.',403);
 return account.localId;
}
async function body(req){
 if(!String(req.headers['content-type']||'').startsWith('application/json'))fail('JSON required.',415);
 let length=0,parts=[];
 for await(const chunk of req){length+=chunk.length;if(length>262144)fail('Request too large.',413);parts.push(chunk);}
 try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{fail('Invalid JSON.');}
}
function safeText(x){return typeof x==='string'&&x.trim()&&x.length<=200&&!/[\x00-\x1f\x7f"\\]/.test(x);}
function validate(x){
 if(!x||!/^([A-Za-z]):$/.test(x.drive||'')||x.format!=='AUDIO')fail('Select a valid drive and AUDIO format.');
 if(typeof x.simulate!=='boolean'||typeof x.dryRun!=='boolean'||!Number.isInteger(x.copies)||x.copies<1||x.copies>25)fail('Invalid recording options.');
 const j=x.job;
 if(!j||j.version!==1||j.performer!=='PrincessTG'||j.songwriter!=='Kirstin Lathrop'||!safeText(j.album)||!Array.isArray(j.tracks)||j.tracks.length<1||j.tracks.length>99)fail('Invalid album job.');
 const tracks=j.tracks.map(t=>{
  if(!safeText(t?.title)||typeof t.url!=='string'||t.url.length>4096)fail('Invalid track.');
  let u;try{u=new URL(t.url);}catch{fail('Invalid audio URL.');}
  if(u.origin!=='https://firebasestorage.googleapis.com'||u.username||u.password||!u.pathname.startsWith('/v0/b/music-and-poetry.firebasestorage.app/o/audio%2F')||!u.pathname.toLowerCase().endsWith('.mp3')||u.searchParams.get('alt')!=='media')fail('Unexpected audio source.');
  return {title:t.title,url:u.href};
 });
 return {drive:x.drive.toUpperCase(),simulate:x.simulate,dryRun:x.dryRun,copies:x.copies,job:{version:1,album:j.album,performer:j.performer,songwriter:j.songwriter,tracks}};
}
function addLog(job,chunk){
 const clean=String(chunk).replace(/https?:\/\/[^\s"'<>]+/gi,'[URL redacted]').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'');
 job.log=(job.log+clean).slice(-40000);
}
async function start(uid,x){
 if(starting||active?.running)fail('A recording job is already running.',409);
 starting=true;
 let dir;
 try{
  const v=validate(x);await pruneCache();dir=await mkdtemp(join(tmpdir(),'ptg-web-burn-'));
  const jobPath=join(dir,'job.json');await writeFile(jobPath,JSON.stringify(v.job),{encoding:'utf8',flag:'wx'});
  const job={id:randomBytes(16).toString('hex'),uid,dir,running:true,log:'',exit:null,album:v.job.album,answered:null,answering:false};
  const child=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-Job',jobPath,'-BridgeDir',dir,'-DriveLetter',v.drive,'-Format','AUDIO','-Copies',String(v.copies),'-CacheDir',cache,'-MasterDir',join(masters,masterKey(v.job)),...(v.simulate?[]:['-SkipSimulation']),...(v.dryRun?['-DryRun']:[])],{windowsHide:true,stdio:['ignore','pipe','pipe'],shell:false});
  active=job;
  child.stdout.on('data',c=>addLog(job,c));child.stderr.on('data',c=>addLog(job,c));
  child.on('error',e=>addLog(job,'\nCould not launch burning engine: '+e.message+'\n'));
  child.on('close',(code,signal)=>{job.running=false;job.exit=code??-1;job.signal=signal;void pruneCache().catch(()=>{});void rm(dir,{recursive:true,force:true}).catch(()=>{});});
  return {id:job.id};
 }catch(e){if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});throw e;}finally{starting=false;}
}
async function prompt(job){
 if(!job?.running)return null;
 try{const p=JSON.parse(await readFile(join(job.dir,'prompt.json'),'utf8'));return p.id===job.answered?null:p;}catch{return null;}
}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json');
 const send=(status,obj)=>{res.writeHead(status);res.end(JSON.stringify(obj));};
 if(req.headers.host!==host+':'+port||!origins.has(origin))return send(403,{error:'Only the official website and local preview are allowed.'});
 res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Vary','Origin');
 res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-PTG-Pair');
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
 if(req.headers['access-control-request-private-network']==='true')res.setHeader('Access-Control-Allow-Private-Network','true');
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
 try{
  const uid=await owner(req);
  if(req.method==='GET'&&req.url==='/library')return send(200,{items:await library()});
  if(req.method==='POST'&&req.url==='/library/delete'){const x=await body(req);if(starting||active?.running)fail('Wait for the current job to finish.',409);if(!/^[a-f0-9]{64}$/.test(x.id||''))fail('Invalid master ID.');starting=true;try{await rm(join(masters,x.id),{recursive:true,force:true});return send(200,{items:await library()});}finally{starting=false;}}
  if(req.method==='GET'&&req.url==='/status'){
   if(active&&active.uid!==uid)fail('Another owner controls this job.',403);
   return send(200,{connected:true,job:active?{id:active.id,album:active.album,running:active.running,exit:active.exit,log:active.log,prompt:await prompt(active)}:null});
  }
  if(req.method==='POST'&&req.url==='/start')return send(202,await start(uid,await body(req)));
  if(req.method==='POST'&&req.url==='/answer'){
   const x=await body(req),job=active;
   if(!job?.running||job.uid!==uid||x.jobId!==job.id||job.answering)fail('No matching confirmation.',409);
   job.answering=true;
   try{
    const p=await prompt(job);
    if(!p||p.id!==x.promptId||!['reload','burn'].includes(p.phase)||!['READY','BURN','CANCEL'].includes(x.value)||(x.value!=='CANCEL'&&x.value!==p.expected))fail('Invalid or stale confirmation.',409);
    const file=join(job.dir,'answer.tmp');await writeFile(file,JSON.stringify({id:p.id,value:x.value}),{encoding:'utf8'});
    await rename(file,join(job.dir,'answer.json'));job.answered=p.id;
    return send(200,{accepted:true});
   }finally{job.answering=false;}
  }
  return send(404,{error:'Unknown endpoint.'});
 }catch(e){return send(e.status||500,{error:e.status?e.message:'Local companion error. Check that your Firebase session and network are available.'});}
});
server.on('error',e=>{console.error('Could not start local companion:',e.message);process.exitCode=1;});
server.listen(port,host,()=>{console.log('PrincessTG CD Burning companion ready at http://'+host+':'+port);console.log('Pairing code: '+secret);console.log('Open the owner CD Burning Studio on the official site or Live Server on port 5502. Pairing persists across restarts.');});
