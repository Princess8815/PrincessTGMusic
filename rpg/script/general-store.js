import {itemArtUrl} from "./item-art.js";
import {buyAlbumItem,ownedAlbumItems,refreshAlbumItems} from "./album-items.js";
import {cropItemIcon} from "./crop-item-icons.js";
import {isQuestItem} from "./item-stacking.js";
import {ItemTooltip} from "./equipment-stats.js";
import {seedGrowthText,seedDescription} from "./seed-info.js";
const storeTooltips=new WeakMap();
export const SHOP_CATEGORIES=["All","Archery","Fishing","Tools","Seeds","Food","Materials","Albums","Other"];
export function shopCategory(id,item){
 if(item.albumCollectible)return "Albums";
 if(/bow|arrow|feather/.test(id))return "Archery";
 if(item.fishingMethod||/fishing_rod|_bait|_hook|line_float|line_sinker|line_spinner|harpoon/.test(id))return "Fishing";
 if(item.category==="Seed"||id.endsWith("_seed"))return "Seeds";
 if(item.category==="Food")return "Food";
 if(item.category==="Tool"||item.category==="Weapon"||item.category==="Armor")return "Tools";
 if(["Material","Supply","Bar","Ore"].includes(item.category))return "Materials";
 return "Other";
}
const BASE_SELL=new Set(["wood","stone","stick","slime","oak_log","pine_log","tin_ore","copper_ore","iron_ore","coal","berry","raw_shrimp","raw_trout","raw_salmon"]);
export function sellPrice(id,item){return isQuestItem(id,item)||id==="coin"?0:Number.isInteger(item.sellPrice)?item.sellPrice:BASE_SELL.has(id)?1:0;}
function tile(item,qty,price,action,enabled,click,tooltip,id){
 const b=document.createElement("button");b.type="button";b.className="trade-tile";b.setAttribute("aria-disabled",String(!enabled));
 const icon=document.createElement("span");icon.className="trade-icon";
 const cropIcon=cropItemIcon(id);if(cropIcon)icon.append(cropIcon);else if(item.iconAsset||item.albumArt){const img=document.createElement("img");img.alt="";img.referrerPolicy="no-referrer";img.src=itemArtUrl(item,import.meta.url);img.onerror=()=>{icon.textContent=item.icon??"?"};icon.append(img);}else icon.textContent=item.icon??"?";
 const name=document.createElement("strong");name.textContent=item.name;
 const count=document.createElement("small");count.textContent="×"+qty+" · "+(price?price+" coin"+(price===1?"":"s"):"Not for sale");
 b.title=action+" "+item.name;b.append(icon,name,count);
 const info=seedDescription(item);if(info){const growth=document.createElement("small");growth.className="seed-growth-summary";growth.textContent=seedGrowthText(item);b.append(growth);b.setAttribute("aria-label",action+" "+item.name+" · "+count.textContent+" · "+info);}
 if(tooltip){b.removeAttribute("title");tooltip.bind(b,item,qty);}
 b.onclick=()=>{if(enabled)click();};return b;
}
export function renderGeneralStore(g,content,stockLeft,buyItem,shopDay){
 const dialog=content.closest("dialog");let tooltip=dialog&&storeTooltips.get(dialog);if(dialog&&!tooltip){tooltip=new ItemTooltip(dialog,"store-item-tooltip");storeTooltips.set(dialog,tooltip);}tooltip?.hide();
 content.replaceChildren();const wallet=document.createElement("p"),qty=document.createElement("select"),status=document.createElement("p"),layout=document.createElement("div");layout.className="trade-layout";
 for(const n of [1,5,10,"all"]){const o=document.createElement("option");o.value=n;o.textContent=n==="all"?"All":"×"+n;qty.append(o);}
 const controls=document.createElement("label");controls.textContent="Trade amount ";controls.append(qty);status.setAttribute("role","status");
 const side=(name)=>{const box=document.createElement("section"),h=document.createElement("h3"),grid=document.createElement("div");grid.className="trade-grid";h.textContent=name;box.append(h,grid);layout.append(box);return grid;};
 const left=side("Your inventory · Sell"),right=side("Store inventory · Buy");
 const filters=document.createElement("div");filters.className="store-filters";const category=document.createElement("select"),search=document.createElement("input");category.setAttribute("aria-label","Store category");search.type="search";search.placeholder="Search store";search.setAttribute("aria-label","Search store");for(const name of SHOP_CATEGORIES){const o=document.createElement("option");o.value=name;o.textContent=name;category.append(o);}category.value=g.shopCategory??"All";search.value=g.shopSearch??"";filters.append(category,search);right.before(filters);category.onchange=()=>{g.shopCategory=category.value;draw();};search.oninput=()=>{g.shopSearch=search.value;draw();};
 function draw(){const scrollTop=dialog?.scrollTop??0,leftScroll=left.scrollTop,rightScroll=right.scrollTop;tooltip?.hide();wallet.textContent="Village coins: "+g.inventory.count("coin").toLocaleString()+" · Stock resets at 6 AM";left.replaceChildren();right.replaceChildren();
  const amount=(max)=>Math.min(max,qty.value==="all"?max:Number(qty.value));
  const enableAll=b=>{b.addEventListener("rpg-transfer-all",()=>{const previous=qty.value;try{qty.value="all";b.click();}finally{qty.value=previous;}});return b;};
  const finish=msg=>{status.textContent=msg;g.notify(msg);g.audio.playEffect("select");draw();};
  for(const [index,s] of g.inventory.slots.slice(0,g.inventory.unlockedSlots).entries()){
   if(!s){const empty=document.createElement("button");empty.type="button";empty.className="trade-tile trade-empty";empty.dataset.controllerKey="shop-sell:"+index;empty.dataset.emptySlot="true";empty.setAttribute("aria-disabled","true");empty.setAttribute("aria-label","Empty inventory slot "+(index+1));empty.textContent="—";left.append(empty);continue;}
   const item=g.world.items[s.id],price=sellPrice(s.id,item);
   const sell=enableAll(tile(item,s.quantity,price,"Sell",price>0,()=>{const n=amount(g.inventory.slots[index]?.id===s.id?g.inventory.slots[index].quantity:0);if(!n||!g.inventory.exchange([{id:s.id,quantity:n}],[{id:"coin",quantity:n*price}])){status.textContent="Not enough room for your coins.";return;}finish("Sold "+n+" "+item.name+".");},tooltip,s.id));sell.dataset.controllerKey="shop-sell:"+index;left.append(sell);
  }
  const albumOwned=ownedAlbumItems(g.featureState);
  for(const [id,s] of Object.entries(g.world.shopStock).filter(([id])=>g.world.items[id]).filter(([id])=>{const item=g.world.items[id];return (category.value==="All"||shopCategory(id,item)===category.value)&&(!search.value.trim()||item.name.toLowerCase().includes(search.value.trim().toLowerCase()));}).sort(([a],[b])=>SHOP_CATEGORIES.indexOf(shopCategory(a,g.world.items[a]))-SHOP_CATEGORIES.indexOf(shopCategory(b,g.world.items[b]))||g.world.items[a].name.localeCompare(g.world.items[b].name))){const stock=stockLeft(g,id),item=g.world.items[id],bundle=s.bundle??1,price=s.price*bundle,already=item.albumCollectible&&Object.hasOwn(albumOwned,id);const buy=enableAll(tile(bundle>1?{...item,name:item.name+" (×"+bundle+" pack)"}:item,Math.floor(stock/bundle),price,"Buy",!already&&stock>=bundle&&g.inventory.count("coin")>=price,()=>{if(item.albumCollectible){const error=buyAlbumItem(g,id);if(error){status.textContent=error;return;}finish(item.name+" added to your album collection.");return;}const n=bundle*amount(Math.floor(Math.min(stockLeft(g,id),Math.floor(g.inventory.count("coin")/s.price),g.inventory.capacityFor(id))/bundle));if(!n||!g.inventory.exchange([{id:"coin",quantity:n*s.price}],[{id,quantity:n}])){status.textContent="Not enough coins or inventory space.";return;}const day=shopDay(g.clock.minutes);if(g.shopPurchases?.day!==day)g.shopPurchases={day};g.shopPurchases[id]=(g.shopPurchases[id]??0)+n;finish("Bought "+n+" "+item.name+".");},tooltip,id));if(already)buy.querySelector("small").textContent="Collected";buy.dataset.controllerKey="shop-buy:"+id;right.append(buy);}
  left.scrollTop=leftScroll;right.scrollTop=rightScroll;if(dialog)dialog.scrollTop=scrollTop;
 }
 qty.onchange=draw;content.append(wallet,controls,layout,status);draw();
 const openedWorld=g.world;void refreshAlbumItems(openedWorld).then(()=>{if(g.world===openedWorld&&layout.isConnected&&dialog?.open)draw();}).catch(()=>{if(layout.isConnected&&dialog?.open)status.textContent="The album catalog is unavailable. Reopen the shop to retry.";});
}
