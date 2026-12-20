import {soloAllianceCapacity,soloJoinRequirement} from "./axolotl-civilisation-solo-ai.mjs?v=npc-pacing-truce-1";

export function mountSoloAlliance(root,{state,stats,cities,action}){
  const doc=root.ownerDocument, button=doc.querySelector("[data-solo-alliance]"), dialog=root.querySelector("[data-solo-alliance-dialog]");
  if(!button||!dialog)return {render(){}};
  const body=dialog.querySelector("[data-solo-alliance-body]"), status=dialog.querySelector("[data-solo-alliance-status]");
  const make=(tag,value)=>{const node=doc.createElement(tag);if(value)node.textContent=value;return node;};
  const command=(label,kind,args,disabled=false)=>{
    const b=make("button",label);b.type="button";b.disabled=disabled;
    b.addEventListener("click",()=>run(kind,args));return b;
  };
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
    const metrics={prestige:score.prestige,townHall:score.townHall,troops:score.troops,attacksWon:score.attacksWon,embassyLevel:score.embassyLevel};
    const next=JSON.stringify([game.alliances,game.tasks,game.incoming,game.plans,game.events.slice(-8),metrics]);
    if(next===key)return;key=next;
    const nodes=[], profile=make("section");
    profile.append(make("h3",active?active.name:"Independent"),make("p","Prestige "+score.prestige+" · Highest Town Hall "+score.townHall+" · "+score.troops+" troops · Embassy "+score.embassyLevel));
    if(active){
      profile.append(make("p",(active.members.length+1)+" / "+soloAllianceCapacity(active,score)+" members · Leader’s Embassy "+soloAllianceCapacity(active,score)+" · "+(active.owner==="player"?"You lead this alliance.":"NPC leaders issue orders.")));
      const memberList=make("ul");memberList.append(make("li","You"));
      for(const id of active.members){const rival=game.rivals.find(r=>r.id===id);if(rival)memberList.append(make("li",rival.name+" · Town Hall "+rival.tier));}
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
      const row=make("div"), capacity=soloAllianceCapacity(rival,score), requirement=soloJoinRequirement(game,rival,score);
      row.append(make("strong",rival.name),make("p",rival.members.length+" / "+capacity+" members · Leader’s Embassy "+capacity));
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
