import {GROVE_AXOLOTL} from "../../script/gilded-grove-collectible.mjs";
import {regionFor} from "./world.js";
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/starlight/buy";
function canShop(g){return g.active&&g.player.paidMembership===true&&g.player.mapId==="outside"&&regionFor(g.world,g.player.x,g.player.y)?.id==="gilded-grove"&&!g.saves?.blocked;}
export function openGroveShop(g){
 if(!canShop(g))return;
 const hud=g.servicesHUD,s=g.saves,item=GROVE_AXOLOTL;
 if(!hud.open({name:"Gilded Grove Collectibles",heading:"An extraordinary treasure",empty:""},"grove-shop"))return;
 const card=document.createElement("div");card.className="grove-shop-card";
 const image=document.createElement("img");image.src=item.image;image.alt=item.name;
 const title=document.createElement("h3");title.textContent=item.name;
 const detail=document.createElement("p");detail.textContent="A rare crowned golden axolotl. Exclusive to Gilded Grove. Added permanently to your account collection.";
 const price=document.createElement("strong");price.textContent=item.price.toLocaleString()+" Star Coins";
 const button=document.createElement("button");button.type="button";button.className="inventory-close";
 const status=document.createElement("p");status.setAttribute("role","status");
 let owned=false,busy=false,ready=false;
 const eligible=()=>canShop(g)&&s?.uid&&s.auth.currentUser?.uid===s.uid&&(s.testMode||(!s.emulator&&s.deathDebitAllowed&&s.auth.currentUser.emailVerified));
 function render(){button.textContent=owned?"Owned":busy?"Purchasing…":!ready?"Checking ownership…":s.testMode?"Buy with TEST Star Coins":"Buy collectible";button.disabled=busy||owned||!ready||!eligible();if(s.testMode)price.textContent=item.price.toLocaleString()+" TEST Star Coins";}
 card.append(image,title,detail,price,button,status);hud.content.replaceChildren(card);
 const user=s?.auth.currentUser;
 if(s?.testMode){owned=g.testGroveOwned===true;ready=true;status.textContent="Test purchases do not affect your live wallet or collection.";}
 else if(eligible()){s.sdk.getDocFromServer(s.sdk.doc(s.db,"users",s.uid,"starlightCollectibles",item.id)).then(snap=>{owned=snap.exists();ready=true;render();}).catch(()=>{status.textContent="Could not check ownership. Reopen the shop.";render();});}
 else {ready=true;status.textContent="Sign in with a verified account in live Firebase to purchase.";}
 button.onclick=async()=>{
  if(!eligible()||busy||owned||!ready)return;
  if(!confirm("Buy "+item.name+" for "+item.price.toLocaleString()+(s.testMode?" TEST":"")+" Star Coins?"))return;
  busy=true;render();
  try{
   if(!eligible())throw Error("Membership or account changed.");
   if(s.testMode){const error=await s.buyTestGroveCollectible();if(error)throw Error(error);status.textContent="Added to your test collection!";}
   else{
    const idToken=await user.getIdToken();if(!eligible()||s.auth.currentUser!==user)throw Error("Account changed.");
    const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken,itemId:item.id,expectedPrice:item.price})});const data=await res.json();if(!res.ok)throw Error(data.error||"Purchase unavailable.");
    status.textContent=data.alreadyOwned?"Already in your collection. No coins charged.":"Aurielle joined your collection!";
   }
   owned=true;g.audio.playEffect("quest-complete");g.notify(status.textContent);
  }catch(e){status.textContent=e.message||"Purchase unavailable. Retry to check ownership.";}finally{busy=false;render();}
 };
 render();
}
