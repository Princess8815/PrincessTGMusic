
import {showPackReveal,closePackReveal} from "./realm-pack-reveal.js";
import {watchSelfMembership} from "./staff-membership.js";
import {currentTier,upgradeDialog} from "./membership-ui.js";
import {tierLabel} from "./membership-presentation.mjs";
import {meetsTier} from "./membership-tiers.mjs";
import {REALM_PACKS} from "./realm-collectibles.mjs";
import {BY_ID} from "./realm-cards.js";
import {auth,db,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {collection,doc,onSnapshot,query,where} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {mergeTypes,validImage,validPrice} from "./starlight-model.mjs";
import {isGroveCollectible} from "./gilded-grove-collectible.mjs";
import {isElementalDragon,dragonPerksLabel} from "./starlight-dragons.mjs";
const $=id=>document.getElementById(id),list=$("sl-items"),status=$("sl-status"),endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/starlight/buy";
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
let items=[],types=mergeTypes([]),owned=new Set(),balance=null,selected="",loaded=false,busy=false,epoch=0,stops=[],catalogError=false,ownershipReady=false,page=0;const pageSize=12;let membership={ready:false};
function render(){
 if(auth.currentUser?.emailVerified&&!usingLocalFirebaseEmulators&&membership.uid===auth.currentUser.uid&&membership.ready){
  $("sl-member").textContent=tierLabel(currentTier(membership))+" member · purchases are saved to your account.";
 }
 const nav=$("sl-categories");nav.replaceChildren();
 const visible=types.filter(t=>t.id==="cards"||items.some(i=>i.typeId===t.id));
 if(selected&&!visible.some(t=>t.id===selected))selected="";
 for(const t of [{id:"",name:"All"},...visible]){const b=el("button",t.name);b.type="button";b.setAttribute("aria-pressed",String(selected===t.id));b.onclick=()=>{selected=t.id;page=0;render();};nav.append(b);}
 list.replaceChildren();
 if(!selected||selected==="cards"){for(const pack of REALM_PACKS){const card=el("article");card.className="sl-card";const title=el("h3",pack.name),art=el("img"),price=el("p",pack.price+" Star Coins"),b=el("button","Open booster");b.disabled=busy||!auth.currentUser?.emailVerified||usingLocalFirebaseEmulators||balance===null||balance<pack.price;b.onclick=()=>buyPack(pack);art.src="../assets/realm/pack-"+pack.id.replace(/^realm-/,"")+".svg";art.alt=pack.name+" illustrated foil wrapper";art.loading="lazy";art.style.objectFit="contain";card.append(art,title,el("p","5 Realm of Axolotls cards"),price,b);list.append(card);}}
 const filtered=items.filter(x=>(!selected||x.typeId===selected)&&validImage(x.image)&&validPrice(x.price)),pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.max(0,Math.min(page,pages-1));const pager=$("starlight-pages");pager.hidden=pages<=1;pager.querySelector("[data-page-prev]").disabled=page===0;pager.querySelector("[data-page-next]").disabled=page>=pages-1;pager.querySelector("[data-page-label]").textContent="Page "+(page+1)+" of "+pages+" · "+filtered.length+" items";
 for(const item of filtered.slice(page*pageSize,(page+1)*pageSize)){
  const card=el("article");card.className="sl-card"+(isElementalDragon(item)?" sl-dragon":"");const img=el("img");img.src=item.image;img.alt=item.name;img.loading="lazy";
  const price=el("p",item.price.toLocaleString()+" Star Coin"+(item.price===1?"":"s"));price.className="sl-cost";
  const isOwned=owned.has(item.id),eligible=!!auth.currentUser?.emailVerified&&!usingLocalFirebaseEmulators,ready=balance!==null&&ownershipReady;
  const exclusive=item.aqualilyExclusive===true,memberReady=membership.uid===auth.currentUser?.uid&&membership.ready,tier=currentTier(membership);
  const restricted=exclusive&&!meetsTier(tier,"aqualily"),offer=restricted&&!usingLocalFirebaseEmulators&&(!auth.currentUser||memberReady);
  const b=el("button",isOwned?"Owned":offer?"See Aqualily membership":!eligible?"Sign in / verify email":restricted?"Checking membership…":!ready?"Checking account…":balance<item.price?"Not enough Star Coins":"Buy collectible");
  b.type="button";b.disabled=busy||isOwned||(!offer&&(!eligible||restricted||!ready||balance<item.price));
  b.onclick=()=>offer?upgradeDialog("aqualily",{feature:"This collectible"}):buy(item);
  const details=el("p",isElementalDragon(item)?dragonPerksLabel:types.find(t=>t.id===item.typeId)?.name||"Collectible");
  if(exclusive)details.append(" · Aqualily and Marina exclusive");
  card.append(img,el("h3",item.name),details,price,b);list.append(card);
 }
 if(!busy&&!catalogError&&!status.dataset.purchase)status.textContent=!loaded?"Loading the catalog…":!items.length?"No collectibles listed yet. Check back soon.":"";
}
async function buy(item){
 const user=auth.currentUser;if(!user||busy||owned.has(item.id))return;
 if(item.aqualilyExclusive===true&&(membership.uid!==user.uid||!meetsTier(currentTier(membership),"aqualily"))){upgradeDialog("aqualily",{feature:"This collectible"});return;}
 if(!confirm("Buy "+item.name+" for "+item.price.toLocaleString()+" Star Coins?"))return;
 const current=epoch;busy=true;delete status.dataset.purchase;status.textContent="Confirming purchase…";render();
 try{const idToken=await user.getIdToken();if(current!==epoch)return;
  const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,itemId:item.id,expectedPrice:item.price})});
  const data=await res.json();if(current!==epoch)return;if(!res.ok)throw Error(data.error||"Purchase unavailable.");
  owned.add(item.id);if(Number.isSafeInteger(data.balance))balance=data.balance;
  status.textContent=data.alreadyOwned?"You already own this collectible. No coins charged.":"Purchased "+item.name+"! Added to your collection.";
 }catch(e){if(current===epoch)status.textContent=e.message||"Purchase unavailable. Retry to check ownership.";}
 finally{if(current===epoch){busy=false;status.dataset.purchase="1";render();}}
}
onSnapshot(collection(db,"starlightTypes"),s=>{types=mergeTypes(s.docs.map(d=>({...d.data(),id:d.id})));render();},()=>{});
onSnapshot(query(collection(db,"starlightItems"),where("active","==",true)),s=>{items=s.docs.map(d=>({...d.data(),id:d.id})).filter(i=>!isGroveCollectible(i.id)).sort((a,b)=>a.name.localeCompare(b.name));loaded=true;catalogError=false;render();},()=>{catalogError=true;status.textContent="Catalog unavailable. Check Firestore rules and reload.";});
watchSelfMembership(s=>{membership=s;render();});
onAuthStateChanged(auth,user=>{
 const current=++epoch;closePackReveal();stops.forEach(s=>s());stops=[];owned=new Set();balance=null;ownershipReady=false;busy=false;delete status.dataset.purchase;
 $("sl-login").hidden=!!user||usingLocalFirebaseEmulators;
 $("sl-member").textContent=usingLocalFirebaseEmulators?"Select Live Firebase in Settings to spend your real Star Coins.":!user?"Sign in to buy collectibles.":!user.emailVerified?"Verify your email before buying.":"Your purchases are saved to your account.";
 render();if(!user||usingLocalFirebaseEmulators)return;
 stops.push(onSnapshot(doc(db,"users",user.uid,"wallets","starCoins"),{includeMetadataChanges:true},s=>{if(current!==epoch||s.metadata.fromCache||s.metadata.hasPendingWrites)return;balance=s.data()?.balance??0;render();},()=>{balance=null;render();}));
 stops.push(onSnapshot(collection(db,"users",user.uid,"starlightCollectibles"),{includeMetadataChanges:true},s=>{if(current!==epoch||s.metadata.fromCache||s.metadata.hasPendingWrites)return;owned=new Set(s.docs.map(d=>d.id));ownershipReady=true;render();},()=>{ownershipReady=false;render();}));
});
$("starlight-pages").querySelector("[data-page-prev]").onclick=()=>{page--;render();};$("starlight-pages").querySelector("[data-page-next]").onclick=()=>{page++;render();};
$("sl-login").onclick=()=>$("auth-open")?.click();render();

async function buyPack(pack){
 const user=auth.currentUser;if(!user||busy)return;
 const key="realm-pending-pack:"+user.uid+":"+pack.id;let requestId=localStorage.getItem(key);
 if(!confirm(requestId?"Retry the previous pack purchase?":"Buy "+pack.name+" for "+pack.price+" Star Coins?"))return;
 if(!requestId){requestId=crypto.randomUUID();localStorage.setItem(key,requestId);}
 const current=epoch;busy=true;render();
 try{const idToken=await user.getIdToken();if(current!==epoch)return;const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,itemId:pack.id,expectedPrice:pack.price,requestId})});const data=await res.json();if(!res.ok)throw Error(data.error||"Pack unavailable.");if(!Array.isArray(data.cards)||data.cards.length!==5||data.cards.some(id=>!BY_ID[id]))throw Error("Pack receipt missing or invalid.");localStorage.removeItem(key);if(current!==epoch)return;if(Number.isSafeInteger(data.balance))balance=data.balance;status.textContent="Pack opened: "+data.cards.map(id=>BY_ID[id]?.name||id).join(", ")+". Refresh Realm of Axolotls to use them.";try{showPackReveal(pack,data.cards);}catch(e){console.warn("Pack reveal unavailable",e);}
 }catch(e){if(current===epoch)status.textContent=e.message+" Retry the same purchase to recover its receipt.";}
 finally{if(current===epoch){busy=false;status.dataset.purchase="1";render();}}
}
