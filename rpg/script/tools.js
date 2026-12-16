import {itemArtUrl} from "./item-art.js";
// The hotbar tool is a view of the equipment loadout, never a duplicate item.
import { ROTATING_TOOLS } from "./held-items-3d.js";
export class ToolSlot {
  constructor(equipment,onEquip,onCycle){
    this.equipment=equipment;this.farmContext=true;this.order=this.availableTypes();
    if(!this.order.length)throw Error("No starter tools configured");
    this.index=0;
    this.button=document.getElementById("tool-slot");
    this.icon=document.getElementById("tool-icon");
    this.fallback=document.getElementById("tool-fallback");
    this.label=document.getElementById("equipped-tool");this.menu=document.getElementById("rpg-tool-select");this.menu?.addEventListener("change",()=>this.selectType(this.menu.value));
    this.onEquip=onEquip;this.onCycle=onCycle;
    this.button.addEventListener("click",()=>this.cycle());
    this.icon.addEventListener("error",()=>{this.icon.hidden=true;this.fallback.hidden=false;});
    this.render();
  }
  get currentType(){return this.order[this.index]??null;}
  get currentId(){return this.equipment.get(this.currentType)?.id;}
  get current(){return this.equipment.item(this.currentType);}
  availableTypes(){return ROTATING_TOOLS.filter(type=>this.equipment.item(type)&&(this.farmContext||!["hoe","seed_bag","watering_can"].includes(type)));}
  setFarmContext(active){active=!!active;if(this.farmContext===active)return false;this.farmContext=active;this.refresh();return true;}
  refresh(preferred=this.currentType){
    this.order=this.availableTypes();
    this.index=Math.max(0,this.order.indexOf(preferred));this.render();
  }
  selectType(type){
    const index=this.order.indexOf(type);
    if(index<0||!this.equipment.item(type))return false;
    this.index=index;this.render();this.onCycle?.();return true;
  }
  cycle(){return this.order.length?this.selectType(this.order[(this.index+1)%this.order.length]):false;}
  render(){
    const tool=this.current;
    if(this.menu){this.menu.replaceChildren(...this.order.map(type=>{const option=document.createElement("option");option.value=type;option.textContent=this.equipment.item(type).name;return option;}));this.menu.disabled=!this.order.length;this.menu.value=this.currentType??"";}
    if(!tool){this.fallback.textContent="—";this.icon.hidden=true;this.fallback.hidden=false;this.label.textContent="No tool equipped";this.button.title="No tool equipped";this.button.setAttribute("aria-label","No tool equipped");this.onEquip?.(null);return;}
    this.fallback.textContent=tool.icon||"—";
    this.icon.hidden=!tool.iconAsset;this.fallback.hidden=Boolean(tool.iconAsset);
    if(tool.iconAsset)this.icon.src=itemArtUrl(tool,import.meta.url);
    this.label.textContent="Equipped tool: "+tool.name;
    this.button.title=tool.name+" · T to switch";
    this.button.setAttribute("aria-label","Equipped "+tool.name+". Switch tool (T)");
    this.onEquip?.(tool);
  }
}
