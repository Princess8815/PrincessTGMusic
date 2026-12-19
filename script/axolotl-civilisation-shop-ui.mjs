
import {ITEMS,COIN_PACKS,emptyShop,itemOffer,jobKey,jobsFor,SPEEDUPS,speedupCount} from "./axolotl-civilisation-shop-core.mjs";
import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=3";

import {readCivilisationWallet} from "./axolotl-civilisation-wallet.mjs";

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
  let account=null, session=0, meta=emptyShop(), balance=null, busy=false, shopAvailable=false, selection=null, refreshPromise=null;
  const status=value=>text(q("[data-shop-status]"),value);
  const buttons=new Map(), speedButtons=new Map(), dialog=q("[data-speedup-dialog]");
  const dialogStatus=value=>text(q("[data-speedup-status]"),value);
  for(const id of dialog?SPEEDUPS:[]){
    const button=el("button");
    button.type="button";button.dataset.useSpeedup=id;
    button.addEventListener("click",()=>void use(id));
    q("[data-speedup-choices]").append(button);
    speedButtons.set(id,button);
  }
  q("[data-speedup-close]")?.addEventListener("click",()=>dialog.close());
  function openSpeedups(target,job,label){
    if(!dialog||!job||job.finishesAt<=now()||busy)return;
    selection={target,job:jobKey(job),label};
    dialogStatus("");
    renderSpeedups();
    if(!dialog.open)dialog.showModal();
  }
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
    const li=el("li",coins.format(p.coins)+" coins · "+money.format(p.priceCents/100)+(p.id?" (planned)":""));
    q("[data-shop-packs]")?.append(li);
  }
  async function call(action,data={},current=account){
    if(!current)throw Error("Sign in and verify your email to use the item shop.");
    const token=await current.user.getIdToken();
    if(current!==account||current.auth.currentUser?.uid!==current.user.uid)throw Error("Account changed.");
    const response=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
      signal:AbortSignal.timeout(12000),body:JSON.stringify({server,action,...data,idToken:token})});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result)throw Object.assign(Error(result?.error||"The live item shop is unavailable."),{status:response.status});
    return result;
  }
  function refresh(){
    if(!account||busy)return Promise.resolve();
    if(refreshPromise)return refreshPromise;
    const version=session, current=account;
    const task=readCivilisationWallet(()=>call("state",{},current),()=>current.readBalance(current.user.uid)).then(result=>{
      if(version!==session)return;
      balance=result.balance;shopAvailable=result.available;
      if(result.meta)meta=result.meta;
      status(result.status||"Speedups go to inventory. Use them in your city.");
    }).catch(error=>{
      if(version!==session)return;
      balance=null;shopAvailable=false;status(error.message);
    }).finally(()=>{if(version===session){refreshPromise=null;render();}});
    refreshPromise=task;
    return task;
  }
  q("[data-shop-refresh]")?.addEventListener("click",()=>void refresh());
  q("[data-shop-back]")?.addEventListener("click",event=>{
    if(busy){event.preventDefault();status("Wait for the purchase to finish before returning to your city.");}
  });
  function connect(user,auth,local,readBalance){
    const next=user?.emailVerified&&!user.isAnonymous&&!local?{user,auth,readBalance}:null;
    if(next&&account?.user.uid===next.user.uid)return;
    ++session;account=next;meta=emptyShop();balance=null;shopAvailable=false;refreshPromise=null;busy=false;
    status(next?"Checking your Star Coin wallet.":local?"Use Live Firebase to connect the item shop.":"Sign in and verify your email to shop.");
    render();
    if(next)void refresh();
  }
  const request=id=>({server,item:id,
    x:q("#civ-tp-x")?.value===""?NaN:Number(q("#civ-tp-x")?.value),
    y:q("#civ-tp-y")?.value===""?NaN:Number(q("#civ-tp-y")?.value)});
  function canTransact(){return account&&shopAvailable&&!busy&&!refreshPromise&&!saves.isLoading();}
  async function buy(id){
    if(!canTransact()||balance===null)return;
    const input=request(id), offer=itemOffer(state(),meta,input,now(),grossRate);
    if(offer.error)return status(offer.error);
    const item=offer.item;
    if(balance<item.price)return status("Not enough Star Coins.");
    const label=item.kind==="speed"?"Add one "+item.name+" to inventory":
      item.kind==="crate"?"Add "+offer.amount+" "+item.resource:item.name;
    if(!globalThis.confirm(label+" for "+coins.format(item.price)+" Star Coins?"))return;
    await transact("buy",input,status);
  }
  async function use(id){
    if(!canTransact()||!selection)return;
    const {target,job}=selection;
    const input={server,item:id,action:"use",target,job};
    const offer=itemOffer(state(),meta,input,now(),grossRate);
    if(offer.error)return dialogStatus(offer.error);
    if(await transact("use",input,dialogStatus)){
      const active=jobsFor(state(),target).find(candidate=>offer.job.jobId ? candidate.jobId===offer.job.jobId : candidate.id===offer.job.id&&candidate.finishesAt===offer.job.finishesAt-offer.actualMs);
      if(active)selection={...selection,job:jobKey(active)};
      render();
      if(active&&!speedButtons.get(id)?.disabled)speedButtons.get(id).focus();
    }
  }
  async function transact(action,input,report){
    busy=true;
    const current=account, version=session, requestId=crypto.randomUUID();
    render();
    report(action==="use"?"Using speedup…":"Applying "+ITEMS[input.item].name+"…");
    try{
      const result=await saves.shopPurchase((revision,uid)=>{
        if(current.user.uid!==uid)throw Error("Account changed.");
        return call(action,{...input,requestId,revision},current);
      });
      if(result&&version===session){balance=result.balance;meta=result.meta;report(result.message);return true;}
    }catch(error){
      if(version===session){
        shopAvailable=false;
        await Promise.resolve().then(()=>{busy=false;return refresh();});
        report(error.name==="TimeoutError"?"Item use not confirmed. Check your updated inventory before trying again.":error.message);
      }
    }finally{if(version===session){busy=false;render();}}
    return false;
  }
  function renderSpeedups(){
    const count=SPEEDUPS.reduce((sum,id)=>sum+speedupCount(meta,id),0);
    text(q("[data-speedup-total]"),count?"Speedups: "+count:"");
    if(!selection||!dialog)return;
    const {target,job,label}=selection;
    const active=jobsFor(state(),target).find(candidate=>jobKey(candidate)===job&&candidate.finishesAt>now());
    text(q("[data-speedup-title]"),"Speed up "+label);
    text(q("[data-speedup-time]"),active?durationLabel(Math.ceil((active.finishesAt-now())/1000))+" left"
      : "This job is no longer active.");
    text(q("[data-speedup-instructions]"),!account?"Sign in to use speedups.":!shopAvailable?"Speedups are unavailable until the shop reconnects."
      :count?"Choose an item to use it on this job only.":"No speedups owned. Pick some up in the Item Shop.");
    for(const [id,button] of speedButtons){
      const owned=speedupCount(meta,id);
      text(button,ITEMS[id].name+" ("+owned+" owned)");
      button.disabled=!owned||!active||!canTransact();
    }
  }
  q("#civ-tp-x")?.addEventListener("input",()=>render());
  q("#civ-tp-y")?.addEventListener("input",()=>render());
  function render(){
    text(q("[data-shop-balance]"),balance===null?"Wallet unavailable":coins.format(balance)+" Star Coins");
    text(q("[data-city]"),"City tile "+meta.city.x+", "+meta.city.y+(meta.boostUntil>now()?" · Speed bonus active":""));
    text(q("[data-shop-boost]"),meta.boostUntil>now()?"Builder’s Momentum · "+durationLabel(Math.ceil((meta.boostUntil-now())/1000))+" left":"");
    renderSpeedups();
    const panel=q("#shop-panel");
    if(!panel||panel.hidden)return;
    const currentState=state();
    if(q("[data-shop-refresh]"))q("[data-shop-refresh]").disabled=busy||!!refreshPromise||!account;
    for(const [id,{button,help}] of buttons){
      const item=ITEMS[id],offer=itemOffer(currentState,meta,request(id),now(),grossRate);
      const details=item.kind==="speed"?item.description+" "+speedupCount(meta,id)+" owned.":item.kind==="crate"?"One hour of gross production, up to available room."+(offer.amount?" Adds "+offer.amount+".":""):item.description;
      const block=(saves.isLoading()?"Loading your city.":"")||offer.error||(!account||balance===null?"Connect your wallet.":!shopAvailable?"Purchases are temporarily unavailable.":balance<item.price?"Not enough Star Coins.":"");
      const anchor=COIN_PACKS.find(p=>p.coins===10000);
      const equivalent=money.format(item.price*anchor.priceCents/(100*anchor.coins));
      text(help,details+" About "+equivalent+" at the 10,000-coin pack rate."+(block?" "+block:""));
      button.setAttribute("aria-disabled",String(!!block||busy||!!refreshPromise));
      button.disabled=!!block||busy||!!refreshPromise;
    }
  }
  render();
  return {connect,render,meta:()=>meta,busy:()=>busy,openSpeedups};
}
