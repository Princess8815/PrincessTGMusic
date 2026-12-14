export const AIR_JUMP_TILES=2.54;
export const ESSENCE_FALL_DEPTH=3.2;
export const essenceFallDepth=(scene,p)=>scene.parkourSupports?p.parkourFallDepth??0:0;
export const JUMP_COST=2,SPRINT_SECONDS_PER_STAMINA=3,SPRINT_MULTIPLIER=1.65,JUMP_SPEED=4.4,GRAVITY=12;
export const WATER_MESSAGE="You don't know how to swim yet. Which is a rather concerning discovery for an axolotl. (-1 HP)";
// Reserved quest reward; swimming itself is not implemented yet.
export const SWIMMING_QUEST_ID="learn_to_swim";
export function swimmingUnlocked(p){return p.completedQuests?.includes(SWIMMING_QUEST_ID)===true;}
export function resetJump(p){p.jumpHeight=0;p.jumpVelocity=0;p.jumpActive=false;p.jumpSafe=null;p.airJumpOrigin=null;p.parkourFallDepth=0;p.parkourFallDone=false;p.trialSprintLaunch=false;}
export function requestJump(p,scene,ground){const freeJump=scene.dungeon||scene.airSanctuary;if(!p||p.mount||p.jumpActive||p.climb||p.swimY!=null||p.sliding||(!freeJump&&p.stats.stamina<JUMP_COST))return false;if(!freeJump)p.stats.stamina-=JUMP_COST;p.jumpActive=true;p.jumpHeight=0;p.jumpVelocity=JUMP_SPEED;p.jumpGround=ground;p.motionScene=scene;p.jumpSafe={x:p.x,y:p.y};p.airJumpOrigin=scene.airSanctuary?{x:p.x,y:p.y}:null;p.trialSprintLaunch=scene.essenceTrialHub&&p.sprinting===true;p.motionX=p.x;p.motionY=p.y;return true;}
export function beginFall(p,scene,ground){p.terrainHazard=true;p.jumpActive=true;p.jumpHeight=0;p.jumpVelocity=0;p.jumpGround=ground;p.motionScene=scene;p.jumpSafe=p.recoveryAnchor?.scene===scene?p.recoveryAnchor.point:{x:p.x,y:p.y};p.motionX=p.x;p.motionY=p.y;}
export function syncMotionScene(p,scene){if(p.motionScene!==scene||(p.jumpActive&&Math.hypot(p.x-p.motionX,p.y-p.motionY)>scene.tileSize*.8)){resetJump(p);p.motionScene=scene;p.terrainHazard=false;p.recoveryAnchor=null;p.trappedTime=0;}}
export function advanceJump(p,dt,ground){if(!p.jumpActive)return false;p.jumpGround+=p.jumpVelocity*dt-.5*GRAVITY*dt*dt;p.jumpVelocity-=GRAVITY*dt;p.jumpHeight=Math.max(0,p.jumpGround-ground);return p.jumpGround<=ground&&p.jumpVelocity<=0;}
export function landJump(p,inWater){if(inWater){if(p.jumpSafe){p.x=p.jumpSafe.x;p.y=p.jumpSafe.y;}p.stats.health=Math.max(0,p.stats.health-1);p.waterLanding=true;}resetJump(p);}
// Jump altitude is absolute. Pick a landing only on a downward crossing
// of that particular rock's top; the void has one separate, lower kill plane.
export function advanceEssenceParkour(p,scene,dt,platformY,previousY=platformY){
 if(p.parkourFallDone)return;
 const t=scene.tileSize,x=p.x/t,z=p.y/t;
 const support=scene.parkourSurfaceAt?scene.parkourSurfaceAt(x,z):scene.parkourSupports(x,z)?platformY:null;
 if(!p.jumpActive){if(support!==null)return;beginFall(p,scene,previousY);}
 const before=p.jumpGround;
 advanceJump(p,dt,platformY);
 if(support!==null&&p.jumpVelocity<=0&&before>=support-1e-7&&p.jumpGround<=support){landJump(p,false);return;}
 p.jumpHeight=Math.max(0,p.jumpGround-platformY);
 p.parkourFallDepth=Math.max(0,platformY-p.jumpGround);
 if(p.jumpGround<=(scene.parkourFallY??platformY-ESSENCE_FALL_DEPTH))p.parkourFallDone=true;
}
export function spendSprint(p,dt){p.sprintTime=(p.sprintTime??0)+dt;while(p.sprintTime>=SPRINT_SECONDS_PER_STAMINA&&p.stats.stamina>0){p.sprintTime-=SPRINT_SECONDS_PER_STAMINA;p.stats.stamina=Math.max(0,p.stats.stamina-1);}if(!p.stats.stamina)p.sprintTime=0;}
