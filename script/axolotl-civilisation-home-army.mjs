import {TROOPS} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
const number=new Intl.NumberFormat("en-US");
const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
export const homeArmy=state=>TROOPS.map(troop=>({id:troop.id,role:troop.role.toLowerCase(),name:troop.name.replace(/^Axolotl /,""),count:count(state?.troops?.[troop.id])}));
export function mountHomeArmy(root){
  const panel=root.querySelector("[data-home-army]");
  if(!panel)return {render(){}};
  const roster=panel.querySelector("[data-home-army-roster]"),sum=panel.querySelector("[data-home-army-total]");
  const doc=panel.ownerDocument;
  const rows=new Map();
  for(const unit of homeArmy(null)){
    const row=doc.createElement("div"),label=doc.createElement("dt"),quantity=doc.createElement("dd");
    label.textContent=unit.name;quantity.textContent="0";
    row.dataset.armyUnit=unit.id;row.dataset.armyRole=unit.role;row.dataset.empty="true";
    row.append(label,quantity);rows.set(unit.id,{row,quantity});roster.append(row);
  }
  const set=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  return {render(state){
    if(panel.hidden)return;
    let total=0;
    for(const unit of homeArmy(state)){
      const {row,quantity}=rows.get(unit.id);
      row.dataset.empty=String(unit.count===0);
      set(quantity,number.format(unit.count));total+=unit.count;
    }
    set(sum,number.format(total));
  }};
}
