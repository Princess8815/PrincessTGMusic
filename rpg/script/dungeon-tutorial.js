import {beginDungeonRun} from "./dungeon-timing.js";

export const DUNGEON_ENTRY_STAMINA=10;
export const dungeonHours=(deep=false)=>({cost:deep?180:60,close:deep?1320:1440,open:360});
export function dungeonEntryAllowed(g,deep=false){const {open,close}=dungeonHours(deep),minute=g.clock.minutes%1440;if(minute>=open&&minute<close)return true;g.notify((deep?"The Deep Mine":"This dungeon")+" is closed. Entry hours: 6 AM to "+(deep?"10 PM":"midnight")+".");return false;}
export function payDungeonEntry(g,{deep=false,first=true}={}){
 if(first&&!dungeonEntryAllowed(g,deep))return false;
 const stats=g.player.stats;
 if(stats.stamina<DUNGEON_ENTRY_STAMINA){g.notify("You need at least 10 stamina to enter this dungeon.");return false;}
 stats.stamina-=DUNGEON_ENTRY_STAMINA;if(first){g.clock.minutes+=dungeonHours(deep).cost;g.clock.fraction=0;}g.vitals.render(stats);return true;
}

// A single tutorial per character, shared by future dungeons.
export function enterDungeonRun(game,destination){
 const id=destination.id;
 if(game.dungeonTutorialSeen){beginDungeonRun(game,id);return;}
 const hud=game.servicesHUD;
 const start=()=>{
  if(!game.active||game.scene?.id!==id)return;
  game.dungeonTutorialSeen=true;
  beginDungeonRun(game,id);
  
 };
 if(!hud.open({name:"Discovering Dungeons",heading:"Your first dungeon",empty:""},"dungeon-tutorial",start)){beginDungeonRun(game,id);return;}
 const content=hud.content,wrap=document.createElement("section");wrap.className="dungeon-tutorial";
 const intro=document.createElement("p");intro.textContent="You remember the warning from Willowfin: “Getting in is the easy bit. Make sure you can get back out.”";
 wrap.append(intro);
 const lessons=[
  ["♡","Bring supplies","Entry costs 10 stamina. Bring food and watch your health."],
  ["◷","Watch the timer","World time freezes underground. A run timer, if shown, keeps going in menus."],
  ["◆","Unsecured loot","Leave, log out, or die before clearing and the loot is lost. Leaving is not a death."],
  ["★","Beat the boss to bank your loot","Overflow goes to the reward chest at home. Quest items go to inventory or wait for a free slot."]
 ];
 for(const [symbol,title,description] of lessons){
  const row=document.createElement("div");row.className="dungeon-tutorial-row";
  const icon=document.createElement("span");icon.className="dungeon-tutorial-icon";icon.setAttribute("aria-hidden","true");icon.textContent=symbol;
  const body=document.createElement("div"),heading=document.createElement("strong"),text=document.createElement("p");
  heading.textContent=title;text.textContent=description;body.append(heading,text);row.append(icon,body);wrap.append(row);
 }
 const button=document.createElement("button");button.type="button";button.className="inventory-close";button.textContent="I'm ready!";button.onclick=()=>hud.close();wrap.append(button);
 content.replaceChildren(wrap);button.focus({preventScroll:true});
 game.audio.playEffect("open");
}
