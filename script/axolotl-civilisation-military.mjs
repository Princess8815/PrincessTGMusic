import {ACADEMY_VERSION} from "./axolotl-civilisation-city-plots.mjs";

import {durationLabel, TECH} from "./axolotl-civilisation-tech.mjs?v=classic-parity-1";
import {TROOPS, TROOP_BY_ID, barracksCount, barracksLevel, trainSeconds, armyUpkeep, upkeepLabel, troopRequirement, troopStats, trainingQuote, troopCosts, MAX_TRAIN_BATCH} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
export {TROOPS};
export function troopTrainingRequirementText(troop,city=true){
  const levels=Object.entries(troop.requires).map(([id,level])=>(TECH[id]?.label??id)+" Lv "+level);
  return "Requires "+[city?"Barracks Lv "+troop.barracks:"Muster Grounds "+troop.barracks,...levels].join(" · ");
}

export function mountMilitary(root,{state,free,train,dismiss,busy} = {}) {
  const list = root.querySelector?.("[data-troop-list]");
  const form = root.querySelector?.("[data-training-form]");
  if (!list || !form) return {render() {}};
  const doc = root.ownerDocument;
  const el = (tag, text) => {
    const node = doc.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const fmt = n => n.toLocaleString("en-US");
  const costLabel = (troop,quantity,village) => Object.entries(troopCosts(troop,quantity,village))
    .map(([id,amount])=>fmt(amount)+" "+id).join(" · ");
  const text = (node,value) => { if (node.textContent !== value) node.textContent = value; };
  const input = form.querySelector("[data-training-quantity]");
  const destination = form.querySelector("[data-training-destination]");
  const heading = form.querySelector("[data-training-heading]");
  const submit = form.querySelector("[data-train]");
  const cost = form.querySelector("[data-training-cost]");
  const note = form.querySelector("[data-training-note]");
  const required=el("p");required.dataset.trainingRequirements="";note.before(required);
  const queues = form.querySelector("[data-training-queues]");
  const barracks = root.querySelector("[data-barracks-status]");
  const upkeep = root.querySelector("[data-army-upkeep]");
  let chosen = TROOPS[0].id, clock = 0, queueOptions = "";
  let dismissType=null, dismissError="";
  function makeButton(label){const btn=el("button",label);btn.type="button";btn.className="ptg-theme-exempt";return btn;}
  const dismissButton=makeButton("Dismiss troops");
  dismissButton.setAttribute("aria-haspopup","dialog");
  dismissButton.hidden=typeof dismiss!=="function";
  form.append(dismissButton);
  const dismissal=el("dialog");
  dismissal.className="civ-building-dialog civ-field-dialog";
  dismissal.setAttribute("aria-labelledby","civ-dismiss-title");
  dismissal.setAttribute("aria-describedby","civ-dismiss-warning");
  const dismissForm=el("form"), dismissBar=el("div"), dismissTitle=el("h2");
  dismissBar.className="civ-building-dialog-bar";dismissTitle.id="civ-dismiss-title";
  const cancelDismiss=makeButton("Cancel");dismissBar.append(dismissTitle,cancelDismiss);
  const warning=el("p","Dismissal permanently removes troops from this city. No resources or population are refunded. Troops away from home and existing training orders are unaffected.");
  warning.id="civ-dismiss-warning";
  const dismissLabel=el("label","Quantity"), dismissInput=el("input");
  dismissLabel.className="civ-exp-unit";dismissInput.type="number";dismissInput.min="1";dismissInput.step="1";dismissInput.required=true;dismissInput.inputMode="numeric";dismissInput.autofocus=true;
  const dismissAtHome=el("small");dismissLabel.append(dismissInput,dismissAtHome);
  const dismissNote=el("p");dismissNote.setAttribute("role","status");
  const confirmDismiss=makeButton("Confirm dismissal");confirmDismiss.type="submit";
  dismissForm.append(dismissBar,warning,dismissLabel,dismissNote,confirmDismiss);dismissal.append(dismissForm);
  if(!dismissButton.hidden)root.append(dismissal);
  function refreshDismiss(village){
    if(!dismissal.open||!dismissType)return;
    const home=village.troops?.[dismissType]??0;
    const qty=Number(dismissInput.value),valid=Number.isSafeInteger(qty)&&qty>=1&&qty<=home&&!busy();
    dismissInput.max=String(home);
    text(dismissTitle,"Dismiss "+TROOP_BY_ID[dismissType].name);
    text(dismissAtHome,fmt(home)+" available at home");
    confirmDismiss.disabled=!valid;
    text(dismissNote,dismissError||(valid?fmt(qty*TROOP_BY_ID[dismissType].food)+" "+upkeepLabel(village)+" less upkeep.":home?"Choose a quantity between 1 and "+fmt(home)+".":"No units of this type are at home."));
  }
  dismissButton.addEventListener("click",()=>{
    if(typeof dismiss!=="function"||busy()||!(state().troops?.[chosen]>0)||dismissal.open)return;
    dismissType=chosen;dismissInput.value="1";dismissError="";
    dismissal.showModal();refreshDismiss(state());dismissInput.focus();
  });
  dismissInput.addEventListener("input",()=>{dismissError="";refreshDismiss(state());});
  cancelDismiss.addEventListener("click",()=>dismissal.close());
  dismissal.addEventListener("close",()=>{
    const prior=dismissType;dismissType=null;
    if(!dismissButton.disabled)dismissButton.focus({preventScroll:true});
    else cards.find(card=>card.troop.id===prior)?.button.focus({preventScroll:true});
  });
  dismissForm.addEventListener("submit",event=>{
    event.preventDefault();
    if(!dismissal.open||!dismissType||busy())return;
    const qty=Number(dismissInput.value);
    if(!Number.isSafeInteger(qty)||qty<1||qty>(state().troops?.[dismissType]??0))return;
    if(dismiss?.(dismissType,qty)){dismissal.close();render(clock);}
    else{dismissError="Troops could not be dismissed. Check the quantity or try again.";refreshDismiss(state());}
  });
  const cards = TROOPS.map(troop => {
    const cell = el("div");
    cell.className="civ-troop-cell";
    const button = el("button");
    button.type = "button";
    button.className = "civ-troop ptg-theme-exempt";
    const icon = el("span");
    icon.className="civ-troop-icon";
    icon.dataset.role = troop.role.toLowerCase();
    icon.setAttribute("aria-hidden","true");
    icon.innerHTML='<svg viewBox="0 0 42 34"><path fill="currentColor" opacity=".88" d="M9 15 3 11 2 6l5 2 4 4L9 5l3-4 3 5 1 6h10l1-6 3-5 3 4-2 7 4-4 5-2-1 5-6 4c4 4 2 12-4 15-4 2-12 2-16 0-6-3-8-11-4-15z"/><path stroke="#101827" fill="none" stroke-width="2" stroke-linecap="round" d="M14 21h.1m13.8 0h.1m-10 4q3 3 6 0"/></svg>';
    const badge=el("span",troop.icon);badge.className="civ-troop-badge";icon.append(badge);
    const count = el("strong","0");
    const caption = el("span",troop.name.replace("Axolotl ",""));
    const tip = el("div"), role = el("strong",troop.name), stats = el("span"), requirements = el("span");
    tip.className="civ-troop-tooltip";tip.id="civ-troop-"+troop.id;tip.setAttribute("role","tooltip");
    button.setAttribute("aria-describedby",tip.id);
    tip.append(role,stats,requirements);
    button.append(icon,caption,count);
    cell.append(button,tip);
    button.addEventListener("pointerdown",event => { if (event.pointerType === "mouse") cell.dataset.pointerFocus = ""; });
    button.addEventListener("blur",() => { delete cell.dataset.pointerFocus; delete cell.dataset.dismissed; });
    button.addEventListener("pointerenter",() => { delete cell.dataset.dismissed; });
    button.addEventListener("keydown",event => {
      delete cell.dataset.pointerFocus;
      if (event.key === "Escape") cell.dataset.dismissed = "";
    });
    button.addEventListener("click",() => { chosen = troop.id; render(clock); });
    return {troop,cell,button,count,stats,requirements};
  });
  list.replaceChildren(...cards.map(card=>card.cell));
  input.addEventListener("input",()=>render(clock));
  destination.addEventListener("change",()=>render(clock));
  form.addEventListener("submit",event => {
    event.preventDefault();
    if (!busy()) train(chosen,Number(input.value),destination.value);
  });
  function selectQueue(slot){ if(slot) {destination.value=String(slot);render(clock);} }
  function render(now) {
    clock = now;
    const village = state();
    const count = barracksCount(village);
    const selected = destination.value;
    const slots = Array.from({length:count},(_,i)=>i+1);
    const currentTroop=TROOP_BY_ID[chosen];
    const key = chosen+"|"+slots.map(slot => barracksLevel(village,slot)+(village.training[slot] ? "x" : "o")).join("");
    const eligible=slot=>!village.training[slot]&&barracksLevel(village,slot)>=currentTroop.barracks;
    if (key !== queueOptions || !destination.options.length) {
      queueOptions = key;
      const options = slots.map(slot=>{
        const option=el("option",(village.city?"Barracks "+slot+" · Lv "+barracksLevel(village,slot):"Queue "+slot)+(village.training[slot] ? " · busy" : ""));
        option.value=String(slot);
        option.disabled=!eligible(slot);
        return option;
      });
      const split=el("option",count ? "Split across all free queues" : "No queues unlocked");
      split.value="split"; split.disabled=!count;
      destination.replaceChildren(split,...options);
      if (selected && [...destination.options].some(o=>o.value===selected && !o.disabled)) destination.value=selected;
      else destination.value="split";
    }
    for (const {troop,cell,button,count,stats,requirements} of cards) {
      const item = troopStats(village,troop);
      const gate = troopRequirement(village,troop);
      const missing = [gate.barracks && ((village.city?"Barracks Level ":"Muster Grounds ")+troop.barracks),...gate.tech.map(([id,level])=>TECH[id].label+" "+level)].filter(Boolean);
      button.setAttribute("aria-pressed",String(troop.id === chosen));
      cell.dataset.locked = String(!!missing.length);
      text(count,fmt(village.troops[troop.id]));
      button.setAttribute("aria-label",troop.name + ": " + count.textContent + " trained" + (missing.length ? ", locked" : ""));
      text(stats,[item.role,"Attack "+fmt(item.attack),"Defense "+fmt(item.defense),"HP "+fmt(item.hp),
        "Speed "+fmt(item.speed),"Range "+fmt(item.range),"Load "+fmt(item.load),
        "Upkeep "+fmt(item.food)+" "+upkeepLabel(village),(trainSeconds(village,troop)?durationLabel(trainSeconds(village,troop))+" per troop":"Instant training"),item.population+" free pop"].join(" · "));
      text(requirements,"Per troop: "+costLabel(troop,1,village)+" · "+(missing.length?"Requires "+missing.join(", "):"Unlocked"));
    }
    const troop = TROOP_BY_ID[chosen];
    dismissButton.disabled=busy()||!(village.troops?.[chosen]>0);
    refreshDismiss(village);
    if (upkeep) text(upkeep,"Army upkeep: "+fmt(armyUpkeep(village))+" "+upkeepLabel(village));
    text(barracks,village.city?count+(village.economyVersion>=ACADEMY_VERSION?"":"/10")+" Barracks · Highest level "+barracksLevel(village)+"/10":"Barracks level "+barracksLevel(village)+"/10 · "+count+"/10 training queues");
    text(heading,"Train "+troop.name);
    text(required,troopTrainingRequirementText(troop,!!village.city));
    const quantity = Number(input.value);
    input.max = String(Math.max(1,Math.min(MAX_TRAIN_BATCH,Math.floor(free()/troop.population))));
    text(cost,Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_TRAIN_BATCH
      ? "Order cost: "+costLabel(troop,quantity,village)
      : "Per troop: "+costLabel(troop,1,village));
    const quote = trainingQuote(village,chosen,quantity,destination.value,free());
    submit.disabled = busy() || !!quote.error;
    const gate=troopRequirement(village,troop);
    const summary=(gate.barracks||gate.tech.length)&&count?"" : quote.error;
    note.hidden=summary==="";
    text(note,summary ?? (quote.population+" free pop · finishes in "+
      (quote.jobs.some(job=>job.seconds)?durationLabel(Math.max(...quote.jobs.map(job=>job.seconds))):"Instant")+
      (quote.jobs.length > 1 ? " · uses "+quote.jobs.length+" queues" : "")));
    const lines = slots.map(slot => {
      const job = village.training[slot];
      return job ? "Queue "+slot+" · "+fmt(job.count)+" × "+TROOP_BY_ID[job.id].name.replace("Axolotl ","")+" · "+durationLabel(Math.max(0,Math.ceil((job.finishesAt-now)/1000)))+" left"
        : "Queue "+slot+" · Ready";
    });
    if (queues.children.length !== lines.length) queues.replaceChildren(...lines.map(line=>el("div",line)));
    else lines.forEach((line,index)=>text(queues.children[index],line));
  }
  return {render,selectQueue};
}
