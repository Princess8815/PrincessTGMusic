
export const TICK_MS=50,LANES=5,CHECKPOINT_TICKS=300,MAX_BATCH=340;
export const REEF_REWARDS=[["appey","Appey","#f7a5a2","#a62f46","leaf"],["fruiter","Fruiter","#ffda78","#ee8b62","crown"]];
export const TROPHY=["apple-tree-basket","Orchard Master","Score at least 25,000 points in a single Apple Catcher game."];
export function difficulty(tick){return Math.floor(tick/600);}
export function fruiterDenominator(tick){return Math.max(500,Math.floor(10000/(1+difficulty(tick)*.20)));}
function random(seed){let x=seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0||1;}
function legacyNewGame(seed){return {tick:0,seed:seed>>>0||1,score:0,lives:3,lane:2,target:2,nextSpawn:10,apples:[],done:false};}
function legacyStep(s,target=s.target){
 if(s.done)return {state:s,catches:[]};
 const tick=s.tick+1,level=difficulty(tick),lane=tick%2===0?s.lane+Math.sign(target-s.lane):s.lane;
 let {seed,nextSpawn,score,lives}=s,apples=s.apples.slice(),catches=[];
 if(tick>=nextSpawn){
  seed=random(seed);const column=seed%LANES;seed=random(seed);
  const rotten=seed%100<Math.min(25,13+level);
  const flight=Math.max(16,60-level*3);
  // Do not schedule two arrivals on the same tick.
  const due=Math.max(tick+flight,(apples.at(-1)?.due||0)+Math.max(9,24-level));
  apples.push({lane:column,rotten,born:tick,due});
  nextSpawn=tick+Math.max(9,24-level);
 }
 const pending=[];
 for(const apple of apples){
  if(apple.due>tick){pending.push(apple);continue;}
  if(apple.rotten){if(apple.lane===lane)lives--;}
  else if(apple.lane===lane){score++;catches.push({score,tick});}
  else lives--;
 }
 return {state:{tick,seed,score,lives:Math.max(0,lives),lane,target,nextSpawn,apples:pending,done:lives<=0},catches};
}
export function replay(s,to,moves){
 if(!Number.isInteger(to)||to<s.tick||to-s.tick>MAX_BATCH||!Array.isArray(moves)||moves.length>MAX_BATCH)throw Error("Invalid checkpoint.");
 let last=s.tick;for(const m of moves){if(!Array.isArray(m)||m.length!==2||!Number.isInteger(m[0])||m[0]<=last||m[0]>to||!Number.isInteger(m[1])||m[1]<(s.version>=2?BASKET_MIN:0)||m[1]>(s.version>=2?BASKET_MAX:LANES-1))throw Error("Invalid basket movement.");last=m[0];}
 let i=0,catches=[];while(s.tick<to&&!s.done){const target=moves[i]?.[0]===s.tick+1?moves[i++][1]:s.target;const next=step(s,target);s=next.state;catches.push(...next.catches);}
 if(s.tick!==to)throw Error("Checkpoint exceeds the end of the run.");
 return {state:s,catches};
}
export function rollRewards(catches,randomInt){
 const found=new Set();for(const c of catches){
  if(!c.bonus&&c.score>=50&&randomInt(5)===0)found.add("appey");
  if(!c.bonus&&randomInt(fruiterDenominator(c.tick))===0)found.add("fruiter");
  if(c.score>=25000&&(c.previousScore??c.score-1)<25000)found.add("apple-tree-basket");
 }return [...found];
}

export const WIDTH=600, BASKET_MIN=49,BASKET_MAX=551;
export const FRENZY_TICKS=200, RECOVERY_TICKS=40;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function newGame(seed,version=6){
 if(version===1)return legacyNewGame(seed);
 return {version:[2,3,4,5,6].includes(version)?version:6,tick:0,seed:seed>>>0||1,score:0,lives:3,x:300,target:300,vx:0,nextSpawn:10,apples:[],multiplier:1,frenzyUntil:0,recoveryUntil:0,taxUntil:0,nextTax:0,...(version>=5?{hunger:200,nextHazard:180,lastDamage:null}:{}),done:false};
}
export function fallSpeed(tick){return Math.min(19,4.7+tick/950);}
export function spawnInterval(tick){return Math.max(8,Math.round(28-tick/190));}
// Probabilities per ordinary drop (out of 1000); frenzy still spawns only fresh apples.
export function dropKind(roll,tick){
 if(roll<40)return "double";
 if(roll<80)return "half";
 if(roll<82)return "life";
 if(roll<94)return "life-loss";
 if(roll<104)return "frenzy";
 if(roll<116)return "taxes";
 if(roll<136)return "axolotl";
 if(roll<139)return "golden";
 if(roll<139+Math.min(600,120+Math.floor(tick/150)*5))return "rotten";
 return "apple";
}
export function hungerLimit(tick){return Math.max(70,200-Math.floor(tick/600)*10);}
export function hardDropKind(roll,tick){
 if(roll<35)return "double";
 if(roll<85)return "half";
 if(roll<86)return "life";
 if(roll<116)return "life-loss";
 if(roll<124)return "frenzy";
 if(roll<144)return "taxes";
 if(roll<162)return "axolotl";
 if(roll<164)return "golden";
 if(roll<164+Math.min(610,230+Math.floor(tick/100)*6))return "rotten";
 return "apple";
}
export function step(s,target=s.target){
 if(![2,3,4,5,6].includes(s.version))return legacyStep(s,target);
 if(s.done)return {state:s,catches:[]};
 const tick=s.tick+1;
 target=clamp(Math.round(target),BASKET_MIN,BASKET_MAX);
 const x=clamp(s.x+clamp(target-s.x,-38,38),BASKET_MIN,BASKET_MAX),vx=x-s.x;
 let {seed,score,lives,nextSpawn,multiplier,frenzyUntil,recoveryUntil}=s;
 let apples=s.apples.slice(),catches=[];
 let taxUntil=s.taxUntil||0,nextTax=s.nextTax||0;const modern=s.version>=3,balanced=s.version>=4,hard=s.version>=5;
 let hunger=s.hunger??200,nextHazard=s.nextHazard??180,lastDamage=s.lastDamage??null;
 const damage=reason=>{lives--;lastDamage={reason,tick};};
 const protectedNow=()=>tick<frenzyUntil||tick<recoveryUntil;
 if(s.version<6&&s.frenzyUntil&&tick===s.frenzyUntil){
  apples=[];
  nextSpawn=Math.max(nextSpawn,tick+RECOVERY_TICKS);
 }
 if(tick>=nextSpawn&&(tick<frenzyUntil||tick>=recoveryUntil)){
  seed=random(seed);const ax=20+seed%561;
  seed=random(seed);const roll=seed%1000;
  const frenzy=tick<frenzyUntil;
  const kind=frenzy?"frenzy-apple":hard?hardDropKind(roll,tick):balanced?dropKind(roll,tick):roll<20?"double":roll<40?"life":roll<55?"frenzy":modern&&roll<75?"half":modern&&roll<90?"taxes":roll<(modern?90:55)+Math.min(220,120+difficulty(tick)*8)?"rotten":"apple";
  seed=random(seed);const drift=(seed%9-4)*.11;
  apples.push({x:ax,y:20,vx:drift,vy:hard?Math.min(28,5.5+tick/450):fallSpeed(tick),kind});
  // Independent drops may overlap in position and arrival time.
  if(modern){
   seed=random(seed);
   if(seed%100<(hard?Math.min(80,25+difficulty(tick)*6):Math.min(48,12+difficulty(tick)*3))+(frenzy?25:0)){
    seed=random(seed);const secondX=20+seed%561;
    seed=random(seed);const secondRoll=seed%1000;
    const secondKind=frenzy?"frenzy-apple":hard?hardDropKind(secondRoll,tick):balanced?dropKind(secondRoll,tick):secondRoll<20?"double":secondRoll<40?"life":secondRoll<55?"frenzy":secondRoll<75?"half":secondRoll<90?"taxes":secondRoll<90+Math.min(220,120+difficulty(tick)*8)?"rotten":"apple";
    seed=random(seed);
    apples.push({x:secondX,y:20,vx:(seed%9-4)*.11,vy:hard?Math.min(28,5.5+tick/450):fallSpeed(tick),kind:secondKind});
   }
  }
  nextSpawn=tick+(frenzy?3:hard?Math.max(3,Math.round(22-tick/145)):spawnInterval(tick));
 }
 if(modern&&tick<taxUntil&&tick>=nextTax&&!protectedNow()){
  seed=random(seed);const ax=20+seed%561;seed=random(seed);
  apples.push({x:ax,y:20,vx:(seed%9-4)*.11,vy:hard?Math.min(28,5.5+tick/450):fallSpeed(tick),kind:"tax"});
  nextTax=tick+Math.max(5,Math.round(spawnInterval(tick)/2));
 }
 // Periodic paired hazards flank a fresh apple, forcing precise positioning.
 if(hard&&tick>=nextHazard&&!protectedNow()){
  seed=random(seed);const ax=95+seed%411;
  for(const offset of [-62,0,62])apples.push({x:ax+offset,y:20,vx:0,vy:Math.min(28,5.5+tick/450),kind:offset===0?"apple":"rotten"});
  nextHazard=tick+Math.max(35,180-Math.floor(tick/100)*3);
 }
 if(hard&&!protectedNow())hunger--;
 const pending=[];
 // Substep the collision so fast apples cannot tunnel through the rim.
 for(const original of apples){
  let a={...original},caught=false;
  for(let k=1;k<=4&&!caught;k++){
   const bx=s.x+(x-s.x)*k/4,oldY=a.y,oldX=a.x;
   a.vy=Math.min(hard?32:24,a.vy+.045);
   a.x+=a.vx/4;a.y+=a.vy/4;
   if(a.x<17||a.x>583){a.x=clamp(a.x,17,583);a.vx*=-.7;}
   const dx=a.x-bx,abs=Math.abs(dx);
   // Mouth at y=322; rounded outer rim deflects glancing contacts.
   if(oldY<322&&a.y>=322&&abs<=31){caught=true;break;}
   if(!a.bounced&&a.y>=302&&a.y<=342&&abs>31&&abs<65){
    const prevDx=oldX-(s.x+(x-s.x)*(k-1)/4);
    if(oldY<302||Math.abs(prevDx)>=65||a.y>=315){
     a.x=bx+Math.sign(dx||1)*66;
     a.vx=clamp(Math.sign(dx||1)*Math.max(4,Math.abs(a.vx))+vx*.45,-25,25);
     if(Math.sign(a.vx)!==Math.sign(dx))a.vx=Math.sign(dx)*4;
     a.vy=Math.max(2,a.vy*.55);a.bounced=true;
    }
   }
  }
  if(caught){
   if(a.kind==="rotten"||a.kind==="life-loss"){if(!protectedNow())damage(a.kind==="rotten"?"Rotten apple":"Life-loss token");}
   else if(a.kind==="life")lives++;
   else if(a.kind==="double")multiplier=Math.min(hard?64:1024,multiplier*2);
   else if(a.kind==="half")multiplier=Math.max(1,multiplier/2);
   else if(a.kind==="taxes"){taxUntil=tick+200;nextTax=tick+1;}
   else if(a.kind==="tax")score=Math.max(0,score-multiplier);
   else if(a.kind==="frenzy"){
    frenzyUntil=tick+FRENZY_TICKS;recoveryUntil=frenzyUntil+(s.version>=6?0:RECOVERY_TICKS);
    // Clear pre-frenzy hazards below after processing this tick.
    nextSpawn=tick+1;
   }else{
    if(hard&&(a.kind==="apple"||a.kind==="frenzy-apple"))hunger=hungerLimit(tick);
    const previousScore=score;const base=a.kind==="axolotl"?10:a.kind==="golden"?100:1;score+=base*multiplier;
    catches.push({score,previousScore,tick,...(base!==1?{bonus:true}:{})});
   }
  }else if(a.y>410){
   if(!modern&&a.kind==="apple"&&!protectedNow())lives--;
  }else pending.push(a);
 }
 if(hard){if(protectedNow())hunger=hungerLimit(tick);else if(hunger<=0){damage("Empty harvest");hunger=hungerLimit(tick);}}
 // Recovery protects any apples already airborne while spawns pause.
 const remaining=s.version<6&&tick===frenzyUntil-FRENZY_TICKS?pending.filter(a=>a.kind!=="rotten"):pending;
 return {state:{version:s.version,tick,seed,score,lives:Math.max(0,lives),x,target,vx,nextSpawn,apples:remaining,multiplier,frenzyUntil,recoveryUntil,...(modern?{taxUntil,nextTax}:{}),...(hard?{hunger,nextHazard,lastDamage}:{}),done:lives<=0},catches};
}
