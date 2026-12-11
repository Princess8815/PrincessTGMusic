import {STARTING_STAMINA} from "./stats.js";
import {SHARD_CAP,restoreShards} from "./stamina-shards.js";
import {resetJump} from "./player-motion.js";
export function setTestStamina(p,max){
 if(!Number.isSafeInteger(max)||max<STARTING_STAMINA||max>STARTING_STAMINA+SHARD_CAP)return false;
 const old=restoreShards(p.staminaShards);
 p.staminaShards={upgrades:max-STARTING_STAMINA,progress:max===p.stats.maxStamina?old.progress:0};
 p.stats.maxStamina=max;p.stats.stamina=max;return true;
}
export function testFlightAuthorized(g){const s=g.saves;return !!(g.active&&g.adminTest?.allowed&&s?.testMode===true&&!s.blocked&&!s.resetting&&!s.deathPending&&s.uid&&s.auth.currentUser?.uid===s.uid&&!g.developer?.active&&!g.developer?.busy);}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function safeFlightLanding(scene,p,x,y,occupy){
 const t=scene.tileSize,r=p.radius??11;
 if(x<r||y<r||x>scene.width*t-r||y>scene.height*t-r)return false;
 for(const dx of [-r,r])for(const dy of [-r,r])if(scene.deepVoid?.has(Math.floor((x+dx)/t)+","+Math.floor((y+dy)/t)))return false;
 return occupy(scene,x,y,r,{terrainSlopes:scene.id==="outside"});
}
export function stopTestFlight(g,occupy,land=true){
 const p=g.player,f=p?.testFlight;if(!f)return false;
 if(land&&f.scene===g.scene&&!safeFlightLanding(g.scene,p,p.x,p.y,occupy)){p.x=f.safe.x;p.y=f.safe.y;}
 delete p.testFlight;p.devFlying=false;resetJump(p);p.moving=false;g.clearKeys?.();return true;
}
export function startTestFlight(g,occupy){
 const p=g.player,s=g.scene;if(!testFlightAuthorized(g)||!p||p.mount||p.climb||p.jumpActive||!safeFlightLanding(s,p,p.x,p.y,occupy))return false;
 p.testFlight={scene:s,safe:{x:p.x,y:p.y},height:s.id==="outside"?3:1.15};p.jumpHeight=p.testFlight.height;p.devFlying=false;p.swimY=null;p.recoveryRoute=null;p.needsRecovery=false;g.clearKeys?.();g.workQueue?.cancel("");return true;
}
export function syncTestFlight(g,occupy){
 const f=g.player?.testFlight;if(!f)return;
 if(f.scene!==g.scene||!testFlightAuthorized(g)||g.dying||g.sleeping)stopTestFlight(g,occupy,f.scene===g.scene);
}
export function moveTestFlight(g,keys,dt,occupy){
 syncTestFlight(g,occupy);const p=g.player,f=p?.testFlight;if(!f)return false;
 const s=g.scene,t=s.tileSize,r=p.radius??11,dx=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),dy=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup")),len=Math.hypot(dx,dy);
 p.moving=!!len;p.sprinting=false;p.sliding=false;p.jumpActive=false;p.jumpHeight=f.height;
 if(len){const speed=(p.speed??170)*1.65*Math.min(.05,dt),x=clamp(p.x+dx/len*speed,r+.01,s.width*t-r-.01),y=clamp(p.y+dy/len*speed,r+.01,s.height*t-r-.01);p.x=x;p.y=y;p.facing=Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";p.walkTime=(p.walkTime??0)+dt;}
 if(safeFlightLanding(s,p,p.x,p.y,occupy))f.safe={x:p.x,y:p.y};
 return true;
}
