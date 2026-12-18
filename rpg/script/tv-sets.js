export const TV_SETS=Object.freeze({
 bargain_tv:{name:"Willowfin Bargain TV",price:35,w:1,h:1,screenY:.78},
 reef_tv:{name:"Reef Color Television",price:120,w:1,h:1,screenY:.96},
 starlight_tv:{name:"Starlight Widescreen TV",price:245,w:2,h:1,screenY:1.04}
});

// Each placed set remembers its channel; power only lives in the current RPG session.
const maxTVPresets=250;
export function tvStateKey(set){
 const builtIn=Boolean(set.tvKind),scene=set.scene??"";
 return (builtIn?"demo:":"owned:")+(builtIn?scene+":" : "")+String(set.id??(set.kind??set.tvKind)+":"+set.x+":"+set.y);
}
export function tvStateFor(settings,set){
 const key=tvStateKey(set),s=settings&&Object.hasOwn(settings,key)?settings[key]:null;
 return {on:s?.on===true,channel:Number.isInteger(s?.channel)&&s.channel>=1&&s.channel<=5?s.channel:1};
}
export function sessionTVState(g,set){
 const saved=tvStateFor(g.featureState?.television,set),live=tvStateFor(g.player?.tvSettings,set);
 return {on:live.on,channel:saved.channel};
}
export function stopTVSession(g){
 if(g.player){g.player.tvSettings=null;g.player.tvDisplayRevision=(g.player.tvDisplayRevision??0)+1;}
 g.televisionView?.stop?.();
 g.renderer?.view?.worldTV?.clear();
}
export function storeTVState(g,set,state){
 const features=g.featureState??={};
 if(!features.television||typeof features.television!=="object"||Array.isArray(features.television))features.television={};
 const settings=features.television,key=tvStateKey(set);
 if(!Object.hasOwn(settings,key)&&Object.keys(settings).length>=maxTVPresets)delete settings[Object.keys(settings)[0]];
 settings[key]={on:false,channel:state.channel};
 if(g.player){
  const running=g.player.tvSettings??=Object.create(null);
  if(state.on===true)running[key]={on:true,channel:state.channel};else delete running[key];
  g.player.tvDisplayRevision=(g.player.tvDisplayRevision??0)+1;
 }
}
// A lit screen is visible in the room without running a hidden media player.
export function tvStandbyGlass(set,ground){
 const kind=set.kind??set.tvKind,spec=TV_SETS[kind];if(!spec)return null;
 const quarter=((set.rotation??0)%4+4)%4,yaw=-quarter*Math.PI/2,nx=Math.sin(yaw),nz=Math.cos(yaw);
 const x=set.x+(quarter%2?spec.h:spec.w)/2,z=set.y+(quarter%2?spec.w:spec.h)/2;
 const cheap=kind==="bargain_tv",side=cheap?-.07:0;
 return {x:x+.375*nx+side*nz,y:ground(x,z)+spec.screenY+.01,z:z+.375*nz-side*nx,width:spec.w*(cheap?.59:.73),height:cheap?.37:.51,yaw};
}
