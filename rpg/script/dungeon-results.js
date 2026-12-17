import {itemArtUrl} from "./item-art.js";
import {formatClearTime} from "./dungeon-timing.js";
// A quest-only boss reward replaces the regular loot roll while the rod is needed.
export function needsBrokenRod(game,enemy){
 return enemy.monsterId==="giant_slime"&&game.fisherQuest?.stage===3&&(game.slimeRun?.mode??"easy")==="easy"&&!(game.inventory.count("broken_fishing_rod")||game.inventory.count("repaired_fishing_rod")||(game.dungeonRewards?.broken_fishing_rod??0)||(game.dungeonRewards?.repaired_fishing_rod??0));
}
export function recordDungeonReward(game,id,quantity,destination){
 const list=game.dungeonRunRewards??=[];const old=list.find(r=>r.id===id&&r.destination===destination);
 if(old)old.quantity+=quantity;else list.push({id,quantity,destination});
}

export async function persistDungeonCheckpoint(game,status,retry){
 if(retry.disabled)return false;
 retry.disabled=true;retry.hidden=true;status.textContent="Saving your clear and rewards…";
 let saved=false;
 try{saved=await game.saves?.flush()===true;}
 catch(error){console.error("Dungeon checkpoint save failed",error);}
 status.textContent=saved?"Dungeon clear and rewards saved.":"Not saved yet. Your rewards are still in this tab. "+(game.saves?.status?.textContent??"Try saving again.");
 retry.disabled=false;retry.hidden=saved;
 return saved;
}
export function showDungeonResults(game,name,rewards,timing=null,{checkpoint=false}={}){

 const hud=game.servicesHUD;
 if(!hud.open({name:"Dungeon Complete",heading:name+" completed",empty:"No loot collected."},"dungeon-results"))return;
 const content=hud.content,desc=document.createElement("p");desc.textContent=checkpoint?"Preparing dungeon save…":"Your rewards are secured.";
 const times=document.createElement("section");times.className="dungeon-result-times";times.setAttribute("aria-label","Dungeon clear times");
 for(const [label,ms] of [["Clear time",timing?.elapsed],["Personal best",timing?.best]]){
  const block=document.createElement("div"),title=document.createElement("small"),value=document.createElement("strong");
  title.textContent=label;value.textContent=formatClearTime(ms);block.append(title,value);times.append(block);
 }
 if(timing?.newBest){const record=document.createElement("p");record.className="dungeon-new-record";record.textContent=timing.previous===null?"First recorded clear!":"New personal best!";times.append(record);}
 const list=document.createElement("div");list.className="dungeon-result-list";
 for(const r of rewards){
  const item=game.world.items[r.id],row=document.createElement("div");row.className="dungeon-result-row";
  const icon=document.createElement("span");icon.className="dungeon-result-icon";icon.textContent=item?.icon??"";
  if(item?.iconAsset){const img=document.createElement("img");img.alt="";img.src=itemArtUrl(item,import.meta.url);img.onerror=()=>{icon.textContent=item.icon??"";};icon.replaceChildren(img);}
  const label=document.createElement("strong");label.textContent=(item?.name??r.id)+" ×"+r.quantity.toLocaleString();
  const destination=document.createElement("small");destination.textContent=r.destination;
  row.append(icon,label,destination);list.append(row);
 }
 if(!rewards.length){const empty=document.createElement("p");empty.textContent="No loot collected this run.";list.append(empty);}
 const close=document.createElement("button");close.type="button";close.className="inventory-close";close.textContent="Continue";close.onclick=()=>hud.close();
 const retry=document.createElement("button");retry.type="button";retry.className="inventory-close";retry.textContent="Retry save";retry.hidden=true;
 retry.onclick=()=>void persistDungeonCheckpoint(game,desc,retry);
 content.replaceChildren(desc,times,list,...(checkpoint?[retry]:[]),close);close.focus();
 if(checkpoint)void persistDungeonCheckpoint(game,desc,retry);
}
