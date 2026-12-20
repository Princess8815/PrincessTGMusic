const reasons={
  march:"Waiting for the current march to return.",
  restocking:"Waiting for the dungeon to restock.",
  rations:"Waiting for enough food for the trip.",
  troops:"Not enough troops at home to send the saved army.",
  townHall:"Town Hall level 5 is required.",
  rally:"The saved army exceeds the Rally Station limit.",
  locked:"This dungeon is not unlocked.",
};
function clock(ms){
  const n=Math.max(0,Math.ceil(ms/1000));
  return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
}
export function describeAutoDungeon(plan,{now=0,paused=false,dungeonName="Dungeon",origin="",troopName=id=>id}={}){
  if(!plan)return "Choose a dungeon and enter the exact troop counts to send every 5 minutes. Auto Dungeon does not send a hero.";
  const army=Object.entries(plan.troops??{}).map(([id,n])=>n.toLocaleString()+" "+troopName(id)).join(", ");
  const target=dungeonName+(origin?" from "+origin:"")+(army?" ("+army+")":"");
  if(plan.status==="stopped")return "Stopped: "+target+". "+(reasons[plan.reason]??"Set up another run to continue.");
  if(paused)return "Paused: "+target+".";
  const why=plan.status==="waiting"?(reasons[plan.reason]??"Waiting.")+" ":"";
  return target+". "+why+"Next check in "+clock(plan.nextAt-now)+".";
}
export function mountAutoDungeonControl(root,{start,stop,read,originName,isPaused,canConfigure}={}){
  if(typeof start!=="function"||typeof stop!=="function")return {render(){}};
  const doc=root.ownerDocument;
  const node=(tag,text)=>{const em=doc.createElement(tag);if(text)em.textContent=text;return em;};
  const section=node("section");section.className="civ-exp-card civ-auto-dungeon";section.dataset.autoDungeon="";
  const title=node("h3","Auto Dungeon"), status=node("p");status.className="civ-exp-muted";status.dataset.autoDungeonStatus="";
  const notice=node("p");notice.setAttribute("role","status");notice.className="civ-exp-muted";
  const actions=node("div");actions.className="civ-exp-actions";
  const enable=node("button","Start Auto Dungeon"), disable=node("button","Stop Auto Dungeon");
  for(const button of [enable,disable]){button.type="button";button.className="ptg-theme-exempt civ-exp-button";}
  enable.dataset.autoDungeonStart="";disable.dataset.autoDungeonStop="";
  actions.append(enable,disable);section.append(title,status,notice,actions);root.append(section);
  let offered,busy=false;
  const text=(e,value)=>{if(e.textContent!==value)e.textContent=value;};
  function render(view){
    offered=view;
    const plan=read?.()??null, active=!!plan&&plan.status!=="stopped";
    section.hidden=!!view.raid;
    enable.disabled=busy||view.hall<5||!view.allowed||canConfigure?.()===false;
    enable.hidden=view.hall<5;
    text(enable,active?"Replace Auto Dungeon setup":"Start Auto Dungeon");
    disable.hidden=!plan;
    disable.disabled=busy||canConfigure?.()===false;
    const dungeonName=plan?view.nameOf(plan.level):"Dungeon";
    text(status,view.hall<5&&!plan?"Unlocks at Town Hall level 5.":describeAutoDungeon(plan,{now:view.now,
      dungeonName,origin:plan?originName?.(plan.origin):"",troopName:view.troopName,paused:isPaused?.()}));
    enable.title=view.allowed?"":"Choose an unlocked dungeon and an army your Rally Station can send.";
  }
  async function change(action){
    if(!offered||busy||action==="start"&&enable.disabled||action==="stop"&&disable.disabled)return;
    busy=true;notice.textContent="";
    const {level,troops}=offered;
    render(offered);
    try{
      const accepted=await (action==="start"?start(level,troops):stop());
      if(!accepted)notice.textContent=action==="start"?"Couldn’t start Auto Dungeon. Check the rally limit and troops at home.":"Couldn’t stop Auto Dungeon. Please try again.";
    }catch{notice.textContent="Couldn’t update Auto Dungeon. Please try again.";}
    finally{busy=false;render(offered);}
  }
  enable.addEventListener("click",()=>void change("start"));
  disable.addEventListener("click",()=>void change("stop"));
  return {render};
}
