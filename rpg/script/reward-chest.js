import {itemArtUrl} from "./item-art.js?v=arcane-icons-1";
import {isQuestItem} from "./item-stacking.js";
export function chestEntries(game){return Object.entries(game.dungeonRewards??{}).filter(([id,n])=>Object.hasOwn(game.world.items,id)&&!isQuestItem(id,game.world.items[id])&&Number.isSafeInteger(n)&&n>0);}
export function withdrawReward(game,id,requested=Infinity){
 const rewards=game.dungeonRewards??{},item=game.world.items[id],available=rewards[id]??0;
 if(game.inventory?.isBusy?.()||game.saves?.bankPending||game.saves?.deathPending||game.saves?.blocked||game.saves?.resetting)return 0;
 if(!item||isQuestItem(id,item)||!Number.isSafeInteger(available)||available<1||!(requested===Infinity||Number.isSafeInteger(requested)&&requested>0))return 0;
 const qty=Math.min(available,requested,game.inventory.capacityFor(id));
 if(!qty||!game.inventory.add(id,qty))return 0;
 rewards[id]-=qty;if(!rewards[id])delete rewards[id];return qty;
}
export function openRewardChest(game){
 const hud=game.servicesHUD;
 if(!hud.open({name:"Home Reward Chest",heading:"Overflow rewards",empty:"No overflow rewards."},"reward-chest"))return;
 const content=hud.content,status=document.createElement("p");status.setAttribute("role","status");
 const entries=document.createElement("div"),intro=document.createElement("p");intro.textContent="Dungeon loot and tutorial rewards that don’t fit in your bank are stored here. Withdraw only; deposits are not allowed.";
 const all=document.createElement("button");all.type="button";all.className="inventory-close";all.textContent="Withdraw all that fits";
 function draw(){
  const rows=chestEntries(game);all.disabled=!rows.length;
  entries.replaceChildren(...rows.map(([id,n])=>{
   const row=document.createElement("div");row.className="reward-chest-row";
   const item=game.world.items[id],label=document.createElement("span");label.textContent=item.name+" × "+n.toLocaleString();
   const take=amount=>{const qty=withdrawReward(game,id,amount);status.textContent=qty?"Withdrew "+qty+" × "+item.name:"No inventory space for "+item.name;draw();};
   const one=document.createElement("button"),many=document.createElement("button");for(const button of [one,many]){button.type="button";button.className="inventory-close";}
   one.textContent="Take 1";many.textContent="Take all";one.onclick=()=>take(1);many.onclick=()=>take(Infinity);
   const art=itemArtUrl(item,import.meta.url);
   if(art){const icon=document.createElement("img");icon.alt="";icon.width=28;icon.height=28;icon.src=art;row.append(icon);}
   row.append(label,one,many);return row;
  }));
  if(!rows.length){const empty=document.createElement("p");empty.textContent="Your reward chest is empty.";entries.append(empty);}
 }
 all.onclick=()=>{let total=0;for(const [id] of chestEntries(game))total+=withdrawReward(game,id);status.textContent=total?"Withdrew "+total+" items.":"No items fit in your inventory.";draw();};
 content.replaceChildren(intro,all,entries,status);draw();
}
