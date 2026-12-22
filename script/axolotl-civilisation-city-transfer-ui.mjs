import {TRANSFER_MATERIALS,cityTransferQuote} from "./axolotl-civilisation-city-transfers.mjs?v=production-cap-1";
import {TROOPS} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";
const n=new Intl.NumberFormat("en-US");
const caps=s=>s[0].toUpperCase()+s.slice(1);
const noUI={open(){},render(){},destroy(){}};
export function mountCityTransfer(root,{read,send,recall}){
  const doc=root.ownerDocument, controls=doc.querySelector(".civ-empire-expansion");
  if(!controls)return noUI;
  const make=(tag,value)=>{const el=doc.createElement(tag);if(value)el.textContent=value;return el;};
  const button=make("button","Transfer Resources");
  button.type="button";button.className="ptg-theme-exempt";button.dataset.cityTransferOpen="";
  button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-controls","civ-city-transfer");
  controls.append(button);
  const dialog=make("dialog");
  dialog.className="civ-building-dialog";dialog.id="civ-city-transfer";dialog.dataset.cityTransferDialog="";
  dialog.style.cssText="box-sizing:border-box;width:min(760px,calc(100% - 1.5rem));overflow-wrap:anywhere";
  dialog.setAttribute("aria-labelledby","civ-city-transfer-title");
  const bar=make("header");bar.className="civ-building-dialog-bar";
  const title=make("strong","Transfer Resources");title.id="civ-city-transfer-title";
  const close=make("button","Close");close.type="button";close.className="ptg-theme-exempt";close.onclick=()=>dialog.close();
  bar.append(title,close);
  const intro=make("p","Send cargo with troops from the selected city. The troops return after delivery. Cargo that does not fit in the destination returns with them.");
  const origin=make("p");origin.dataset.cityTransferOrigin="";
  const status=make("p");status.dataset.cityTransferStatus="";status.setAttribute("role","status");
  const orders=make("ul");orders.dataset.cityTransferOrders="";orders.setAttribute("aria-label","Your city transfers");
  const form=make("form");form.dataset.cityTransferForm="";
  const label=make("label","Destination city ");const select=make("select");select.dataset.cityTransferTarget="";
  label.append(select);form.append(label);
  function fields(title,rows,kind){
    const wrap=make("fieldset"), heading=make("legend",title), grid=make("div");
    grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(8rem,100%),1fr));gap:.4rem .65rem";
    wrap.style.cssText="margin-block:.6rem;min-inline-size:0";
    wrap.append(heading,grid);form.append(wrap);
    return rows.map(([id,name])=>{
      const l=make("label",name), amount=make("input");amount.type="number";amount.min="0";amount.step="1";amount.value="0";amount.inputMode="numeric";
      amount.dataset[kind]=id;const detail=make("small");
      l.style.cssText="display:grid;gap:.15rem";
      amount.style.cssText="width:100%;min-width:0;box-sizing:border-box";
      l.append(amount,detail);grid.append(l);
      return {id,amount,detail};
    });
  }
  const troops=fields("Troops to send",TROOPS.map(row=>[row.id,row.name.replace(/^Axolotl /,"")]),"cityTransferTroop");
  const cargo=fields("Cargo to send",TRANSFER_MATERIALS.map(id=>[id,caps(id)]),"cityTransferCargo");
  const preview=make("p");preview.dataset.cityTransferQuote="";
  const submit=make("button","Send Transport");submit.type="submit";submit.className="ptg-theme-exempt";submit.dataset.buildAction="true";
  submit.dataset.cityTransferSubmit="";form.append(preview,submit);
  dialog.append(bar,intro,origin,orders,form,status);root.append(dialog);
  let pending=false, cityKey="", orderKey="", fromId=null, kind="transport";
  const write=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const choice=rows=>Object.fromEntries(rows.map(({id,amount})=>[id,Number(amount.value||0)]).filter(([,qty])=>qty!==0));
  function get(){
    const view=read();if(!view?.state||!view.origin)return null;
    const target=view.cities.find(city=>city.uid===Number(select.value));
    const shipment={kind,cargo:choice(cargo),troops:choice(troops)};
    const quote=cityTransferQuote({origin:view.origin,target,state:view.state,orders:view.orders,...shipment});
    return {...view,target,shipment,quote};
  }
  function refreshOrders(view){
    const rows=view.orders.filter(row=>row.origin===view.origin.uid||row.destination===view.origin.uid);
    const name=id=>view.cities.find(city=>city.uid===id)?.label??"Former city";
    const info=rows.map(row=>{
      const phase=row.awaitingRations?"Waiting for return food":row.waiting?"Waiting for room at home":row.returnsAt!=null?"Returning":row.kind==="reinforce"?"Reinforcing":"Delivering";
      const when=row.returnsAt??row.arrivesAt;
      const eta=durationLabel(Math.max(0,Math.ceil((when-view.now)/1000)));
      return {row,text:phase+" · "+name(row.origin)+" to "+name(row.destination)+(row.waiting?"":" · "+eta)};
    });
    const key=info.map(({row,text})=>[row.origin,row.arrivesAt,text,view.blocked,pending].join("|")).join(";");
    if(key===orderKey)return;orderKey=key;
    const activeRecall=doc.activeElement?.dataset.cityTransferRecall;
    const lines=info.map(({row,text})=>{
      const li=make("li",text);
      if(recall&&row.origin===view.origin.uid&&row.returnsAt===undefined&&!row.waiting){
        const control=make("button","Recall");control.type="button";control.className="ptg-theme-exempt";
        control.dataset.cityTransferRecall=String(row.arrivesAt);control.style.marginInlineStart=".5rem";control.disabled=view.blocked||pending||row.arrivesAt<=view.now;
        control.onclick=async()=>{
          if(pending||control.disabled)return;pending=true;render();
          try{const r=await recall(row);write(status,r?.message??(r?.ok?"Transport recalled.":"Couldn't recall this transport."));}
          catch{write(status,"Couldn't recall this transport.");}
          finally{pending=false;render();}
        };
        li.append(control);
      }
      return li;
    });
    orders.replaceChildren(...(lines.length?lines:[make("li","No transfers for this city.")]));
    if(activeRecall)orders.querySelector("[data-city-transfer-recall=\""+activeRecall+"\"]:not(:disabled)")?.focus({preventScroll:true});
  }
  function render(){
    const view=get();if(!view)return;
    if(!dialog.open)return;
    write(origin,"Sending from "+view.origin.label);
    const targets=view.cities.filter(city=>city.uid!==view.origin.uid), key=targets.map(city=>city.uid+":"+city.label).join("|");
    if(cityKey!==key||fromId!==view.origin.uid||!select.options.length){
      const old=fromId===view.origin.uid?select.value:"";cityKey=key;fromId=view.origin.uid;
      const placeholder=make("option",targets.length?"Select a city":"Own another city to transfer resources");placeholder.value="";
      select.replaceChildren(placeholder,...targets.map(city=>{const option=make("option",city.label);option.value=String(city.uid);return option;}));
      if(targets.some(city=>String(city.uid)===old))select.value=old;
    }
    for(const {id,amount,detail} of troops){
      const stock=view.state.troops[id]??0;amount.max=String(stock);write(detail,n.format(stock)+" at home");
    }
    const {quote,shipment}=get();
    const picked=Object.values(shipment.cargo).reduce((sum,value)=>sum+(Number.isSafeInteger(value)&&value>0?value:0),0);
    for(const {id,amount,detail} of cargo){
      const stock=Math.max(0,Math.floor(view.state.resources[id]??0)-(id==="food"?(quote.foodCost??0):0));
      const selected=Number.isSafeInteger(shipment.cargo[id])?Math.max(0,shipment.cargo[id]):0;
      const max=Math.min(stock,Math.max(0,(quote.capacity??0)-picked+selected));
      amount.max=String(max);write(detail,n.format(stock)+" available · max "+n.format(max));
    }
    const estimate=quote.travelMs?"Carrying capacity "+n.format(quote.carryingCapacity)+"; available cargo "+n.format(quote.capacity)+" · "+durationLabel(Math.ceil(quote.travelMs/1000))+
      " "+(kind==="reinforce"?"one way":"each way")+" · "+n.format(quote.foodCost)+" food for rations. ":"";
    write(preview,estimate+(quote.ok?"Ready to send.":quote.reason));
    submit.disabled=pending||view.blocked||!quote.ok;
    refreshOrders(view);
  }
  function open(targetId=null,mode="transport"){
    kind=mode==="reinforce"?"reinforce":"transport";const reinforce=kind==="reinforce";
    write(title,reinforce?"Reinforce City":"Transfer Resources");write(submit,reinforce?"Send Reinforcements":"Send Transport");
    write(intro,reinforce?"Send troops that remain in your destination city, with optional cargo. One-way food rations are reserved in their carrying capacity. Delivered cargo may exceed the production cap. If the destination is lost or cannot fit troops or cargo within absolute limits, the intact army waits for paid return rations and comes home.":"Send cargo with troops from the selected city. Round-trip rations are reserved in their carrying capacity. The troops return after delivery. Cargo can exceed the production cap; only cargo beyond the absolute storage safety limit returns with them.");
    write(status,"");orderKey="";if(!dialog.open)dialog.showModal();render();
    if(targetId!=null&&[...select.options].some(o=>o.value===String(targetId))){select.value=String(targetId);render();}
    dialog.scrollTop=0;
  }
  button.onclick=()=>open();
  form.addEventListener("input",render);
  form.addEventListener("submit",async event=>{
    event.preventDefault();const view=get();
    if(pending||!view?.quote.ok||view.blocked)return;
    pending=true;write(status,"Sending transport…");render();
    try{
      const reply=await send({sourceId:view.origin.uid,targetId:view.target.uid,...view.shipment});
      write(status,reply?.message??(reply?.ok?"Transport sent.":"Couldn't send this transport."));
      if(reply?.ok){for(const row of [...cargo,...troops])row.amount.value="0";}
    }catch{write(status,"Couldn't send this transport.");}
    finally{pending=false;render();}
  });
  return {open,render,destroy(){button.remove();dialog.remove();}};
}
