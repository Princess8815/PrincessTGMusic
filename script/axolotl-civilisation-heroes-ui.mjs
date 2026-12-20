import {HEROES,HERO_IDS,heroStats,heroCapacity,heroCandidate,canHireHero,HERO_ATTRIBUTES} from "./axolotl-civilisation-heroes.mjs";
export function mountTavern(root,actions) {
  const roster=root.querySelector("[data-civ-heroes]");
  if(!roster)return {render(){}};
  const intro=root.querySelector("[data-tavern-intro]");
  const el=(tag,content)=>{const e=root.ownerDocument.createElement(tag);if(content)e.textContent=content;return e;};
  const text=(n,value)=>{if(n.textContent!==value)n.textContent=value;};
  const rows=HERO_IDS.map(id=>{
    const hero=HEROES[id], card=el("article"), name=el("strong",hero.icon+" "+hero.name);
    const stats=el("p"), progress=el("p"), hire=el("button","Hire · "+hero.gold+" gold");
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
    label.append(roles);card.append(name,stats,progress,hire,label,attrs);roster.append(card);
    return {id,stats,progress,hire,label,roles,attrs,points};
  });
  return {render(state,busy){
    roster.hidden=!state.buildings.tavern;
    text(intro,roster.hidden?"Build a Tavern to recruit heroes.":
      "Tavern level "+heroCapacity(state)+" · "+Object.keys(state.heroes).length+" / "+heroCapacity(state)+
      " heroes hired. Mayors earn XP from completed buildings and research. All other heroes can command an army.");
    if(roster.hidden)return;
    for(const {id,stats,progress,hire,label,roles,attrs,points} of rows){
      const hired=heroStats(state,id), h=hired??heroCandidate(state,id), marching=state.expeditions.march?.hero===id;
      const bonus=hired?0:h.level-1;
      text(stats,"Politics "+(h.politics+bonus)+" · Attack "+(h.attack+bonus)+" · Intelligence "+(h.intelligence+bonus));
      text(progress,"Level "+h.level+(hired?.nextXp?" · "+hired.xp+"/"+hired.nextXp+" XP":hired?" · Max level":" · Recruit")+(marching?" · On expedition":""));
      hire.hidden=!!hired;hire.disabled=busy||!canHireHero(state,id);
      hire.title=HEROES[id].recruitLevel>heroCapacity(state)+2?"Requires Tavern "+(HEROES[id].recruitLevel-2):"";
      label.hidden=!hired;roles.disabled=busy||marching;
      if(hired&&roles.value!==hired.role)roles.value=hired.role;
      attrs.hidden=!hired?.unspent;
      if(hired?.unspent)text(points,hired.unspent+" point"+(hired.unspent===1?"":"s"));
      for(const button of attrs.querySelectorAll("button"))button.disabled=busy||marching;
    }
  }};
}
