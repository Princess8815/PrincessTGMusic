// Expedition-local sequence clues, independent of inventory and expiring loot.
export const clueLabel=value=>typeof value==="number"?"Lever "+(value+1):String(value);
export function discoverDeepClue(g,index,source){
 const s=g.scene;if(!s?.deepMineFloor||!Number.isInteger(index)||index<0||index>=s.deepPuzzle?.order?.length)return false;
 const clues=s.deepClues??=[];if(clues.some(c=>c.index===index))return false;
 const label=clueLabel(s.deepPuzzle.order[index]);clues.push({index,label});renderDeepClueHUD(g);g.notify("Clue "+(index+1)+"/5: "+label+" · "+source+" ("+clues.length+"/5 found)");g.audio?.playEffect("pickup");return true;
}
// Roll once per rock coordinate per expedition. One reachable stone is a fallback
// if the 25% rolls miss. The result is a journal entry, never a ground drop.
export function deepRockClue(g,rock){
 const s=g.scene;if(!s?.deepClueSources||s.deepPuzzle.solved)return false;
 const index=s.deepClueSources.rock;if(s.deepClues.some(c=>c.index===index))return false;
 const guaranteed=s.deepClueRock===rock.x+","+rock.y;
 let hash=(s.deepSeed^Math.imul(rock.x,0x9e3779b1)^Math.imul(rock.y,0x85ebca6b))>>>0;
 hash=Math.imul(hash^(hash>>>16),0x7feb352d);hash=Math.imul(hash^(hash>>>15),0x846ca68b);
 if(!guaranteed&&((hash^(hash>>>16))>>>0)>=0x40000000)return false;
 return discoverDeepClue(g,index,"Discovered inside the rock");
}
export function dropDeepEnemyClue(g,e){
 const s=g.scene;if(!s?.deepMineFloor||s.deepClueEnemy!==e.id||e.summonedBy||s.deepClueDropped)return false;
 s.deepClueDropped=true;const t=s.tileSize;let x=e.x/t-.5,y=e.y/t-.5;const tx=Math.floor(e.x/t),ty=Math.floor(e.y/t);if(s.tiles?.[ty]?.[tx]!==":"||s.deepVoid?.has(tx+","+ty)){x=e.homeX/t-.5;y=e.homeY/t-.5;}
 s.objects.push({id:s.id+"-enemy-clue",type:"deep-clue-note",x,y,deepClue:s.deepClueSources.enemy,deepClueKind:"enemy"});s.assetRevision++;return true;
}
export function collectDeepNotes(g){
 const s=g.scene;if(!s?.deepMineFloor)return false;const p=g.player,t=s.tileSize;let found=false;
 for(const o of s.objects){if(o.collected||o.type!=="deep-clue-note"||Math.hypot(p.x-(o.x+.5)*t,p.y-(o.y+.5)*t)>t*.72)continue;
  discoverDeepClue(g,o.deepClue,o.deepClueKind==="enemy"?"Dropped by a monster":"Found on the floor");o.collected=true;s.assetRevision++;found=true;}
 return found;
}
export function readDeepClueObject(g,o){
 if(o.deepClueKind==="barrel"){if(o.deepSearched){g.notify("You've already searched this barrel.");return true;}o.deepSearched=true;o.opened=true;g.scene.assetRevision++;g.audio?.playEffect("barrel-open");if(o.deepClue===undefined)g.notify("The barrel is empty.");else discoverDeepClue(g,o.deepClue,"Hidden in a barrel");return true;}
 if(o.deepClueKind==="wall"){if(!discoverDeepClue(g,o.deepClue,"Etched into the cave wall"))g.notify("Wall engraving · Clue "+(o.deepClue+1)+": "+clueLabel(g.scene.deepPuzzle.order[o.deepClue]));return true;}
 if(o.type==="deep-clue-note"){discoverDeepClue(g,o.deepClue,o.deepClueKind==="enemy"?"Dropped by a monster":"Found on the floor");o.collected=true;g.scene.assetRevision++;return true;}
 return false;
}

export function renderDeepClueHUD(g,doc=typeof document==="undefined"?null:document){
 const hud=doc?.getElementById("deep-clue-hud"),list=doc?.getElementById("deep-clue-hud-list");if(!hud||!list)return;
 const clues=g.scene?.deepMineFloor?[...(g.scene.deepClues??[])].sort((a,b)=>a.index-b.index):[];
 hud.hidden=clues.length===0;
 const text=clues.map(c=>"Clue "+(c.index+1)+": "+c.label).join("\n");
 if(list.textContent!==text)list.textContent=text;
}
// Repair only genuinely missing sources, never award an undiscovered intact clue.
export function ensureDeepClues(g){
 const s=g.scene,a=s?.deepClueSources;if(!a||s.deepPuzzle.solved)return;
 const found=index=>s.deepClues.some(c=>c.index===index);
 if(!found(a.rock)&&s.deepClueRock&&!s.rocks?.has(s.deepClueRock))discoverDeepClue(g,a.rock,"Recovered from mined rock");
 const e=s.enemies.find(e=>e.id===s.deepClueEnemy);
 if(!found(a.enemy)&&e?.hp<=0&&!s.objects.some(o=>o.deepClueKind==="enemy"&&!o.collected)){s.deepClueDropped=false;dropDeepEnemyClue(g,e);}
}
