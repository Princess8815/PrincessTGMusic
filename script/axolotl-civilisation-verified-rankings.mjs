const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
const fmt=new Intl.NumberFormat();
export function mountVerifiedRankings(root,{canPublish=false,savedCity=false}={}){
  const host=root.querySelector("[data-verified-rankings]");
  if(!host)return {render(){},connect(){},setCampaign(){}};
  const get=s=>host.querySelector(s), table=get("table"), body=get("tbody"), status=get("[data-rank-status]");
  const publication=get("[data-rank-publication]");
  const score=root.querySelector("[data-prestige-score]"), refresh=get("[data-rank-refresh]");
  const mode=get("[data-rank-difficulty]");
  const publish=get("[data-rank-publish]"), remove=get("[data-rank-remove]"), name=get("[data-rank-name]");
  let user=null,generation=0,busy=false,source=null;
  const say=value=>{status.textContent=value;};
  function controls(){
    for(const el of [refresh,mode])if(el)el.disabled=!user||busy;
    if(publication)publication.hidden=!user||!source;
    for(const el of [publish,remove,name])if(el)el.disabled=!user||busy||(publication!==null&&!source);
  }
  function draw(entries){
    table.hidden=!entries.length;
    body.replaceChildren(...entries.map(entry=>{
      const row=host.ownerDocument.createElement("tr");
      for(const text of ["#"+entry.rank,entry.alias+(entry.mine?" (you)":"")+(entry.source==="saved"?" · Saved city":""),fmt.format(entry.prestige),"Lv "+entry.townHall]){
        const cell=host.ownerDocument.createElement("td");cell.textContent=text;row.append(cell);
      }
      return row;
    }));
    if((canPublish||savedCity)&&name&&!name.value)name.value=entries.find(row=>row.mine)?.alias??"";
  }
  async function request(action,args={}){
    const idToken=await user.getIdToken();
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
      signal:AbortSignal.timeout(12000),body:JSON.stringify({action,idToken,...args})});
    const result=await response.json();
    if(!response.ok)throw Error(typeof result.error==="string"?result.error:"Couldn't load verified scores.");
    return result;
  }
  async function load(action="verified-rank-list",args){
    if(busy||!user)return;
    const epoch=generation;
    busy=true;controls();say("Checking verified scores.");
    try{
      const changed=action!=="verified-rank-list"?await request(action,args):null;
      if(epoch!==generation)return;
      if(mode&&changed?.difficulty&&Array.from(mode.options).some(option=>option.value===changed.difficulty))mode.value=changed.difficulty;
      const {entries}=await request("verified-rank-list",{difficulty:mode?.value??"normal"});
      if(epoch!==generation)return;
      draw(entries);
      say(entries.length?(entries.some(row=>row.source==="saved")?"Saved city entries are not server-verified.":"Showing up to 25 server-verified scores."):(savedCity?"No scores have been published.":"No verified scores have been published."));
    }catch(error){if(epoch===generation)say(error.message);}
    finally{if(epoch===generation){busy=false;controls();}}
  }
  mode?.addEventListener("change",()=>{draw([]);void load();});
  refresh.addEventListener("click",()=>void load());
  root.querySelector("#prestige-tab")?.addEventListener("click",()=>void load());
  if(canPublish||savedCity){
    get("form")?.addEventListener("submit",event=>{
      event.preventDefault();
      if((!publication||source)&&name.value.trim())void load(savedCity?"saved-rank-publish":"verified-rank-publish",{alias:name.value.trim()});
    });
    remove?.addEventListener("click",()=>{if(!publication||source)void load("verified-rank-remove",{difficulty:mode?.value??"normal"});});
  }
  if(savedCity&&publish)publish.textContent="Publish saved score";
  controls();
  return {
    connect(next){
      const accepted=next?.emailVerified&&!next?.isAnonymous?next:null;
      const signedInPrompt=next&&!next.isAnonymous?"Confirm your email to see verified scores.":"Sign in to see verified scores.";
      if(user?.uid===accepted?.uid){user=accepted;if(!accepted)say(signedInPrompt);return;}
      ++generation;user=accepted;busy=false;source=savedCity?"saved":null;draw([]);if(name)name.value="";
      say(user?"Refresh to see the verified leaderboard.":signedInPrompt);controls();
    },
    setCampaign(campaign){
      if(!canPublish)return;
      source=campaign&&Number.isSafeInteger(campaign.revision)&&campaign.revision>0&&
        ["peaceful","easy","normal","hard"].includes(campaign.difficulty)?campaign.difficulty:null;
      controls();
    },
    render(state){if(score){const n=fmt.format(state.prestige??0);if(score.textContent!==n)score.textContent=n;}},
  };
}
