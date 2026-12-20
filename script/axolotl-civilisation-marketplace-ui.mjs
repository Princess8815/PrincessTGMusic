import {durationLabel} from "./axolotl-civilisation-tech.mjs";
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
const label=id=>({food:"Food",wood:"Wood",stone:"Stone",iron:"Iron",gold:"Gold"})[id]??id;
const copy=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
export function mountMarketplace(dialog,{quote,place,express}={}){
  if(!dialog)return {open(){},render(){}};
  const doc=dialog.ownerDocument,q=selector=>dialog.querySelector(selector);
  const info=q("[data-market-summary]"),form=q("[data-market-order]"),pick=q("[data-market-offer]"),
    amount=q("[data-market-amount]"),submit=q("[data-market-place]"),preview=q("[data-market-preview]"),
    orders=q("[data-market-orders]"), status=q("[data-market-status]");
  let current=null, listings="",orderKey="";
  function request(){return {offerId:pick.value,quantity:Number(amount.value)};}
  function drawQuote(){
    if(!current)return;
    const offer=current.offers.find(offer=>offer.id===pick.value), result=offer&&quote?.(request());
    amount.max=String(Math.min(current.cap,offer?.stock??0));
    const blocked=current.blocked||!result||!result.ok;
    submit.disabled=blocked;
    const action=offer?.side==="sell"?"Sell":"Buy";
    copy(submit,action+" & send");
    copy(preview,result?.ok?action+" "+fmt.format(Number(amount.value))+" "+label(offer.resource)+" for "+fmt.format(result.gold)+" Gold · arrives in 30 minutes.":
      result?.reason??"Choose an offer and amount.");
  }
  form.addEventListener("input",()=>{copy(status,"");drawQuote();});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(submit.disabled)return;
    if(place?.(request()))copy(status,"Trade sent. The shipment arrives in 30 minutes.");
    else copy(status,"That trade could not start. Check the latest offer and your supplies.");
    drawQuote();
  });
  orders.addEventListener("click",event=>{
    const button=event.target.closest("button[data-market-express]");
    if(!button||button.disabled)return;
    if(express?.(button.dataset.marketExpress))copy(status,"Trade Express used. Your shipment arrived.");
    else copy(status,"That shipment is no longer eligible for Trade Express.");
  });
  function render(snapshot){
    current=snapshot;
    if(!dialog.open)return;
    const {level,offers,shipments,now,stock,slots,expressItems,blocked}=snapshot;
    copy(info,"Level "+level+" · "+shipments.length+" / "+slots+" shipments · "+fmt.format(stock.gold)+" Gold · "+fmt.format(expressItems)+" Trade Express");
    const inspect=JSON.stringify(offers);
    if(inspect!==listings){
      const chosen=pick.value;
      pick.replaceChildren(...offers.map(offer=>{
        const o=doc.createElement("option");o.value=offer.id;
        o.textContent=(offer.side==="sell"?"Sell ":"Buy ")+label(offer.resource)+" · "+fmt.format(offer.unitGold)+" Gold each · "+fmt.format(offer.stock)+" available · "+offer.merchant;
        return o;
      }));
      if(offers.some(row=>row.id===chosen))pick.value=chosen;
      listings=inspect;
    }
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
