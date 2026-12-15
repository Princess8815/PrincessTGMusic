import {renderScore} from "./score-render.js?v=loom-cosmic-1";
self.onmessage=({data:mode})=>{
 try{
  const {left,right}=renderScore(mode);
  self.postMessage({mode,left,right},[left.buffer,right.buffer]);
 }catch(err){self.postMessage({mode,error:String(err?.message||err)});}
};
