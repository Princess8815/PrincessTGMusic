// Shards are absorbed immediately; each upgrade costs one more than the last.
export const SHARD_CAP=1000000;
export function restoreShards(raw){
 const upgrades=Number.isSafeInteger(raw?.upgrades)?Math.max(0,Math.min(SHARD_CAP,raw.upgrades)):0;
 const progress=Number.isSafeInteger(raw?.progress)?Math.max(0,Math.min(upgrades,raw.progress)):0;
 return {upgrades,progress};
}
export function grantShards(g,n){
 if(!Number.isSafeInteger(n)||n<1)return 0;
 const p=g.player,s=p.staminaShards??=restoreShards(),stats=p.stats;
 let gained=0;s.progress+=n;
 while(s.upgrades<SHARD_CAP&&s.progress>=s.upgrades+1){s.progress-=++s.upgrades;gained++;}
 if(s.upgrades===SHARD_CAP)s.progress=0;
 stats.maxStamina+=gained;stats.stamina=Math.min(stats.maxStamina,stats.stamina+gained);
 g.vitals.render(stats);
 g.notify("Absorbed "+n+" Stamina Shard"+(n===1?"":"s")+(gained?" · +"+gained+" permanent stamina!":"")+" · "+s.progress+"/"+(s.upgrades+1)+" toward next upgrade.");
 return gained;
}
export function rollShards(g,source,enemy=null,random=Math.random){
 if(enemy?.dummy)return 0;
 const hp=enemy?.maxHp??0,boss=enemy?.boss===true;
 const chance=source==="monster"?(boss?.65:Math.min(.35,.12+hp/1000)):.12;
 if(random()>=chance)return 0;
 const n=source==="monster"?Math.min(12,Math.max(1,Math.ceil(hp/25))):1;
 if(g.scene?.deepMineFloor&&g.deepRun){g.deepRun.shards=(g.deepRun.shards??0)+n;g.notify("Found "+n+" unsecured stamina shard"+(n===1?"":"s")+".");}else grantShards(g,n);return n;
}
// Individual dungeon reward tables, independent of other dungeons.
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
