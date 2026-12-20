export const LEADERBOARD_LIMIT=25;
export const BOARD_COLLECTION="civilisationSoloPrestige";
export const validRankName=name=>typeof name==="string"&&/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,22}[A-Za-z0-9]$/.test(name);
export function standings(rows){
  const sorted=[...rows].sort((a,b)=>b.prestige-a.prestige||a.alias.localeCompare(b.alias));
  let rank=0, score;
  return sorted.map((entry,i)=>{
    if(entry.prestige!==score){rank=i+1;score=entry.prestige;}
    return {...entry,rank};
  });
}
export function firestorePrestigeBoard(sdk,db,uid){
  const collection=sdk.collection(db,BOARD_COLLECTION);
  const ref=sdk.doc(db,BOARD_COLLECTION,uid);
  return {
    async list(){
      const request=sdk.query(collection,sdk.orderBy("prestige","desc"),sdk.limit(LEADERBOARD_LIMIT));
      const snap=await sdk.getDocsFromServer(request);
      return standings(snap.docs.map(doc=>({...doc.data(),mine:doc.id===uid})));
    },
    async mine(){
      const snap=await sdk.getDocFromServer(ref);
      return snap.exists()?snap.data():null;
    },
    async publish(alias,save){
      if(!validRankName(alias)||save?.uid!==uid||!Number.isSafeInteger(save.prestige)||save.prestige<=0||
        !Number.isInteger(save.townHall)||save.townHall<1||save.townHall>10)throw Error("Invalid ranking entry");
      return sdk.setDoc(ref,{alias,prestige:save.prestige,townHall:save.townHall,updatedAt:sdk.serverTimestamp()});
    },
    async remove(){return sdk.deleteDoc(ref);},
  };
}
export function mountPrestige(root,{save}={}){
  const panel=root.querySelector("[data-prestige-panel]");
  if(!panel)return {render(){},connect(){}};
  const player=panel.querySelector("[data-prestige-score]"),form=panel.querySelector("form"),name=panel.querySelector("input");
  const submit=panel.querySelector("[data-rank-publish]"),remove=panel.querySelector("[data-rank-remove]");
  const refresh=panel.querySelector("[data-rank-refresh]"), rows=panel.querySelector("tbody"), status=panel.querySelector("[data-rank-status]");
  const table=panel.querySelector("table"), tab=root.querySelector("#prestige-tab");
  const doc=root.ownerDocument, fmt=new Intl.NumberFormat();
  let board=null, busy=false, rankEntry=null, epoch=0, score=0;
  function buttons(){
    submit.disabled=!board||busy||score<=0;refresh.disabled=!board||busy;
    remove.hidden=!rankEntry;remove.disabled=busy||!board;
    name.disabled=!board||busy;
  }
  function say(copy){status.textContent=copy;}
  function draw(entries){
    const items=entries.map(entry=>{
      const row=doc.createElement("tr");
      for(const value of ["#"+entry.rank,entry.alias+(entry.mine?" (you)":""),fmt.format(entry.prestige),"Lv "+entry.townHall]){
        const col=doc.createElement("td");col.textContent=value;row.append(col);
      }
      return row;
    });
    rows.replaceChildren(...items);table.hidden=!items.length;
  }
  async function load(note){
    if(!board||busy)return;
    const api=board, token=++epoch;
    busy=true;buttons();say("Loading Solo rankings…");
    try{
      const [entries,entry]=await Promise.all([api.list(),api.mine()]);
      if(epoch!==token)return;
      rankEntry=entry;
      if(entry&&!name.value.trim())name.value=entry.alias;
      draw(entries);
      say(note??(entries.length?"Showing up to 25 entries. Equal scores share a rank.":"No one has opted into the Solo board yet."));
    }catch{
      if(epoch===token)say(note??"Solo rankings are unavailable right now. Your city still earns Prestige.");
    }finally{
      if(epoch===token){busy=false;buttons();}
    }
  }
  tab?.addEventListener("click",()=>void load());
  panel.addEventListener("focusin",()=>{if(!table.hidden||busy)return;void load();});
  refresh.addEventListener("click",()=>void load());
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(!board||busy||score<=0)return;
    const alias=name.value.trim(), api=board, token=++epoch;
    if(!validRankName(alias)){say("Use 3–24 letters, numbers, spaces, dots, hyphens or underscores. Start and end with a letter or number.");return;}
    busy=true;buttons();say("Saving your city before publishing…");
    let note;
    try{
      const snapshot=await save?.();
      if(epoch!==token)return;
      if(!snapshot){say("Cloud save didn’t finish, so nothing was published.");return;}
      await api.publish(alias,snapshot);
      if(epoch!==token)return;
      rankEntry={alias};
      note="Published your saved Prestige to the Solo board.";
    }catch{if(epoch===token)say("Couldn’t publish. Try again after saving your city.");}
    finally{if(epoch===token){busy=false;buttons();if(note)void load(note);}}
  });
  remove.addEventListener("click",async()=>{
    if(!board||busy||!rankEntry)return;
    const api=board, token=++epoch;
    busy=true;buttons();
    let removed=false;
    try{await api.remove();if(epoch===token){rankEntry=null;removed=true;}}
    catch{if(epoch===token)say("Couldn’t remove the entry. Retry when connected.");}
    finally{if(epoch===token){busy=false;buttons();if(removed)void load("Removed your entry. Your city’s Prestige is unchanged.");}}
  });
  buttons();
  return {
    render(state){score=state.prestige??0;const value=fmt.format(score);if(player.textContent!==value)player.textContent=value;buttons();},
    connect(value){
      epoch++;board=value;busy=false;rankEntry=null;name.value="";draw([]);
      say(board?"Open or refresh the rankings to view the Solo board.":"Sign in to view or join Solo rankings.");
      buttons();
      if(board&&!panel.hidden)void load();
    },
  };
}
