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
 grantShards(g,n);return n;
}
export function dungeonShards(g){
 const mode=g.scene.mode??g.ratRun?.mode??g.slimeRun?.mode??"easy";
 const n=g.scene.id==="mining-dungeon"?12:mode==="hard"?8:mode==="medium"?5:3;
 grantShards(g,n);return n;
}
