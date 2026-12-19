
import {ITEMS,COIN_PACKS,SERVERS,emptyShop,itemOffer} from "./axolotl-civilisation-shop-core.mjs";
import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=3";

const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
export function mountShop(root,{now,state,saves,grossRate}) {
  const select=root.querySelector?.("[data-server-options]"), listing=root.querySelector?.("[data-shop-items]");
  if(!select||!listing)return {render(){},connect(){},meta:()=>null};
  const doc=root.ownerDocument, q=selector=>root.querySelector(selector);
  const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
  const coins=new Intl.NumberFormat("en-US");
  const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value;};
  const el=(tag,value)=>{const node=doc.createElement(tag);if(value!==undefined)node.textContent=value;return node;};
  const server="solo";
  let account=null, session=0, meta=emptyShop(), balance=null, busy=false, target="construction", refreshPromise=null;
  const status=value=>text(q("[data-shop-status]"),value);
  for(const [id,entry] of Object.entries(SERVERS)){
    const button=el("button","Server "+entry.number+" · "+entry.name+(entry.locked?" 🔒":""));
    button.type="button";
    button.dataset.server=id;
    button.setAttribute("aria-pressed",String(id===server));
    button.setAttribute("aria-disabled",String(entry.locked));
    button.title=entry.locked?entry.entryCents?"Locked. $2 entry when open; no item shop.":"Locked until multiplayer opens.":"Your existing village is here.";
    button.addEventListener("click",() => {
      text(q("[data-server-status]"),entry.locked?button.title:"Solo selected. Your village saves to Server 1.");
    });
    select.append(button);
  }
  const buttons=new Map();
  for(const [id,item] of Object.entries(ITEMS)){
    const card=el("article"), button=el("button",item.name+" · "+coins.format(item.price)+" SC");
    button.type="button";
    button.dataset.shopItem=id;
    const help=el("p","");
    help.id="civ-item-"+id;
    button.setAttribute("aria-describedby",help.id);
    button.addEventListener("click",()=>void buy(id));
    card.append(button,help);
    listing.append(card);
    buttons.set(id,{button,help});
  }
  for(const p of COIN_PACKS){
    const li=el("li",coins.format(p.coins)+" coins · "+money.format(p.priceCents/100));
    q("[data-shop-packs]")?.append(li);
  }
  for(const btn of root.querySelectorAll("[data-shop-target]")){
    btn.addEventListener("click",()=>{
      target=btn.dataset.shopTarget;
      root.querySelectorAll("[data-shop-target]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
      render();
    });
  }
  async function call(action,data={},current=account){
    if(!current)throw Error("Sign in and verify your email to use the item shop.");
    const token=await current.user.getIdToken();
    if(current!==account||current.auth.currentUser?.uid!==current.user.uid)throw Error("Account changed.");
    const response=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
      signal:AbortSignal.timeout(12000),body:JSON.stringify({server,action,...data,idToken:token})});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result)throw Error(result?.error||"The live item shop is unavailable.");
    return result;
  }
  function refresh(){
    if(!account||busy)return Promise.resolve();
    if(refreshPromise)return refreshPromise;
    const version=session;
    const task=call("state").then(result=>{
      if(version!==session)return;
      balance=result.balance;meta=result.meta;
      status("Choose an item to preview its effect.");
    }).catch(error=>{
      if(version!==session)return;
      balance=null;status(error.message);
    }).finally(()=>{if(version===session){refreshPromise=null;render();}});
    refreshPromise=task;
    return task;
  }
  q("#shop-tab")?.addEventListener("click",()=>void refresh());
  function connect(user,auth,local){
    const next=user?.emailVerified&&!user.isAnonymous&&!local?{user,auth}:null;
    if(next&&account?.user.uid===next.user.uid)return;
    ++session;account=next;meta=emptyShop();balance=null;refreshPromise=null;busy=false;
    status(next?"Checking your Star Coin wallet.":local?"Use Live Firebase to connect the item shop.":"Sign in and verify your email to shop.");
    render();
    if(next)void refresh();
  }
  const request=id=>({server,item:id,target,
    x:q("#civ-tp-x")?.value===""?NaN:Number(q("#civ-tp-x")?.value),
    y:q("#civ-tp-y")?.value===""?NaN:Number(q("#civ-tp-y")?.value)});
  async function buy(id){
    if(!account||busy||refreshPromise||balance===null)return;
    const input=request(id), offer=itemOffer(state(),meta,input,now(),grossRate);
    if(offer.error)return status(offer.error);
    const item=offer.item;
    if(balance<item.price)return status("Not enough Star Coins.");
    const label=item.kind==="speed"?"Skip "+durationLabel(Math.ceil(offer.actualMs/1000))+" of "+target:
      item.kind==="crate"?"Add "+offer.amount+" "+item.resource:item.name;
    if(!globalThis.confirm(label+" for "+coins.format(item.price)+" Star Coins?"))return;
    busy=true;
    const current=account, version=session, requestId=crypto.randomUUID();
    render();
    status("Applying "+item.name+".");
    try{
      const result=await saves.shopPurchase((revision,uid)=>{
        if(current.user.uid!==uid)throw Error("Account changed.");
        return call("buy",{...input,requestId,revision},current);
      });
      if(result&&version===session){balance=result.balance;meta=result.meta;status(result.message);}
    }catch(error){
      if(version===session){
        balance=null;
        status(error.name==="TimeoutError"?"Purchase not confirmed. Reopen the Shop tab to refresh before buying again.":error.message+" Reopen the Shop tab to refresh.");
      }
    }finally{if(version===session){busy=false;render();}}
  }
  q("#civ-tp-x")?.addEventListener("input",()=>render());
  q("#civ-tp-y")?.addEventListener("input",()=>render());
  function render(){
    text(q("[data-shop-balance]"),balance===null?"Wallet unavailable":coins.format(balance)+" Star Coins");
    text(q("[data-city]"),"City tile "+meta.city.x+", "+meta.city.y+(meta.boostUntil>now()?" · Speed bonus active":""));
    text(q("[data-shop-boost]"),meta.boostUntil>now()?"Builder’s Momentum · "+durationLabel(Math.ceil((meta.boostUntil-now())/1000))+" left":"");
    const panel=q("#shop-panel");
    if(panel?.hidden)return;
    const currentState=state();
    for(const [id,{button,help}] of buttons){
      const item=ITEMS[id],offer=itemOffer(currentState,meta,request(id),now(),grossRate);
      const details=item.kind==="crate"?"One hour of gross production, up to available room."+(offer.amount?" Adds "+offer.amount+".":""):item.description;
      const block=offer.error||(!account||balance===null?"Connect your wallet.":balance<item.price?"Not enough Star Coins.":"");
      const anchor=COIN_PACKS.find(p=>p.coins===10000);
      const equivalent=money.format(item.price*anchor.priceCents/(100*anchor.coins));
      text(help,details+" About "+equivalent+" at the 10,000-coin pack rate."+(block?" "+block:""));
      button.setAttribute("aria-disabled",String(!!block||busy||!!refreshPromise));
      button.disabled=busy;
    }
  }
  render();
  return {connect,render,meta:()=>meta,busy:()=>busy};
}
