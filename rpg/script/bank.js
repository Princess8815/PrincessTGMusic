import {itemArtUrl} from "./item-art.js";
import {moonlightArtIcon} from "./moonlight-claw-catalog.js";
import {cropItemIcon} from "./crop-item-icons.js";
import {itemCategory} from "./item-categories.js";
import {isQuestItem} from "./item-stacking.js";
import {claimDungeonRewards} from "./fisher-quest.js";
import {ItemContextMenu} from "./item-context-menu.js";
import {ItemTooltip} from "./equipment-stats.js";
export const BANK_INITIAL=100,BANK_STEP=25,BANK_MAX=500;
const STACK_MAX=1000000000;
export function bankPrice(capacity){return 1000*(1+(capacity-BANK_INITIAL)/BANK_STEP);}
export function restoreBank(raw,items){const capacity=Number.isInteger(raw?.capacity)&&raw.capacity>=BANK_INITIAL&&raw.capacity<=BANK_MAX&&(raw.capacity-BANK_INITIAL)%BANK_STEP===0?raw.capacity:BANK_INITIAL;const stacks={};for(const [id,n] of Object.entries(raw?.stacks??{}))if(Object.hasOwn(items,id)&&Number.isSafeInteger(n)&&n>0&&n<=STACK_MAX&&Object.keys(stacks).length<capacity)stacks[id]=n;return {capacity,stacks};}
const transferBlocked=g=>Boolean(g.saves?.bankPending||g.saves?.deathPending||g.saves?.resetting||g.saves?.blocked);
export function bankDeposit(game,id,n){if(isQuestItem(id,game.world.items[id]))return "Quest items cannot be banked.";const b=game.bank;if(transferBlocked(game))return "Bank is busy. Try again after saving.";if(!Number.isSafeInteger(n)||n<1||!Object.hasOwn(game.world.items,id)||game.inventory.count(id)<n)return "Not enough items.";if(!b.stacks[id]&&Object.keys(b.stacks).length>=b.capacity)return "Bank is full.";if((b.stacks[id]??0)+n>STACK_MAX)return "Stack limit reached.";if(!game.inventory.exchange([{id,quantity:n}],[]))return "Deposit failed.";b.stacks[id]=(b.stacks[id]??0)+n;return "";}
export function bankWithdraw(game,id,n){const b=game.bank;if(transferBlocked(game))return "Bank is busy. Try again after saving.";if(!Number.isSafeInteger(n)||n<1||(b.stacks[id]??0)<n)return "Not enough items.";if(!game.inventory.add(id,n))return "Not enough inventory space.";b.stacks[id]-=n;if(!b.stacks[id])delete b.stacks[id];return "";}
// Plan all deposits before changing either inventory or bank. Existing stacks
// have priority even when the bank is full; nothing is discarded.
export function depositAll(game){
 if(transferBlocked(game))return {moved:0,left:0,error:"Bank is busy. Try again after saving."};
 const b=game.bank,counts=new Map();for(const s of game.inventory.slots.slice(0,game.inventory.unlockedSlots))if(s&&Object.hasOwn(game.world.items,s.id)&&!isQuestItem(s.id,game.world.items[s.id]))counts.set(s.id,(counts.get(s.id)??0)+s.quantity);
 const ordered=[...counts].sort(([a],[z])=>Number(Boolean(b.stacks[z]))-Number(Boolean(b.stacks[a]))),next={...b.stacks},cost=[];let moved=0,left=0;
 for(const [id,n] of ordered){const existing=next[id]??0,room=existing||Object.keys(next).length<b.capacity?STACK_MAX-existing:0,qty=Math.min(n,Math.max(0,room));if(qty){next[id]=existing+qty;cost.push({id,quantity:qty});moved+=qty;}left+=n-qty;}
 if(cost.length&&!game.inventory.exchange(cost,[]))return {moved:0,left:moved+left,error:"Deposit failed."};
 b.stacks=next;return {moved,left,error:""};
}
export function bankTransfer(game,id,requested,deposit){
 if(transferBlocked(game))return {moved:0,error:"Bank is busy. Try again after saving."};
 if(!Object.hasOwn(game.world.items,id)||!(requested===Infinity||Number.isSafeInteger(requested)&&requested>0))return {moved:0,error:"Choose a positive quantity."};
 if(deposit&&isQuestItem(id,game.world.items[id]))return {moved:0,error:"Quest items cannot be banked."};
 const b=game.bank,available=deposit?game.inventory.count(id):(b.stacks[id]??0),wanted=Math.min(requested,available);
 if(!wanted)return {moved:0,error:"No items to transfer."};
 const room=deposit?(b.stacks[id]||Object.keys(b.stacks).length<b.capacity?STACK_MAX-(b.stacks[id]??0):0):game.inventory.capacityFor(id);
 const n=Math.min(wanted,Math.max(0,room));if(!n)return {moved:0,error:deposit?"Bank is full or stack limit reached.":"Inventory is full."};
 const error=(deposit?bankDeposit:bankWithdraw)(game,id,n);return {moved:error?0:n,error,partial:!error&&n<wanted};
}
export const BANK_FILTERS=["All","Gear","Weapons","Armor","Tools","Ammo","Resources","Rocks","Trees","Plants","Bars","Food","Supplies","Currency","Misc"];
export function bankGroup(id,item){if(item.category==="Food")return ["Resources","Food"];return itemCategory(id,item);}
export function bankEntries(bank,items,filter="All",search="",sort="default"){
 const q=search.trim().toLowerCase(),entries=Object.entries(bank.stacks).filter(([id,n])=>Object.hasOwn(items,id)&&n>0).filter(([id])=>{const [group,sub]=bankGroup(id,items[id]);return (filter==="All"||filter==="Gear"&&group==="Equipment"||filter===group||filter===sub)&&(!q||items[id].name.toLowerCase().includes(q)||id.includes(q));});
 const name=(a,z)=>items[a[0]].name.localeCompare(items[z[0]].name)||a[0].localeCompare(z[0]);if(sort==="name")entries.sort(name);else if(sort==="name-desc")entries.sort((a,z)=>name(z,a));else if(sort==="quantity")entries.sort((a,z)=>z[1]-a[1]||name(a,z));else if(sort==="category")entries.sort((a,z)=>bankGroup(a[0],items[a[0]]).join("/").localeCompare(bankGroup(z[0],items[z[0]]).join("/"))||name(a,z));return entries;
}
// Rebuild only on explicit filter/sort changes. Transactions never compact
// the physical slots or move the selected slot to a different position.
export function stableBankSlots(previous,entries,capacity=0,reset=false){
 const byId=new Map(entries),slots=reset?entries.map(([id])=>id):previous.map(id=>byId.has(id)?id:null);
 const present=new Set(slots);
 for(const [id] of entries)if(!present.has(id)){const hole=slots.indexOf(null);if(hole<0)slots.push(id);else slots[hole]=id;present.add(id);}
 while(slots.length<capacity)slots.push(null);return slots;
}
const uiCache=new WeakMap();
const element=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,action,cls)=>{const b=element("button",text,cls);b.type="button";b.onclick=action;return b;};
function select(rows,value,label,change){const el=element("select");el.setAttribute("aria-label",label);for(const [v,name] of rows){const o=element("option",name);o.value=v;el.append(o);}el.value=value;el.onchange=()=>change(el.value);return el;}
function slotIcon(item,id){const icon=element("span",item.icon??"?", "bank-slot-icon");icon.setAttribute("aria-hidden","true");const cropIcon=moonlightArtIcon(item.moonlightPlush)??cropItemIcon(id);if(cropIcon)icon.replaceChildren(cropIcon);else if(item.iconAsset||item.albumArt){const img=element("img");img.alt="";img.src=itemArtUrl(item,import.meta.url);img.onerror=()=>{icon.textContent=item.icon??"?";};icon.replaceChildren(img);}return icon;}
function compactCount(n){return n>=1000000?(Math.floor(n/100000)/10)+"M":n>=10000?(Math.floor(n/100)/10)+"K":String(n);}
export function renderBank(game,content){
 const dialog=content.closest("dialog"),b=game.bank,items=game.world.items;
 let ui=uiCache.get(dialog);if(!ui){const tooltip=new ItemTooltip(dialog,"bank-item-tooltip");ui={tooltip,menu:new ItemContextMenu(dialog,tooltip,"bank-item-context")};uiCache.set(dialog,ui);}
 ui.menu.close();ui.tooltip.hide();const prefs=game.bankView??={filter:"All",sort:"default",search:"",quantity:"1",custom:10};let vaultPositions=[],lastView="";
 content.replaceChildren();content.classList.add("production-content");
 const shell=element("div",undefined,"bank-shell");content.append(shell);
 const top=element("div",undefined,"bank-top"),heading=element("strong"),capacity=element("progress");capacity.max=b.capacity;capacity.setAttribute("aria-label","Bank capacity used");const upgrade=button("",async()=>{if(transferBlocked(game)||b.capacity>=BANK_MAX)return;if(!confirm("Spend "+bankPrice(b.capacity).toLocaleString()+" Star Coins for 25 more bank slots?"))return;const statusBefore=status;upgrade.disabled=true;const result=await game.saves.buyBankSlots();game.notify(result);if(dialog.open&&shell.isConnected){statusBefore.textContent=result;draw();}});
 top.append(heading,capacity,upgrade);shell.append(top);
 const toolbar=element("div",undefined,"bank-toolbar"),search=element("input");search.type="search";search.placeholder="Search bank…";search.setAttribute("aria-label","Search bank");search.value=prefs.search;search.oninput=()=>{prefs.search=search.value;draw();};
 const filter=select(BANK_FILTERS.map(v=>[v,v]),prefs.filter,"Filter bank by item type",v=>{prefs.filter=v;draw();});const sort=select([["default","Bank order"],["name","Name A–Z"],["name-desc","Name Z–A"],["quantity","Largest stacks"],["category","Item type"]],prefs.sort,"Sort bank",v=>{prefs.sort=v;draw();});toolbar.append(search,filter,sort);shell.append(toolbar);
 const controls=element("div",undefined,"bank-quantity"),quantityLabel=element("span","Quantity:"),custom=element("input");custom.type="number";custom.min=1;custom.max=STACK_MAX;custom.step=1;custom.value=prefs.custom;custom.setAttribute("aria-label","Custom transfer quantity");custom.oninput=()=>{const n=custom.valueAsNumber;if(Number.isSafeInteger(n)&&n>=1&&n<=STACK_MAX){prefs.custom=n;prefs.quantity="X";updateQuantity();}};const modes=["1","5","10","X","All"];const qButtons=modes.map(q=>button(q,()=>{prefs.quantity=q;updateQuantity();if(q==="X"&&!game.gamepad?.active)custom.focus();}));const updateQuantity=()=>qButtons.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(modes[i]===prefs.quantity)));controls.append(quantityLabel,...qButtons,custom);updateQuantity();shell.append(controls);
 const columns=element("div",undefined,"bank-columns"),vault=element("section",undefined,"bank-vault"),bag=element("section",undefined,"bank-bag"),vaultTitle=element("h4","Bank storage"),bagTitle=element("h4"),vaultGrid=element("div",undefined,"bank-grid"),bagGrid=element("div",undefined,"bank-inventory-grid"),empty=element("p",undefined,"bank-empty");vaultGrid.setAttribute("aria-label","Bank item slots");bagGrid.setAttribute("aria-label","Inventory item slots");vault.append(vaultTitle,empty,vaultGrid);
 const depositButton=button("Deposit All",()=>{const r=depositAll(game);status.textContent=r.error||(r.moved?"Deposited "+r.moved.toLocaleString()+" items."+(r.left?" "+r.left.toLocaleString()+" left in inventory (bank full or stack limit).":""):"Nothing could be deposited.");draw();},"bank-deposit-all");bag.append(bagTitle,bagGrid,depositButton,element("p","Equipped items and quest items stay in your inventory.","bank-hint"));columns.append(vault,bag);shell.append(columns);
 const status=element("p","Click a slot to transfer. Right-click for more quantities.","bank-status");status.setAttribute("role","status");shell.append(status);
 function chosen(){return prefs.quantity==="All"?Infinity:prefs.quantity==="X"?custom.valueAsNumber:Number(prefs.quantity);}
 function transfer(id,qty,deposit){const result=bankTransfer(game,id,qty,deposit);status.textContent=result.error||((deposit?"Deposited ":"Withdrew ")+result.moved.toLocaleString()+" × "+items[id].name+(result.partial?" (as many as fit).":"."));draw();}
 function makeSlot(id,n,deposit,locked=false,index=0){
  const slot=element("button",undefined,"bank-slot"+(locked?" bank-slot-locked":""));slot.type="button";slot.dataset.controllerKey=(deposit?"bank-bag:":"bank-vault:")+index;
  if(!id){slot.disabled=locked;slot.dataset.emptySlot="true";slot.setAttribute("aria-label",locked?"Locked inventory slot":"Empty slot");if(locked)slot.textContent="🔒";return slot;}
  const item=items[id],verb=deposit?"Deposit":"Withdraw";slot.append(slotIcon(item,id),element("span",compactCount(n),"bank-slot-count"));slot.setAttribute("aria-label",item.name+", "+n.toLocaleString()+". "+verb);slot.onclick=()=>transfer(id,chosen(),deposit);slot.addEventListener("rpg-transfer-all",()=>transfer(id,Infinity,deposit));
  ui.tooltip.bind(slot,item,n);const actions=[1,5,10,"X","All"].map(q=>({label:verb+" "+q+(q==="X"?" ("+prefs.custom+")":""),action:()=>transfer(id,q==="All"?Infinity:q==="X"?prefs.custom:q,deposit)}));ui.menu.bind(slot,actions);
  return slot;
 }
 function draw(){
  claimDungeonRewards(game);
  ui.menu.close();ui.tooltip.hide();const count=Object.keys(b.stacks).length;heading.textContent=count+" / "+b.capacity+" bank slots";capacity.max=b.capacity;capacity.value=count;upgrade.textContent=b.capacity>=BANK_MAX?"Maximum capacity":" +25 slots · "+bankPrice(b.capacity).toLocaleString()+" ★";upgrade.disabled=b.capacity>=BANK_MAX||!game.saves?.uid||transferBlocked(game);
  const results=bankEntries(b,items,prefs.filter,prefs.search,prefs.sort),filtered=prefs.filter!=="All"||Boolean(prefs.search.trim()),scroll=vaultGrid.scrollTop;
  vaultTitle.textContent=filtered?"Bank storage · "+results.length+" matches":"Bank storage";empty.hidden=true;
  const viewKey=JSON.stringify([prefs.filter,prefs.search,prefs.sort]),byId=new Map(results);vaultPositions=stableBankSlots(vaultPositions,results,filtered?0:b.capacity,viewKey!==lastView);lastView=viewKey;const slots=vaultPositions.map((id,i)=>makeSlot(id,id?byId.get(id):0,false,false,i));vaultGrid.replaceChildren(...slots);vaultGrid.scrollTop=scroll;
  const inv=game.inventory;bagTitle.textContent="Inventory · "+inv.slots.slice(0,inv.unlockedSlots).filter(Boolean).length+" / "+inv.unlockedSlots;
  const bagScroll=bagGrid.scrollTop;bagGrid.replaceChildren(...inv.slots.slice(0,inv.unlockedSlots).map((s,i)=>makeSlot(s?.id,s?.quantity??0,true,false,i)));bagGrid.scrollTop=bagScroll;depositButton.dataset.controllerKey="bank-deposit-all";depositButton.setAttribute("aria-disabled",String(transferBlocked(game)||!inv.slots.slice(0,inv.unlockedSlots).some(Boolean)));
 }
 draw();
}
