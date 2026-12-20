import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=classic-parity-1";
import {MARKET_RESOURCES} from "./axolotl-civilisation-marketplace.mjs?v=classic-parity-1";
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
const label=id=>({food:"Food",wood:"Wood",stone:"Stone",iron:"Iron",gold:"Gold"})[id]??id;
const copy=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
export const MARKET_PAGE_SIZE=10;
export function marketOfferPage(offers,side,resource,index){
  const matching=offers.filter(o=>o.side===side&&(resource==="all"||o.resource===resource));
  const pages=Math.max(1,Math.ceil(matching.length/MARKET_PAGE_SIZE));
  const page=Math.max(0,Math.min(pages-1,index));
  return {page,pages,total:matching.length,rows:matching.slice(page*MARKET_PAGE_SIZE,(page+1)*MARKET_PAGE_SIZE)};
}
export function mountMarketplace(dialog,{quote,place,express}={}){
  if(!dialog)return {open(){},render(){}};
  const doc=dialog.ownerDocument,q=selector=>dialog.querySelector(selector);
  const info=q("[data-market-summary]"),form=q("[data-market-order]"),offerList=q("[data-market-offers]"),
    amount=q("[data-market-amount]"),submit=q("[data-market-place]"),preview=q("[data-market-preview]"),
    orders=q("[data-market-orders]"), status=q("[data-market-status]");
  const filter=q("[data-market-resources]"),next=q("[data-market-next]"),prev=q("[data-market-prev]");
  let current=null, listings="",orderKey="", side="buy", resource="all", index=0, selected="";
  for(const id of ["all",...MARKET_RESOURCES]){
    const button=doc.createElement("button");button.type="button";button.className="ptg-theme-exempt";button.dataset.marketResource=id;
    button.setAttribute("aria-pressed",String(id===resource));button.textContent=id==="all"?"All":label(id);filter.append(button);
  }
  function request(){return {offerId:selected,quantity:Number(amount.value)};}
  function choose(value){selected=value;amount.value="1";copy(status,"");drawOffers();drawQuote();}
  function listenGroup(selector,attribute,update){
    const group=q(selector);
    group.addEventListener("click",event=>{
      const button=event.target.closest("button["+attribute+"]");
      if(!button||button.getAttribute("aria-pressed")==="true")return;
      for(const item of group.querySelectorAll("button["+attribute+"]"))item.setAttribute("aria-pressed",String(item===button));
      update(button.getAttribute(attribute));index=0;choose("");
    });
  }
  listenGroup("[data-market-sides]","data-market-side",value=>{side=value;});
  listenGroup("[data-market-resources]","data-market-resource",value=>{resource=value;});
  prev.addEventListener("click",()=>{if(!prev.disabled){index--;choose("");}});
  next.addEventListener("click",()=>{if(!next.disabled){index++;choose("");}});
  offerList.addEventListener("click",event=>{
    const button=event.target.closest("button[data-market-listing]");
    if(button&&!button.disabled&&selected!==button.dataset.marketListing)choose(button.dataset.marketListing);
  });
  function drawOffers(){
    if(!current)return;
    const {page,pages,total,rows}=marketOfferPage(current.offers,side,resource,index);
    index=page;
    if(!rows.some(row=>row.id===selected&&row.stock>0))selected="";
    prev.disabled=!page;next.disabled=page+1>=pages;
    copy(q("[data-market-page]"),"Page "+(page+1)+" of "+pages+" ("+total+" "+(total===1?"offer":"offers")+")");
    q("[data-market-no-offers]").hidden=!!rows.length;
    const inspect=JSON.stringify(rows);
    if(inspect!==listings){
      const focused=doc.activeElement?.dataset.marketListing;
      offerList.replaceChildren(...rows.map(offer=>{
        const row=doc.createElement("li"),button=doc.createElement("button");
        button.type="button";button.className="ptg-theme-exempt";button.dataset.marketListing=offer.id;button.disabled=offer.stock<=0;
        const name=doc.createElement("strong"), detail=doc.createElement("small");
        name.textContent=label(offer.resource)+" · "+fmt.format(offer.unitGold)+" Gold each";
        detail.textContent=offer.merchant+" · "+fmt.format(offer.stock)+(offer.side==="buy"?" available":" wanted");
        button.append(name,detail);row.append(button);return row;
      }));
      if(focused)[...offerList.querySelectorAll("button")].find(button=>button.dataset.marketListing===focused)?.focus();
      listings=inspect;
    }
    for(const button of offerList.querySelectorAll("button")){
      const pressed=String(button.dataset.marketListing===selected);
      if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
    }
  }
  function drawQuote(){
    if(!current)return;
    const offer=current.offers.find(offer=>offer.id===selected), result=offer&&quote?.(request());
    amount.max=String(Math.min(current.cap,offer?.stock??0));
    const blocked=current.blocked||!result||!result.ok;
    submit.disabled=blocked;
    const action=side==="sell"?"Sell":"Buy";
    amount.disabled=!offer;
    copy(submit,action+" & send");
    copy(preview,result?.ok?action+" "+fmt.format(Number(amount.value))+" "+label(offer.resource)+" for "+fmt.format(result.gold)+" Gold · arrives in 30 minutes.":
      result?.reason??"Choose an offer and amount.");
  }
  form.addEventListener("input",()=>{copy(status,"");drawQuote();});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    if(await place?.(request()))copy(status,"Trade sent. The shipment arrives in 30 minutes.");
    else copy(status,"That trade could not start. Check the latest offer and your supplies.");
    drawQuote();
  });
  orders.addEventListener("click",async event=>{
    const button=event.target.closest("button[data-market-express]");
    if(!button||button.disabled)return;
    if(await express?.(button.dataset.marketExpress))copy(status,"Trade Express used. Your shipment arrived.");
    else copy(status,"That shipment is no longer eligible for Trade Express.");
  });
  function render(snapshot){
    current=snapshot;
    if(!dialog.open)return;
    const {level,shipments,now,stock,slots,expressItems,blocked}=snapshot;
    copy(info,"Level "+level+" · "+shipments.length+" / "+slots+" shipments · "+fmt.format(stock.gold)+" Gold · "+fmt.format(expressItems)+" Trade Express");
    drawOffers();
    drawQuote();
    const key=JSON.stringify(shipments.map(job=>[job.id,Math.ceil((job.arrivesAt-now)/1000),blocked,expressItems]));
    if(orderKey!==key){
      orderKey=key;
      // Do not replace an express button each second while a keyboard user has focus.
      const old=new Map([...orders.children].map(row=>[row.dataset.orderId,row]));
      for(const job of shipments){
        let row=old.get(job.id), detail, button;
        if(!row){
          row=doc.createElement("li");row.dataset.orderId=job.id;
          detail=doc.createElement("span");button=doc.createElement("button");button.type="button";
          button.className="ptg-theme-exempt";button.dataset.marketExpress=job.id;button.textContent="Use Trade Express";
          row.append(detail,button);orders.append(row);
        }else{[detail,button]=row.children;old.delete(job.id);}
        copy(detail,(job.side==="sell"?"Sold ":"Bought ")+fmt.format(job.quantity)+" "+label(job.resource)+" · "+durationLabel(Math.max(0,Math.ceil((job.arrivesAt-now)/1000))));
        button.disabled=blocked||expressItems<1;
      }
      for(const row of old.values())row.remove();
      q("[data-market-empty]").hidden=shipments.length>0;
    }
  }
  return {open(){if(!dialog.open)dialog.showModal();if(current)render(current);},render};
}
