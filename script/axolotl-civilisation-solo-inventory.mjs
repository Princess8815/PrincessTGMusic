import {ITEMS,jobsFor,jobKey,supplyTargets,itemOffer,applyItem} from "./axolotl-civilisation-shop-core.mjs?v=classic-parity-1";

export const soloInventoryOptions=(state,id,now)=>{
  const item=ITEMS[id];
  if(item?.kind==="speed")return ["construction","research"].flatMap(type=>jobsFor(state,type).filter(job=>job.finishesAt>now)
    .map(job=>({key:type+"|"+jobKey(job),label:(type==="construction"?"Building: ":"Research: ")+job.id})));
  if(["heroXp","heroReset","medkit","armyOrder"].includes(item?.kind))return supplyTargets(state,item,now);
  return null;
};

export function applySoloInventoryItem(state,realm,id,selection,now,grossRate){
  const item=ITEMS[id],count=realm.soloItems?.[id]??0;
  if(!Number.isSafeInteger(count)||count<1||!item)return {error:"You don’t own that item."};
  if(["randomTp","advancedTp","soloConsumable","portableCampaign","shield"].includes(item.kind))return {error:"Use this item from its matching city menu."};
  const meta={boostUntil:realm.soloBoostUntil??0,speedups:{[id]:1},supplies:{[id]:1}},input={server:"solo",item:id,action:["boost","crate"].includes(item.kind)?"buy":"use",job:selection};
  if(item.kind==="speed"){
    const i=selection.indexOf("|");input.target=selection.slice(0,i);input.job=selection.slice(i+1);
  }else if(item.kind==="heroXp"||item.kind==="heroReset")input.target="hero";
  else if(item.kind==="medkit")input.target="wounded";
  else if(item.kind==="armyOrder")input.target=item.target;
  const offer=itemOffer(state,meta,input,now,grossRate);
  if(offer.error)return {error:offer.error};
  const message=applyItem(state,meta,input,offer,now,()=>0);
  if(item.kind==="boost")realm.soloBoostUntil=meta.boostUntil;
  if(count===1)delete realm.soloItems[id];else realm.soloItems[id]=count-1;
  return {message};
}

export function mountSoloInventory(root,{use,options,openCrate}={}){
  const dialog=root.querySelector("[data-army-inventory]"), opener=root.querySelector("[data-army-inventory-open]");
  if(!dialog)return {render(){},open(){}};
  const status=dialog.querySelector("[data-army-inventory-status]"),host=dialog.querySelector("[data-army-inventory-items]");
  const doc=root.ownerDocument,controls=new Map(),crateControls=new Map();
  const element=(tag,copy)=>{const el=doc.createElement(tag);el.textContent=copy;return el;};
  const show=()=>{
    status.textContent="";
    if(!dialog.open)dialog.showModal();
  };
  opener?.addEventListener("click",show);
  dialog.querySelector("[data-army-inventory-close]")?.addEventListener("click",()=>dialog.close());
  function render(items,blocked,crates=[]){
    const owned=Object.entries(items??{}).filter(([id,n])=>ITEMS[id]&&id!=="wheelTicket"&&n>0);
    const count=owned.reduce((sum,[,n])=>sum+n,0)+crates.reduce((sum,row)=>sum+row.quantity,0);
    if(opener)opener.textContent="Item Inventory"+(count?" ("+count+")":"");
    if(!dialog.open)return;
    const info=dialog.querySelector("[data-army-inventory-info]");
    info.textContent=count?"Use items you bought or won. Using an owned item costs no Star Coins.":"No items yet. Visit the shop or spin the wheel.";
    const liveCrates=new Set(crates.map(crate=>crate.id));
    for(const [id,row] of crateControls)if(!liveCrates.has(id)){row.card.remove();crateControls.delete(id);}
    for(const crate of crates){
      let row=crateControls.get(crate.id);
      if(!row){
        const card=element("article",""),title=element("strong",""),desc=element("p",""),btn=element("button","Open");
        card.dataset.infinityCrate=crate.id;btn.className="ptg-theme-exempt";btn.type="button";
        card.append(title,desc,btn);host.prepend(card);row={card,title,desc,btn};crateControls.set(crate.id,row);
        btn.addEventListener("click",async()=>{
          btn.disabled=true;
          try{const result=await openCrate?.(crate.id);status.textContent=result?.message??result?.error??"Couldn't open this crate.";}
          catch{status.textContent="Couldn't open this crate.";}
        });
      }
      row.title.textContent=crate.label+(crate.quantity>1?" ("+crate.quantity+" owned)":"");
      row.desc.textContent=crate.detail??"Infinity Dungeon reward.";
      row.btn.disabled=!!blocked;
    }
    for(const [id,row] of controls)if(!(items?.[id]>0)){
      row.card.remove();controls.delete(id);
    }
    for(const [id,n] of owned){
      let row=controls.get(id);
      if(!row){
        const item=ITEMS[id],card=element("article",""),title=element("strong",""),desc=element("p",item.description??"Use this crate when there is room in storage.");
        const btn=element("button","Use"),pick=element(id==="advancedTp"?"input":"select","");
        btn.type="button";btn.className="ptg-theme-exempt";
        pick.setAttribute("aria-label",id==="advancedTp"?"Destination coordinates":"Target for "+item.name);
        if(id==="advancedTp"){pick.type="text";pick.placeholder="X, Y";}
        card.append(title,desc,pick,btn);host.append(card);row={card,title,btn,pick,key:""};controls.set(id,row);
        btn.addEventListener("click",async()=>{
          try{const result=await use(id,pick.value);status.textContent=result?.message??result?.error??"That item could not be used.";}
          catch{status.textContent="That item could not be used.";}
        });
      }
      row.title.textContent=ITEMS[id].name+" ("+n+" owned)";
      const targets=options(id);
      if(id!=="advancedTp"){
        row.pick.hidden=targets===null;
        if(targets!==null){
          const key=JSON.stringify(targets),last=row.pick.value;
          if(row.key!==key){
            row.pick.replaceChildren(...(targets.length?targets.map(t=>new Option(t.label,t.key)):[new Option("No eligible target","")]));
            if(targets.some(t=>t.key===last))row.pick.value=last;
            row.key=key;
          }
        }
      }
      row.btn.disabled=blocked||targets!==null&&!targets.length;
    }
  }
  return {render,open:show};
}
