import {worldTimestamp} from "./central-world-clock.js?v=central-1";
import {TV_CHANNELS,tvBroadcastAt} from "./tv-guide.js";
import {tvEmbedUrl,watchYouTubeFrame,tvReplacementIds} from "./tv-youtube.js?v=room-1";
import {mountComedy} from "./tv-comedy.js?v=acted-scenes-1";
const el=(name,text)=>{const e=document.createElement(name);if(text)e.textContent=text;return e;};
const promo={"Willowfin Axolotl Statue.glb":"willowfin_axolotl_statue.svg","Willowfin Pocket Radio.glb":"pocket_radio.svg"};
export function mountRoomBroadcast(root,channel,initialMode){
 let timer,dispose=()=>{},last="",mode=initialMode,done=false;
 const captions=()=>{try{return localStorage.getItem("rpg-tv-sitcom-captions")==="on";}catch{return false;}};
 const rejected=new Set(),station=TV_CHANNELS.find(x=>x.number===channel)?.name??"Willowfin TV";
 function reset(){dispose();dispose=()=>{};root.replaceChildren();}
 function card(title,hint,art=null){
  const body=el("section");body.className="rpg-tv-bumper";
  if(art){const img=el("img");img.src=new URL("../assets/furniture-3d/"+art,import.meta.url).href;img.alt="";body.append(img);}
  body.append(el("strong","CH "+channel+" · "+station),el("h3",title),el("p",hint));root.append(body);
 }
 function draw(state){
  reset();const {slot,elapsed,clip}=state;
  if(slot.local){dispose=mountComedy(root,slot,elapsed,{captions:captions()});return;}
  if(slot.kind!=="video"){
   card(clip.title,clip.text,promo[clip.model]);
   const offset=Math.floor(elapsed)%22;
   if(clip.audio&&offset<9){
    const audio=new Audio(new URL("../assets/radio/"+clip.audio,import.meta.url));let ended=false;
    audio.volume=.65;
    audio.addEventListener("loadedmetadata",()=>{if(!ended&&offset<audio.duration){audio.currentTime=offset;void audio.play().catch(()=>{});}},{once:true});
    dispose=()=>{ended=true;audio.pause();audio.removeAttribute("src");audio.load();};
   }
   return;
  }
  if(mode!=="full"){
   if(mode!=="away")card(slot.title,"Keep the TV screen clear to watch live.");
   return;
  }
  const ids=channel===4?[...(rejected.has(slot.id)?[]:[slot.id]),...tvReplacementIds(state,rejected)]:[slot.id];
  const attempt=index=>{
   const id=ids[index];if(!id){card("Broadcast unavailable","The next scheduled program will play here.");return;}
   const candidate=id===slot.id?slot:state.guide.find(q=>q.id===id);if(!candidate)return;
   const frame=el("iframe");frame.title=candidate.title+" on "+station+" (YouTube)";
   frame.referrerPolicy="strict-origin-when-cross-origin";
   frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");
   frame.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; gamepad 'none'");
   const offset=Math.max(0,(worldTimestamp()-state.dayStart)/1000-slot.start);
   frame.src=tvEmbedUrl(id,id===slot.id?offset:offset%candidate.seconds,location.origin);
   root.append(frame);
   dispose=watchYouTubeFrame(frame,code=>{
    if(done||!root.isConnected||!frame.isConnected)return;
    reset();if(channel===4&&[5,100,101,150].includes(code)){rejected.add(id);attempt(index+1);}
    else card("Broadcast unavailable","The next scheduled program will play here.");
   });
  };
  attempt(0);
 }
 function update(){
  clearTimeout(timer);if(done||!root.isConnected)return;
  const state=tvBroadcastAt(worldTimestamp(),channel),key=state.key+":"+(state.slot.kind==="video"&&!state.slot.local?mode:"local");
  if(last!==key){last=key;draw(state);}
  const end=state.slot.kind==="break"?Math.min(state.slot.end,state.slot.start+(state.intermission+1)*22):state.slot.end;
  timer=setTimeout(update,Math.max(40,Math.ceil((end-state.seconds)*1000)+15));
 }
 update();return {resize(nextMode){if(mode!==nextMode){mode=nextMode;update();}},dispose(){done=true;clearTimeout(timer);reset();}};
}
