// A quest-only boss reward replaces the regular loot roll while the rod is needed.
export function needsBrokenRod(game,enemy){
 return enemy.monsterId==="giant_slime"&&game.fisherQuest?.stage===3&&!(game.inventory.count("broken_fishing_rod")||game.inventory.count("repaired_fishing_rod")||(game.dungeonRewards?.broken_fishing_rod??0)||(game.dungeonRewards?.repaired_fishing_rod??0));
}
export function recordDungeonReward(game,id,quantity,destination){
 const list=game.dungeonRunRewards??=[];const old=list.find(r=>r.id===id&&r.destination===destination);
 if(old)old.quantity+=quantity;else list.push({id,quantity,destination});
}
export function showDungeonResults(game,name,rewards){
 const hud=game.servicesHUD;
 if(!hud.open({name:"LEVEL CLEAR!",heading:name+" completed",empty:"No loot collected."},"dungeon-results"))return;
 const content=hud.content,desc=document.createElement("p");desc.textContent="You have been returned to the dungeon entrance. Your rewards are secured.";
 const list=document.createElement("div");list.className="dungeon-result-list";
 for(const r of rewards){
  const item=game.world.items[r.id],row=document.createElement("div");row.className="dungeon-result-row";
  const icon=document.createElement("span");icon.className="dungeon-result-icon";icon.textContent=item?.icon??"";
  if(item?.iconAsset){const img=document.createElement("img");img.alt="";img.src=new URL("../"+item.iconAsset,import.meta.url).href;img.onerror=()=>{icon.textContent=item.icon??"";};icon.replaceChildren(img);}
  const label=document.createElement("strong");label.textContent=(item?.name??r.id)+" ×"+r.quantity.toLocaleString();
  const destination=document.createElement("small");destination.textContent=r.destination;
  row.append(icon,label,destination);list.append(row);
 }
 if(!rewards.length){const empty=document.createElement("p");empty.textContent="No loot collected this run.";list.append(empty);}
 const again=document.createElement("p");again.textContent="You can enter again from the loose dirt mound.";
 const close=document.createElement("button");close.type="button";close.className="inventory-close";close.textContent="Continue";close.onclick=()=>hud.close();
 content.replaceChildren(desc,list,again,close);close.focus();
}
