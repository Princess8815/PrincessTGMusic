import {TROOPS} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
import {battleTile} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";

const prefix="ptg-civ:dungeon-loadouts:1:";
const maxPresets=20, nameLength=32;
const usable=troops=>Object.fromEntries(TROOPS.flatMap(({id})=>{
  const n=troops?.[id];
  return Number.isSafeInteger(n)&&n>0?[[id,n]]:[];
}));
const nonempty=troops=>Object.keys(troops).length>0;
const cleanName=name=>typeof name==="string"?name.trim().slice(0,nameLength):"";

export function recentDungeonArmy(exp){
  const aimedAtDungeon=route=>!route||battleTile(route.toX,route.toY)?.kind==="dungeon";
  const march=exp?.march;
  if(march&&march.kind!=="resource"&&aimedAtDungeon(march.route)&&(!march.returnsAt||march.recalledAt!==undefined)){
    const troops=usable(march.troops);
    if(nonempty(troops))return troops;
  }
  const battle=exp?.lastBattle;
  if(!battle||!aimedAtDungeon(battle.route))return {};
  return usable(Object.fromEntries(TROOPS.map(({id})=>[id,
    (battle.returned?.[id]??0)+(battle.losses?.[id]??0)+(battle.wounded?.[id]??0)])));
}

export function createDungeonLoadouts({getStorage,scope="guest"}){
  const key=prefix+encodeURIComponent(scope||"guest");
  const empty=()=>({last:{},presets:[]});
  let recent=null;
  function read(){
    try{
      const raw=JSON.parse(getStorage()?.getItem(key)??"null"), presets=[];
      for(const row of Array.isArray(raw?.presets)?raw.presets.slice(0,maxPresets):[]){
        const name=cleanName(row?.name),troops=usable(row?.troops);
        if(name&&nonempty(troops)&&!presets.some(p=>p.name===name))presets.push({name,troops});
      }
      return {last:recent??usable(raw?.last),presets};
    }catch{return {...empty(),last:recent??{}};}
  }
  function write(data){
    try{
      const storage=getStorage();
      if(!storage)return false;
      storage.setItem(key,JSON.stringify(data));
      return true;
    }catch{return false;}
  }
  return {
    read,
    remember(raw){
      const last=usable(raw);
      if(!nonempty(last))return false;
      const data=read();
      recent=last;
      return write({...data,last});
    },
    save(rawName,raw){
      const name=cleanName(rawName),troops=usable(raw);
      if(!name||!nonempty(troops))return "Enter a preset name and choose troops.";
      const data=read(), i=data.presets.findIndex(row=>row.name===name);
      if(i<0&&data.presets.length>=maxPresets)return "You have 20 presets. Remove one to make room.";
      if(i<0)data.presets.push({name,troops});
      else data.presets[i]={name,troops};
      return write(data)?null:"This browser couldn't save the preset.";
    },
    remove(name){
      const data=read();
      data.presets=data.presets.filter(row=>row.name!==name);
      return write(data);
    }
  };
}

export function mountDungeonLoadouts({el,button,fields,model,update}){
  const box=el("div","civ-dungeon-loadouts");
  box.dataset.dungeonLoadouts="";
  const last=button("Use last army");
  last.dataset.dungeonLastArmy="";
  const presets=el("details");
  const summary=el("summary","","Troop presets");
  const row=el("div","civ-dungeon-preset-row"), names=el("select"), name=el("input");
  names.dataset.dungeonPreset="";
  names.setAttribute("aria-label","Saved troop presets");
  name.type="text";name.maxLength=nameLength;name.placeholder="Preset name";
  name.dataset.dungeonPresetName="";
  name.setAttribute("aria-label","Troop preset name");
  name.addEventListener("keydown",event=>{if(event.key==="Enter")event.preventDefault();});
  const load=button("Load"), save=button("Save preset"), remove=button("Remove");
  load.dataset.dungeonPresetLoad="";save.dataset.dungeonPresetSave="";remove.dataset.dungeonPresetRemove="";
  const notice=el("p","civ-exp-muted");notice.setAttribute("role","status");
  const help=el("p","civ-exp-muted","Presets stay in this browser and save troop counts only. Saving with the same name updates the preset.");
  row.append(names,load,remove,name,save);
  presets.append(summary,row,help,notice);
  box.append(last,presets);
  let prior="", current=[], lastArmy={}, currentTroops={};
  function fill(troops){
    for(const [id,{input}] of fields)input.value=String(troops[id]??0);
    update();
  }
  const controls=()=>{
    load.disabled=remove.disabled=!names.value;
    const bad=[...fields.values()].some(({input})=>input.validity.badInput||!Number.isSafeInteger(Number(input.value))||Number(input.value)<0);
    save.disabled=bad||!name.value.trim()||!nonempty(currentTroops);
  };
  last.addEventListener("click",()=>{if(!last.disabled)fill(lastArmy);});
  names.addEventListener("change",controls);name.addEventListener("input",controls);
  load.addEventListener("click",()=>{
    const selected=current.find(row=>row.name===names.value);
    if(selected){notice.textContent="Loaded "+selected.name+".";fill(selected.troops);}
  });
  save.addEventListener("click",()=>{
    const message=model.save(name.value,currentTroops);
    notice.textContent=message??"Saved "+cleanName(name.value)+".";
    update();
    if(!message){names.value=cleanName(name.value);controls();}
  });
  remove.addEventListener("click",()=>{
    const chosen=names.value;
    if(!chosen)return;
    notice.textContent=model.remove(chosen)?"Removed "+chosen+".":"This browser couldn't remove the preset.";
    update();
  });
  return {box,render({exp,troops,raid}){
    box.hidden=raid;
    if(raid)return;
    currentTroops=troops;
    const data=model.read();
    current=data.presets;
    lastArmy=nonempty(data.last)?data.last:recentDungeonArmy(exp);
    last.disabled=!nonempty(lastArmy);
    const key=JSON.stringify(current.map(row=>row.name));
    if(prior!==key){
      const chosen=names.value;
      const blank=el("option","",current.length?"Choose a preset":"No presets saved");
      blank.value="";
      names.replaceChildren(blank,...current.map(({name})=>{
        const option=el("option","",name);option.value=name;return option;
      }));
      if(current.some(row=>row.name===chosen))names.value=chosen;
      prior=key;
    }
    controls();
  }};
}
