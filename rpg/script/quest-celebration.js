import {itemArtUrl} from "./item-art.js";
// Shared presentation for completed quests; reward grants happen in quest logic.
export function showQuestCelebration(game,{name,description,rewards=[]}){
 if(typeof document==="undefined")return false;
 const dialog=document.getElementById("quest-celebration"),title=document.getElementById("quest-celebration-name"),summary=document.getElementById("quest-celebration-summary"),list=document.getElementById("quest-celebration-rewards"),done=document.getElementById("quest-celebration-continue"),sparkles=document.getElementById("quest-celebration-sparkles");
 if(!dialog||dialog.open)return false;
 title.textContent=name;summary.textContent=description;
 const entries=[{icon:"★",label:"+1 Quest Point",detail:"Added to your quest log"},...rewards];
 list.replaceChildren(...entries.map(reward=>{
  const row=document.createElement("li"),icon=document.createElement("span"),body=document.createElement("div"),label=document.createElement("strong"),detail=document.createElement("small");
  row.className="quest-reward-row";icon.className="quest-reward-icon";icon.setAttribute("aria-hidden","true");icon.textContent=reward.icon??"✦";
  const item=reward.item&&game.world.items[reward.item];
  if(item?.iconAsset){const img=document.createElement("img");img.alt="";img.src=itemArtUrl(item,import.meta.url);img.onerror=()=>{icon.textContent=item.icon??"✦";};icon.replaceChildren(img);}
  label.textContent=reward.label;detail.textContent=reward.detail??"";body.append(label,detail);row.append(icon,body);return row;
 }));
 sparkles.replaceChildren(...Array.from({length:18},(_,i)=>{const star=document.createElement("span");star.textContent=i%3===0?"✧":"✦";star.style.setProperty("--x",(5+(i*37)%90)+"%");star.style.setProperty("--delay",((i%7)*.14)+"s");star.style.setProperty("--drift",((i%2?1:-1)*(12+i*3))+"px");return star;}));
 done.onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();},{once:true});
 game.clearKeys();dialog.showModal();done.focus({preventScroll:true});
 game.audio.playEffect("quest-complete");
 return true;
}
