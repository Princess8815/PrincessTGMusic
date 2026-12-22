import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";
import {builderScriptLabel} from "./axolotl-civilisation-build-requirements.mjs?v=decade-scripts-1";
import {CITY_WALL_INDEX,HOUSE_CAPACITY} from "./axolotl-civilisation-city-plots.mjs";
import {isRemovedSoloHousing} from "./axolotl-civilisation-solo-housing.mjs";
const UNLISTED=new Set(["townHall","researchFacility","walls"]);
const UTILITIES=new Set(["marketplace","reliefStation","townHall","barracks","hospital","tavern","feastingHall","walls","rallyStation","workshop","school","storehouse"]);
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
export const describeCost=q=>q?[
  ...Object.entries(q.costs).filter(([,n])=>n>0).map(([id,n])=>fmt.format(n)+" "+id),
  ...(q.scriptCost>0?[builderScriptLabel(q.scriptCost)]:[]),
  ...(q.land>0?[fmt.format(q.land)+" land"]:[]),
  ...(q.instant?["Instant"]:q.seconds>0?[durationLabel(Math.ceil(q.seconds),4)]:[]),
].join(" · "):"";
const describeBlocks=q=>q?.allowed?"":q?.requirements?.length?q.requirements.join(" "):q?.reason||"Unavailable on this plot.";

export function houseCapacityHelp(level,housing){
  if(housing?.capacityForLevel){
    const capacity=housing.capacityForLevel(level), next=housing.capacityForLevel(level+1);
    const increase=Math.max(0,next-capacity);
    return (level?"This House provides "+fmt.format(capacity)+" base housing. The next level adds "+fmt.format(increase)+".":"A new House adds "+fmt.format(next)+" base housing.")+
      " Residents arrive over time.";
  }

  const base=HOUSE_CAPACITY.base,upgrade=HOUSE_CAPACITY.perUpgrade;
  if(!housing||!Number.isFinite(housing.base)||!Number.isFinite(housing.loyalty)){
    return (level?("Upgrade adds +"+upgrade+" base capacity. A new House on an empty tile adds +"+base+"."):("A new House adds +"+base+" base capacity. Later upgrades add +"+upgrade+" each."))+
      " Loyalty limits how many residents move in. They arrive over time, not when construction finishes.";
  }
  const researched=Number.isFinite(housing.research)?Math.max(0,housing.research):0;
  const delta=level?upgrade:base+researched;
  const current=base+researched+upgrade*Math.max(0,level-1);
  const limit=Math.max(0,Math.min(100,housing.loyalty));
  const oldEffective=Math.floor(housing.base*limit/100);
  const effective=Math.floor((housing.base+delta)*limit/100)-oldEffective;
  return (level?"This House provides "+fmt.format(current)+" base capacity. Upgrade: +"+upgrade+" base (a new House adds +"+(base+researched)+")."
    :"New House: +"+fmt.format(delta)+" base capacity.")+
    " At "+fmt.format(limit)+"% loyalty, this adds "+fmt.format(effective)+" to the city’s population target. "+
    (Number.isFinite(housing.population)?"Residents: "+fmt.format(housing.population)+" / "+fmt.format(Number.isFinite(housing.effective)?housing.effective:oldEffective)+" target. ":"")+
    "Residents move in over time.";
}
export function mountPlotInspector(root,{catalog,getPlot,quote,build,open,teardown,speedup,getHousing}){
  if(!root.ownerDocument||!root.querySelector("[data-city-grid]"))return {open(){},refresh(){}};
  const doc=root.ownerDocument, el=(tag,label)=>{
    const node=doc.createElement(tag);if(label)node.textContent=label;return node;
  };
  const button=label=>{const node=el("button",label);node.type="button";node.className="ptg-theme-exempt";return node;};
  const dialog=el("dialog");dialog.className="civ-building-dialog civ-plot-dialog";
  dialog.setAttribute("aria-labelledby","civ-plot-title");
  const bar=el("div");bar.className="civ-building-dialog-bar";
  const title=el("strong","Build on this tile");title.id="civ-plot-title";
  const form=el("form"),close=button("Close");
  form.method="dialog";close.type="submit";close.autofocus=true;form.append(close);bar.append(title,form);
  const chooser=el("ul");chooser.className="civ-building-list";chooser.setAttribute("aria-label","Buildings available for this plot");
  const details=el("p"), price=el("p"), reason=el("p");reason.className="civ-building-lock";
  const actions=el("div");actions.className="civ-planner-inspector-actions";
  const start=button("Upgrade"), manage=button("Open building"), demolish=button("Downgrade");
  actions.append(start,manage,demolish);dialog.append(bar,chooser,details,price,reason,actions);root.append(dialog);
  let index=null;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const rows=Object.entries(catalog).filter(([id])=>!UNLISTED.has(id)).map(([id,info])=>{
    const row=el("li");row.className="civ-building-choice";row.dataset.buildingChoice=id;
    const copy=el("div"), name=el("strong",info.label), summary=el("small",info.description.split(" Requires ")[0]);
    const cost=el("span"), lock=el("span");cost.className="civ-building-quote";lock.className="civ-building-lock";
    lock.id="civ-build-req-"+id;
    copy.append(name,summary,cost,lock);
    const action=button("Build");action.setAttribute("aria-label","Build "+info.label);action.setAttribute("aria-describedby",lock.id);
    action.addEventListener("click",()=>{
      if(index===null||getPlot(index)?.id||getPlot(index)?.pending||!quote(index,id)?.allowed)return;
      if(build(index,id))dialog.close();
    });
    row.append(copy,action);chooser.append(row);
    return {id,row,summary,cost,lock,action};
  });
  function refresh(){
    if(!dialog.open||index===null)return;
    const row=getPlot(index);
    if(!row){dialog.close();return;}
    const isWalls=index===CITY_WALL_INDEX, id=row.id||row.pending?.id||(isWalls?"walls":null),info=catalog[id];
    text(title,info?.label??"Build on this tile");
    chooser.hidden=Boolean(id);
    actions.hidden=!id;details.hidden=!id;price.hidden=!id;reason.hidden=!id;
    const housing=getHousing?.();
    if(!id){
      for(const {id,row,summary,cost,lock,action} of rows){
        if(housing?.capacityForLevel&&isRemovedSoloHousing(id)){row.hidden=true;action.disabled=true;continue;}
        if(id==="house")text(summary,houseCapacityHelp(0,housing));
        const q=quote(index,id), available=Boolean(q?.allowed), label=describeBlocks(q);
        row.hidden=q?.alreadyBuilt===true;
        row.dataset.available=String(available);
        text(cost,describeCost(q));cost.hidden=!cost.textContent;
        text(lock,label);lock.hidden=!label;
        action.disabled=!available;
      }
      return;
    }
    text(details,id==="house"?houseCapacityHelp(row.level??0,housing):info?.description??"");
    manage.hidden=!UTILITIES.has(row.id);
    demolish.hidden=!teardown||!row.id||(row.id==="townHall"&&row.level<=1)||Boolean(row.pending);
    text(manage,"Open "+(info?.label??"building"));
    start.dataset.buildAction=String(!row.pending);
    if(row.pending){
      text(price,row.pending.downgrade?"Downgrade in progress.":"Construction in progress.");
      reason.hidden=true;start.hidden=Boolean(row.pending.downgrade);start.disabled=start.hidden;text(start,"Use speedup");
      return;
    }
    const q=quote(index,id), costs=describeCost(q);
    price.hidden=!costs;text(price,costs);
    const label=describeBlocks(q);
    text(reason,label);reason.hidden=!label;
    start.hidden=!q;start.disabled=!q?.allowed;
    text(start,isWalls&&!row.id?"Build Walls":"Upgrade to Level "+(row.level+1));
  }
  start.addEventListener("click",()=>{
    const row=getPlot(index);
    if(row?.pending){if(row.pending.downgrade)return;dialog.close();speedup(index);}
    else{const id=row?.id||(index===CITY_WALL_INDEX?"walls":null);if(id&&quote(index,id)?.allowed&&build(index,id))dialog.close();}
  });
  manage.addEventListener("click",()=>{const id=getPlot(index)?.id;dialog.close();if(id)open(id,index);});
  demolish.addEventListener("click",()=>{const row=getPlot(index);if(row?.id&&!row.pending)teardown?.(row.id,index,dialog);});
  return {open(plot){if(!getPlot(plot))return;index=plot;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;refresh();},refresh};
}
