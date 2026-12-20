export function campaignStandings(prestige,rivals){
  const score=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const rows=[{id:"you",name:"You",prestige:score(prestige),mine:true},
    ...rivals.map(npc=>({id:npc.id,name:npc.name,prestige:score(npc.prestige),mine:false}))]
    .sort((a,b)=>b.prestige-a.prestige||Number(b.mine)-Number(a.mine)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  let rank=0,previous;
  return rows.map((row,i)=>{if(row.prestige!==previous){rank=i+1;previous=row.prestige;}return {...row,rank};});
}
export function mountCampaignStandings(root){
  const host=root.querySelector("[data-campaign-standings]");
  if(!host)return {render(){}};
  const label=host.querySelector("[data-campaign-rank]"), body=host.querySelector("tbody"), doc=host.ownerDocument, format=new Intl.NumberFormat();
  let last="";
  return {render(prestige,rivals){
    const stamp=JSON.stringify([prestige,rivals.map(({id,name,prestige})=>[id,name,prestige])]);
    if(stamp===last)return;
    last=stamp;
    const rows=campaignStandings(prestige,rivals);
    label.textContent="#"+rows.find(row=>row.mine).rank+" of "+rows.length;
    body.replaceChildren(...rows.map(row=>{
      const tr=doc.createElement("tr");
      tr.toggleAttribute("data-you",row.mine);
      for(const value of ["#"+row.rank,row.name,format.format(row.prestige)]){
        const td=doc.createElement("td");td.textContent=value;tr.append(td);
      }
      return tr;
    }));
  }};
}
