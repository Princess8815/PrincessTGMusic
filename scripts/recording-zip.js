// Store already-compressed video without recompression. ZIP64 supports archives over 4 GiB.
const encoder=new TextEncoder(),MAX=0xffffffffn;
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
async function checksum(blob){let c=0xffffffff;const reader=blob.stream().getReader();try{while(true){const {done,value}=await reader.read();if(done)break;for(const b of value)c=table[(c^b)&255]^(c>>>8);}}finally{reader.releaseLock();}return(c^0xffffffff)>>>0;}
const header=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)];};
export async function writeRecordingZip(entries,write,progress=()=>{}){
 let offset=0n;const central=[];const emit=async b=>{await write(b);offset+=BigInt(b instanceof Blob?b.size:b.byteLength);};
 for(let i=0;i<entries.length;i++){
  const {name,blob}=entries[i],filename=encoder.encode(name),size=BigInt(blob.size),start=offset,crc=await checksum(blob),large=size>=MAX,far=start>=MAX,extra=large?20:0;
  const [h,v]=header(30+filename.length+extra);v.setUint32(0,0x04034b50,true);v.setUint16(4,large?45:20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,large?Number(MAX):Number(size),true);v.setUint32(22,large?Number(MAX):Number(size),true);v.setUint16(26,filename.length,true);v.setUint16(28,extra,true);h.set(filename,30);
  if(large){const p=30+filename.length;v.setUint16(p,1,true);v.setUint16(p+2,16,true);v.setBigUint64(p+4,size,true);v.setBigUint64(p+12,size,true);}
  await emit(h);await emit(blob);
  const ext=(large||far)?4+(large?16:0)+(far?8:0):0,[c,w]=header(46+filename.length+ext);w.setUint32(0,0x02014b50,true);w.setUint16(4,45,true);w.setUint16(6,large||far?45:20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,large?Number(MAX):Number(size),true);w.setUint32(24,large?Number(MAX):Number(size),true);w.setUint16(28,filename.length,true);w.setUint16(30,ext,true);w.setUint32(42,far?Number(MAX):Number(start),true);c.set(filename,46);
  if(ext){let p=46+filename.length;w.setUint16(p,1,true);w.setUint16(p+2,ext-4,true);p+=4;if(large){w.setBigUint64(p,size,true);w.setBigUint64(p+8,size,true);p+=16;}if(far)w.setBigUint64(p,start,true);}
  central.push(c);progress(i+1,entries.length);
 }
 const start=offset;for(const c of central)await emit(c);const size=offset-start,count=entries.length,zip64=start>=MAX||size>=MAX||count>=65535;
 if(zip64){const loc=offset,[z,v]=header(56);v.setUint32(0,0x06064b50,true);v.setBigUint64(4,44n,true);v.setUint16(12,45,true);v.setUint16(14,45,true);v.setBigUint64(24,BigInt(count),true);v.setBigUint64(32,BigInt(count),true);v.setBigUint64(40,size,true);v.setBigUint64(48,start,true);await emit(z);const [l,w]=header(20);w.setUint32(0,0x07064b50,true);w.setBigUint64(8,loc,true);w.setUint32(16,1,true);await emit(l);}
 const [e,v]=header(22);v.setUint32(0,0x06054b50,true);v.setUint16(8,Math.min(count,65535),true);v.setUint16(10,Math.min(count,65535),true);v.setUint32(12,Number(size>MAX?MAX:size),true);v.setUint32(16,Number(start>MAX?MAX:start),true);await emit(e);
}
export async function downloadRecordingZip(entries,name,progress){
 if(window.showSaveFilePicker){const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:"ZIP archive",accept:{"application/zip":[".zip"]}}]});const out=await handle.createWritable();try{await writeRecordingZip(entries,b=>out.write(b),progress);await out.close();}catch(e){await out.abort().catch(()=>{});throw e;}return;}
 const parts=[];await writeRecordingZip(entries,b=>parts.push(b),progress);const blob=new Blob(parts,{type:"application/zip"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
