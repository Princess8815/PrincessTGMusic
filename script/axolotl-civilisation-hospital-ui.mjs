import {TROOPS} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
import {hospitalLevel,hospitalBeds,hospitalOccupied,healingQuote,NPC_RECOVERY_PERCENT} from "./axolotl-civilisation-hospital.mjs?v=classic-parity-1";
const fmt=new Intl.NumberFormat();
export function mountHospital(root,{heal}={}){
  const panel=root.querySelector("[data-civ-hospital]");
  if(!panel)return {render(){}};
  const get=s=>panel.querySelector(s), select=get("[data-hospital-unit]"), quantity=get("[data-hospital-quantity]"),
    form=get("form"), submit=get("[data-hospital-heal]"), detail=get("[data-hospital-detail]"),
    summary=get("[data-hospital-summary]"), honor=get("[data-hospital-honor]"), stock=get("[data-hospital-stock]");
  let state=null,busy=false,key="";
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  function draw(){
    if(!state)return;
    const level=hospitalLevel(state), beds=hospitalBeds(state), wounded=hospitalOccupied(state);
    text(summary,level?"Level "+fmt.format(level)+" · "+fmt.format(wounded)+" / "+fmt.format(beds)+" beds occupied":
      "Build a Hospital to recover wounded troops.");
    text(honor,"Honor "+fmt.format(state.hospital.honor)+" · Player battles only; NPC raids do not change Honor.");
    const active=TROOPS.filter(t=>(state.hospital.wounded[t.id]??0)>0);
    const names=active.map(t=>t.id+":"+state.hospital.wounded[t.id]).join(",");
    if(names!==key||!select.options.length){
      const old=select.value;
      const options=active.map(t=>{
        const e=root.ownerDocument.createElement("option");
        e.value=t.id;e.textContent=t.name+" · "+fmt.format(state.hospital.wounded[t.id])+" wounded";
        return e;
      });
      select.replaceChildren(...options);
      if(active.some(t=>t.id===old))select.value=old;
      key=names;
    }
    form.hidden=!active.length;
    text(stock,active.length?"Wounded troops wait here and do not fight or consume upkeep until healed.":
      "No troops awaiting treatment. Up to "+NPC_RECOVERY_PERCENT+"% of each troop type lost on NPC attacks can return wounded if beds are free.");
    if(!active.length)return;
    const q=healingQuote(state,select.value,Number(quantity.value));
    quantity.max=q.available||1;
    submit.disabled=busy||!q.valid;
    select.disabled=quantity.disabled=busy;
    text(detail,q.valid?"Heal "+fmt.format(Number(quantity.value))+" for "+fmt.format(q.cost)+" Gold · returns to active duty immediately.":
      !q.available?"No room in the active army for this troop type.":!q.affordable?"Not enough Gold to heal one of these troops.":
      "Choose 1–"+fmt.format(q.affordable)+" to heal.");
  }
  select.addEventListener("change",()=>{quantity.value="1";draw();});
  quantity.addEventListener("input",draw);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(!submit.disabled)heal?.(select.value,Number(quantity.value));
  });
  return {render(v,loading){state=v;busy=loading;draw();}};
}
