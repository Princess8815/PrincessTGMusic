import {HEROES,HERO_IDS,heroStats} from "./axolotl-civilisation-heroes.mjs";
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
    label.append(roles);card.append(name,stats,progress,hire,label);roster.append(card);
    return {id,stats,progress,hire,label,roles};
  });
  return {render(state,busy){
    roster.hidden=!state.buildings.tavern;
    text(intro,roster.hidden?"Build a Tavern to meet three recruitable heroes.":
      "One mayor at a time. Politics boosts production and construction, Attack speeds training and leads battles, and Intelligence speeds research. Military heroes earn XP in Dungeon battles.");
    if(roster.hidden)return;
    for(const {id,stats,progress,hire,label,roles} of rows){
      const hired=heroStats(state,id), h=hired??HEROES[id], marching=state.expeditions.march?.hero===id;
      text(stats,"Politics "+h.politics+" · Attack "+h.attack+" · Intelligence "+h.intelligence);
      progress.hidden=!hired;
      if(hired)text(progress,"Level "+hired.level+(hired.nextXp?" · "+hired.xp+"/"+hired.nextXp+" XP":" · Max level")+(marching?" · On expedition":""));
      hire.hidden=!!hired; hire.disabled=busy||state.resources.gold<HEROES[id].gold;
      label.hidden=!hired;roles.disabled=busy||marching;
      if(hired&&roles.value!==hired.role)roles.value=hired.role;
    }
  }};
}
