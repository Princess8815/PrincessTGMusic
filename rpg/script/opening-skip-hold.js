export const OPENING_HOLD_MS=1000;

// Each input needs one continuous hold; switching inputs never adds time.
export function openingSkipHold(onSkip){
 const held=new Map();let done=false;
 return {
  set(source,down,now){
   if(done)return;
   if(!down)held.delete(source);
   else if(!held.has(source))held.set(source,now);
  },
  clear(){held.clear();},
  update(now){
   if(done)return 1;
   let progress=0;
   for(const start of held.values())progress=Math.max(progress,Math.min(1,(now-start)/OPENING_HOLD_MS));
   if(progress>=1){done=true;held.clear();onSkip();}
   return progress;
  }
 };
}
