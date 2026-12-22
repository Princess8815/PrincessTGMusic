import {soloJoinRequirement} from "./axolotl-civilisation-solo-ai.mjs?v=production-cap-1";

// These are private campaign standings, not the individual public high-score boards.
// Alliance.prestige is the entry requirement; use current member prestige instead.
export function soloAllianceStandings(game,playerPrestige){
  const score=value=>Number.isSafeInteger(value)&&value>=0?BigInt(value):0n;
  const rivals=new Map((game.rivals??[]).map(r=>[r.id,r])),seen=new Set(),allianceIds=new Set();
  const rows=[];
  for(const alliance of game.alliances??[]){
    if(allianceIds.has(alliance.id))continue;
    allianceIds.add(alliance.id);
    const mine=alliance.id===game.playerAlliance;
    let members=Number(mine),prestige=mine?score(playerPrestige):0n;
    for(const id of alliance.members??[]){
      if(seen.has(id)||!rivals.has(id))continue;
      seen.add(id);members++;prestige+=score(rivals.get(id).prestige);
    }
    rows.push({id:alliance.id,name:alliance.name,mine,members,prestige});
  }
  rows.sort((a,b)=>a.prestige>b.prestige?-1:a.prestige<b.prestige?1:a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  let rank=0,previous;
  return rows.map((row,i)=>{if(row.prestige!==previous){rank=i+1;previous=row.prestige;}return {...row,rank};});
}

export function mountSoloAlliance(root,{state,stats,cities,action}){
  const doc=root.ownerDocument, button=doc.querySelector("[data-solo-alliance]"), dialog=root.querySelector("[data-solo-alliance-dialog]");
  if(!button||!dialog)return {render(){}};
  const body=dialog.querySelector("[data-solo-alliance-body]"), status=dialog.querySelector("[data-solo-alliance-status]");
  const make=(tag,value)=>{const node=doc.createElement(tag);if(value)node.textContent=value;return node;};
  const command=(label,kind,args,disabled=false)=>{
    const b=make("button",label);b.type="button";b.disabled=disabled;
    b.addEventListener("click",()=>run(kind,args));return b;
  };
  const rankings=make("section"),rankTitle=make("h3","Alliance rankings"),rankNote=make("p"),table=make("table"),head=make("thead"),header=make("tr"),tbody=make("tbody");
  rankings.className="civ-alliance-rankings";rankings.dataset.allianceRankings="";
  rankNote.dataset.allianceOwnRank="";rankTitle.id="civ-alliance-rank-title";table.setAttribute("aria-labelledby",rankTitle.id);
  for(const label of ["Rank","Alliance","Members","Prestige"]){const column=make("th",label);column.scope="col";header.append(column);}
  head.append(header);table.append(head,tbody);rankings.append(rankTitle,rankNote,table);body.before(rankings);
  const format=new Intl.NumberFormat();
  let rankingKey="";
  function renderRankings(game,playerPrestige){
    const rows=soloAllianceStandings(game,playerPrestige);
    const stamp=JSON.stringify(rows.map(row=>[row.id,row.name,row.rank,row.members,String(row.prestige),row.mine]));
    if(stamp===rankingKey)return;rankingKey=stamp;
    const own=rows.find(row=>row.mine);
    rankNote.textContent=own?"Your alliance: #"+own.rank+" of "+rows.length+" | "+format.format(own.prestige)+" Prestige":"Independent. Join or found an alliance to enter the standings.";
    tbody.replaceChildren(...rows.map(row=>{
      const tr=make("tr");tr.dataset.allianceId=row.id;tr.toggleAttribute("data-you",row.mine);
      for(const value of ["#"+row.rank,row.name+(row.mine?" (yours)":""),String(row.members),format.format(row.prestige)])tr.append(make("td",value));
      return tr;
    }));
  }
  let key="",nameDraft="";
  button.addEventListener("click",()=>{if(!dialog.open)dialog.showModal();render();});
  const run=async(kind,args)=>{
    const result=await action(kind,args);
    status.textContent=result.message;
    if(result.ok)render();
  };
  function render(){
    const game=state();
    button.disabled=!!game.gameOver;
    if(!dialog.open)return;
    if(game.gameOver){dialog.close();return;}
    const active=game.alliances.find(a=>a.id===game.playerAlliance), score=stats();
    renderRankings(game,score.prestige);
    const metrics={prestige:score.prestige,townHall:score.townHall,troops:score.troops,attacksWon:score.attacksWon,embassyLevel:score.embassyLevel};
    const next=JSON.stringify([game.alliances,game.tasks,game.incoming,game.plans,game.events.slice(-8),metrics]);
    if(next===key)return;key=next;
    const nodes=[], profile=make("section");
    profile.append(make("h3",active?active.name:"Independent"));
    if(active){
      const count=active.members.length+1;
      const leadership=active.owner==="player"?"You lead this alliance.":"NPC leaders issue orders.";
      profile.append(make("p",count+(count===1?" member. ":" members. ")+leadership));
      const memberList=make("ul");memberList.append(make("li","You"));
      for(const id of active.members){const rival=game.rivals.find(r=>r.id===id);if(rival)memberList.append(make("li",rival.name));}
      profile.append(memberList,command("Leave alliance","leave",{}));
    }else{
      const form=make("form"), label=make("label","Alliance name"), input=make("input");
      input.value=nameDraft;input.required=true;input.minLength=3;input.maxLength=32;
      input.addEventListener("input",()=>{nameDraft=input.value;});
      const found=make("button","Found Alliance");
      found.disabled=score.embassyLevel<2;input.disabled=found.disabled;
      label.append(input);form.append(label,make("p",found.disabled?"Requires Embassy level 2.":"Your Embassy level sets the member limit, including you."),found);
      form.addEventListener("submit",event=>{event.preventDefault();run("found",{name:input.value});});
      profile.append(form);
    }
    nodes.push(profile);
    const directory=make("section");directory.append(make("h3","Rival alliances"));
    for(const rival of game.alliances.filter(a=>a.id!==active?.id)){
      const row=make("div"), requirement=soloJoinRequirement(game,rival,score);
      row.append(make("strong",rival.name),make("p",rival.members.length+(rival.members.length===1?" member":" members")));
      if(!active){
        row.append(make("p","Joining requires your Embassy level 1, "+rival.prestige+" Prestige, and Town Hall 2 or 8 troops."));
        const apply=command("Apply to join "+rival.name,"join",{id:rival.id},!!requirement);
        apply.title=requirement;row.append(apply);
      }
      if(active?.owner==="player"){
        const fighting=active.wars.includes(rival.id);
        row.append(fighting?command("Order allied attack on "+rival.name,"attack",{target:rival.id}):command("Declare war on "+rival.name,"war",{target:rival.id}));
      }
      if(active?.wars.includes(rival.id))row.append(make("p","At war"));
      directory.append(row);
    }
    nodes.push(directory);
    if(active){
      const orders=make("section");orders.append(make("h3","Alliance orders"));
      const outgoing=game.plans.filter(p=>p.source===active.id);
      if(!outgoing.length&&!game.incoming.length)orders.append(make("p","No marches need orders."));
      for(const p of outgoing){const target=game.alliances.find(a=>a.id===p.target);orders.append(make("p","Allied army marching against "+(target?.name??"a rival")+" · "+new Date(p.arrivesAt).toLocaleTimeString()));}
      for(const order of game.incoming){
        const city=cities().find(c=>c.id===order.cityId);
        orders.append(make("p",order.attackerName+" approaching "+(city?.name??"your city")));
        if(active.owner==="player")orders.append(command("Order reinforcements","defend",{id:order.id},Object.keys(order.support).length>0));
      }
      nodes.push(orders);
    }
    if(active?.owner==="npc"){
      const tasks=make("section");tasks.append(make("h3","Alliance tasks"));
      for(const task of game.tasks){const row=make("p",task.name+" · "+(metrics[task.kind]??0)+" / "+task.target+" · "+task.reward+" Prestige");row.append(command(task.claimed?"Claimed":"Claim reward","claim",{id:task.id},task.claimed||(metrics[task.kind]??0)<task.target));tasks.append(row);}
      nodes.push(tasks);
    }
    const history=make("section");history.append(make("h3","Recent activity"));
    const list=make("ul");
    for(const event of game.events.slice(-8).reverse())list.append(make("li",event.message));
    if(!list.children.length)list.append(make("li","The rival kingdoms are still getting established."));
    history.append(list);nodes.push(history);
    if(body.contains(doc.activeElement)&&doc.activeElement.tagName==="INPUT"){key="";return;}
    body.replaceChildren(...nodes);
  }
  return {render};
}
