import {STARTER_QUESTS,starterQuestCleared,nextStarterQuest,dailyQuests,starterHomeName,starterQuestDescription,starterQuestHint,starterQuestResources} from "./axolotl-civilisation-quests.mjs?v=classic-parity-1";
import {ageTwoQuestRows,ageTwoRewardLabel} from "./axolotl-civilisation-age-two-quests.mjs?v=classic-parity-1";
import {citySlot} from "./axolotl-civilisation-empire.mjs?v=classic-parity-1";
import {soloExpansionQuote} from "./axolotl-civilisation-expansion.mjs?v=classic-parity-1";
import {MEDAL_TIERS,medalName,medalDropLevels} from "./axolotl-civilisation-medals.mjs?v=1";
const format=new Intl.NumberFormat("en-US");
const guide=[
  ["Give your first axolotl a home",state=>"I’m Brook. Start with a "+starterHomeName(state)+" on any open city plot. That gives your first resident somewhere to live.","city","Go to City"],
  ["Get resources flowing","Open Resource Fields and pick the + plot. A Farm makes food once a villager can work it.","fields","Open Resource Fields"],
  ["Upgrade Town Hall","Select your Town Hall and upgrade it to level 2. That opens the Academy for research and the Embassy for alliances.","hall","Open Town Hall"],
  ["Make room for city two","Claim your starter rewards here. They include two Cross Medals. When you have enough Prestige and both medals, choose a vacant Plains tile on the map. Bring 250 trained Workers and 10,000 of each resource. The new city keeps 5,000 of each.","",""],
];
const guideArt='<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="39" fill="#52426e"/><path fill="#bf79b8" stroke="#e9a8d6" stroke-width="2" d="M20 36Q4 16 10 17L24 25Q10 9 17 9L29 27M60 36Q76 16 70 17L56 25Q70 9 63 9L51 27M20 42Q4 33 8 42L21 49M60 42Q76 33 72 42L59 49"/><path fill="#efb6d8" d="M18 38Q18 24 40 25Q62 24 62 38V51Q61 63 40 64Q19 63 18 51Z"/><circle cx="29" cy="44" r="3" fill="#322345"/><circle cx="51" cy="44" r="3" fill="#322345"/><path d="M34 48Q40 54 46 48" fill="none" stroke="#694762" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="25" cy="50" rx="4" ry="2" fill="#e78fb5"/><ellipse cx="55" cy="50" rx="4" ry="2" fill="#e78fb5"/></svg>';
function button(doc,label){
  const b=doc.createElement("button");b.className="civ-exp-button ptg-theme-exempt";b.type="button";b.textContent=label;return b;
}
const copy=(n,value)=>{if(n&&n.textContent!==value)n.textContent=value;};
export function mountExpansionTooltip(unlockButton,unlock){
  if(!unlockButton)return ()=>{};
  const doc=unlockButton.ownerDocument, wrapper=doc.createElement("div"), tip=doc.createElement("div");
  const info=button(doc,"?");
  wrapper.className="civ-expansion-unlock";
  wrapper.hidden=true;
  tip.id="civ-expansion-tooltip";tip.className="civ-expansion-tooltip";tip.setAttribute("role","tooltip");
  info.classList.add("civ-expansion-info");
  info.setAttribute("aria-label","City slot requirements");info.setAttribute("aria-controls",tip.id);
  unlockButton.setAttribute("aria-describedby",tip.id);
  unlockButton.before(wrapper);wrapper.append(unlockButton,info,tip);
  let allowed=false,pinned=false,hover=false,focused=false,suppress=false;
  const sync=()=>{
    const visible=!suppress&&(pinned||hover||focused);
    tip.hidden=!visible;info.setAttribute("aria-expanded",String(visible));
  };
  unlockButton.addEventListener("click",()=>{if(allowed)unlock?.();});
  wrapper.addEventListener("pointerenter",event=>{if(event.pointerType!=="touch"){hover=true;suppress=false;sync();}});
  wrapper.addEventListener("pointerleave",()=>{hover=false;sync();});
  wrapper.addEventListener("focusin",event=>{if(event.target===unlockButton){focused=true;suppress=false;sync();}});
  wrapper.addEventListener("focusout",event=>{
    if(event.target===unlockButton)focused=false;
    if(!wrapper.contains(event.relatedTarget)){pinned=false;sync();}else sync();
  });
  info.addEventListener("click",()=>{pinned=!pinned;suppress=false;sync();});
  doc.addEventListener("pointerdown",event=>{
    if(pinned&&!wrapper.contains(event.target)){pinned=false;sync();}
  });
  doc.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&!wrapper.hidden&&!tip.hidden){event.stopPropagation();suppress=true;pinned=false;sync();}
  },true);
  sync();
  return (quote,busy,requirements)=>{
    wrapper.hidden=!quote;
    allowed=Boolean(quote?.allowed&&!busy&&typeof unlock==="function");
    unlockButton.setAttribute("aria-disabled",String(!allowed));
    unlockButton.hidden=!quote||quote.maxed;
    if(!quote){pinned=hover=focused=suppress=false;sync();return;}
    copy(unlockButton,"Unlock Slot "+(quote.next??""));
    copy(tip,requirements);
  };
}
const rewardText=(quest,city)=>[format.format(quest.prestige)+" Prestige",
  ...(quest.medals?[format.format(quest.medals)+" "+medalName(quest.medalTier,quest.medals)]:[]),
  ...Object.entries(starterQuestResources(quest,city)).map(([id,n])=>format.format(n)+" "+id)
].join(" · ");
function mountStarterStrip(root,claim){
  const doc=root.ownerDocument, board=root.querySelector("[data-city-grid]");
  if(!board)return ()=>{};
  const strip=doc.createElement("section");
  strip.className="civ-starter-strip";strip.dataset.starterQuest="";strip.hidden=true;
  strip.setAttribute("aria-label","Current starter quest");
  const progress=doc.createElement("span"), title=doc.createElement("h2"), hint=doc.createElement("p"), take=button(doc,"Claim");
  hint.className="civ-starter-quest-hint";
  progress.className="civ-starter-quest-progress";progress.setAttribute("role","status");
  title.tabIndex=-1;take.disabled=true;strip.append(title,hint,progress,take);
  board.before(strip);
  let id="";
  take.addEventListener("click",()=>{if(id&&!take.disabled)claim?.(id,false);});
  return (quest,ready,busy,capital)=>{
    const focus=doc.activeElement===take;
    strip.hidden=!quest;
    id=quest?.id??"";
    if(!quest){
      if(focus)root.querySelector("#village-panel [role=tab][aria-selected=true]")?.focus({preventScroll:true});
      return;
    }
    strip.dataset.questId=quest.id;strip.dataset.status=ready?"ready":"current";
    copy(title,quest.title);title.title=quest.title;
    copy(hint,starterQuestHint(quest,capital));
    take.setAttribute("aria-label","Claim reward: "+quest.title);
    const number=STARTER_QUESTS.indexOf(quest)+1;
    const status="Starter quest "+number+" of "+STARTER_QUESTS.length+(ready?", ready to claim":", in progress");
    progress.setAttribute("aria-label",status);progress.title=status;
    copy(progress,ready?"Ready":number+" / "+STARTER_QUESTS.length);
    take.disabled=!ready||busy||typeof claim!=="function";
    if(focus&&take.disabled)title.focus({preventScroll:true});
  };
}
function mountQuestExpansion(panel,claim){
  const section=panel.querySelector("[data-quest-expansion]");
  if(!section)return ()=>{};
  const doc=section.ownerDocument;
  const questLists=[...section.querySelectorAll("[data-age-two-quests]")];
  const achievementLists=[...section.querySelectorAll("[data-achievement-list]")];
  const seen=new Map();
  const paint=(list,rows,makeRow)=>{
    const key=JSON.stringify(rows);
    if(seen.get(list)===key)return;
    const id=doc.activeElement?.closest?.("[data-expansion-id]")?.dataset.expansionId;
    const moveFocus=!!id&&list.contains(doc.activeElement);
    list.replaceChildren(...rows.map(makeRow));
    if(moveFocus){
      const selected=[...list.children].find(n=>n.dataset.expansionId===id);
      (selected?.querySelector("button:not(:disabled)")??selected)?.focus({preventScroll:true});
    }
    seen.set(list,key);
  };
  function entry(id,title,description,detail,state,cta){
    const node=doc.createElement("li"), left=doc.createElement("div"), name=doc.createElement("strong"),
      objective=doc.createElement("p"), reward=doc.createElement("small");
    node.className="civ-quest-row";node.dataset.expansionId=id;node.dataset.status=state;node.tabIndex=-1;
    name.textContent=title;objective.textContent=description;reward.textContent=detail;
    left.append(name,objective,reward);
    const side=doc.createElement("div");side.className="civ-quest-actions";side.append(cta);
    node.append(left,side);
    return node;
  }
  return (context,busy)=>{
    section.hidden=!context;
    if(!context)return;
    const quests=context.serverQuests??ageTwoQuestRows(context), badges=context.badges??[];
    for(const list of questLists){
      const group=list.dataset.ageTwoQuests;
      paint(list,quests.filter(q=>q.group===group).map(q=>({...q,busy})),q=>{
        const donation=group==="donations";
        const node=q.status==="ready"?button(doc,donation?"Donate":"Claim"):doc.createElement("span");
        if(q.status==="ready"){
          node.disabled=busy;
          node.setAttribute("aria-label",(donation?"Donate: ":"Claim reward: ")+q.title);
          node.addEventListener("click",()=>claim?.(q.id));
        }else node.textContent=q.status==="claimed"?"Claimed":q.status==="locked"?"Later":donation?"Not enough in this city":"In progress";
        return entry(q.id,q.title,q.description,q.reward??ageTwoRewardLabel(q),q.status,node);
      });
    }
    for(const list of achievementLists){
      const group=list.dataset.achievementList;
      const rows=badges.filter(a=>a.group===group).map(a=>({...a,earned:a.earned||context.empire.achievements?.includes(a.id)}));
      copy(section.querySelector('[data-achievement-count="'+group+'"]'),rows.filter(a=>a.earned).length+" / "+rows.length);
      paint(list,rows,a=>{
        const flag=doc.createElement("span");flag.textContent=a.earned?"Earned":"In progress";
        const value=a.earned?a.need:Math.min(a.need,a.count);
        return entry(a.id,a.title,a.description,format.format(value)+" / "+format.format(a.need),a.earned?"ready":"in-progress",flag);
      });
    }
  };
}
export function mountEmpireUi(root,{cycle,found,unlock,claim,claimAgeTwo,open,tutorial}={}){
  const doc=root.ownerDocument, header=doc?.querySelector("[data-civ-empire]"), panel=root.querySelector('[data-civ-view-panel="quests"]');
  if(!panel||!header)return {render(){}};
  const h=s=>header.querySelector('[data-empire-'+s+']');
  const group=panel.querySelector("[data-quest-guide]"), starter=panel.querySelector("[data-quest-starter]"), daily=panel.querySelector("[data-quest-daily]");
  const city=h("name"), prev=h("prev"),next=h("next"),foundButton=h("found"),unlockButton=h("unlock"),req=h("req"),status=h("status");
  const renderSlotTooltip=mountExpansionTooltip(unlockButton,unlock);
  prev.addEventListener("click",()=>cycle(-1));next.addEventListener("click",()=>cycle(1));foundButton.addEventListener("click",()=>found());
  const collection=panel.querySelector("[data-medal-collection]");
  const medalRows=new Map(MEDAL_TIERS.map(tier=>{
    const row=doc.createElement("li"),name=doc.createElement("strong"), desc=doc.createElement("small"),quantity=doc.createElement("span");
    name.textContent=medalName(tier);
    const levels=medalDropLevels(tier);
    desc.textContent="Site levels "+levels.join(", ");
    row.append(name,desc,quantity);collection.append(row);return [tier,{row,quantity}];
  }));
  const art=group.querySelector("[data-guide-art]");art.innerHTML=guideArt;
  const guideTitle=group.querySelector("[data-guide-title]"), guideCopy=group.querySelector("[data-guide-copy]"), go=group.querySelector("[data-guide-go]");
  const advance=group.querySelector("[data-guide-next]"),dismiss=group.querySelector("[data-guide-dismiss]"), replay=panel.querySelector("[data-quest-replay]");
  const drawStarterStrip=mountStarterStrip(root,claim), drawExpansion=mountQuestExpansion(panel,claimAgeTwo);
  let step=0,replaying=false,current=null,questCity=null,renderKey="";
  function drawGuide(){
    if(!current)return;
    group.hidden=!replaying&&current.tutorial!=="new";replay.hidden=!group.hidden;
    const [head,line,target,label]=guide[step];
    copy(guideTitle,head);copy(guideCopy,typeof line==="function"?line(questCity):line);
    go.hidden=!target;copy(go,label);
    copy(advance,step+1===guide.length?"Done":"Next tip");
  }
  go.addEventListener("click",()=>{const target=guide[step][2];if(target)open(target);});
  advance.addEventListener("click",()=>{
    if(step+1<guide.length){step++;drawGuide();return;}
    replaying=false;step=0;tutorial("complete");
  });
  dismiss.addEventListener("click",()=>{step=0;replaying=false;tutorial("dismissed");});
  replay.addEventListener("click",()=>{step=0;replaying=true;drawGuide();advance.focus();});
  function row(quest,state,isDaily=false){
    const node=doc.createElement("li");node.className="civ-quest-row";node.dataset.questId=quest.id;node.dataset.status=state;
    const details=doc.createElement("div"),name=doc.createElement("strong"),desc=doc.createElement("p"),reward=doc.createElement("small");
    name.textContent=quest.title;desc.textContent=starterQuestDescription(quest,questCity)??(isDaily?"Done today: "+quest.count+" / "+quest.need:"");
    reward.textContent=rewardText(quest,questCity);
    details.append(name,desc,reward);
    const actions=doc.createElement("div");actions.className="civ-quest-actions";
    if(state==="ready"){
      const b=button(doc,"Claim");b.addEventListener("click",()=>claim(quest.id,isDaily));actions.append(b);
    }else if(state==="current"&&!isDaily){
      const b=button(doc,"Show me");b.addEventListener("click",()=>open(quest.target));actions.append(b);
    }else{const badge=doc.createElement("span");badge.textContent=state==="claimed"?"Claimed":state==="locked"?"Later":"In progress";actions.append(badge);}
    node.append(details,actions);return node;
  }
  return {render({empire,capital,totals,busy=false,message="",expansion,serverStarter,serverOnly=false}){
    current=empire;questCity=capital;drawGuide();
    copy(panel.querySelector("[data-quest-scripts]"),"Builder’s Scripts: "+format.format(empire.builderScripts));
    const count=empire.cities.length+1;
    copy(city,"City "+empire.active+" / "+count);
    prev.disabled=next.disabled=count<2||busy;
    const solo=Number.isSafeInteger(empire.cityCapacity), expansionQuote=solo?soloExpansionQuote(empire,totals):null;
    const {goal,available}=solo?{goal:expansionQuote.goal,available:expansionQuote.open>0}:citySlot(empire,totals);
    for(const [tier,{row,quantity}] of medalRows){
      copy(quantity,format.format(empire.medals[tier]));
      row.dataset.required=String(tier===goal?.medalTier);
    }
    const summary=goal?format.format(totals.prestige)+" / "+format.format(goal.prestige)+" Prestige · "+
      format.format(empire.medals[goal.medalTier])+" / "+format.format(goal.medals)+" "+medalName(goal.medalTier,goal.medals)+
      (goal.townHall?" · Town Hall "+totals.townHall+" / "+goal.townHall:""):"";
    if(req)req.hidden=solo;
    if(solo){
      const requirements=expansionQuote.owned+" / "+expansionQuote.capacity+" unlocked ("+expansionQuote.max+" max)"+
        (goal?" · Slot "+expansionQuote.next+": "+summary:"");
      renderSlotTooltip(expansionQuote,busy,requirements+(expansionQuote.reason?" · "+expansionQuote.reason:""));
      foundButton.hidden=!available;
      foundButton.title=available?"Choose a vacant Plains tile for your already unlocked city slot.":"Unlock a city slot first.";
    }else{
      renderSlotTooltip(null);
      copy(req,"Next city: "+summary);
      foundButton.hidden=false;
      foundButton.title=available?"Spend "+goal.medals+" "+medalName(goal.medalTier,goal.medals)+" and choose a vacant Plains tile.":req.textContent;
    }
    copy(status,message);foundButton.disabled=busy||!available;
    const nextStarter=nextStarterQuest(empire.claims);
    const starterReady=serverOnly?!!serverStarter?.ready&&serverStarter.id===nextStarter?.id:!!nextStarter?.done(capital,empire);
    drawStarterStrip(nextStarter,starterReady,busy,capital);
    drawExpansion(expansion,busy);
    const starterRows=STARTER_QUESTS.map(quest=>[quest,starterQuestCleared(quest,empire.claims)?"claimed":quest!==nextStarter?"locked":starterReady?"ready":"current"]);
    const dailyRows=dailyQuests(totals.townHall).map(q=>[{...q,count:Math.min(q.need,empire.daily.counts[q.id]??0)},
      empire.daily.claims.includes(q.id)?"claimed":empire.daily.counts[q.id]>=q.need?"ready":"current"]);
    const key=JSON.stringify([starterHomeName(capital),starterRows.map(([q,s])=>[q.id,s]),dailyRows.map(([q,s])=>[q.id,q.count,s]),empire.daily.day]);
    if(key!==renderKey){
      const focused=doc.activeElement?.closest?.("[data-quest-id]")?.dataset.questId;
      starter.replaceChildren(...starterRows.map(([q,s])=>row(q,s)));
      daily.replaceChildren(...dailyRows.map(([q,s])=>row(q,s,true)));
      if(focused){
        const rows=[...starter.children,...daily.children];
        const matching=rows.find(n=>n.dataset.questId===focused);
        (matching?.querySelector("button")??rows.find(n=>n.dataset.status==="ready"||n.dataset.status==="current")?.querySelector("button"))?.focus({preventScroll:true});
      }
      renderKey=key;
    }
  }};
}
