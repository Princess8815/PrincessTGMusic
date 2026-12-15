"use strict";
const el=id=>document.getElementById(id), file=el('file'), drop=el('drop');
const token=document.querySelector('meta[name="ptg-token"]').content;
let selected=null, busy=false;
function buttons(){el('detect').disabled=el('mark').disabled=!selected||busy;}
function choose(f){if(busy)return; selected=f||null; if(f)el('name').textContent=f.name;
el('result').textContent=''; buttons();}
file.addEventListener('change',()=>choose(file.files[0]));
drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('active');});
drop.addEventListener('dragleave',()=>drop.classList.remove('active'));
drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('active');choose(e.dataTransfer.files[0]);});
const parents=['http://127.0.0.1:5502','http://localhost:5502'];
function adminToken(){
 return new Promise((resolve,reject)=>{
  if(window.parent===window){reject(Error('Open Watermark Studio from your site administrator menu.'));return;}
  const id=crypto.randomUUID();
  const fail=()=>Error('Administrator access could not be verified. Reopen Watermark Studio from the site menu.');
  const timer=setTimeout(()=>{window.removeEventListener('message',answer);reject(fail());},8000);
  function answer(event){
   if(!parents.includes(event.origin)||event.source!==window.parent||
      event.data?.type!=='ptg-watermark:authorization'||event.data.id!==id)return;
   clearTimeout(timer);window.removeEventListener('message',answer);
   if(event.data.token)resolve(event.data.token);else reject(fail());
  }
  window.addEventListener('message',answer);
  for(const origin of parents)window.parent.postMessage({type:'ptg-watermark:authorize',id},origin);
 });
}
async function process(mode){
 if(!selected||busy)return;
 busy=true;buttons();let result=el('result');
 result.textContent=mode==='detect'?'Checking the audio…':'Creating and testing the MP3. This can take a few minutes…';
 try{
 const headers={'X-PTG-Token':token,'Authorization':'Bearer '+await adminToken()};
 const authCheck=await fetch('/authorize',{method:'POST',headers});
 if(!authCheck.ok)throw Error((await authCheck.json()).error);
 let body;
 try{body=await selected.arrayBuffer();}catch{throw Error('Chrome can’t read this copy. Save the MP3 to Downloads, then use Choose File.');}
 if(!body.byteLength||body.byteLength>64*1024*1024)throw Error('Choose an audio file no larger than 64 MB.');
 const response=await fetch('/'+mode,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream'},body});
 if(!response.ok)throw Error((await response.json()).error);
 if(mode==='detect'){
  const verdict=await response.json();
  result.textContent=verdict.detected?'PrincessTG watermark detected.':'No PrincessTG watermark detected.';
  if(verdict.detected&&verdict.message){
   result.append(document.createElement('br'),document.createTextNode('Matched watermark label: “'+verdict.message+'”'));
  }
  return;
 }
 const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');
 a.href=url;a.download=selected.name.replace(/\.[^.]+$/,'')+' - PrincessTG watermarked.mp3';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 result.textContent='Your verified MP3 is ready. Your original hasn’t changed.';
 }catch(e){result.textContent=e instanceof TypeError?'The local checker connection was interrupted. Refresh this page and try the saved MP3 again.':(e.message||'The audio couldn’t be processed.');}
 finally{busy=false;buttons();}
}
for(const mode of ['detect','mark'])el(mode).addEventListener('click',()=>process(mode));
