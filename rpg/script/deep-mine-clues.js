// Expedition-local sequence clues, independent of inventory and expiring loot.
export const clueLabel=value=>typeof value==="number"?"Lever "+(value+1):String(value);
export function discoverDeepClue(g,index,source){
 const s=g.scene;if(!s?.deepMineFloor||!Number.isInteger(index)||index<0||index>=s.deepPuzzle?.order?.length)return false;
 const clues=s.deepClues??=[];if(clues.some(c=>c.index===index))return false;
 const label=clueLabel(s.deepPuzzle.order[index]);clues.push({index,label});g.notify("Clue "+(index+1)+"/5: "+label+" · "+source+" ("+clues.length+"/5 found)");g.audio?.playEffect("pickup");return true;
}
export function deepRockClue(g,rock){const s=g.scene;if(!s?.deepMineFloor||s.deepClueRock!==rock.x+","+rock.y)return false;return discoverDeepClue(g,s.deepClueSources.rock,"Discovered inside the rock");}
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
 if(o.deepClueKind==="barrel"){if(o.deepSearched){g.notify("You've already searched this barrel.");return true;}o.deepSearched=true;if(o.deepClue===undefined)g.notify("The barrel is empty.");else discoverDeepClue(g,o.deepClue,"Hidden in a barrel");return true;}
 if(o.deepClueKind==="wall"){if(!discoverDeepClue(g,o.deepClue,"Etched into the cave wall"))g.notify("Wall engraving · Clue "+(o.deepClue+1)+": "+clueLabel(g.scene.deepPuzzle.order[o.deepClue]));return true;}
 if(o.type==="deep-clue-note"){discoverDeepClue(g,o.deepClue,o.deepClueKind==="enemy"?"Dropped by a monster":"Found on the floor");o.collected=true;g.scene.assetRevision++;return true;}
 return false;
}
