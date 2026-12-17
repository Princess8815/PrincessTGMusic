import {ensureItemArt} from "./item-art.js";
import {storeProducts} from "../../script/store-catalog.js";

export const ALBUM_PRICE=25;
const MAX_ALBUMS=500,idPattern=/^ptg_album_[a-z0-9-]{1,140}$/;
const catalogStates=new WeakMap();
const safeTitle=t=>typeof t==="string"?t.trim().replace(/\s+/g," ").slice(0,140):"";
function cover(url){
 try{const u=new URL(url);return u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<=1500?u.href:"";}catch{return "";}
}
export function albumItemsFromStore(entries){
 const out={};
 for(const [slug,data] of entries.slice(0,MAX_ALBUMS)){
  if(!/^[a-z0-9-]{1,140}$/.test(slug)||!storeProducts(slug,data).length)continue;
  const title=safeTitle(data.name)||slug;
  out["ptg_album_"+slug]={title,art:cover(data.coverUrl)};
 }
 return out;
}
export function albumItem(meta){
 const item={name:meta.title,icon:"💿",albumArt:meta.art,albumCollectible:true,category:"Collectible",stackLimit:1,maxStack:1,sellPrice:0,tradeable:false,source:"Willowfin General Store",description:"Collectible album by PrincessTG. In-game item only; no physical CD is ordered."};
 return ensureItemArt({album:item}).album;
}
async function publicStoreAlbums(){
 const [{db},{collection,getDocsFromServer,query,where,limit}]=await Promise.all([
  import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")
 ]);
 const published=query(collection(db,"albums"),where("store.sellable","==",true),limit(MAX_ALBUMS));
 const snap=await getDocsFromServer(published);
 return snap.docs.map(row=>[row.id,row.data()]);
}
export function ownedAlbumItems(features){
 const out={},raw=features?.albumItems;
 if(raw&&typeof raw==="object"&&!Array.isArray(raw))
  for(const [id,val] of Object.entries(raw).slice(0,MAX_ALBUMS)){
   if(!idPattern.test(id))continue;
   const title=safeTitle(val?.title);
   if(title)out[id]={title,art:cover(val.art)};
  }
 return out;
}
export function restoreAlbumItemDefinitions(world,features){
 for(const [id,meta] of Object.entries(ownedAlbumItems(features)))world.items[id]??=albumItem(meta);
}
export function restoreMissingAlbums(g){
 for(const id of Object.keys(ownedAlbumItems(g.featureState))){
  if(g.inventory.count(id)||g.bank?.stacks?.[id]||g.dungeonRewards?.[id])continue;
  // Older builds can drop an unfamiliar inventory entry. Restore only an
  // album already recorded in the separate collection ledger.
  g.dungeonRewards[id]=1;
 }
}
export async function refreshAlbumItems(world,load=publicStoreAlbums){
 let state=catalogStates.get(world);
 if(!state){state={items:{},checkedAt:0,request:null};catalogStates.set(world,state);}
 if(state.request)return state.request;
 if(Date.now()-state.checkedAt<30000)return state.items;
 const task=(async()=>{
  let timer;
  try{
   const rows=await Promise.race([load(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Album catalog timed out")),4500);})]);
   const next=albumItemsFromStore(rows);
   for(const id of Object.keys(state.items))if(!Object.hasOwn(next,id))delete world.shopStock[id];
   for(const [id,meta] of Object.entries(next)){
    world.items[id]=albumItem(meta);world.shopStock[id]={stock:1,price:ALBUM_PRICE};
   }
   state.items=next;state.checkedAt=Date.now();
   return next;
  }finally{clearTimeout(timer);}
 })();
 state.request=task;
 try{return await task;}finally{if(state.request===task)state.request=null;}
}
export function buyAlbumItem(g,id){
 const item=idPattern.test(id)?g.world.items[id]:null;
 if(!item?.albumCollectible||!g.world.shopStock[id]||g.inventory.isBusy?.())return "This album is not available right now.";
 const owned=ownedAlbumItems(g.featureState);
 if(owned[id]||g.inventory.count(id)||g.bank?.stacks?.[id]||g.dungeonRewards?.[id])return "You already collected this album.";
 if(Object.keys(owned).length>=MAX_ALBUMS)return "Your album collection is full.";
 if(!g.inventory.exchange([{id:"coin",quantity:ALBUM_PRICE}],[{id,quantity:1}]))return "Not enough village coins or inventory space.";
 g.featureState.albumItems={...owned,[id]:{title:item.name,art:item.albumArt}};
 void g.saves?.save?.();
 return "";
}
