
import {ITEMS,COIN_PACKS,emptyShop,itemOffer} from "./axolotl-civilisation-shop-core.mjs";
import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=3";

const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
export function mountShop(root,{now,state,saves,grossRate}) {
  const listing=root.querySelector?.("[data-shop-items]");
  if(!listing&&!root.querySelector?.("[data-city]"))return {render(){},connect(){},meta:()=>null};
  const doc=root.ownerDocument, q=selector=>root.querySelector(selector);
  const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
  const coins=new Intl.NumberFormat("en-US");
  const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value;};
  const el=(tag,value)=>{const node=doc.createElement(tag);if(value!==undefined)node.textContent=value;return node;};
  const server="solo";
  let account=null, session=0, meta=emptyShop(), balance=null, busy=false, target="construction", refreshPromise=null;
  const status=value=>text(q("[data-shop-status]"),value);
  const buttons=new Map();
  for(const [id,item] of listing?Object.entries(ITEMS):[]){
    const group=item.kind==="crate"?"resources":["speed","boost"].includes(item.kind)?"timers":"city";
    const card=el("article"), button=el("button"), title=el("h3",item.name);
    const cost=el("span",coins.format(item.price)+" SC");
    const anchor=COIN_PACKS.find(p=>p.coins===10000);
    const equivalent=money.format(item.price*anchor.priceCents/(100*anchor.coins));
    cost.title="About "+equivalent+" at the 10,000-coin rate";
    card.className="civ-shop-item";
    const head=el("div");head.className="civ-shop-item-head";head.append(title,cost);
    button.textContent="Get "+item.name;
    button.setAttribute("aria-label",button.textContent+" for "+coins.format(item.price)+" Star Coins");
    button.type="button";
    button.dataset.shopItem=id;
    const help=el("p","");
    help.id="civ-item-"+id;
    button.setAttribute("aria-describedby",help.id);
    button.addEventListener("click",()=>void buy(id));
    card.append(head,help,button);
    q('[data-shop-items="'+group+'"]').append(card);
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
  q("[data-shop-refresh]")?.addEventListener("click",()=>void refresh());
  q("[data-shop-back]")?.addEventListener("click",event=>{
    if(busy){event.preventDefault();status("Wait for the purchase to finish before returning to your city.");}
  });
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
    if(!account||busy||refreshPromise||balance===null||saves.isLoading())return;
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
        status(error.name==="TimeoutError"?"Purchase not confirmed. Refresh your wallet before buying again.":error.message+" Use Refresh wallet to check.");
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
    if(!panel||panel.hidden)return;
    const currentState=state();
    const job=currentState[target];
    text(q("[data-shop-job]"),job&&job.finishesAt>now()?durationLabel(Math.ceil((job.finishesAt-now())/1000))+" left on this "+target+" job.":"No active "+target+" job.");
    if(q("[data-shop-refresh]"))q("[data-shop-refresh]").disabled=busy||!!refreshPromise||!account;
    for(const [id,{button,help}] of buttons){
      const item=ITEMS[id],offer=itemOffer(currentState,meta,request(id),now(),grossRate);
      const details=item.kind==="crate"?"One hour of gross production, up to available room."+(offer.amount?" Adds "+offer.amount+".":""):item.description;
      const block=(saves.isLoading()?"Loading your city.":"")||offer.error||(!account||balance===null?"Connect your wallet.":balance<item.price?"Not enough Star Coins.":"");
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
