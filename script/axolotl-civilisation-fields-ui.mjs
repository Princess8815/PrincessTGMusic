import {FIELD_BUILDINGS,FIELD_INFO,fieldStats,fieldLevel,plotQuote,surveyedField,fieldSlotRequirement,isField} from "./axolotl-civilisation-fields.mjs?v=classic-parity-1";
import {builderScriptLabel} from "./axolotl-civilisation-build-requirements.mjs?v=decade-scripts-1";
import {fieldsUsed,fieldsAllowed} from "./axolotl-civilisation-town-hall.mjs?v=field-cap-1";
import {FIELD_COLS,FIELD_PAGE,FIELD_VIEW,fieldSite,makeFieldLandscape,makeFieldBuilding} from "./axolotl-civilisation-fields-art.mjs?v=level-zero-fence-1";
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
const keyFor=row=>row?.id?row.id+":"+row.index:"empty";

export function mountFields(root,actions){
  const panel=root.querySelector("[data-resource-fields]");
  if(!panel)return {render(){}};
  const get=s=>panel.querySelector(s), list=get("[data-field-grid]"), title=get("[data-field-selected]"),
    info=get("[data-field-details]"), build=get("[data-field-place]"), upgrade=get("[data-field-upgrade]"),
    dialog=get("[data-field-dialog]"), upgradeLock=get("[data-field-upgrade-lock]"), controls=get(".civ-field-pages"),
    prev=get("[data-field-prev]"), next=get("[data-field-next]"), count=get("[data-field-page]"), district=get("[data-field-district]");
  const teardown=get("[data-field-teardown]");
  const doc=root.ownerDocument, label=id=>FIELD_INFO[id].label;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const add=(parent,tag,className)=>{const node=doc.createElement(tag);node.className=className;parent.append(node);return node;};
  const backdrop=add(list,"div","civ-field-backdrop");
  const models=add(list,"div","civ-field-models");models.setAttribute("aria-hidden","true");
  const targets=add(list,"div","civ-field-targets");
  let state,time,page=0,activePage="",selection=null,lastKey="",busy=false;
  let restoreTile=null;
  const focusTile=key=>[...targets.children].find(tile=>tile.dataset.fieldKey===key);
  function openField(key){
    selection=restoreTile=key;
    focusTile(key)?.focus({preventScroll:true});
    if(!dialog.open)dialog.showModal();
    draw();
  }
  dialog.addEventListener("close",()=>{
    if(dialog.open)return;
    selection=null;draw();
    if(!root.querySelector("dialog[open]"))(focusTile(restoreTile)??targets.querySelector("button"))?.focus({preventScroll:true});
  });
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
  const price=q=>[...(q.scriptCost?[builderScriptLabel(q.scriptCost)]:[]),...Object.entries(q.costs).map(([id,n])=>fmt.format(n)+" "+id),...(q.land?[q.land+" land"]:[]),actions.duration(q,time)].join(" · ");
  function requirements(q){
    const lacking=Object.entries(q?.costs??{}).flatMap(([id,amount])=>{
      const missing=Math.round((amount-state.resources[id])*100)/100;
      return missing>0?[fmt.format(missing)+" more "+id]:[];
    });
    if(q?.land>state.land)lacking.push(fmt.format(q.land-state.land)+" more land");
    return [busy?"Wait for the current save or shop action.":"",q?.slotLock??"",...(q?.requirements??[]).map(r=>"Requires "+r+"."),state.construction?"Finish the current construction first.":"",
      lacking.length?"Need "+lacking.join(", ")+".":""].filter(Boolean).join(" ")||"This order is unavailable.";
  }
  function draw(){
    if(!state)return;
    const used=fieldsUsed(state.buildings), surveyed=fieldsAllowed(state), slotLock=fieldSlotRequirement(state), maxPage=Math.floor(used/FIELD_PAGE);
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
    const walled=(state.city?.levels?.walls??0)>0, landscapeKey=page+":"+walled;
    if(activePage!==landscapeKey){backdrop.replaceChildren(makeFieldLandscape(doc,page,Number(walled)));activePage=landscapeKey;}
    const key=JSON.stringify([page,rows,job?.id,job?.field,slotLock]);
    if(key!==lastKey){
      const active=doc.activeElement?.dataset?.fieldKey;
      targets.replaceChildren();models.replaceChildren();
      for(const [slot,row] of rows.entries()){
        const {x,y}=fieldSite(slot), value=keyFor(row);
        const button=add(targets,"button","civ-field-tile ptg-theme-exempt");
        button.type="button";button.dataset.fieldKey=value;button.setAttribute("aria-haspopup","dialog");
        const upgrading=!!row&&(row.pending||(job?.id===row.id&&job.field===row.index));
        const name=row?label(row.id)+(row.pending?", under construction":", level "+fmt.format(row.level)+(upgrading?", upgrading":"")):slotLock||"Build on an empty field";
        button.setAttribute("aria-label",name);button.title=name;
        button.style.setProperty("--field-x",pct(x,FIELD_VIEW[0]));
        button.style.setProperty("--field-y",pct(y,FIELD_VIEW[1]));
        if(!row){button.classList.add("civ-field-new");const plus=add(button,"span","civ-field-plus");plus.textContent=slotLock?"×":"+";plus.setAttribute("aria-hidden","true");}
        if(row){
          const model=add(models,"span","civ-field-model");model.dataset.fieldModel=value;
          model.style.setProperty("--field-x",pct(x,FIELD_VIEW[0]));
          model.style.setProperty("--field-y",pct(y,FIELD_VIEW[1]));
          model.style.zIndex=String(Math.round(y));model.dataset.pending=String(!!row.pending);
          model.append(makeFieldBuilding(doc,row.id));
          model.addEventListener("click",()=>openField(value));
          const badge=add(model,"span","civ-field-level");badge.textContent=row.pending?"…":"Lv "+fmt.format(row.level);
          if(upgrading)button.dataset.upgrading="true";
        }
        button.addEventListener("click",()=>openField(value));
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
    text(count,fmt.format(used)+" / "+fmt.format(surveyed)+" plots used"+(used>surveyed?" (existing fields kept)":""));
    text(district,"District "+(page+1)+" of "+(maxPage+1));
    const row=rows.find(item=>keyFor(item)===selection), selected=selection!==null&&row!==undefined;
    if(!dialog.open)return;
    if(!selected){dialog.close();return;}
    upgradeLock.hidden=true;
    if(teardown)teardown.hidden=true;
    build.hidden=!!row;upgrade.hidden=!row;
    if(row){
      const {id,index,level}=row, pending=(newJob?.id===id&&row.pending)||(job?.id===id&&job.field===index);
      text(title,row.pending?label(id)+" under construction":label(id)+" · Level "+fmt.format(level));
      const q=row.pending?null:plotQuote(state,id,index,{scripts:actions.scripts?.()??0});
      const stats=fieldStats(state,id,level);
      const details=row.pending?"":"Full crew: "+fmt.format(stats.workers)+" · Full output: "+fmt.format(stats.output)+(state.classicResources?"/h":"/s")+" before bonuses."+
        (stats.capacity?" · Adds "+fmt.format(stats.capacity)+" "+FIELD_INFO[id].resource+" capacity before Warehouse bonuses.":"")+" ";
      text(info,details+(pending?(job.finishesAt<=time?"Confirming completion.":(row.pending?"Construction":job.downgrade?"Downgrade":"Upgrade")+" finishes in "+Math.ceil((job.finishesAt-time)/1000)+"s."):price(q)));
      if(teardown){teardown.hidden=!actions.teardown||pending;teardown.disabled=busy;}
      if(pending&&job.downgrade)upgrade.hidden=true;
      upgrade.dataset.buildAction=String(!pending);
      text(upgrade,pending?"Use a speedup":"Upgrade to level "+fmt.format(level+1));
      upgrade.disabled=busy||(!pending&&!actions.canUpgrade(id,index));
      if(upgrade.disabled){
        text(upgradeLock,requirements(pending?null:q));
        upgradeLock.hidden=false;
      }
    }else{
      text(title,slotLock?"No open plots":"Build on this field");
      const land=plotQuote(state,"farm").land?" Uses 1 land.":"";
      text(info,slotLock||(surveyedField(state)?"Choose a resource building.":"Beyond the "+fmt.format(surveyed)+" surveyed fields: "+(state.classicHousing&&state.classicResources?"+5 wood.":"+5 wood and +2 seconds."))+land);
      for(const row of build.querySelectorAll("[data-field-choice]")){
        const id=row.dataset.fieldChoice,q=plotQuote(state,id), button=row.querySelector("button"), lock=row.querySelector("[data-field-lock]");
        const canBuild=!busy&&actions.canBuild(id);
        row.dataset.available=String(canBuild);
        button.disabled=!canBuild;
        text(row.querySelector("[data-field-price]"),price(q));
        lock.hidden=canBuild;
        text(lock,canBuild?"":requirements(q));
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
    if(!dialog.open||selection!=="empty")return;
    // Select the pending plot before the action's synchronous render replaces the + tile.
    selection=restoreTile=expected;
    if(actions.place(id)===false)selection=restoreTile="empty";
    draw();
    if(dialog.open&&!upgrade.hidden&&!upgrade.disabled)upgrade.focus({preventScroll:true});
  });
  teardown?.addEventListener("click",()=>{
    if(teardown.hidden||!dialog.open||!selection)return;
    const [id,index]=selection.split(":");actions.teardown?.(id,Number(index),dialog);
  });
  upgrade.addEventListener("click",()=>{
    if(upgrade.hidden||!dialog.open||!selection||selection==="empty")return;
    const [id,index]=selection.split(":");
    if(state.construction?.id===id&&state.construction.field===undefined&&state.buildings[id]===Number(index)){
      dialog.close();actions.place(id);
    }else{
      if(state.construction?.id===id&&state.construction.field===Number(index))dialog.close();
      actions.upgrade(id,Number(index));
    }
  });
  return {render(s,when,disabled){
    // A different save shouldn't inherit the previously opened building inspector.
    if(state&&state!==s){if(dialog.open)dialog.close();page=0;selection=restoreTile=null;}
    state=s;time=when;busy=disabled;draw();
  }};
}
