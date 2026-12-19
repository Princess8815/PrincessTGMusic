// L3 tap toggles the weapon; hold starts sprinting without changing sheath preference.
export const L3_SPRINT_MS=180;
export function l3Press(since=null,now,held,started,combo=false){
 if(combo)return {since:null,sheath:false,sprint:false};
 if(!held)return {since:null,sheath:since!==null&&now-since<L3_SPRINT_MS,sprint:false};
 if(since===null&&!started)return {since:null,sheath:false,sprint:false};
 const start=since??now;
 return {since:start,sheath:false,sprint:now-start>=L3_SPRINT_MS};
}

// Clockwise stick sectors and physical grid positions share the same layout.
export const WHEEL_POSITIONS=Object.freeze({
 spellbook:[0,0],wiki:[1,0],chat:[2,0],
 loadouts:[0,1],close:[1,1],calculator:[2,1],
 settings:[0,2],admin:[1,2]
});
const pos=(id,staff)=>id==="close"&&!staff?[1,2]:WHEEL_POSITIONS[id];
const sectors=["calculator","close","admin","settings","loadouts","spellbook","wiki","chat"];
export function wheelChoice(x,y,staff){
 if(Math.hypot(x,y)<.38)return null;
 const id=sectors[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8];
 return id==="admin"&&!staff?"close":id;
}

// Relative navigation lets arrows and the four-way D-pad reach diagonal tiles.
export function nextWheelChoice(current,dx,dy,staff){
 const [x,y]=pos(current,staff)??WHEEL_POSITIONS.wiki;
 if(!dx&&!dy)return current;
 // A cardinal press follows its on-screen column or row, skipping holes.
 let best=current,score=Infinity;
 for(const id of Object.keys(WHEEL_POSITIONS)){
  if(id===current||id==="admin"&&!staff)continue;
  const [cx,cy]=pos(id,staff);
  if(dx&&cy!==y||dy&&cx!==x)continue;
  const ahead=dx?(cx-x)*dx:(cy-y)*dy;
  if(ahead>0&&ahead<score){score=ahead;best=id;}
 }
 return best;
}
