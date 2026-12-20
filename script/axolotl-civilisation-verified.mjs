import {mountVerifiedRankings} from "./axolotl-civilisation-verified-rankings.mjs?v=rank-difficulty-1";
import {mountCivilisationPresence} from "./axolotl-civilisation-presence.mjs?v=player-count-2";
import {cityResourceTotal} from "./axolotl-civilisation-resource-display.mjs?v=1";
import {mountTownPlanner} from "./axolotl-civilisation-planner-ui.mjs";
import {mountPlotInspector} from "./axolotl-civilisation-plot-inspector.mjs?v=hide-built-1";
import {CITY_CATALOG,cityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {cityBuildQuote,GATHER_IDS,resourceCap,freePopulation,populationLimit,goldTaxPerHour} from "./axolotl-civilisation-core.mjs?v=classic-times-1";
import {FIELD_INFO,fieldLevel,plotQuote} from "./axolotl-civilisation-fields.mjs?v=classic-times-1";
import {TECH,techUnlocked,techMaxLevel} from "./axolotl-civilisation-tech.mjs";
import {DUNGEONS,nearestDungeonSite,marchCapacity} from "./axolotl-civilisation-expeditions.mjs";
import {FORTS} from "./axolotl-civilisation-battle.mjs";
import {worldCity} from "./axolotl-civilisation-world-map.mjs";
import {TROOPS,barracksCount,trainingQuote} from "./axolotl-civilisation-training.mjs";
import {soloHouseCapacity,isRemovedSoloHousing} from "./axolotl-civilisation-solo-housing.mjs";

const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
const fmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
const root=document.querySelector("#civilisation-verified"), get=s=>root.querySelector(s);
const rankings=mountVerifiedRankings(root,{canPublish:true});
const status=get("[data-status]"), start=get("[data-start]"), panel=get("[data-campaign]"), read=get("[data-read]");
const formBy=Object.fromEntries(["tax","production","field","research","train","dungeon","rival","fort","diplomacy","foundCity"].map(id=>[id,get("[data-"+id+"]")]));
let user=null, campaign=null, busy=false, generation=0, viewTime=0, pending=null;
const trackPresence=["princesstg-creations.com","www.princesstg-creations.com","princesstgcreations.pages.dev"].includes(location.hostname);
const presence=mountCivilisationPresence(root,{isPlaying:()=>trackPresence&&!!campaign&&!campaign.paused&&!campaign.world?.gameOver});
const msg=s=>status.textContent=s;
const city=()=>campaign?.city;
const setOptions=(select,list)=>{
  const current=select.value, signature=JSON.stringify(list);
  if(select.dataset.signature===signature)return;
  select.dataset.signature=signature;
  select.replaceChildren(...list.map(([value,label])=>new Option(label,value)));
  if(list.some(([key])=>String(key)===current))select.value=current;
};
const label=id=>id[0].toUpperCase()+id.slice(1);
setOptions(formBy.production.elements.resource,GATHER_IDS.map(id=>[id,label(id)]));
setOptions(formBy.field.elements.id,Object.entries(FIELD_INFO).map(([id,info])=>[id,info.label]));
setOptions(formBy.train.elements.id,TROOPS.map(unit=>[unit.id,unit.name]));
setOptions(formBy.dungeon.elements.level,DUNGEONS.map((d,i)=>[i+1,"Dungeon "+(i+1)+" · "+d.name]));
setOptions(formBy.dungeon.elements.unit,TROOPS.map(unit=>[unit.id,unit.name]));
setOptions(formBy.fort.elements.id,Object.entries(FORTS).map(([id,fort])=>[id,fort.label]));
const inspector=mountPlotInspector(root,{
  catalog:Object.fromEntries(Object.entries(CITY_CATALOG).filter(([id])=>!isRemovedSoloHousing(id))),
  getPlot:slot=>city()?cityPlot(city(),slot):null,
  quote:(plot,id)=>{
    if(!city())return null;
    const quote=cityBuildQuote(city(),plot,id);
    return quote&&(busy||campaign.paused?{...quote,allowed:false,requirements:[campaign.paused?"Resume before building.":"Waiting for the server."]}:quote);
  },
  build:(plot,id)=>{void send("build",{plot,id});return true;},
  open:(id)=>{
    const section=get(id==="school"?"#verified-research":id==="barracks"?"#verified-training":id==="townHall"?"#verified-production":"#verified-fields");
    if(!["townHall","school","barracks"].includes(id)){msg("This building’s extra features are not in the server test yet.");return;}
    section.open=true;section.querySelector("summary").focus();
  },
  getHousing:()=>({capacityForLevel:soloHouseCapacity})
});
const board=mountTownPlanner(get("[data-city-grid]"),{read:()=>city()?.city?.plan,getPlot:cityPlot,onBuild:i=>inspector.open(i),onOpen:(_,i)=>inspector.open(i)});
const totals=get("[data-resources]");
const quantities=new Map([...GATHER_IDS,"gold","population"].map(id=>{
  const box=document.createElement("div"), text=document.createElement("span");
  box.append(text);totals.append(box);
  if(GATHER_IDS.includes(id)){
    const button=document.createElement("button");button.type="button";button.textContent="Gather "+label(id);
    button.addEventListener("click",()=>void send("gather",{resource:id}));box.append(button);
  }
  return [id,{box,text}];
}));
function descriptions(){
  if(!city())return;
  const s=city(),field=formBy.field.elements,id=field.id.value;
  setOptions(field.index,[["new","New field"],...Array.from({length:s.buildings[id]??0},(_,i)=>[i,"Plot "+(i+1)+" · Level "+fieldLevel(s,id,i)])]);
  const fq=plotQuote(s,id,field.index.value==="new"?null:Number(field.index.value));
  get("[data-field-quote]").textContent=fq?[...Object.entries(fq.costs).map(([material,n])=>fmt.format(n)+" "+material),...(fq.requirements??[])].join(" · "):"";
  const research=formBy.research.elements.id;
  setOptions(research,Object.entries(TECH).map(([id,item])=>[id,item.label]));
  const current=s.techLevels[research.value]??0, unlocked=techUnlocked(s,research.value);
  get("[data-tech-quote]").textContent="Level "+current+" / "+techMaxLevel(research.value)+(unlocked?"":" · Locked");
  const troops=formBy.train.elements;
  setOptions(troops.slot,Array.from({length:barracksCount(s)},(_,i)=>[i+1,"Barracks "+(i+1)]));
  const train=trainingQuote(s,troops.id.value,Number(troops.qty.value),Number(troops.slot.value),freePopulation(s));
  get("[data-training-status]").textContent=(train.error??"Ready to train")+" · Home: "+fmt.format(s.troops[troops.id.value]??0);
  const disabled=busy||campaign.paused||campaign.catchingUp||campaign.world?.gameOver;
  for(const form of Object.values(formBy))form.querySelector("button").disabled=disabled;
  formBy.research.querySelector("button").disabled=disabled||!unlocked||current>=techMaxLevel(research.value);
  formBy.train.querySelector("button").disabled=disabled||!troops.slot.value||!!train.error;
  const dungeon=formBy.dungeon.elements, expedition=s.expeditions?.march, result=s.expeditions?.lastBattle;
  const available=nearestDungeonSite(s,Number(dungeon.level.value),campaign.gameNow,worldCity());
  const currentOrder=expedition??campaign.world?.rivalMarch??campaign.expansion?.settlement;
  get("[data-verified-recall]").disabled=disabled||!currentOrder||!!currentOrder.returnsAt||currentOrder.arrivesAt<=campaign.gameNow;
  const home=s.troops[dungeon.unit.value]??0;
  formBy.dungeon.querySelector("button").disabled=disabled||!!expedition||!!campaign.world?.rivalMarch||!available||home<Number(dungeon.qty.value);
  get("[data-dungeon-status]").textContent=(expedition?"Expedition in progress. ":result?"Last dungeon battle: "+(result.won?"Won. ":"Lost. "):"")+"Home: "+fmt.format(home)+" "+label(dungeon.unit.value)+".";

}
function updateWorld(disabled){
  const world=campaign.world??{}, s=city(), expansion=campaign.expansion, citySelect=get("[data-city-select]");
  if(expansion){
    setOptions(citySelect,expansion.cities.map(city=>[city.uid,city.label+" · "+(city.worldX??city.x*5+2)+", "+(city.worldY??city.y*5+2)]));
    citySelect.value=String(expansion.active);
    citySelect.disabled=disabled||expansion.cities.length<2;
    get("[data-expansion-status]").textContent=expansion.unlock.reason;
    get("[data-unlock-city]").disabled=disabled||!expansion.unlock.allowed;
    formBy.foundCity.querySelector("button").disabled=disabled||!expansion.unlock.open||!!expansion.settlement;
    get("[data-settlement-status]").textContent=expansion.settlement?"Settlers en route to "+expansion.settlement.target.worldX+", "+expansion.settlement.target.worldY+".":"Needs 250 Workers, 10,000 of each resource and an open city slot. The new city keeps 5,000 of each.";
  }
  const message=get("[data-world-status]");
  message.textContent=world.gameOver?"Campaign ended: City 1 fell.":campaign.catchingUp?"Catching up on offline activity.":world.protected?
    "Beginner truce: until Town Hall 5 or a rival attack. Dungeons are exempt.":world.incoming?.length?"Under attack. Check Defense and reports.":"";
  const gates=get("[data-gates]");gates.textContent=s.gatesOpen===false?"Open gates":"Close gates";gates.disabled=disabled;
  formBy.fort.querySelector("button").disabled=disabled||!!s.expeditions.fortJob;
  const form=formBy.rival.elements;
  setOptions(form.id,(world.rivals??[]).filter(r=>r.relation!=="ally").map(r=>[r.id,r.name+" · Lv "+r.tier+" ("+r.x+", "+r.y+")"]));
  setOptions(form.unit,TROOPS.filter(unit=>form.kind.value!=="scout"||unit.id==="scout").map(unit=>[unit.id,unit.name]));
  const has=s.troops[form.unit.value]??0, count=Number(form.qty.value), marchCap=marchCapacity(s);
  formBy.rival.querySelector("button").disabled=disabled||!!world.rivalMarch||!!s.expeditions.march||!form.id.value||count>has||count>marchCap;
  get("[data-rival-status]").textContent=world.rivalMarch?(world.rivalMarch.returnsAt?"Returning from ":"Marching to ")+world.rivalMarch.targetName+
    " · "+Math.max(0,Math.ceil(((world.rivalMarch.returnsAt??world.rivalMarch.arrivesAt)-campaign.gameNow)/1000))+"s":"At home: "+fmt.format(has)+" · March capacity: "+fmt.format(marchCap);
  const diplomacy=formBy.diplomacy.elements, verb=diplomacy.command.value, alliance=world.alliances?.find(a=>a.id===world.playerAlliance);
  get("[data-alliance-status]").textContent=alliance?"Your alliance: "+alliance.name:"Not in an alliance.";
  get("[data-diplomacy-name]").hidden=verb!=="found";
  get("[data-diplomacy-target]").hidden=verb==="found"||verb==="leave";
  const choices=verb==="defend"?(world.incoming??[]).map(o=>[o.id,o.from]):verb==="claim"?(world.tasks??[]).filter(t=>!t.claimed).map(t=>[t.id,t.name]):
    (world.alliances??[]).filter(a=>a.id!==world.playerAlliance&&a.owner==="npc").map(a=>[a.id,a.name+(verb==="join"&&a.needs?" · "+a.needs:"")]);
  setOptions(diplomacy.target,choices);
  formBy.diplomacy.querySelector("button").disabled=disabled||(!diplomacy.target.value&&verb!=="found"&&verb!=="leave");
  const host=get("[data-reports]"), alerts=get("[data-incoming]"), reports=[...(world.reports??[])].reverse();
  const stamp=JSON.stringify([world.incoming,reports]);
  if(host.dataset.signature===stamp)return;
  host.dataset.signature=stamp;
  const element=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
  alerts.replaceChildren(...(world.incoming??[]).map(order=>element("p",order.from+" is marching to "+order.city+(order.strength?" · "+order.strength+" troops":"")+(order.troops?" · "+order.troops:""))));
  host.replaceChildren(...(reports.length?reports.map(report=>{
    const box=element("details","");box.append(element("summary",report.message));
    if(report.detail)box.append(element("p",report.detail));
    for(const fact of report.facts??[])box.append(element("p",fact.label+": "+fact.value));
    return box;
  }):[element("p","No battle or scout reports yet.")]));
}
function render(){
  read.hidden=!user;read.disabled=busy;
  start.hidden=!user||campaign!==null||!viewTime;start.querySelector("button").disabled=busy;
  panel.hidden=!campaign;
  if(!city())return;
  const s=city(), paused=campaign.paused, quest=campaign.quest;
  get("[data-starter]").hidden=!quest;
  if(quest){
    get("[data-quest]").textContent=quest.title+": "+quest.description;
    get("[data-claim]").disabled=busy||paused||!quest.ready;
  }
  const pause=get("[data-pause]");pause.textContent=paused?"Resume":"Pause";pause.disabled=busy;
  for(const [id,{box,text}] of quantities){
    if(id==="gold"){
      const gold=cityResourceTotal(s.resources.gold,resourceCap(s,"gold"));
      text.textContent="Gold: "+gold.text+" (+"+fmt.format(goldTaxPerHour(s))+"/h)";
      text.title=gold.exact;
      continue;
    }
    text.textContent=id==="population"?"Population: "+fmt.format(s.population)+" / "+fmt.format(populationLimit(s))+" · Free: "+fmt.format(freePopulation(s)):
      label(id)+": "+fmt.format(s.resources[id])+" / "+fmt.format(resourceCap(s,id));
    const button=box.querySelector("button");if(button)button.disabled=busy||paused||s.resources[id]>=resourceCap(s,id);
  }
  const job=(order,words,names)=>order?(names[order.id]?.label??label(order.id))+" · "+Math.max(0,Math.ceil((order.finishesAt-campaign.gameNow)/1000))+"s remaining":words+" idle";
  get("[data-orders]").textContent=[job(s.construction,"Building",{...CITY_CATALOG,...FIELD_INFO}),job(s.research,"Research",TECH),
    Object.keys(s.training).length?Object.keys(s.training).length+" training orders":"Training idle"].join(" · ");
  if(document.activeElement!==formBy.tax.elements.rate)formBy.tax.elements.rate.value=s.taxRate;
  board.update(s);descriptions();updateWorld(busy||paused||campaign.catchingUp||campaign.world?.gameOver);inspector.refresh();
}
async function call(data,{silent=false}={}){
  if(!user||busy)return false;
  const current=user, version=generation;
  busy=true;render();
  if(!silent)msg("Waiting for Firebase…");
  try{
    const idToken=await current.getIdToken();
    if(version!==generation)return false;
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},
      cache:"no-store",signal:AbortSignal.timeout(12000),body:JSON.stringify({...data,idToken})});
    const json=await response.json();
    if(version!==generation)return false;
    if(!response.ok){
      if(response.status===409&&data.action==="verified-command"&&json.error?.includes("another tab")){
        pending=null;setTimeout(()=>void load(),0);
      }
      if(response.status<500)pending=null;
      if(!silent)msg(typeof json.error==="string"?json.error:"Couldn’t reach your verified campaign.");
      return false;
    }
    if(!Number.isSafeInteger(json.serverNow)||!(json.campaign===null||Number.isSafeInteger(json.campaign?.revision)&&json.campaign?.city)){
      if(!silent)msg("The server did not return a verified campaign.");return false;
    }
    pending=null;
    campaign=json.campaign;viewTime=json.serverNow;
    if(trackPresence){presence.connect(current);presence.activityChanged();}
    // Only real server responses change what is displayed as saved progress.
    if(!silent)msg(campaign?"Saved to your account.":"No server-verified campaign yet.");
    return true;
  }catch{
    if(version===generation&&!silent)msg(pending?"Connection lost. Retry the same action or refresh from Firebase.":"Couldn’t reach Firebase. Your offline saves have not changed.");
    return false;
  }finally{if(version===generation){busy=false;render();}}
}
const load=async silent=>call({action:"verified-read"},{silent});
function send(command,args){
  if(!campaign||busy||campaign.catchingUp||campaign.world?.gameOver)return false;
  const signature=JSON.stringify([command,args]);
  const requestId=pending?.signature===signature?pending.requestId:crypto.randomUUID();
  pending={signature,requestId};
  return call({action:"verified-command",revision:campaign.revision,requestId,command,args});
}
read.addEventListener("click",()=>void load());
start.addEventListener("submit",e=>{e.preventDefault();void call({action:"verified-start",difficulty:start.elements.difficulty.value});});
get("[data-city-select]").addEventListener("change",event=>void send("selectCity",{id:Number(event.target.value)}));
get("[data-unlock-city]").addEventListener("click",()=>{if(campaign?.expansion?.unlock?.allowed&&confirm(campaign.expansion.unlock.reason))void send("unlockCity",{});});
get("[data-gates]").addEventListener("click",()=>{if(city())void send("gates",{open:city().gatesOpen===false});});
get("[data-verified-recall]").addEventListener("click",()=>void send("recall",{}));
get("[data-pause]").addEventListener("click",()=>void send(campaign.paused?"resume":"pause",{}));
get("[data-claim]").addEventListener("click",()=>{if(campaign?.quest?.ready)void send("claim",{id:campaign.quest.id});});
for(const [id,form] of Object.entries(formBy)){
  form.addEventListener("input",()=>{descriptions();if(city())updateWorld(busy||campaign.paused||campaign.catchingUp||campaign.world?.gameOver);});
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const args=Object.fromEntries(new FormData(form));
    if(id==="diplomacy"){
      if(args.command==="attack"&&campaign.world?.protected&&!confirm("Launching an attack ends the beginner truce. Continue?"))return;
      void send(id,{command:args.command,value:args.command==="found"?args.newName??"":args.target??""});return;
    }
    if(id==="rival"){
      if(args.kind==="attack"&&campaign.world?.protected&&!confirm("Launching an attack ends the beginner truce. Continue?"))return;
      void send(id,{id:args.id,kind:args.kind,troops:{[args.unit]:Number(args.qty)}});return;
    }
    if(id==="dungeon"){
      void send(id,{level:Number(args.level),troops:{[args.unit]:Number(args.qty)}});return;}
    for(const key of ["rate","qty","slot","index","x","y"])if(key in args)args[key]=args[key]==="new"?null:Number(args[key]);
    void send(id,args);
  });
}
setInterval(()=>{if(!document.hidden&&campaign&&!campaign.paused&&!campaign.world?.gameOver)void load(true);},20_000);
const cdn="https://www.gstatic.com/firebasejs/13.2.0/";
Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js")]).then(([{auth,usingLocalFirebaseEmulators},{onIdTokenChanged}])=>{
  if(usingLocalFirebaseEmulators){msg("This test requires a verified Firebase account.");return;}
  onIdTokenChanged(auth,next=>{
    const verified=next?.emailVerified&&!next.isAnonymous?next:null;
    rankings.connect(verified);
    if(user&&verified?.uid===user.uid){user=verified;return;}
    ++generation;user=verified;campaign=null;viewTime=0;busy=false;pending=null;
    presence.connect(null);render();
    if(user)void load();else msg("Sign in with a verified email to open your Firebase campaign.");
  });
}).catch(()=>msg("Firebase sign-in is unavailable."));
