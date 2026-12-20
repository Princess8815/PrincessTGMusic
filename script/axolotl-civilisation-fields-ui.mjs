import {FIELD_BUILDINGS,FIELD_INFO,fieldCrew,fieldLevel,plotQuote,surveyedField,isField} from "./axolotl-civilisation-fields.mjs";
import {fieldsUsed,fieldsAllowed} from "./axolotl-civilisation-town-hall.mjs";
import {FIELD_COLS,FIELD_PAGE,FIELD_VIEW,fieldSite,makeFieldLandscape,makeFieldBuilding} from "./axolotl-civilisation-fields-art.mjs";
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
const keyFor=row=>row?.id?row.id+":"+row.index:"empty";

export function mountFields(root,actions){
  const panel=root.querySelector("[data-resource-fields]");
  if(!panel)return {render(){}};
  const get=s=>panel.querySelector(s), list=get("[data-field-grid]"), title=get("[data-field-selected]"),
    info=get("[data-field-details]"), build=get("[data-field-place]"), upgrade=get("[data-field-upgrade]"),
    inspector=title.closest(".civ-field-inspector"), controls=get(".civ-field-pages"),
    prev=get("[data-field-prev]"), next=get("[data-field-next]"), count=get("[data-field-page]"), district=get("[data-field-district]");
  const doc=root.ownerDocument, label=id=>FIELD_INFO[id].label;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const add=(parent,tag,className)=>{const node=doc.createElement(tag);node.className=className;parent.append(node);return node;};
  const backdrop=add(list,"div","civ-field-backdrop");
  const models=add(list,"div","civ-field-models");models.setAttribute("aria-hidden","true");
  const targets=add(list,"div","civ-field-targets");
  let state,time,page=0,activePage=-1,selection=null,lastKey="",busy=false;
  const pct=(n,total)=>n/total*100+"%";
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
    const used=fieldsUsed(state.buildings), surveyed=fieldsAllowed(state), maxPage=Math.floor(used/FIELD_PAGE);
    // Resource types are grouped. Follow the selected job if it moves to its group on completion.
    if(selection&&selection!=="empty"){
      const [kind,index]=selection.split(":");
      if(Number(index)<state.buildings[kind]){
        const offset=FIELD_BUILDINGS.slice(0,FIELD_BUILDINGS.indexOf(kind)).reduce((sum,id)=>sum+state.buildings[id],0);
        page=Math.floor((offset+Number(index))/FIELD_PAGE);
      }
    }
    page=Math.min(Math.max(page,0),maxPage);
    const start=page*FIELD_PAGE, rows=viewRows(start,start+FIELD_PAGE);
    const job=state.construction;
    const newJob=isField(job?.id)&&job.field===undefined?job:null;
    if(start+rows.length===used&&rows.length<FIELD_PAGE)rows.push(newJob?{id:newJob.id,index:state.buildings[newJob.id],pending:true}:null);
    if(activePage!==page){backdrop.replaceChildren(makeFieldLandscape(doc,page));activePage=page;}
    const key=JSON.stringify([page,rows,job?.id,job?.field]);
    if(key!==lastKey){
      const active=doc.activeElement?.dataset?.fieldKey;
      targets.replaceChildren();models.replaceChildren();
      for(const [slot,row] of rows.entries()){
        const {x,y}=fieldSite(slot), value=keyFor(row);
        const button=add(targets,"button","civ-field-tile ptg-theme-exempt");
        button.type="button";button.dataset.fieldKey=value;
        const upgrading=!!row&&(row.pending||(job?.id===row.id&&job.field===row.index));
        const name=row?label(row.id)+(row.pending?", under construction":", level "+fmt.format(row.level)+(upgrading?", upgrading":"")):"Build on an empty field";
        button.setAttribute("aria-label",name);button.title=name;
        button.style.setProperty("--field-x",pct(x,FIELD_VIEW[0]));
        button.style.setProperty("--field-y",pct(y,FIELD_VIEW[1]));
        if(!row){button.classList.add("civ-field-new");const plus=add(button,"span","civ-field-plus");plus.textContent="+";plus.setAttribute("aria-hidden","true");}
        if(row){
          const model=add(models,"span","civ-field-model");
          model.style.setProperty("--field-x",pct(x,FIELD_VIEW[0]));
          model.style.setProperty("--field-y",pct(y,FIELD_VIEW[1]));
          model.style.zIndex=String(Math.round(y));model.dataset.pending=String(!!row.pending);
          model.append(makeFieldBuilding(doc,row.id));
          const badge=add(model,"span","civ-field-level");badge.textContent=row.pending?"…":"Lv "+fmt.format(row.level);
          if(upgrading)button.dataset.upgrading="true";
        }
        button.addEventListener("click",()=>{selection=value;draw();});
        button.addEventListener("keydown",event=>{
          const col=slot%FIELD_COLS, offsets={ArrowLeft:col===0?0:-1,ArrowRight:col===FIELD_COLS-1?0:1,ArrowUp:-FIELD_COLS,ArrowDown:FIELD_COLS,Home:-col,End:Math.min(rows.length-1-slot,FIELD_COLS-1-col)};
          const delta=offsets[event.key], next=targets.children[slot+delta];
          if(!delta||!next)return;
          event.preventDefault();event.stopPropagation();next.focus();
        });
      }
      if(active)[...targets.children].find(b=>b.dataset.fieldKey===active)?.focus({preventScroll:true});
      lastKey=key;
    }
    for(const button of targets.children){
      const pressed=String(button.dataset.fieldKey===selection);
      if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
    }
    controls.hidden=maxPage===0;
    prev.disabled=page===0;next.disabled=page>=maxPage;
    text(count,fmt.format(used)+" built · "+fmt.format(surveyed)+" surveyed");
    text(district,"District "+(page+1)+" of "+(maxPage+1));
    const row=rows.find(item=>keyFor(item)===selection), selected=selection!==null&&row!==undefined;
    inspector.hidden=!selected;
    if(!selected)return;
    build.hidden=!!row;upgrade.hidden=!row;
    if(row){
      const {id,index,level}=row, pending=(newJob?.id===id&&row.pending)||(job?.id===id&&job.field===index);
      text(title,row.pending?label(id)+" under construction":label(id)+" · Level "+fmt.format(level));
      const details=row.pending?"":"Full crew: "+fmt.format(fieldCrew(level))+" · Full output: "+fmt.format(fieldCrew(level)*FIELD_INFO[id].base)+"/s before bonuses. ";
      text(info,details+(pending?(row.pending?"Construction":"Upgrade")+" finishes in "+Math.max(0,Math.ceil((job.finishesAt-time)/1000))+"s.":price(plotQuote(state,id,index))));
      text(upgrade,pending?"Use a speedup":"Upgrade to level "+fmt.format(level+1));
      upgrade.disabled=busy||(!pending&&!actions.canUpgrade(id,index));
    }else{
      text(title,"Build on this field");
      const land=plotQuote(state,"farm").land?" Uses 1 land.":"";
      text(info,(surveyedField(state)?"Choose a resource building.":"Beyond the "+fmt.format(surveyed)+" surveyed fields: +5 wood and +2 seconds.")+land);
      for(const button of build.querySelectorAll("[data-place-kind]")){
        const id=button.dataset.placeKind, quote=plotQuote(state,id);
        button.disabled=busy||!actions.canBuild(id);
        text(button,label(id)+" · "+price(quote));
      }
    }
  }
  function changeDistrict(delta){
    page+=delta;selection=null;draw();
    if(doc.activeElement?.disabled)(delta>0?prev:next).focus();
  }
  prev.addEventListener("click",()=>changeDistrict(-1));
  next.addEventListener("click",()=>changeDistrict(1));
  for(const button of build.querySelectorAll("[data-place-kind]"))button.addEventListener("click",()=>{
    const id=button.dataset.placeKind, expected=id+":"+state.buildings[id];
    if(actions.place(id)!==false){selection=expected;draw();[...targets.children].find(target=>target.dataset.fieldKey===selection)?.focus({preventScroll:true});}
  });
  upgrade.addEventListener("click",()=>{
    if(!selection||selection==="empty")return;
    const [id,index]=selection.split(":");
    if(state.construction?.id===id&&state.construction.field===undefined&&state.buildings[id]===Number(index))actions.place(id);
    else actions.upgrade(id,Number(index));
  });
  return {render(s,when,disabled){
    // A different save shouldn't inherit the previously opened building inspector.
    if(state&&state!==s){page=0;selection=null;}
    state=s;time=when;busy=disabled;draw();
  }};
}
