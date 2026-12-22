import {ACADEMY_VERSION} from "./axolotl-civilisation-city-plots.mjs";
import {HEROES,HERO_IDS,heroStats,heroCapacity,heroCandidate,innLevel,heroHireRequirement,HERO_ATTRIBUTES,INN_REFRESH_MS} from "./axolotl-civilisation-heroes.mjs?v=attack-commanders-1";
export function mountTavern(root,actions) {
  const roster=root.querySelector("[data-civ-heroes]");
  if(!roster)return {render(){}};
  const intro=root.querySelector("[data-tavern-intro]"), title=root.querySelector("[data-hero-dialog-title]");
  let mode="inn";
  const el=(tag,content)=>{const e=root.ownerDocument.createElement(tag);if(content)e.textContent=content;return e;};
  const text=(n,value)=>{if(n.textContent!==value)n.textContent=value;};
  const rows=HERO_IDS.map(id=>{
    const hero=HEROES[id], card=el("article"), name=el("strong",hero.icon+" "+hero.name);
    card.dataset.heroId=id;
    const toggle=el("button"), headline=el("strong"), gift=el("span"), details=el("div");
    let expanded=false;
    toggle.type="button";toggle.className="civ-hero-disclosure ptg-theme-exempt";
    gift.className="civ-hero-gift-status";gift.setAttribute("role","timer");
    details.id="civ-hero-details-"+id;
    toggle.setAttribute("aria-controls",details.id);
    toggle.append(headline,gift);
    const show=compact=>{
      toggle.hidden=!compact;name.hidden=compact;details.hidden=compact&&!expanded;
      toggle.setAttribute("aria-expanded",String(expanded));
    };
    toggle.addEventListener("click",()=>{expanded=!expanded;show(true);});
    const loyalty=el("p"), reward=el("button","Reward"), stats=el("p"), progress=el("p"), hire=el("button","Hire · "+hero.gold+" gold");
    const label=el("label","Assignment "), roles=el("select");
    roles.setAttribute("aria-label",hero.name+" assignment");roles.dataset.heroAssignment="";
    for(const [value,title] of [["idle","Unassigned"],["mayor","Mayor"]]){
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
    label.append(roles);details.append(stats,progress,loyalty,reward,hire,label,attrs);
    card.append(name,toggle,details);roster.append(card);
    return {id,card,name,headline,gift,show,stats,progress,loyalty,reward,hire,label,roles,attrs,points};
  });
  return {setMode(value){mode=value==="hall"?"hall":"inn";},render(state,busy,time){
    const modern=state.economyVersion>=ACADEMY_VERSION, capacity=heroCapacity(state), hiredCount=Object.keys(state.heroes??{}).length, inn=innLevel(state);
    const hall=mode==="hall";
    roster.dataset.mode=mode;
    if(title)text(title,hall?"Feasting Hall":"Inn");
    const recruits=!hall&&actions.recruitChoices?actions.recruitChoices(time):null;
    roster.hidden=hall?!hiredCount:recruits?!recruits.length:!inn&&!hiredCount;
    const seconds=Math.ceil((INN_REFRESH_MS-(time??0)%INN_REFRESH_MS)/1000);
    const refresh=recruits&&inn?" New recruits in "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+"."+(recruits.length?"":" No recruits currently available."):"";
    const usage=(modern?"Feasting Hall":"Tavern")+" hero slots: "+hiredCount+" / "+capacity+".";
    const overflow=modern&&hiredCount>capacity?" Your existing heroes stay. Add more slots before recruiting.":"";
    text(intro,hall?usage+" Each Feasting Hall level adds one slot, up to 10."+overflow+
      (hiredCount?" Assign a mayor here. Choose other heroes when launching an attack.":" Recruit from the Inn."):
      (inn?"Inn level "+inn+". ":"Build an Inn to recruit heroes. ")+usage+overflow+refresh+
      (!capacity&&modern&&!overflow?" Build a Feasting Hall to recruit your first hero.":" Mayors earn XP from completed buildings and research."));
    if(roster.hidden)return;
    for(const {id,card,name,headline,gift,show,stats,progress,loyalty,reward,hire,label,roles,attrs,points} of rows){
      const hired=heroStats(state,id), h=hired??actions.candidate?.(id)??heroCandidate(state,id,actions.recruitScope?.()), marching=state.expeditions.march?.hero===id||actions.away?.(id);
      card.hidden=hall?!hired:!!recruits&&!recruits.includes(id);
      card.style.order=recruits?String(recruits.indexOf(id)):"";
      if(card.hidden)continue;
      show(hall);
      const shown=hired?actions.displayHeroName?.(id)??HEROES[id].name:HEROES[id].name;
      text(name,HEROES[id].icon+" "+shown);
      text(headline,HEROES[id].icon+" "+shown+" · Lv "+h.level+(marching?" · Away":hired?.role==="mayor"?" · Mayor":""));
      const assignment=shown+" assignment";
      if(roles.getAttribute("aria-label")!==assignment)roles.setAttribute("aria-label",assignment);
      const morale=hired?actions.loyalty?.(id):null;
      loyalty.hidden=reward.hidden=!morale;
      const cooldown=Number.isFinite(morale?.readyAt)&&Number.isFinite(time)?Math.max(0,Math.ceil((morale.readyAt-time)/1000)):0;
      gift.hidden=!cooldown;
      if(cooldown)text(gift,"Gift in "+Math.floor(cooldown/60)+":"+String(cooldown%60).padStart(2,"0"));
      if(morale){
        text(loyalty,"Loyalty "+morale.loyalty+" / 100");
        text(reward,"Reward · "+morale.goldCost.toLocaleString("en-US")+" Gold (+"+morale.gain+")");
        reward.title=morale.reason;reward.disabled=busy||!morale.allowed;
      }
      stats.hidden=false;
      text(stats,"Politics "+h.politics+" · Attack "+h.attack+" · Intelligence "+h.intelligence);
      text(progress,"Level "+h.level+(hired?.nextXp?" · "+hired.xp+"/"+hired.nextXp+" XP":hired?" · "+hired.xp+" XP":"")+(marching?" · On expedition":""));
      const requirement=actions.candidate?.(id)?.blocked??heroHireRequirement(state,id,{rotating:!!recruits});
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
