const PALETTE=["#b95f83","#3d8490","#916bb3","#ac7036","#537fae","#6f8650","#815c8d","#ad6358"];
const format=new Intl.NumberFormat();
const percent=new Intl.NumberFormat(undefined,{style:"percent",maximumFractionDigits:2});
export function mountPrizeWheel(dialog,{spin,buy}){
  const root=dialog.matches("[data-prize-wheel]")?dialog:dialog.querySelector("[data-prize-wheel]")??dialog;
  const doc=root.ownerDocument,view=doc.defaultView;
  const node=(tag,css,copy)=>{
    const el=doc.createElement(tag);
    if(css)el.className=css;
    if(copy)el.textContent=copy;
    return el;
  };
  const widget=node("section","civ-prize-wheel");
  const heading=node("h2","","Prize Wheel");heading.id="civ-prize-wheel-title";
  if(!dialog.hasAttribute("aria-labelledby")&&!dialog.hasAttribute("aria-label"))dialog.setAttribute("aria-labelledby",heading.id);
  const close=node("button","civ-prize-wheel-close","Close");
  const header=node("header","civ-prize-wheel-heading");header.append(heading,close);
  const balance=node("p","civ-prize-wheel-balance"), daily=node("p","civ-prize-wheel-daily");
  const display=node("div","civ-prize-wheel-display");display.setAttribute("aria-hidden","true");
  const disc=node("div","civ-prize-wheel-disc"), pointer=node("div","civ-prize-wheel-pointer");
  const hub=node("span","civ-prize-wheel-hub","★");display.append(disc,hub,pointer);
  const oddsTitle=node("h3","","Prizes and odds"), odds=node("ul","civ-prize-wheel-odds");
  const catalog=node("div","civ-prize-wheel-catalog");catalog.append(oddsTitle,odds);
  const grid=node("div","civ-prize-wheel-grid");grid.append(display,catalog);
  const btnSpin=node("button","","Spin"),btnBuy=node("button","","Buy Ticket");
  const actions=node("div","civ-prize-wheel-actions");actions.append(btnSpin,btnBuy);
  const result=node("p","civ-prize-wheel-result");result.setAttribute("role","status");result.setAttribute("aria-atomic","true");
  const reason=node("p","civ-prize-wheel-reason");
  widget.append(header,balance,daily,grid,actions,reason,result);root.append(widget);

  let snapshot={},segments=[],prizeKey="",busy=false,angle=0,animation=null,recentKey,feedback="";
  const labelOf=value=>typeof value==="string"?value:value?.label??segments.find(prize=>prize.id===value?.prizeId)?.label??"";
  const showRecent=()=>{
    const label=labelOf(snapshot.lastPrize), copy=feedback||(label?"Last prize: "+label:"");
    if(result.textContent!==copy)result.textContent=copy;
  };
  function render(next=snapshot){
    snapshot=next;
    const {prizes=[],tickets=0,freeAvailable=false,gold=0,price=0,blocked=false,blockedReason}=next;
    const key=JSON.stringify(prizes);
    if(key!==prizeKey){
      prizeKey=key;
      const valid=prizes.filter(p=>p&&Number.isFinite(p.weight)&&p.weight>0);
      const total=valid.reduce((sum,p)=>sum+p.weight,0);
      let start=0;
      segments=valid.map((p,i)=>{
        const share=p.weight/total,end=start+share*360;
        const segment={...p,start,end,share,mid:(start+end)/2,color:PALETTE[i%PALETTE.length]};
        start=end;
        return segment;
      });
      disc.style.background=segments.length?"conic-gradient("+segments.map(p=>p.color+" "+p.start+"deg "+p.end+"deg").join(", ")+")":"";
      odds.replaceChildren(...segments.map(p=>{
        const item=node("li"),swatch=node("span","civ-prize-wheel-swatch");
        swatch.style.backgroundColor=p.color;
        item.append(swatch,node("span","civ-prize-wheel-prize",p.label),node("span","civ-prize-wheel-chance",percent.format(p.share)));
        return item;
      }));
    }
    balance.textContent=format.format(tickets)+(tickets===1?" ticket":" tickets")+" · "+format.format(gold)+" Gold";
    daily.textContent=freeAvailable?"Daily free spin: 1 available":"Daily free spin: used";
    btnSpin.textContent=freeAvailable?"Spin (Free)":"Spin (1 Ticket)";
    btnBuy.textContent="Buy Ticket ("+format.format(price)+" Gold)";
    btnSpin.disabled=busy||Boolean(blocked)||!segments.length||(!freeAvailable&&tickets<1);
    btnBuy.disabled=busy||Boolean(blocked)||gold<price||price<=0;
    reason.textContent=blocked?blockedReason||"The prize wheel is unavailable right now.":"";
    const last=JSON.stringify(next.lastPrize??null);
    if(last!==recentKey){recentKey=last;feedback="";}
    if(!busy)showRecent();
  }
  async function animateTo(prizeId){
    const hit=segments.find(p=>p.id===prizeId);
    if(!hit)return;
    const goal=(360-hit.mid+360)%360;
    const start=((angle%360)+360)%360;
    const next=start+((goal-start+360)%360)+1440;
    const transform=degrees=>"rotate("+degrees+"deg)";
    const reduced=view?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if(!reduced&&dialog.open&&typeof disc.animate==="function"){
      animation=disc.animate([{transform:transform(start)},{transform:transform(next)}],{duration:2250,easing:"cubic-bezier(.16,.68,.12,1)",fill:"forwards"});
      try{await animation.finished;}catch{/* Closing the wheel skips the visual effect. */}
      animation.cancel();animation=null;
    }
    angle=goal;
    disc.style.transform=transform(angle);
  }
  btnSpin.addEventListener("click",async()=>{
    if(busy||btnSpin.disabled)return;
    busy=true;render();result.textContent="Spinning…";
    let message;
    try{
      const prize=await spin();
      if(!prize?.prizeId)throw new Error("The spin did not complete.");
      await animateTo(prize.prizeId);
      message="You won: "+(labelOf(prize)||prize.prizeId);
    }catch(error){message=error?.message||"Could not spin the wheel.";}
    finally{busy=false;feedback=message;render();}
  });
  btnBuy.addEventListener("click",async()=>{
    if(busy||btnBuy.disabled)return;
    busy=true;render();
    let message;
    try{const response=await buy();message=response===false?"Could not buy a ticket.":"Ticket added.";}
    catch(error){message=error?.message||"Could not buy a ticket.";}
    finally{busy=false;feedback=message;render();}
  });
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>animation?.cancel());
  render();
  return {render,open(){if(!busy){feedback="";showRecent();}if(!dialog.open)dialog.showModal();}};
}
