import {ARCANE_RUNES,ARCANE_SKILL,ESSENCE,LAW_RUNE,altarUpgrades,itemMembershipRestriction} from "./arcane-catalog.js";
export {registerArcaneItems} from "./arcane-catalog.js";
function altarRestriction(game,r,level,atCenter) {
 if(!r||!game.active||!atCenter?.())return "Reach the center of this altar to craft.";
 if(game.saves?.blocked||game.saves?.deathPending||game.saves?.bankPending||game.dying||game.player.mount)return "You cannot craft right now.";
 if(itemMembershipRestriction(game.world.items[r.rune],game.player)||r.memberOnly&&game.player.paidMembership!==true)return "Paid membership required.";
 if((game.player.skills?.[ARCANE_SKILL]?.level??1)<level)return "Arcane Crafting level "+level+" required.";
 return "";
}
export function craftAltarRunes(game,type,amount,atCenter,recipe=type){
 // Law is made at the Earth altar, not at a separate (placeable) altar.
 const r=recipe==="law"&&type===LAW_RUNE.altar?LAW_RUNE:recipe===type&&Object.hasOwn(ARCANE_RUNES,type)?ARCANE_RUNES[type]:null;
 const reason=altarRestriction(game,r,r?.level,atCenter);
 if(reason)return {ok:false,reason};
 if(!Number.isInteger(amount)||amount<1||amount>100)return {ok:false,reason:"Choose a valid amount of rune essence."};
 if(game.inventory.count(ESSENCE)<amount)return {ok:false,reason:"Not enough rune essence."};
 if(!game.inventory.exchange([{id:ESSENCE,quantity:amount}],[{id:r.rune,quantity:amount}]))return {ok:false,reason:"Not enough inventory space."};
 const gain=game.gainXp(ARCANE_SKILL,r.xp*amount);
 return {ok:true,message:amount+" "+r.name+" rune"+(amount===1?"":"s")+" crafted"+(gain?" · +"+gain.amount+" XP":"")};
}
export function attuneStaff(game,type,id,atCenter){
 const r=Object.hasOwn(ARCANE_RUNES,type)?ARCANE_RUNES[type]:null,items=game.world.items,upgrade=r&&altarUpgrades(items,type).find(row=>row.id===id);
 if(!upgrade)return {ok:false,reason:"This staff is not attuned at that altar."};
 const reason=altarRestriction(game,r,upgrade.level,atCenter)||itemMembershipRestriction(items[id],game.player);
 if(reason)return {ok:false,reason};
 if(!game.inventory.count(upgrade.base))return {ok:false,reason:"Bring the unenchanted "+items[upgrade.base].name+" in your inventory."};
 if(game.inventory.count(r.rune)<upgrade.cost)return {ok:false,reason:"Requires "+upgrade.cost+" "+r.name+" runes."};
 if(!game.inventory.exchange([{id:upgrade.base,quantity:1},{id:r.rune,quantity:upgrade.cost}],[{id,quantity:1}]))return {ok:false,reason:"Not enough inventory space."};
 const gain=game.gainXp(ARCANE_SKILL,upgrade.xp);
 return {ok:true,message:items[id].name+(gain?" · +"+gain.amount+" XP":"")};
}
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
export function openArcaneCrafting(game,type,{atCenter}={}){
 const r=Object.hasOwn(ARCANE_RUNES,type)?ARCANE_RUNES[type]:null;if(!r||!game.active||document.querySelector("dialog[open]"))return false;
 // Only call from the altar-center interaction. Revalidate the originating location for every action.
 const scene=game.scene,{x,y}=game.player,canReach=typeof atCenter==="function"?atCenter:()=>game.scene===scene&&Math.hypot(game.player.x-x,game.player.y-y)<4;
 if(!canReach())return false;
 game.clearKeys?.();
 const d=node("dialog",null,"game-dialog"),heading=node("h2",r.name+" Altar"),intro=node("p"),status=node("p"),actions=node("div",null,"production-tabs"),upgrades=node("div",null,"production-content");
 d.id="arcane-crafting-dialog";d.setAttribute("aria-label",r.name+" Altar");d.style.cssText="width:min(610px,92vw);max-height:82dvh;overflow:auto";
 heading.style.color=r.color;status.setAttribute("role","status");
 function button(label,key,action){const b=node("button",label,"inventory-close");b.type="button";b.dataset.controllerKey=key;b.onclick=action;return b;}
 const close=button("Close","arcane:close",()=>d.close());d.append(heading,intro,status,actions,upgrades,close);
 const runeCount=()=>Math.min(100,game.inventory.count(ESSENCE));
 function report(result) {status.textContent=result.ok?result.message:result.reason;if(result.ok)game.skillsHUD?.render();draw();}
 function draw(){
  const focus=document.activeElement?.dataset.controllerKey,level=game.player.skills?.[ARCANE_SKILL]?.level??1,items=game.world.items,count=runeCount();
  const denied=altarRestriction(game,r,r.level,canReach);
  intro.textContent="Arcane Crafting "+level+" · "+count+" essence · "+game.inventory.count(r.rune)+" "+r.name+" runes. One essence makes one rune ("+r.xp+" base XP)."+(denied?" "+denied:"");
  actions.replaceChildren();
  for(const [key,label,n] of [["one","Craft 1",1],["five","Craft 5",5],["all","Craft all ("+count+")",count]]){
   const b=button(label,"arcane:"+key,()=>report(craftAltarRunes(game,type,key==="all"?runeCount():n,canReach)));b.disabled=Boolean(denied)||n<1||n>count;actions.append(b);
  }
  if(type===LAW_RUNE.altar){
   const lawDenied=altarRestriction(game,LAW_RUNE,LAW_RUNE.level,canReach);
   actions.append(node("p","Law Runes · Arcane Crafting "+LAW_RUNE.level+" · "+game.inventory.count(LAW_RUNE.rune)+" owned."+ (lawDenied?" "+lawDenied:"")));
   for(const [key,label,n] of [["one","Craft 1 Law Rune",1],["all","Craft all as Law Runes ("+count+")",count]]){
    const b=button(label,"arcane:law:"+key,()=>report(craftAltarRunes(game,type,key==="all"?runeCount():n,canReach,"law")));b.disabled=Boolean(lawDenied)||n<1;actions.append(b);
   }
  }
  upgrades.replaceChildren(node("h3","Attune a staff"));
  for(const row of altarUpgrades(items,type)){
   const box=node("div",null,"production-row"),label=node("strong",items[row.base].name);
   const needs=altarRestriction(game,r,row.level,canReach)||(!game.inventory.count(row.base)?"Bring this staff in your inventory.":game.inventory.count(r.rune)<row.cost?"Not enough runes.":"");
   const b=button("Attune "+items[row.base].name,"arcane:staff:"+row.id,()=>report(attuneStaff(game,type,row.id,canReach)));b.disabled=!!needs;
   box.append(label,node("p","Level "+row.level+" · "+row.cost+" "+r.name+" runes · "+row.xp+" base XP"+(needs?" · "+needs:"")),b);upgrades.append(box);
  }
  if(focus){const preferred=[...d.querySelectorAll("button")].find(b=>b.dataset.controllerKey===focus&&!b.disabled);(preferred??d.querySelector("button:not(:disabled)"))?.focus({preventScroll:true});}
 }
 d.addEventListener("close",()=>{d.remove();game.canvas?.focus();},{once:true});
 draw();document.body.append(d);d.showModal();return true;
}
