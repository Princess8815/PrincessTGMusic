// Local batch audio preparation. No uploads, dependencies, or server processing.
const LIMIT=256*1024*1024, enc=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let b=0;b<8;b++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export function makeAudioZip(files){
 const chunks=[],central=[];let offset=0,total=0;
 for(const f of files){const name=enc.encode(f.name),data=f.data instanceof Uint8Array?f.data:new Uint8Array(f.data),crc=crc32(data);
  if(data.length+offset>LIMIT)throw Error("ZIP exceeds 256 MB. Choose fewer files or a lower sample rate.");
  const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);
  const c=new Uint8Array(46+name.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);c.set(name,46);
  chunks.push(h,data);central.push(c);offset+=h.length+data.length;total+=c.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,total,true);v.setUint32(16,offset,true);return new Blob([...chunks,...central,end],{type:"application/zip"});
}
// Detect quiet edges only; never remove internal pauses or sound events.
export function trimBounds(channels,rate,db=-45,pad=.15){
 const n=channels[0]?.length??0,threshold=10**(db/20),window=Math.max(1,Math.round(rate*.02));let first=-1,last=-1;
 for(let i=0;i<n;i+=window){let peak=0;for(const channel of channels){let power=0,count=Math.min(window,n-i);for(let j=i;j<i+count;j++)power+=channel[j]*channel[j];peak=Math.max(peak,Math.sqrt(power/Math.max(1,count)));}if(peak>=threshold){if(first<0)first=i;last=Math.min(n,i+window);}}
 if(first<0)return {start:0,end:n,silent:true};return {start:Math.max(0,first-Math.round(rate*pad)),end:Math.min(n,last+Math.round(rate*pad)),silent:false};
}
export function wavBytes(channels,rate,start=0,end=channels[0].length){
 const n=end-start,count=channels.length,size=n*count*2;if(size>LIMIT)throw Error("Audio segment too large.");
 const data=new Uint8Array(44+size),v=new DataView(data.buffer);data.set(enc.encode("RIFF"),0);v.setUint32(4,36+size,true);data.set(enc.encode("WAVEfmt "),8);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,count,true);v.setUint32(24,rate,true);v.setUint32(28,rate*count*2,true);v.setUint16(32,count*2,true);v.setUint16(34,16,true);data.set(enc.encode("data"),36);v.setUint32(40,size,true);let offset=44;
 for(let i=start;i<end;i++)for(const c of channels){const x=Math.max(-1,Math.min(1,c[i]||0));v.setInt16(offset,x<0?x*32768:x*32767,true);offset+=2;}return data;
}
export function segmentRanges(start,end,rate,seconds){const size=Math.max(1,Math.round(rate*seconds)),out=[];for(let i=start;i<end;i+=size)out.push([i,Math.min(end,i+size)]);return out;}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
const safe=name=>name.replace(/\.[^.]+$/,"").replace(/[^a-zA-Z0-9_-]+/g,"_").slice(0,80)||"audio";
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
export function mountAudioTrimmer(parent,{recordings=()=>[]}={}){
 const root=make("section");root.className="audio-trimmer";const h=make("h3","Audio-only trimmer (WAV files)");root.append(h,make("p","Extract sound only, without video. For gameplay footage use Video trimmer & ZIP export above. Everything is processed on this device."));
 const files=make("input");files.type="file";files.accept="audio/*,video/webm,video/mp4,.wav,.mp3,.ogg,.m4a,.flac,.webm,.mp4";files.multiple=true;const upload=make("label","Audio or recording files ");upload.append(files);root.append(upload);
 const list=make("div");list.className="audio-trimmer-recordings";root.append(list);
 function refresh(){list.replaceChildren();const entries=recordings().filter(e=>!e.blob.type.startsWith("image/"));if(!entries.length)return;list.append(make("strong","Use local recorder clips"));for(const e of entries){const l=make("label"),b=make("input");b.type="checkbox";b.checked=true;b._clip=e;l.append(b,document.createTextNode(e.name));list.append(l);}}
 const field=(label,opts,def)=>{const l=make("label",label+" "),s=make("select");for(const [v,n] of opts){const o=make("option",n);o.value=v;s.append(o);}s.value=def;l.append(s);root.append(l);return s;};
 const rate=field("Audio quality",[[16000,"16 kHz mono (small)"],[24000,"24 kHz mono (recommended)"],[48000,"48 kHz stereo (higher quality)"]],24000);
 const length=field("Maximum clip length",[[15,"15 seconds"],[30,"30 seconds"],[60,"60 seconds"],[120,"2 minutes"]],30);
 const threshold=field("Quiet-edge trim",[[0,"Disabled"],[-55,"Gentle (-55 dB)"],[-45,"Normal (-45 dB)"],[-35,"Strong (-35 dB)"]],-45);
 const status=make("p");status.setAttribute("role","status");const run=make("button","Extract AUDIO ONLY & download WAV ZIP");run.type="button";root.append(run,status);parent.append(root);refresh();
 run.onclick=async()=>{if(run.disabled)return;const inputs=[...files.files].map(f=>({blob:f,name:f.name})).concat([...list.querySelectorAll("input:checked")].map(b=>({blob:b._clip.audioBlob??b._clip.blob,name:b._clip.name})));
  if(!inputs.length){status.textContent="Select at least one file or local recording.";return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC){status.textContent="This browser cannot decode audio.";return;}
  run.disabled=true;const target=+rate.value,stereo=target===48000,seconds=+length.value,db=+threshold.value,results=[],manifest=[],failed=[];let ctx,total=0;
  try{ctx=new AC({sampleRate:target});for(let i=0;i<inputs.length;i++){const {blob,name}=inputs[i];status.textContent="Processing "+(i+1)+"/"+inputs.length+": "+name;await new Promise(r=>setTimeout(r,0));
   try{if(blob.size>512*1024*1024)throw Error("Input exceeds 512 MB.");const audio=await ctx.decodeAudioData(await blob.arrayBuffer()),sr=audio.sampleRate;let channels;
    if(stereo){channels=[audio.getChannelData(0),audio.getChannelData(Math.min(1,audio.numberOfChannels-1))];}else if(audio.numberOfChannels===1)channels=[audio.getChannelData(0)];else{const mono=new Float32Array(audio.length);for(let c=0;c<audio.numberOfChannels;c++){const d=audio.getChannelData(c);for(let j=0;j<mono.length;j++)mono[j]+=d[j]/audio.numberOfChannels;}channels=[mono];}
    const bounds=db===0?{start:0,end:audio.length,silent:false}:trimBounds(channels,sr,db),ranges=segmentRanges(bounds.start,bounds.end,sr,seconds);
    const bytes=(bounds.end-bounds.start)*channels.length*2+ranges.length*256;if(total+bytes>LIMIT-65536)throw Error("ZIP size limit reached. Export fewer files.");
    if(results.length+ranges.length>10000)throw Error("Too many clips.");
    const prefix=String(i+1).padStart(2,"0")+"_"+safe(name);
    for(let j=0;j<ranges.length;j++){const [a,b]=ranges[j],file=prefix+"_"+String(j+1).padStart(3,"0")+".wav",data=wavBytes(channels,sr,a,b);results.push({name:file,data});total+=data.length;manifest.push({file,source:name,startSeconds:a/sr,endSeconds:b/sr,silent:bounds.silent});}
   }catch(error){failed.push({source:name,error:error.message});}
  }
  if(!results.length)throw Error(failed.map(x=>x.source+": "+x.error).join("; ")||"No audio found.");
  results.push({name:"manifest.json",data:enc.encode(JSON.stringify({clips:manifest,failed,trimThresholdDb:db,notes:"Original timestamps; internal pauses retained. WAV PCM 16-bit."},null,2))});save(makeAudioZip(results),"starlight-audio-"+new Date().toISOString().replace(/[:.]/g,"-")+".zip");status.textContent="Downloaded "+manifest.length+" clips"+(failed.length?"; "+failed.length+" skipped (see manifest).":"")+".";
  }catch(error){status.textContent=error.message;}finally{await ctx?.close().catch(()=>{});run.disabled=false;}
 };
 return {refresh};
}
