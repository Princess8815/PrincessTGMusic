export const FPS_PREF="rpg-show-fps";
export function mountFpsCounter(input,output,storage){
 if(!input||!output)return null;
 const preferences=()=>storage??globalThis.localStorage;
 let enabled=true;
 try{enabled=preferences().getItem(FPS_PREF)!=="off";}catch{}
 let last;
 const sync=()=>{input.checked=enabled;output.hidden=!enabled;};
 sync();
 input.addEventListener("change",()=>{
  enabled=input.checked;sync();
  try{preferences().setItem(FPS_PREF,enabled?"on":"off");}catch{}
 });
 return {
  get enabled(){return enabled;},
  sample(fps){
   if(!enabled)return;
   const text=Number.isFinite(fps)&&fps>=0?Math.round(fps)+" FPS":"FPS: measuring";
   if(last!==text){output.textContent=text;last=text;}
  }
 };
}
