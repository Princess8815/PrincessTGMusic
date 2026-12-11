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
 const intro=document.createElement("p");intro.textContent="You found a hidden dungeon! Entering costs 10 stamina and advances the world clock by one hour. Dungeons admit adventurers from 6 AM until midnight. World time is frozen throughout the run. Mining inside dungeons costs no stamina. Explore carefully, prepare for combat, and make it to the final boss.";
 wrap.append(intro);
 const lessons=[
  ["⚔","Explore and defeat enemies","Fight monsters and search chests. Watch enemy attacks and move out of dangerous areas."],
  ["◆","Collect dungeon loot","Regular loot is stored separately from your inventory and appears in the panel on the right. Quest items go to your inventory, or are reserved if it is full."],
  ["♡","Stay alive","Leaving or logging out before a clear loses all unsecured dungeon loot and returns you to the entrance, without death or Star Coin loss. Actual defeat still has its normal penalty. Your original belongings and previously secured rewards remain safe."],
  ["★","Clear the dungeon","Defeat the final boss to secure your rewards. Loot goes to your bank; anything that does not fit goes to the withdraw-only reward chest by your house. You will be returned to the entrance."],
  ["◷","Replay and beat your time","Most dungeons can be replayed. Your fastest successful clear is saved for that dungeon. This first tutorial is not included in your clear time; other menus do not stop the timer."]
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
