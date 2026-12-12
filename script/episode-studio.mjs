export const normalizeSongTitle=s=>String(s??"").normalize("NFKC").replace(/[‘’ʼ]/g,"\x27").replace(/\s+/g," ").trim().toLowerCase();
export function parseEpisode(script,voices,songs,model,localAudio=[]){
 const norm=s=>s.trim().toLowerCase(),parts=[];let current=null;
 for(const line of script.split(/\r?\n/)){
 const m=line.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
 if(m){const tag=m[1].trim(),rest=m[2];if(/^audio:/i.test(tag)){const name=norm(tag.slice(6)),matches=localAudio.filter(a=>norm(a.name)===name);if(matches.length!==1)throw Error("Unknown or ambiguous local audio: "+tag);if(rest.trim())throw Error("Put dialogue after a voice tag.");parts.push({type:"audio",...matches[0]});current=null;}else if(/^song:/i.test(tag)){const raw=tag.slice(5).trim(),name=normalizeSongTitle(raw),exact=songs.filter(s=>s.key===raw),matches=exact.length?exact:songs.filter(s=>normalizeSongTitle(s.title)===name||normalizeSongTitle(s.key)===name);if(!matches.length)throw Error("Song not found: "+raw+". Use the song picker to insert its catalog key.");if(matches.length>1)throw Error("Multiple songs match "+raw+": "+matches.map(s=>s.key).join(", ")+". Use the exact catalog key.");parts.push({type:"song",...matches[0]});current=null;if(rest.trim())throw Error("Put dialogue after a voice tag.");}else{const matches=voices.filter(v=>norm(v.name)===norm(tag));if(matches.length>1)throw Error("Ambiguous voice: "+tag);if(!matches.length){if(!current)throw Error("Add a voice tag before dialogue or audio tags: "+tag);current.text+=(current.text?"\n":"")+line;continue;}current={type:"speech",name:tag,voiceId:matches[0].voice_id,modelId:model,text:rest};parts.push(current);}}
 else if(line.trim()){if(!current)throw Error("Add a voice tag before dialogue.");current.text+=(current.text?"\n":"")+line;}
 }
 const result=parts.filter(p=>p.type!=="speech"||p.text.trim());if(!result.length)throw Error("Episode is empty.");for(const p of result)if(p.type==="speech"&&p.text.length>5000)throw Error("Split dialogue over 5000 characters into multiple voice tags.");return result;
}
export async function recordingId(p){const bytes=new TextEncoder().encode(JSON.stringify([p.voiceId,p.modelId,p.text]));const hash=await crypto.subtle.digest("SHA-256",bytes);return "episode."+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");}
export const MAX_EPISODE_SECONDS=4*3600;
export function pcm(b){const l=b.getChannelData(0),r=b.numberOfChannels>1?b.getChannelData(1):l;const chunks=[];for(let start=0;start<b.length;start+=65536){const n=Math.min(65536,b.length-start),ab=new ArrayBuffer(n*4),v=new DataView(ab);for(let i=0;i<n;i++){v.setInt16(i*4,Math.round(Math.max(-1,Math.min(1,l[start+i]))*32767),true);v.setInt16(i*4+2,Math.round(Math.max(-1,Math.min(1,r[start+i]))*32767),true);}chunks.push(ab);}return {length:b.length,blob:new Blob(chunks)};}
export function wav(buffers,rate=44100,gap=0.25){
 const silence=Math.round(rate*gap),frames=buffers.reduce((n,b)=>n+b.length,0)+silence*Math.max(0,buffers.length-1);
 if(frames>rate*MAX_EPISODE_SECONDS||frames*4>0xffffffff-36)throw Error("Episode exceeds WAV export limit (up to four hours).");
 const ab=new ArrayBuffer(44),v=new DataView(ab);const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};str(0,"RIFF");v.setUint32(4,36+frames*4,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,frames*4,true);
 const chunks=[ab],padding=new Uint8Array(silence*4);for(const [i,b] of buffers.entries()){if(i)chunks.push(padding);chunks.push((b.blob?b:pcm(b)).blob);}return new Blob(chunks,{type:"audio/wav"});
}
