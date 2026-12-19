// Each permanent stamina upgrade costs one shard more than the last.
export const SHARD_CAP=1000000;
export function restoreShards(raw){
 const upgrades=Number.isSafeInteger(raw?.upgrades)?Math.max(0,Math.min(SHARD_CAP,raw.upgrades)):0;
 const progress=Number.isSafeInteger(raw?.progress)&&upgrades<SHARD_CAP?Math.max(0,Math.min(upgrades,raw.progress)):0;
 return {upgrades,progress};
}
export function advanceShards(raw,n=0){
 const s=restoreShards(raw),old=s.upgrades;
 if(Number.isSafeInteger(n)&&n>0)s.progress+=n;
 while(s.upgrades<SHARD_CAP&&s.progress>=s.upgrades+1)s.progress-=++s.upgrades;
 if(s.upgrades===SHARD_CAP)s.progress=0;
 return {...s,gained:s.upgrades-old};
}
export function shardView(g){
 const current=restoreShards(g.player?.staminaShards),pending=g.scene?.deepMineFloor&&g.deepRun?Math.max(0,g.deepRun.shards??0):0;
 const projected=advanceShards(current,pending);
 return {current,projected,pending,need:current.upgrades+1,projectedNeed:projected.upgrades+1};
}
function shardEvent(g,n,gained,pending=false){
 const old=g.shardEvent,now=performance.now(),run=pending?g.deepRun:null;
 g.shardEvent={player:g.player,run,pending,n:(old?.player===g.player&&old.run===run&&old.pending===pending&&now-old.at<650?old.n:0)+n,gained:(old?.player===g.player&&old.run===run&&old.pending===pending&&now-old.at<650?old.gained:0)+gained,at:now};
 renderShardHUD(g,now);
}
export function grantShards(g,n){
 if(!Number.isSafeInteger(n)||n<1)return 0;
 const p=g.player,s=p.staminaShards??=restoreShards(),stats=p.stats;
 const next=advanceShards(s,n),gained=next.gained;s.upgrades=next.upgrades;s.progress=next.progress;
 stats.maxStamina+=gained;stats.stamina=Math.min(stats.maxStamina,stats.stamina+gained);
 g.vitals.render(stats);
 g.notify("Absorbed "+n+" Stamina Shard"+(n===1?"":"s")+(gained?" · +"+gained+" permanent stamina!":"")+" · "+s.progress+"/"+(s.upgrades+1)+" toward next upgrade.");
 shardEvent(g,n,gained);return gained;
}
export function bossShardCount(scene,enemy){
 // The 20 Deep Mine bosses award 5, 10, ... 100 shards at their respective depths.
 if(Number.isInteger(scene?.deepMineFloor))return Math.max(1,scene.deepMineFloor);
 return Math.max(1,Math.ceil((enemy?.maxHp??1)/25));
}
export function rollShards(g,source,enemy=null,random=Math.random){
 if(enemy?.dummy||enemy?.summonedBy)return 0;
 const hp=enemy?.maxHp??0,boss=source==="monster"&&enemy?.boss===true;
 const chance=source==="monster"?Math.min(.35,.12+hp/1000):.12;
 if(!boss&&random()>=chance)return 0;
 const n=boss?bossShardCount(g.scene,enemy):source==="monster"?Math.min(12,Math.max(1,Math.ceil(hp/25))):1;
 if(g.scene?.deepMineFloor&&g.deepRun){g.deepRun.shards=(g.deepRun.shards??0)+n;g.notify("Found "+n+" unsecured stamina shard"+(n===1?"":"s")+".");shardEvent(g,n,0,true);}else grantShards(g,n);return n;
}
export function renderShardHUD(g,now=performance.now()){
 if(typeof document==="undefined"||!g.player)return;
 const {current,projected,pending,need,projectedNeed}=shardView(g);
 const find=id=>document.getElementById(id),set=(id,value)=>{const el=find(id);if(el&&el.textContent!==value)el.textContent=value;};
 const bar=(id,state)=>{const el=find(id);if(!el)return;const max=state.upgrades>=SHARD_CAP?1:state.upgrades+1,val=state.upgrades>=SHARD_CAP?1:state.progress;if(el.max!==max)el.max=max;if(el.value!==val)el.value=val;};
 const fraction=s=>s.upgrades>=SHARD_CAP?"Maximum reached":s.progress+" / "+(s.upgrades+1);
 set("stamina-shard-progress","Stamina shards: "+fraction(current)+" · +"+current.upgrades+" max stamina");
 bar("stamina-shard-bar",current);bar("dungeon-shard-bar",current);
 set("dungeon-shard-total",fraction(current)+" toward next +1 SP");
 set("dungeon-shard-upgrades","+"+current.upgrades+" permanent max SP");
 const preview=find("dungeon-shard-pending");if(preview)preview.hidden=!g.scene?.deepMineFloor;
 set("dungeon-shard-pending-total",pending+" unsecured shard"+(pending===1?"":"s"));
 set("dungeon-shard-projection","On safe exit: +"+projected.gained+" max SP · "+fraction(projected));
 bar("dungeon-shard-pending-bar",projected);
 const e=g.shardEvent,popup=find("rpg-shard-event");if(!popup)return;
 const visible=!!e&&e.player===g.player&&(!e.pending||e.run===g.deepRun&&!!g.scene?.deepMineFloor)&&now-e.at<5200;
 popup.hidden=!visible;if(!visible)return;
 const state=e.pending?projected:current;
 set("rpg-shard-event-title","+"+e.n+" Stamina Shard"+(e.n===1?"":"s")+(e.pending?" · unsecured":""));
 set("rpg-shard-event-progress",fraction(state)+" toward next +1 SP");
 set("rpg-shard-event-upgrade",e.pending?"On safe exit: +"+projected.gained+" max SP":e.gained?"+"+e.gained+" permanent max SP!":"+"+current.upgrades+" total max SP");
 bar("rpg-shard-event-bar",state);
}
// Keep the existing bonus for clearing the older named dungeons.
export const DUNGEON_SHARD_REWARDS={
 "rat-cellar":{easy:2,medium:3,hard:5},
 "slime-dungeon":{easy:4,medium:6,hard:9},
 "mining-dungeon":{easy:12,medium:18,hard:28}
};
export function dungeonShards(g){
 const id=g.scene.id,table=DUNGEON_SHARD_REWARDS[id];
 const mode=id==="rat-cellar"?g.ratRun?.mode:id==="slime-dungeon"?g.slimeRun?.mode:g.scene.mode;
 const n=table?.[mode??"easy"]??table?.default??0;
 if(n>0)grantShards(g,n);return n;
}
