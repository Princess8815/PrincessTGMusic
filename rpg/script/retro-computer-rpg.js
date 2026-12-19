import {WorldRenderer} from "./retro-computer-art.js";
import {ORIGINAL_WILLOWFIN} from "./retro-computer-map.js";

export const RETRO_SAVE_KEY="ptg-retro-axolotl-rpg:v1";
const TILE=48,THREE=3000,MAX_HP=12;
const pickups={berry:["Wild berries","🫐"],wood:["Wood","🪵"],stone:["Stone","🪨"],flower:["Meadow flower","🌼"],coin:["Village coins","●"],seed:["Cabbage seeds","🌱"],cabbage:["Cabbage","🥬"],fish:["Minnow","🐟"],copper:["Copper ore","🪨"],tin:["Tin ore","💎"],bronze:["Bronze bar","🟫"],dagger:["Bronze dagger","🗡️"],receipt:["Official receipt","🧾"],rod:["Old Fin’s rod","🎣"],slime:["Slime jelly","🟣"],key:["Esc key","🔑"],permit:["Permit to fish for permits","📜"]};
const I=Object.fromEntries(Object.entries(pickups).map(([id,[name,icon]])=>[id,{name,icon}]));
const obj=(id,type,x,y,extra={})=>({id,type,x,y,...extra});
const person=(id,x,y,label)=>obj(id,"npc",x,y,{label});
const thing=(id,type,x,y,icon="",extra={})=>obj(id,type,x,y,{icon,...extra});
const gate=(id,x,y,to,label,requires=null)=>thing(id,"portal",x,y,"🚪",{to,label,requires});
const ore=(id,x,y,item)=>thing(id,"ore",x,y,I[item].icon,{item});
const foe=(id,x,y,label,hp,damage,loot={})=>thing(id,"enemy",x,y,"",{label,hp,damage,loot});
const villageExtras=[person("coralie",7,13,"Coralie"),person("puddleton",12,12,"Puddleton"),person("oldfin",28,10,"Old Fin"),person("ember",15,8,"Ember"),person("generalstore",5,12,"General Store"),thing("plot1","plot",5,17,"🟫"),thing("plot2","plot",6,17,"🟫"),thing("plot3","plot",7,17,"🟫"),thing("pond1","fish",28,5,"🎣"),thing("pond2","fish",28,8,"🎣"),ore("copper1",14,7,"copper"),ore("tin1",16,7,"tin"),thing("forge","forge",14,10,"🔥"),thing("anvil","anvil",15,10,"⚒️"),thing("rest","rest",9,14,"🛏️"),gate("slimegate",11,21,"burrow","Slime Burrow","dagger"),gate("shoregate",34,11,"shore","Saltglass Bay"),gate("railstop",33,12,"boardwalk","Willowfin Express"),thing("ledger","ledger",10,10,"📌")];
const original={...ORIGINAL_WILLOWFIN,objects:[...ORIGINAL_WILLOWFIN.objects.filter(o=>!["welcome","villager"].includes(o.id)),...villageExtras],items:I};
function field(name,width,height,spawn,objects,scheme){
 const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>{
  if(!x||!y||x===width-1||y===height-1)return scheme==="cave"?"R":scheme==="shore"?"W":"T";
  if(x===spawn.x||y===spawn.y||objects.some(o=>Math.abs(o.x-x)+Math.abs(o.y-y)<=1))return scheme==="cave"?"S":"P";
  if(scheme==="cave")return (x*7+y*11)%19===0?"R":"S";
  if(scheme==="shore")return (x+y)%13===0?"B":"M";
  return ((x*5+y*13)%23===0)?"T":"G";
 }).join(""));
 return {name,width,height,tileSize:TILE,spawn,objects,tiles,items:I};
}
export const RETRO_MAPS={
 village:original,
 burrow:field("Slime Burrow, basement edition",21,15,{x:2,y:7},[
  gate("back",2,7,"village","Willowfin Village"),
  foe("slime1",6,7,"Unlicensed Slime",3,1,{slime:1,coin:3}),foe("slime2",9,4,"Clerk Slime",4,2,{slime:1,coin:4}),
  foe("slime3",9,10,"Slime With a Clipboard",4,2,{slime:1,coin:5}),foe("slime4",13,7,"Middle-management Slime",5,2,{slime:1,coin:6}),
  foe("boss",17,7,"Bat Matriarch, Acting Manager",8,3,{coin:12,key:1}),
  thing("burrowsign","sign",4,5,"",{text:"The bat will not discuss paperwork until you defeat three slimes."}),
  thing("cavechest","chest",18,11,"",{item:"berry",quantity:4}),
  gate("archivegate",18,7,"archive","Forgotten Archive","key")
 ],"cave"),
 shore:field("Saltglass Bay",23,15,{x:2,y:7},[
  gate("back",2,7,"village","Willowfin Village"),person("permitclerk",5,7,"Permit Clerk"),
  thing("permitdock","fish",11,7,"🎣",{permit:true}),thing("sunkcoins","chest",19,7,"",{item:"coin",quantity:6}),
  thing("pier1","fish",15,4,"🎣"),thing("pier2","fish",18,10,"🎣"),
  thing("tidehint","sign",8,5,"",{text:"Tide timetable: permanently vague. Please consult the permit department."})
 ],"shore"),
 boardwalk:field("Starlight Boardwalk",24,14,{x:2,y:7},[
  gate("back",2,7,"village","Willowfin Village"),person("arcade",7,7,"Arcade attendant"),
  person("lost",15,4,"Lost NPC"),thing("arcade1","quiz",11,7,"🕹️"),thing("arcade2","quiz",13,7,"🎟️"),
  thing("snackchest","chest",19,7,"",{item:"berry",quantity:5}),thing("unplugged","sign",17,10,"",{text:"Do not unplug the game that contains the game you are playing."})
 ],"park"),
 archive:field("Forgotten Archive",19,13,{x:2,y:6},[
  gate("back",2,6,"burrow","Slime Burrow"),person("bookkeeper",7,6,"Archivist"),
  thing("final","final",14,6,"💾"),thing("archivesign","sign",10,3,"",{text:"If you restore Willowfin’s save, no one remembers what happened yesterday. Except the cabbages."})
 ],"cave")
};
const HINTS=[
 "Meet Coralie just southwest of the bridge.",
 "At each farm plot, interact to plant and again to water. Harvest two cabbages.",
 "Bring two cabbages to Puddleton by the bridge.",
 "Talk to Old Fin near the meadow path; catch two minnows.",
 "Bring two minnows to Old Fin.",
 "Mine copper and tin by Ember. Smelt a bronze bar at the forge, then use the anvil.",
 "Enter Slime Burrow at the south fence. Defeat three slimes, then face the Acting Manager.",
 "Take the Esc key into the Forgotten Archive and restore Willowfin’s save.",
 "Willowfin is saved! Try Saltglass’s permit quest or the Starlight arcade."
];
const QUIZ=[
 {q:"What do axolotls famously not have?",a:["Landlord approval","External gills","Tails"],correct:0},
 {q:"What makes this arcade machine run?",a:["A very big coin","This game inside a game","A second, smaller arcade machine"],correct:1},
 {q:"What happens when you leave an RPG running overnight?",a:["Your axolotl secretly pays rent","The fishing dock turns into a spa","Someone blames the printer"],correct:2}
];
const note=(s,msg)=>{s.message=msg;}; const owns=(s,id,n=1)=>(s.bag[id]??0)>=n;
function credit(s,id,n){s.bag[id]=Math.max(0,Math.min(999,(s.bag[id]??0)+n));if(!s.bag[id])delete s.bag[id];}
function xp(s,skill,n){s.xp[skill]=(s.xp[skill]??0)+n;}
function resetPosition(s,map){const p=RETRO_MAPS[map].spawn;s.map=map;s.x=p.x;s.y=p.y;s.facing="down";}
export function newRetroState(){
 const s={version:1,map:"village",x:9,y:11,facing:"down",hp:MAX_HP,bag:{},xp:{},quest:0,kills:0,water:{},collected:[],side:{},quiz:0,answer:0,dialog:null,enemy:null,message:"Axolotl RPG • Old Willowfin. "+HINTS[0]};
 return s;
}
const idLooksValid=id=>typeof id==="string"&&/^[\w:-]{1,50}$/.test(id)&&!["__proto__","constructor","prototype"].includes(id);
const dataCount=(n,max=999)=>Number.isInteger(n)?Math.max(0,Math.min(max,n)):0;
export function loadRetroState(raw){
 try{
  const d=JSON.parse(raw);if(d?.version!==1)return newRetroState();
  const s=newRetroState();if(Object.hasOwn(RETRO_MAPS,d.map))resetPosition(s,d.map);
  const m=RETRO_MAPS[s.map];
  if(Number.isInteger(d.x)&&Number.isInteger(d.y)&&!/^[WTRH]$/.test(m.tiles[d.y]?.[d.x]??"W")){s.x=d.x;s.y=d.y;}
  if(["up","down","left","right"].includes(d.facing))s.facing=d.facing;
  s.hp=Math.max(1,dataCount(d.hp,MAX_HP));s.quest=dataCount(d.quest,8);s.kills=dataCount(d.kills,4);
  for(const id of Object.keys(I))if(dataCount(d.bag?.[id]))s.bag[id]=dataCount(d.bag[id]);
  for(const skill of ["Farming","Fishing","Mining","Smithing","Combat"])if(dataCount(d.xp?.[skill],9999))s.xp[skill]=dataCount(d.xp[skill],9999);
  if(Array.isArray(d.collected))s.collected=d.collected.filter(idLooksValid).slice(0,50);
  for(const p of ["plot1","plot2","plot3"])if(d.water?.[p]===-1||Number.isFinite(d.water?.[p])&&d.water[p]>0&&d.water[p]<9e15)s.water[p]=d.water[p];
  for(const k of ["permit","arcade"])s.side[k]=dataCount(d.side?.[k],3);
  note(s,HINTS[s.quest]);return s;
 }catch{return newRetroState();}
}
export function serializeRetroState(s){
 const {dialog,enemy,message,quiz,answer,...record}=s;return JSON.stringify(record);
}
const solidTypes=new Set(["npc","plot","sign","chest","ledger","ore","forge","anvil","enemy","fish","final","quiz","rest"]);
const vectors={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
const byMap=(s)=>RETRO_MAPS[s.map];
const collected=(s,o)=>s.collected.includes(s.map+":"+o.id);
function mark(s,o){s.collected.push(s.map+":"+o.id);}
function remaining(s){return byMap(s).objects.filter(o=>!collected(s,o));}
export function moveRetro(s,direction){
 if(!Object.hasOwn(vectors,direction)||s.dialog||s.enemy)return false;
 const [dx,dy]=vectors[direction],x=s.x+dx,y=s.y+dy;
 s.facing=direction;
 if("WTRH".includes(byMap(s).tiles[y]?.[x]??"W")||remaining(s).some(o=>o.x===x&&o.y===y&&solidTypes.has(o.type)))return false;
 s.x=x;s.y=y;return true;
}
export function nearestRetro(s){
 const [dx,dy]=vectors[s.facing]??vectors.down;
 const choices=remaining(s).filter(o=>Math.abs(o.x-s.x)+Math.abs(o.y-s.y)<=1);
 return choices.find(o=>o.x===s.x+dx&&o.y===s.y+dy)??choices.find(o=>o.x===s.x&&o.y===s.y)??choices[0]??null;
}
function useBerry(s){
 if(!owns(s,"berry"))return note(s,"Your pockets are berry empty.");
 if(s.hp>=MAX_HP)return note(s,"You're already at full health.");
 credit(s,"berry",-1);s.hp=Math.min(MAX_HP,s.hp+4);note(s,"Wild berries restored 4 HP (up to full).");
}
export function retroCommand(s,key,now=Date.now()){
 if(key==="berry"){useBerry(s);if(s.enemy)s.enemy.notice=s.message;return;}
 if(s.enemy){
  if(key==="back"){s.enemy=null;note(s,"You retreat. The enemy goes back to filing paperwork.");return;}
  if(key!=="interact")return;
  const e=s.enemy,o=e.object;e.hp=Math.max(0,e.hp-(owns(s,"dagger")?2:1));
  if(e.hp<=0){mark(s,o);if(o.id.startsWith("slime"))s.kills++;for(const [id,n] of Object.entries(o.loot))credit(s,id,n);xp(s,"Combat",o.hp);s.enemy=null;if(o.id==="boss")s.quest=Math.max(s.quest,7);note(s,"Defeated "+o.label+"! "+(o.id==="boss"?"The Esc key is yours.":"Loot is in your pouch."));return;}
  s.hp=Math.max(0,s.hp-o.damage);
  if(!s.hp){s.enemy=null;s.hp=MAX_HP;credit(s,"coin",-Math.min(3,s.bag.coin??0));resetPosition(s,"village");note(s,"A crash reporter brought you home. Recovered HP; paid up to 3 coins in paperwork.");return;}
  e.notice=o.label+" counterattacks for "+o.damage+".";
  return;
 }
 if(s.dialog==="quiz"){
  if(["left","up","right","down"].includes(key)){s.answer=(s.answer+(["left","up"].includes(key)?2:1))%3;return;}
  if(key==="back"){s.dialog=null;return;}
  if(key!=="interact")return;
  if(s.answer!==QUIZ[s.quiz].correct){s.answer=0;s.dialog=null;return note(s,"Wrong! The machine prints a complimentary parking ticket.");}
  s.quiz++;s.answer=0;
  if(s.quiz===QUIZ.length){if(!s.side.arcade)credit(s,"coin",15);s.side.arcade=1;s.dialog=null;note(s,"High score: exactly three. Earned 15 coins the first time.");}
  return;
 }
 if(s.dialog==="shop"){
  if(["left","up","right","down"].includes(key)){s.answer=1-s.answer;return;}
  if(key==="back"){s.dialog=null;return;}
  if(key!=="interact")return;
  const [id,n,price]=s.answer?["seed",2,2]:["berry",3,3];
  if(!owns(s,"coin",price))return note(s,"Not enough coins in this retro save.");
  credit(s,"coin",-price);credit(s,id,n);return note(s,"Bought "+n+" "+I[id].name.toLowerCase()+".");
 }
 if(key!=="interact")return;
 const o=nearestRetro(s);if(!o)return note(s,"Nothing to interact with here. "+HINTS[s.quest]);
 switch(o.type){
 case "portal":
  if(o.requires&&!owns(s,o.requires))return note(s,"Locked. You need "+I[o.requires].name.toLowerCase()+".");
  resetPosition(s,o.to);return note(s,byMap(s).name+".");
 case "npc":
  if(o.id==="coralie"){
   if(!s.quest){s.quest=1;credit(s,"seed",4);return note(s,"Coralie: Four seeds! Plant and water two by the south path. The cabbages know what they did.");}
   return note(s,"Coralie: "+HINTS[s.quest]);
  }
  if(o.id==="puddleton"){
   if(s.quest===2&&owns(s,"cabbage",2)){credit(s,"cabbage",-2);s.quest=3;credit(s,"coin",8);return note(s,"Puddleton: My cabbage alarm is finally silent. Talk to Old Fin across the bridge.");}
   return note(s,"Puddleton: Bring me two cabbages once Coralie has set you up.");
  }
  if(o.id==="oldfin"){
   if(s.quest===3){s.quest=4;credit(s,"rod",1);return note(s,"Old Fin: Take my rod. Catch two minnows at the shore by this path.");}
   if(s.quest===4&&owns(s,"fish",2)){credit(s,"fish",-2);s.quest=5;credit(s,"coin",6);return note(s,"Old Fin: They’re on the payroll now. Ember in the village can teach you smithing.");}
   return note(s,"Old Fin: The fish are unionized. I respect it.");
  }
  if(o.id==="ember")return note(s,"Ember: Copper + tin at the forge, then take the bronze bar to the anvil. Bring a dagger to the south fence.");
  if(o.id==="generalstore"){s.dialog="shop";s.answer=0;return note(s,"Retro General Store. Purchases affect only this save.");}
  if(o.id==="permitclerk"){
   if(s.side.permit===2&&owns(s,"permit")){credit(s,"coin",12);s.side.permit=3;return note(s,"Permit Clerk: Permission granted to return this permit. Paid 12 coins for the inconvenience.");}
   if(!s.side.permit){s.side.permit=1;return note(s,"Permit Clerk: You need a permit to fish for a permit. Our only exception is the permit dock.");}
   return note(s,s.side.permit===3?"Permit Clerk: The paperwork is complete. I can finally go home.":"Permit Clerk: Try the middle dock with Old Fin’s rod.");
  }
  if(o.id==="arcade")return note(s,"Arcade attendant: Try the Questionable Quiz. It’s a whole game inside a game inside a game.");
  if(o.id==="lost")return note(s,"Lost NPC: I bought a computer here. It’s running a game with me in it. I’m picking odd dialogue on purpose.");
  return note(s,"Archivist: The buried save file is two shelves east. Give it a proper reboot.");
 case "pickup":case "chest":
  credit(s,o.item,o.quantity);mark(s,o);return note(s,"Received "+o.quantity+" "+I[o.item].name.toLowerCase()+".");
 case "sign":return note(s,o.text);
 case "ledger":return note(s,HINTS[s.quest]);
 case "rest":
  s.hp=MAX_HP;return note(s,"Rested! The bed saved the game before it saved you.");
 case "plot":
  if(s.water[o.id]===-1){s.water[o.id]=now+THREE;return note(s,"Watered. Cabbages ripen in three seconds. They refuse a longer tutorial.");}
  if(s.water[o.id]>now)return note(s,"Still growing. You can tend another plot meanwhile.");
  if(s.water[o.id]){delete s.water[o.id];credit(s,"cabbage",1);xp(s,"Farming",3);if(s.quest===1&&owns(s,"cabbage",2))s.quest=2;return note(s,"Harvested one cabbage.");}
  if(!owns(s,"seed"))return note(s,"No seeds. Coralie gives you some or the General Store sells more.");
  credit(s,"seed",-1);s.water[o.id]=-1;return note(s,"Planted one seed. Interact again to water.");
 case "fish":
  if(!owns(s,"rod"))return note(s,"You need Old Fin’s fishing rod.");
  if(o.permit&&s.side.permit===1){s.side.permit=2;credit(s,"permit",1);xp(s,"Fishing",4);return note(s,"Caught a permission slip. Bring it back to the clerk.");}
  credit(s,"fish",1);xp(s,"Fishing",3);return note(s,"Caught one minnow. It asked about annual leave.");
 case "ore":credit(s,o.item,1);xp(s,"Mining",2);return note(s,"Mined "+I[o.item].name.toLowerCase()+".");
 case "forge":
  if(!owns(s,"copper")||!owns(s,"tin"))return note(s,"You need one copper ore and one tin ore.");
  credit(s,"copper",-1);credit(s,"tin",-1);credit(s,"bronze",1);xp(s,"Smithing",3);return note(s,"Smelted a bronze bar.");
 case "anvil":
  if(owns(s,"dagger"))return note(s,"You already have a bronze dagger. It has a perfectly good warranty.");
  if(!owns(s,"bronze"))return note(s,"Smelt a bronze bar at the forge first.");
  credit(s,"bronze",-1);credit(s,"dagger",1);xp(s,"Smithing",5);if(s.quest>=5)s.quest=Math.max(s.quest,6);return note(s,"Bronze dagger forged. The Slime Burrow is at the south fence.");
 case "enemy":
  if(o.id==="boss"&&s.kills<3)return note(s,"Defeat three slimes before the Acting Manager approves this fight.");
  s.enemy={object:o,hp:o.hp,notice:"Ready for a turn-based fight."};return;
 case "final":
  if(!owns(s,"key"))return note(s,"Use the Esc key from the Acting Manager.");
  if(s.quest<8){s.quest=8;credit(s,"coin",25);return note(s,"Willowfin restored! Reward: 25 coins and one new mystery. The title screen now wonders who started this game.");}
  return note(s,"Willowfin is already restored. Please do not restore it into another Willowfin.");
 case "quiz":
  s.quiz=0;s.answer=0;s.dialog="quiz";return;
 }
}
const el=(tag,text="")=>{const n=document.createElement(tag);n.textContent=text;return n;};
const KEY={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",e:"interact",Enter:"interact"," ":"interact",x:"berry",Escape:"back",Backspace:"back"};
function keyAction(key){return KEY[key]??KEY[key.toLowerCase()];}

export function mountRetroComputerRpg(root, options={}){
 const {onExit=()=>{},saveKey=RETRO_SAVE_KEY}=options;
 let storage=options.storage;
 if(storage===undefined){try{storage=globalThis.localStorage;}catch{}}
 let s;try{s=loadRetroState(storage?.getItem(saveKey));}catch{s=newRetroState();}
 const shell=el("section");
 shell.style.cssText="color:#f6e9c3;background:#172e33;display:grid;gap:7px;min-width:0;padding:8px;font:14px system-ui;box-sizing:border-box;width:100%;max-width:100%;";
 const title=el("strong","AXOLOTL RPG // OLD WILLOWFIN");
 title.style.cssText="font:700 1rem ui-monospace,monospace;color:#f8db89;letter-spacing:.06em";
 const stats=el("div"),canvas=el("canvas"),hint=el("div"),status=el("p"),bag=el("small"),controls=el("div");
 canvas.className="retro-computer-canvas";
 canvas.style.cssText="width:100%;height:clamp(170px,35vh,330px);display:block;background:#355f55;outline:1px solid #637f65;touch-action:none;";
 canvas.tabIndex=0;canvas.setAttribute("aria-label","Top-down Willowfin Village");
 status.setAttribute("aria-live","polite");status.style.cssText="margin:0;min-height:2.8em;color:#f6e9c3;";
 hint.style.cssText="color:#a7e2d4;min-height:1.3em;font-size:13px";
 stats.style.cssText="font:700 12px ui-monospace,monospace;color:#badba9;overflow-wrap:anywhere;";
 bag.style.cssText="color:#d4cdad;overflow-wrap:anywhere;";
 controls.style.cssText="display:flex;flex-wrap:wrap;gap:4px";
 const button=(label,key)=>{const b=el("button",label);b.type="button";b.setAttribute("aria-label",label);b.style.cssText="min-height:32px;border:1px solid #7c977d;border-radius:4px;background:#273f3e;color:#f6e9c3;padding:4px 9px;font:700 12px system-ui;touch-action:manipulation;";b.addEventListener("click",()=>act(key));return b;};
 controls.append(button("←","left"),button("↑","up"),button("↓","down"),button("→","right"),button("A : Interact","interact"),button("X : Berry","berry"),button("B : Back","back"));
 shell.append(title,stats,canvas,hint,status,bag,controls);root.replaceChildren(shell);
 const renderer=new WorldRenderer(canvas),held=new Map();
 let disposed=false,frame=0,lastSave=-Infinity,lastMove=-Infinity,dirty=true,lastState="",gamepadState={},armed=false;
 let prev=performance.now(),drawX=(s.x+.5)*TILE,drawY=(s.y+.5)*TILE,drawMap=s.map,walk=0;
 function save(){try{storage?.setItem(saveKey,serializeRetroState(s));}catch{}lastSave=performance.now();dirty=false;}
 function write(n,text){if(n.textContent!==text)n.textContent=text;}
 function hud(now){
  const m=byMap(s),o=nearestRetro(s),health="HP "+s.hp+"/"+MAX_HP,goal=s.quest===8?"Quest complete":"Quest "+(s.quest+1)+"/8";
  write(stats,m.name+" • "+health+" • "+goal);
  write(bag,Object.entries(s.bag).map(([id,n])=>I[id].name+" ×"+n).join(" · ")||"Empty pouch. Move with arrows / WASD / D-pad or stick. E / A interacts.");
  const f=s.enemy,q=s.dialog==="quiz"?QUIZ[s.quiz]:null,shop=s.dialog==="shop";
  write(hint,f?f.object.label+" • HP "+f.hp+"/"+f.object.hp+" • A Attack / X Berry / B Retreat":q?q.q:shop?"↑/↓ Choose · A Buy · B Close":o?"A / E: "+(o.label??(o.type==="plot"?(s.water[o.id]>now?"Growing cabbage":s.water[o.id]>0?"Harvest cabbage":s.water[o.id]===-1?"Water plot":"Plant cabbage"):o.type==="pickup"?I[o.item].name:o.id)):"Goal: "+HINTS[s.quest]);
  write(status,f?f.notice:q?q.a.map((a,i)=>(i===s.answer?"▶ ":"") +a).join("  |  "):shop?(s.answer?"Wild berries ×3: 3 coins  |  ▶ Cabbage seeds ×2: 2 coins":"▶ Wild berries ×3: 3 coins  |  Cabbage seeds ×2: 2 coins")+"  •  "+s.message:s.message);
 }
 function act(key){
  if(disposed)return;
  if(key==="back"&&!s.enemy&&!s.dialog){save();onExit();return;}
  if(Object.hasOwn(vectors,key)&&!s.dialog&&!s.enemy){
   const now=performance.now();
   if(now-lastMove<82)return;
   lastMove=now;moveRetro(s,key);
  }else retroCommand(s,key);
  dirty=true;hud(Date.now());
 }
 function down(e){
  const key=keyAction(e.key);if(!key||disposed||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(Object.hasOwn(vectors,key))held.set(e.code||e.key,key);
  act(key);
 }
 function up(e){const key=keyAction(e.key);if(!key||disposed)return;e.preventDefault();e.stopImmediatePropagation();held.delete(e.code||e.key);}
 function clear(){held.clear();gamepadState={};armed=false;}
 function handlePad(t){
  const p=Array.from(globalThis.navigator?.getGamepads?.()??[]).find(p=>p?.connected);
  if(!p){gamepadState={};armed=false;return;}
  const pressed=i=>p.buttons[i]?.pressed,ax=p.axes[0]??0,ay=p.axes[1]??0;
  const active={interact:pressed(0)||pressed(7),back:pressed(1)||pressed(8),berry:pressed(2),left:pressed(14)||ax<-.48,right:pressed(15)||ax>.48,up:pressed(12)||ay<-.48,down:pressed(13)||ay>.48};
  if(!armed){armed=!active.interact&&!active.back&&!active.berry;gamepadState=active;return;}
  for(const key of ["back","interact","berry"])if(active[key]&&!gamepadState[key])act(key);
  const direction=["left","right","up","down"].find(k=>active[k]);
  if(direction&&(!gamepadState[direction]||(!s.dialog&&!s.enemy&&t-lastMove>155)))act(direction);
  gamepadState=active;
 }
 function draw(t){
  if(disposed)return;
  handlePad(t);if(disposed)return;
  if(held.size&&!s.dialog&&!s.enemy&&t-lastMove>155)act([...held.values()].at(-1));
  const m=byMap(s),now=Date.now(),step=Math.min(1,(t-prev)/65);
  prev=t;
  if(drawMap!==s.map){drawX=(s.x+.5)*TILE;drawY=(s.y+.5)*TILE;drawMap=s.map;}
  const vx=(s.x+.5)*TILE-drawX,vy=(s.y+.5)*TILE-drawY;
  const moving=Math.hypot(vx,vy)>.5; drawX+=vx*step;drawY+=vy*step;if(moving)walk+=step*.06;
  renderer.draw({...m,objects:remaining(s).map(o=>o.type==="plot"?{...o,icon:s.water[o.id]>0&&s.water[o.id]<=now?"🥬":s.water[o.id]?"🌱":"🟫"}:o)}, {x:drawX,y:drawY,moving,walkTime:walk,facing:s.facing},t/1000);
  const state=s.map+":"+s.x+":"+s.y+":"+Math.floor(now/500);
  if(lastState!==state){lastState=state;hud(now);}
  if(dirty&&t-lastSave>750)save();
  frame=requestAnimationFrame(draw);
 }
 // Listen before the village game, which uses bubbling input handlers.
 window.addEventListener("keydown",down,true);window.addEventListener("keyup",up,true);window.addEventListener("blur",clear);
 window.addEventListener("pagehide",save);
 canvas.focus({preventScroll:true});hud(Date.now());
 frame=requestAnimationFrame(draw);
 return ()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);save();window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up,true);window.removeEventListener("blur",clear);window.removeEventListener("pagehide",save);shell.remove();};
}
