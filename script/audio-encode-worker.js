/* Browser-only encoding. LAME.js 1.2.1 (LGPL-3.0): https://github.com/zhuker/lamejs */
self.onmessage=({data:{channels,sampleRate,bitrate}})=>{
 try{
  importScripts("https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js");
  const encoder=new lamejs.Mp3Encoder(channels.length,sampleRate,bitrate);
  const chunks=[],length=channels[0].length,block=1152;
  const pcm=(channel,start,end)=>{const out=new Int16Array(end-start);for(let i=start;i<end;i++){const x=Math.max(-1,Math.min(1,channel[i]));out[i-start]=x<0?x*32768:x*32767;}return out;};
  for(let i=0;i<length;i+=block){
   const end=Math.min(i+block,length),left=pcm(channels[0],i,end);
   const bytes=channels.length===2?encoder.encodeBuffer(left,pcm(channels[1],i,end)):encoder.encodeBuffer(left);
   if(bytes.length)chunks.push(new Uint8Array(bytes));
   if(i%(block*100)===0)self.postMessage({progress:i/length});
  }
  const last=encoder.flush();if(last.length)chunks.push(new Uint8Array(last));
  self.postMessage({blob:new Blob(chunks,{type:"audio/mpeg"})});
 }catch(error){self.postMessage({error:String(error.message||error)});}
};
