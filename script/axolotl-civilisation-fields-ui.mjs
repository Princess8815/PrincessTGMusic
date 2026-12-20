import {FIELD_BUILDINGS,FIELD_INFO,fieldCrew,fieldLevel,plotQuote,surveyedField} from "./axolotl-civilisation-fields.mjs";
import {fieldsUsed,fieldsAllowed} from "./axolotl-civilisation-town-hall.mjs";
const PAGE=12, fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
export function mountFields(root,actions){
  const panel=root.querySelector("[data-resource-fields]");
  if(!panel)return {render(){}};
  const get=s=>panel.querySelector(s), list=get("[data-field-grid]"), title=get("[data-field-selected]"),
    info=get("[data-field-details]"), build=get("[data-field-place]"), upgrade=get("[data-field-upgrade]"),
    prev=get("[data-field-prev]"), next=get("[data-field-next]"), pageName=get("[data-field-page]");
  const doc=root.ownerDocument, label=id=>FIELD_INFO[id].label;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  let state,time,page=0,selection=null,lastKey="",busy=false;
  function viewRows(start,end){
    const result=[];
    let offset=0;
    for(const id of FIELD_BUILDINGS){
      const count=state.buildings[id];
      for(let index=Math.max(0,start-offset);index<Math.min(count,end-offset);index++)result.push({id,index,level:fieldLevel(state,id,index)});
      offset+=count;
    }
    return result;
  }
  const price=q=>[...Object.entries(q.costs).map(([id,n])=>fmt.format(n)+" "+id),...(q.land?[q.land+" land"]:[]),actions.duration(q,time)].join(" · ");
  function draw(){
    if(!state)return;
    const used=fieldsUsed(state.buildings), surveyed=fieldsAllowed(state), maxPage=Math.floor(used/PAGE);
    page=Math.min(Math.max(page,0),maxPage);
    const start=page*PAGE, rows=viewRows(start,start+PAGE);
    if(start+rows.length===used&&rows.length<PAGE)rows.push(null);
    const key=JSON.stringify([rows,selection,state.construction?.id,state.construction?.field]);
    if(key!==lastKey){
      const active=doc.activeElement?.dataset?.fieldKey;
      list.replaceChildren(...rows.map(row=>{
        const button=doc.createElement("button");
        button.type="button";button.className="civ-field-tile ptg-theme-exempt";
        const id=row?row.id:"", key=row?id+":"+row.index:"empty";
        button.dataset.fieldKey=key;
        button.setAttribute("aria-pressed",String(row?selection?.id===id&&selection.index===row.index:!selection));
        button.textContent=row?FIELD_INFO[id].icon+" "+label(id)+" #"+(row.index+1)+" · Lv "+fmt.format(row.level)+
          (state.construction?.id===id&&state.construction.field===row.index?" · Upgrading":""):"＋ Empty field";
        button.addEventListener("click",()=>{selection=row?{id,index:row.index}:null;draw();});
        return button;
      }));
      if(active)[...list.children].find(b=>b.dataset.fieldKey===active)?.focus({preventScroll:true});
      lastKey=key;
    }
    prev.disabled=page===0;next.disabled=page>=maxPage;
    text(pageName,"Page "+(page+1)+" of "+(maxPage+1)+" · "+fmt.format(used)+" fields");
    const valid=selection&&fieldLevel(state,selection.id,selection.index)>0;
    build.hidden=!!valid;upgrade.hidden=!valid;
    if(valid){
      const {id,index}=selection, level=fieldLevel(state,id,index), quote=plotQuote(state,id,index);
      text(title,label(id)+" #"+(index+1)+" · Level "+fmt.format(level));
      const pending=state.construction?.id===id&&state.construction.field===index;
      text(info,"Full crew: "+fmt.format(fieldCrew(level))+" · Full output: "+fmt.format(fieldCrew(level)*FIELD_INFO[id].base)+"/s before bonuses. "+
        (pending?"Upgrade finishes in "+Math.max(0,Math.ceil((state.construction.finishesAt-time)/1000))+"s.":price(quote)));
      text(upgrade,pending?"Use a speedup":"Upgrade to level "+fmt.format(level+1));
      upgrade.disabled=busy||(!pending&&!actions.canUpgrade(id,index));
    }else{
      text(title,"Empty field");
      text(info,surveyedField(state)?"Choose a building. Uses 1 land.":"Beyond the "+fmt.format(surveyed)+" surveyed fields: add 5 wood and 2 seconds. Still uses 1 land.");
      for(const button of build.querySelectorAll("[data-place-kind]")){
        const id=button.dataset.placeKind, quote=plotQuote(state,id);
        const pending=state.construction?.id===id&&state.construction.field===undefined;
        button.disabled=busy||(!pending&&!actions.canBuild(id));
        text(button,pending?"Speed up "+label(id):label(id)+" · "+price(quote));
      }
    }
  }
  prev.addEventListener("click",()=>{page--;draw();});
  next.addEventListener("click",()=>{page++;draw();});
  for(const button of build.querySelectorAll("[data-place-kind]"))button.addEventListener("click",()=>actions.place(button.dataset.placeKind));
  upgrade.addEventListener("click",()=>{if(selection)actions.upgrade(selection.id,selection.index);});
  return {render(s,when,disabled){state=s;time=when;busy=disabled;draw();}};
}
