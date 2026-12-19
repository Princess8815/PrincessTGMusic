// RPG-local achievements, stored with the character's existing feature data.
export const ACHIEVEMENTS=[
 ["first_shot","Loose!","Fire your first arrow.","shots",1],
 ["archer_100","Quiver Quake","Fire 100 arrows.","shots",100],
 ["archer_1000","Arrow Storm","Fire 1,000 arrows.","shots",1000],
 ["first_bullseye","On Target","Damage a monster with an arrow.","arrowHits",1],
 ["marksman","Marksman","Damage monsters with 100 arrows.","arrowHits",100],
 ["arrow_kill","Silent Hunter","Defeat a monster with an arrow.","arrowKills",1],
 ["arrow_kills_50","Deadeye","Defeat 50 monsters with arrows.","arrowKills",50],
 ["long_shot","Across the Meadow","Damage a monster from at least 10 tiles away.","longestHit",10],
 ["long_shot_18","Horizon Hunter","Damage a monster from at least 18 tiles away.","longestHit",18],
 ["reclaim","Waste Not","Retrieve a fired arrow.","recovered",1],
 ["reclaim_100","Reusable Resources","Retrieve 100 fired arrows.","recovered",100],
 ["broken_arrow","Snap!","Break an arrow on impact.","broken",1],
 ["eye_out","You'll Shoot Your Eye Out","Be hurt by your own falling arrow.","selfHit",1],
 ["ranged_25","Bow Apprentice","Reach Ranged level 25.","level:ranged",25],
 ["ranged_50","Master of the Bow","Reach Ranged level 50.","level:ranged",50],
 ["fletching_25","String Theory","Reach Fletching level 25.","level:fletching",25],
 ["smithing_25","Anvil Artist","Reach Smithing level 25.","level:smithing",25],
 ["fishing_25","Hooked","Reach Fishing level 25.","level:fishing",25],
 ["fish_100","Something Fishy","Successfully catch 100 fish.","fish",100],
 ["fish_variety","A Fin-tastic Collection","Catch 25 different species of fish.","fishSpecies",25],
 ["woodcutting_25","Timber!","Reach Woodcutting level 25.","level:woodcutting",25],
 ["mining_25","Rock Collector","Reach Mining level 25.","level:mining",25],
 ["farming_25","Green Thumb","Reach Farming level 25.","level:farming",25],
 ["monster_100","Village Defender","Defeat 100 monsters.","kills",100],
 ["boardwalk_first_ride","Boardwalk Debut","Finish your first ride at Starlight Boardwalk.","parkRides",1],
 ["boardwalk_ride_tour","All Aboard","Finish all six different boardwalk rides.","parkRideVariety",6],
 ["boardwalk_wheel","Twist of Fate","Finish the Axolotl Spinning Wheel Slide.","parkSlide",1],
 ["boardwalk_midway","Midway Regular","Finish a round at all three midway booths.","parkGameVariety",3],
 ["boardwalk_games","Three Bright Lights","Win at each of the three midway booths.","parkGameWins",3],
 ["boardwalk_mystery","Keeper of the Light","Complete The Last Lantern.","parkQuest",1],
 ["boardwalk_signal","Two Bells","Read the old signal post with the Founder’s Lantern.","parkSignal",1],
 ["that_was_pointless","That Was Pointless","Ride a full Route 1 circuit without getting off.","routeOneCircuits",1],
 ["first_boss","Big Trouble, Small Axolotl","Defeat a boss.","bossKills",1]
];
const counters=new Set(ACHIEVEMENTS.map(a=>a[3]).filter(k=>!k.startsWith("level:")&&k!=="fishSpecies"));
export function achievementState(g){
 g.featureState??={};const raw=g.featureState.achievements??{},counts={};
 for(const k of counters)counts[k]=Math.max(0,Math.min(1e9,Number.isFinite(raw.counts?.[k])?Math.floor(raw.counts[k]):0));
 const unlocked=[...new Set(Array.isArray(raw.unlocked)?raw.unlocked.filter(k=>ACHIEVEMENTS.some(a=>a[0]===k)):[])];
 const species=[...new Set(Array.isArray(raw.species)?raw.species.filter(k=>typeof k==="string"&&Object.hasOwn(g.world?.items??{},k)):[])].slice(0,2000);
 return g.featureState.achievements={counts,unlocked,species};
}
export function achievementProgress(g,s,key){return key.startsWith("level:")?g.player?.skills?.[key.slice(6)]?.level??0:key==="fishSpecies"?s.species.length:s.counts[key]??0;}
export function checkAchievements(g,quiet=false){
 if(!g.player||g.saves?.testMode||g.developer?.active)return [];
 const s=achievementState(g),newly=[];
 for(const [id,name,,key,goal] of ACHIEVEMENTS)if(!s.unlocked.includes(id)&&achievementProgress(g,s,key)>=goal){s.unlocked.push(id);newly.push(name);}
 if(newly.length&&!quiet){for(const name of newly)g.notify("Achievement unlocked: "+name);g.audio?.playEffect("quest-complete");}
 return newly;
}
export function achievementEvent(g,key,value=1){
 if(!g.player||g.saves?.testMode||g.developer?.active)return;
 const s=achievementState(g);
 if(key==="fishSpecies"){if(typeof value==="string"&&!s.species.includes(value))s.species.push(value);}
 else if(counters.has(key)&&Number.isFinite(value)&&value>0)s.counts[key]=Math.min(1e9,key==="longestHit"?Math.max(s.counts[key],Math.floor(value)):s.counts[key]+Math.floor(value));
 checkAchievements(g);
}
export function renderAchievements(root,g){
 const s=achievementState(g),doc=root.ownerDocument,make=(tag,txt)=>{const e=doc.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;};
 const heading=make("p",s.unlocked.length+" / "+ACHIEVEMENTS.length+" achievements unlocked");const grid=make("div");grid.className="achievement-grid";
 for(const [id,name,desc,key,goal] of ACHIEVEMENTS){const unlocked=s.unlocked.includes(id),n=Math.min(goal,achievementProgress(g,s,key)),box=make("section");box.className="achievement-tile"+(unlocked?" unlocked":"");const bar=make("progress");bar.max=goal;bar.value=unlocked?goal:n;box.append(make("h3",(unlocked?"✓ ":"")+name),make("p",desc),bar,make("small",unlocked?"Unlocked":n+" / "+goal));grid.append(box);}
 root.replaceChildren(heading,grid);
}
