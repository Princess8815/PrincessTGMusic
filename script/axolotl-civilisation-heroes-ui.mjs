import {ACADEMY_VERSION} from "./axolotl-civilisation-city-plots.mjs";
import {HEROES,HERO_IDS,heroStats,heroCapacity,heroCandidate,innLevel,heroHireRequirement,HERO_ATTRIBUTES} from "./axolotl-civilisation-heroes.mjs";
export function mountTavern(root,actions) {
  const roster=root.querySelector("[data-civ-heroes]");
  if(!roster)return {render(){}};
  const intro=root.querySelector("[data-tavern-intro]"), title=root.querySelector("[data-hero-dialog-title]");
  let mode="inn";
  const el=(tag,content)=>{const e=root.ownerDocument.createElement(tag);if(content)e.textContent=content;return e;};
  const text=(n,value)=>{if(n.textContent!==value)n.textContent=value;};
  const rows=HERO_IDS.map(id=>{
    const hero=HEROES[id], card=el("article"), name=el("strong",hero.icon+" "+hero.name);
    const loyalty=el("p"), reward=el("button","Reward"), stats=el("p"), progress=el("p"), hire=el("button","Hire · "+hero.gold+" gold");
    const label=el("label","Assignment "), roles=el("select");
    roles.setAttribute("aria-label",hero.name+" assignment");
    for(const [value,title] of [["idle","Unassigned"],["mayor","Mayor"],["military","Military"]]){
      const option=el("option",title);option.value=value;roles.append(option);
    }
    hire.type="button";hire.addEventListener("click",()=>actions.hire(id));
    roles.addEventListener("change",()=>actions.assign(id,roles.value));
    const attrs=el("div"), points=el("span");
    attrs.className="civ-hero-points";attrs.append(points);
    for(const attribute of HERO_ATTRIBUTES){
      const button=el("button","+"+attribute);
      button.type="button";button.addEventListener("click",()=>actions.invest(id,attribute));attrs.append(button);
    }
    reward.type="button";reward.className="ptg-theme-exempt";reward.addEventListener("click",()=>actions.reward?.(id));
    label.append(roles);card.append(name,stats,progress,loyalty,reward,hire,label,attrs);roster.append(card);
    return {id,card,name,stats,progress,loyalty,reward,hire,label,roles,attrs,points};
  });
  return {setMode(value){mode=value==="hall"?"hall":"inn";},render(state,busy){
    const modern=state.economyVersion>=ACADEMY_VERSION, capacity=heroCapacity(state), hiredCount=Object.keys(state.heroes??{}).length, inn=innLevel(state);
    const hall=mode==="hall";
    if(title)text(title,hall?"Feasting Hall":"Inn");
    roster.hidden=hall?!hiredCount:!inn&&!hiredCount;
    const usage=(modern?"Feasting Hall":"Tavern")+" hero slots: "+hiredCount+" / "+capacity+".";
    const overflow=modern&&hiredCount>capacity?" Your existing heroes stay. Add more slots before recruiting.":"";
    text(intro,hall?usage+" Each Feasting Hall level adds one slot, up to 10."+overflow+
      (hiredCount?" Assign your heroes here.":" Recruit from the Inn."):
      (inn?"Inn level "+inn+". "+(modern?"Higher-level recruits have more points already assigned. ":""):"Build an Inn to recruit heroes. ")+usage+overflow+
      (!capacity&&modern&&!overflow?" Build a Feasting Hall to recruit your first hero.":" Mayors earn XP from completed buildings and research."));
    if(roster.hidden)return;
    for(const {id,card,name,stats,progress,loyalty,reward,hire,label,roles,attrs,points} of rows){
      const hired=heroStats(state,id), h=hired??heroCandidate(state,id,actions.recruitScope?.()), marching=state.expeditions.march?.hero===id;
      card.hidden=hall&&!hired;
      if(card.hidden)continue;
      const shown=hired?actions.displayHeroName?.(id)??HEROES[id].name:HEROES[id].name;
      text(name,HEROES[id].icon+" "+shown);
      const assignment=shown+" assignment";
      if(roles.getAttribute("aria-label")!==assignment)roles.setAttribute("aria-label",assignment);
      const morale=hired?actions.loyalty?.(id):null;
      loyalty.hidden=reward.hidden=!morale;
      if(morale){
        text(loyalty,"Loyalty "+morale.loyalty+" / 100");
        text(reward,"Reward · "+morale.goldCost.toLocaleString("en-US")+" Gold (+"+morale.gain+")");
        reward.title=morale.reason;reward.disabled=busy||!morale.allowed;
      }
      stats.hidden=false;
      text(stats,"Politics "+h.politics+" · Attack "+h.attack+" · Intelligence "+h.intelligence);
      text(progress,"Level "+h.level+(hired?.nextXp?" · "+hired.xp+"/"+hired.nextXp+" XP":hired?" · "+hired.xp+" XP":modern&&h.level>1?" · "+(h.level-1)+" points already assigned":" · Recruit")+(marching?" · On expedition":""));
      const requirement=heroHireRequirement(state,id);
      hire.hidden=hall||!!hired;hire.disabled=busy||!!requirement;
      hire.title=hired?"":requirement;
      label.hidden=!hired;roles.disabled=busy||marching;
      if(hired&&roles.value!==hired.role)roles.value=hired.role;
      attrs.hidden=!hired?.unspent;
      if(hired?.unspent)text(points,hired.unspent+" point"+(hired.unspent===1?"":"s"));
      for(const button of attrs.querySelectorAll("button"))button.disabled=busy||marching;
    }
  }};
}
