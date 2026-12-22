import {HEROES} from "./axolotl-civilisation-heroes.mjs";
import {marchCountdown} from "./axolotl-civilisation-march-clock.mjs?v=production-cap-1";
import {quoteMarchFood} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {TROOPS} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {marchCapacity} from "./axolotl-civilisation-expeditions.mjs?v=dungeon-hero-1";

const format = new Intl.NumberFormat("en-US");
const troopName = new Map(TROOPS.map(({id,name})=>[id,name.replace(/^Axolotl /,"")]));
const words = text => String(text??"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[_-]+/g," ").replace(/^./,c=>c.toUpperCase());
const number = n => format.format(Number.isFinite(n)?n:0);
const total = roster => Object.values(roster??{}).reduce((sum,n)=>Number.isFinite(n)&&n>0?sum+n:sum,0);
const summary = (roster,labels) => Object.entries(roster??{}).filter(([,amount])=>Number.isFinite(amount)&&amount>0)
  .map(([id,amount])=>number(amount)+" "+(labels?.get(id)??words(id))).join(", ");
const weeklyCountdown = ms => {
  const mins = Math.max(0,Math.ceil(ms/60_000));
  if(!mins)return "Reset due";
  const days=Math.floor(mins/1440),hours=Math.floor((mins%1440)/60),remainder=mins%60;
  return "Resets in "+[days?days+"d":"",hours?hours+"h":"",remainder?remainder+"m":""].filter(Boolean).join(" ");
};
const reward = bonus => {
  if(typeof bonus==="string")return bonus;
  if(Array.isArray(bonus))return bonus.map(reward).filter(Boolean).join(", ");
  if(!bonus||typeof bonus!=="object")return "";
  const label=bonus.label??bonus.name??words(bonus.id??bonus.item??bonus.type);
  if(!label)return summary(bonus);
  return (Number.isFinite(bonus.amount??bonus.quantity)?number(bonus.amount??bonus.quantity)+" ":"")+label;
};
export function infinityResultLines(result){
  if(!result)return [];
  return [
    result.cleared?"Floor "+number(result.level)+" cleared.":"Floor "+number(result.level)+" holds. Damage carries over.",
    "Troops lost: "+(summary(result.losses,troopName)||"None"),
    result.heroName?"Commander: "+result.heroName+" | +"+number(result.heroXp)+" XP":"",
    total(result.refund)?"Training-cost refund in a crate: "+summary(result.refund):"",
    total(result.loot)?"Floor loot in a crate: "+summary(result.loot):"",
    reward(result.bonus)?"Bonus: "+reward(result.bonus):"",
  ].filter(Boolean);
}

export function mountInfinityDungeon(panel,{send,openInventory}={}){
  if(!panel)return {render(){}};
  const doc=panel.ownerDocument;
  const make=(tag,className,content)=>{
    const node=doc.createElement(tag);
    if(className)node.className=className;
    if(content!=null)node.textContent=content;
    return node;
  };
  const text=(node,content)=>{if(node.textContent!==content)node.textContent=content;};
  const details=make("details","civ-exp-card");
  details.dataset.infinityDungeon="";
  details.style.marginBlock="0 1rem";
  const heading=make("summary","","Infinity Dungeon");
  heading.style.cursor="pointer";heading.style.fontWeight="750";
  const intro=make("p","civ-exp-lede","Each wave reaches the dungeon in 60 seconds and attacks once. Send multiple waves; defenders do not heal between attacks or when you reload. The run resets every Monday at 00:00 UTC.");
  const inherited=make("p","civ-exp-muted","This city can earn Infinity loot and Solo items. Waves from an earlier save replace the shared-wallet prize with a speedup for that weekly run.");
  const floor=make("p","civ-exp-status"),defenders=make("p"),reset=make("p","civ-exp-muted");
  floor.dataset.infinityFloor="";defenders.dataset.infinityDefenders="";reset.dataset.infinityReset="";
  const last=make("section","civ-exp-results"),lastHeading=make("h3","","Last wave"),lastLines=make("div");
  last.dataset.infinityResult="";
  last.append(lastHeading,lastLines);
  const flight=make("section","civ-exp-results"), flightHeading=make("h3","","Active waves"), flights=make("ul");
  flights.dataset.infinityWaves="";
  const empty=make("p","civ-exp-muted","No active waves.");
  flight.append(flightHeading,empty,flights);
  const crates=make("p","civ-exp-muted");
  crates.dataset.infinityCrates="";
  const open=make("button","civ-exp-button ptg-theme-exempt","Open Inventory");
  open.type="button";open.hidden=typeof openInventory!=="function";
  open.dataset.infinityInventory="";
  open.addEventListener("click",()=>openInventory?.());
  const form=make("form");
  const army=make("fieldset");
  army.style.border="0";army.style.padding="0";army.style.margin="1rem 0 0";army.style.minWidth="0";
  army.append(make("legend","","Assemble your wave"));
  const inputs=make("div","civ-exp-units");
  const fields=new Map();
  for(const {id,name} of TROOPS){
    const label=make("label","civ-exp-unit"), value=make("input"), stock=make("small","civ-exp-muted");
    value.type="number";value.min="0";value.step="1";value.value="0";value.inputMode="numeric";
    value.dataset.infinityTroop=id;
    label.append(make("span","",name),value,stock);inputs.append(label);fields.set(id,{label,value,stock});
  }
  const count=make("p","civ-exp-order-total");
  count.dataset.infinityTroopTotal="";
  const eligibility=make("p","civ-exp-muted");
  const notice=make("p","civ-exp-muted");
  notice.setAttribute("role","status");
  notice.dataset.infinityNotice="";
  const launch=make("button","civ-exp-button civ-exp-primary ptg-theme-exempt","Send wave");
  launch.type="submit";launch.dataset.infinitySend="";
  const commanderLabel=make("label","civ-exp-hero","Commander (optional) "),commander=make("select"),commanderHint=make("p","civ-exp-muted");
  commander.dataset.infinityCommander="";commanderLabel.append(commander);
  army.append(commanderLabel,commanderHint,inputs,count,eligibility);
  form.append(army,launch,notice);
  details.append(heading,intro,inherited,floor,defenders,reset,form,flight,last,crates,open);
  const target=panel.querySelector(".civ-exp-content")??panel;
  if(target.matches(".civ-exp-content")&&target.firstElementChild?.matches(".civ-exp-intro"))target.firstElementChild.after(details);
  else target.prepend(details);

  let current={};
  let pending=false;
  let resultKey="",heroKey=null;
  const waveNodes=new Map();
  function render({state,infinity,heroChoices=[],now=Date.now(),realNow=Date.now(),blocked=false}={}){
    current={state,infinity,heroChoices,now,realNow,blocked};
    details.hidden=!infinity;
    if(!infinity)return;
    inherited.hidden=!infinity.migratedSavedCity;
    const key=JSON.stringify(heroChoices.map(h=>[h.id,h.name,h.stats?.level,h.stats?.attack]));
    if(heroKey!==key){
      const previous=commander.value;
      commander.replaceChildren(...[{id:"",name:"No hero"},...heroChoices].map(h=>{
        const option=make("option","",h.id?(h.name??HEROES[h.id]?.name??h.id)+" (Lv "+h.stats.level+", Attack "+h.stats.attack+")":h.name);
        option.value=h.id;return option;
      }));
      if(heroChoices.some(h=>h.id===previous))commander.value=previous;heroKey=key;
    }
    text(commanderHint,heroChoices.length?"A commander contributes attack and earns battle XP. They return on the same march.":"No idle hero available in this city. Hire one or release a mayor; away heroes must return first.");
    text(floor,"Floor "+number(infinity.floor));
    text(defenders,"Defenders remaining: "+(summary(infinity.defenders,troopName)||"None")+(total(infinity.defenderWounds)?" · "+number(total(infinity.defenderWounds))+" HP damage carried over":""));
    text(reset,Number.isFinite(infinity.resetAt)?weeklyCountdown(infinity.resetAt-realNow):"Weekly reset");
    const nextResults=infinityResultLines(infinity.lastResult);
    const nextKey=JSON.stringify(nextResults);
    if(nextKey!==resultKey){lastLines.replaceChildren(...nextResults.map(line=>make("p","",line)));resultKey=nextKey;}
    last.hidden=!nextResults.length;
    const nextWaves=[];
    const seen=new Set();
    for(const [i,wave] of (infinity.waves??[]).entries()){
      const key=wave.id??i;
      seen.add(key);
      const li=waveNodes.get(key)??make("li");
      waveNodes.set(key,li);
      text(li,[wave.cityName??"Your city","Floor "+number(wave.level),number(total(wave.troops))+" troops",
        wave.hero?"Commander: "+(wave.heroName??HEROES[wave.hero]?.name??wave.hero):"",marchCountdown(wave,now)].filter(Boolean).join(" · "));
      nextWaves.push(li);
    }
    for(const key of waveNodes.keys())if(!seen.has(key))waveNodes.delete(key);
    if(nextWaves.length!==flights.children.length||nextWaves.some((node,i)=>node!==flights.children[i]))flights.replaceChildren(...nextWaves);
    empty.hidden=!!nextWaves.length;flights.hidden=!nextWaves.length;
    const crateCount=(infinity.crates??[]).reduce((n,row)=>n+(Number(row.quantity)||0),0);
    text(crates,crateCount?number(crateCount)+" unopened reward "+(crateCount===1?"crate":"crates")+". Open in Item Inventory.":"Resource rewards and training-cost refunds go to Item Inventory as crates.");
    paintFields();
  }
  function paintFields(){
    const {state,infinity,blocked,heroChoices=[]}=current;
    if(!infinity)return {};
    const cap=marchCapacity(state??{});
    let invalid=false;
    const troops={};
    for(const [id,{label,value,stock}] of fields){
      const available=state?.troops?.[id]??0,n=Number(value.value);
      label.hidden=available<=0&&!n&&!value.validity.badInput;
      value.max=String(available);
      text(stock,number(available)+" at home");
      if(value.validity.badInput||!Number.isSafeInteger(n)||n<0||n>available)invalid=true;
      else if(n>0)troops[id]=n;
    }
    const selected=total(troops),rations=quoteMarchFood(state,troops,60_000);
    text(count,number(selected)+" / "+number(cap)+" troops selected");
    const reason=pending?"Sending…":blocked?"Orders are unavailable right now.":infinity.canSend===false?(infinity.sendReason??"Wait until you can send another wave."):
      cap<=0?"Build a Rally Spot in this city.":invalid?"Enter whole troop counts within the available army.":selected>cap?"This wave exceeds the Rally Spot capacity.":!selected?"Choose troops to send a wave.":!rations.foodAllowed?"Need "+number(rations.foodShort)+" more Food for travel.":"";
    text(eligibility,reason||(rations.foodCost?number(rations.foodCost)+" Food for the round trip.":""));
    launch.disabled=Boolean(reason)||typeof send!=="function";
    commander.disabled=pending||blocked||!heroChoices.length;
    return troops;
  }
  form.addEventListener("input",()=>{text(notice,"");paintFields();});
  commander.addEventListener("change",()=>{text(notice,"");paintFields();});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const troops=paintFields();
    if(launch.disabled||pending)return;
    const draft=new Map([...fields].map(([id,{value}])=>[id,value.value])),hero=commander.value;
    pending=true;text(notice,"");paintFields();
    try{
      if(await send(troops,hero)){
        if(commander.value===hero)commander.value="";
        for(const [id,{value}] of fields)if(value.value===draft.get(id))value.value="0";
        text(notice,"Wave sent.");
      }else text(notice,"Wave not sent. Check your troops and try again.");
    }catch{text(notice,"Wave not sent. Refresh before retrying.");}
    finally{pending=false;paintFields();}
  });
  return {render};
}
