// Campfires use monotonic session time (milliseconds), including cooking menus.
export function createCampfire(id,x,y,def,now){
 return {id,type:"fire",x,y,wood:def.wood,litAt:now,expiresAt:now+def.seconds*1000};
}
export function fireRemaining(fire,now){return Math.max(0,fire.expiresAt-now);}
export function fireStrength(fire,now){
 const total=Math.max(1,fire.expiresAt-(fire.litAt??fire.expiresAt-60000));
 const remaining=fireRemaining(fire,now);
 // A brief ignition and a gradual ember phase at the end.
 const ignition=Math.min(1,Math.max(.2,(now-(fire.litAt??now-3000))/1800));
 return remaining>0?ignition*Math.min(1,.20+.80*remaining/Math.min(15000,total*.25)):0;
}
export function burnOutCampfires(scene,now){
 let changed=false;
 const next=[];
 for(const o of scene.objects??[]){
  if(o.campfireAsh&&o.collected){changed=true;continue;}
  if(o.type==="fire"&&fireRemaining(o,now)===0){
   next.push({id:o.id+"-ash",type:"pickup",item:"ash",quantity:1,x:o.x,y:o.y,collected:false,campfireAsh:true});
   changed=true;
  }else next.push(o);
 }
 if(changed)scene.objects=next;
 return changed;
}
export function drawAshPile(add,x,y,z){
 add("rock",0x514e49,x,y+.035,z,.53,.07,.47);
 for(let i=0;i<9;i++){
  const a=i*2.39996,r=.065+.018*i;
  add("rock",i%3===0?0xa5a39b:i%3===1?0x77736d:0x393735,x+Math.cos(a)*r,y+.045,z+Math.sin(a)*r,.12,.05,.10,i);
 }
}
