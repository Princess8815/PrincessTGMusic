export function mountPlotInspector(root,{catalog,getPlot,quote,build,open,remove,speedup}){
  if(!root.ownerDocument||!root.querySelector("[data-city-grid]"))return {open(){},refresh(){}};
  const doc=root.ownerDocument, el=(tag,label)=>{
    const node=doc.createElement(tag);if(label)node.textContent=label;return node;
  };
  const dialog=el("dialog");dialog.className="civ-building-dialog";dialog.setAttribute("aria-label","Building plot");
  const bar=el("div");bar.className="civ-building-dialog-bar";
  const title=el("strong","Build"), form=el("form"), close=el("button","Close");
  form.method="dialog";close.className="ptg-theme-exempt";form.append(close);bar.append(title,form);
  const chooser=el("label","Building ");
  const select=el("select");chooser.append(select);const blank=el("option","Choose a building");blank.value="";select.append(blank);
  for(const [id,info] of Object.entries(catalog)){
    if(id==="townHall"||id==="researchFacility")continue;
    const option=el("option",info.label);option.value=id;select.append(option);
  }
  const details=el("p"), price=el("p");
  const actions=el("div");actions.className="civ-planner-inspector-actions";
  const start=el("button","Build"), manage=el("button","Open building"), demolish=el("button","Remove Hut");
  for(const button of [start,manage,demolish]){button.type="button";button.className="ptg-theme-exempt";}
  actions.append(start,manage,demolish);dialog.append(bar,chooser,details,price,actions);root.append(dialog);
  const utilities=new Set(["townHall","barracks","hospital","tavern","walls","rallyStation","workshop","school","storehouse"]);
  let index=null;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  function refresh(){
    if(!dialog.open||index===null)return;
    const row=getPlot(index);
    if(!row){dialog.close();return;}
    const id=row.id||row.pending?.id||select.value, info=catalog[id];
    text(title,info?.label??"Build on this tile");text(details,info?.description??"Choose a building.");
    chooser.hidden=Boolean(row.id||row.pending);
    manage.hidden=!utilities.has(row.id);
    demolish.hidden=row.id!=="hut"||Boolean(row.pending);
    text(manage,"Open "+(info?.label??"building"));
    if(row.pending){
      text(price,"Construction in progress.");
      start.hidden=false;start.disabled=false;text(start,"Use speedup");
      return;
    }
    const q=id?quote(index,id):null;
    const costs=q?Object.entries(q.costs).map(([k,n])=>n+" "+k).join(" · "):"";
    text(price,q?([costs,q.seconds>0?q.seconds+"s":"",q.reason].filter(Boolean).join(" · ")):"");
    start.hidden=!q;start.disabled=!q?.allowed;
    text(start,row.id?"Upgrade to Level "+(row.level+1):"Place building");
  }
  select.addEventListener("change",refresh);
  start.addEventListener("click",()=>{
    const row=getPlot(index);
    if(row?.pending){dialog.close();speedup(index);}
    else if(build(index,row?.id||select.value))dialog.close();
  });
  manage.addEventListener("click",()=>{const id=getPlot(index)?.id;dialog.close();if(id)open(id,index);});
  demolish.addEventListener("click",()=>{if(remove(index))dialog.close();});
  return {open(plot){if(!getPlot(plot))return;index=plot;select.value="";if(!dialog.open)dialog.showModal();refresh();},refresh};
}
