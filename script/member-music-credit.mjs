// Adds standard RIFF INFO comments to finished files without touching PCM bytes.
const ascii = (b,o,s) => { for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i); };
const tag = (b,o,s) => [...s].every((c,i)=>b[o+i]===c.charCodeAt(0));
export async function withPrincessTGMusicCredit(wavBlob, tracks) {
  const titles = [...new Set((tracks||[]).map(t=>String(t?.title||"").trim()).filter(Boolean))];
  if(!titles.length)return wavBlob;
  if(titles.length>200||titles.some(t=>t.length>160||/[\u0000-\u001f\u007f]/.test(t)))throw Error("Invalid music attribution.");
  const head = new Uint8Array(await wavBlob.slice(0,12).arrayBuffer());
  if(head.length!==12||!tag(head,0,"RIFF")||!tag(head,8,"WAVE"))throw Error("Expected a standard WAV export.");
  const view = new DataView(head.buffer);
  if(view.getUint32(4,true)!==wavBlob.size-8)throw Error("Invalid WAV export.");
  const value = new TextEncoder().encode(titles.map(t=>"Music: "+t+" · A PrincessTG Creation").join("\n")+"\0");
  const info = new Uint8Array(20+value.length+(value.length%2));
  const meta = new DataView(info.buffer);
  ascii(info,0,"LIST"); meta.setUint32(4,info.length-8,true);
  ascii(info,8,"INFO"); ascii(info,12,"ICMT"); meta.setUint32(16,value.length,true); info.set(value,20);
  const riffSize=wavBlob.size-8+info.length;
  if(riffSize>0xffffffff)throw Error("Music attribution exceeds the WAV size limit.");
  view.setUint32(4,riffSize,true);
  return new Blob([head,wavBlob.slice(12),info],{type:"audio/wav"});
}
