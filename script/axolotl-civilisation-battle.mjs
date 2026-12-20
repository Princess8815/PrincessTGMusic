import {TROOPS, TROOP_MAX, troopStats} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";

const fort = (label,space,wallLevel,costs,seconds,target,range,attack,hp,consumable) =>
  Object.freeze({label,space,wallLevel,costs:Object.freeze(costs),seconds,target,range,attack,hp,consumable});

// Classic Evony uses one through five slots respectively. Prices and damage
// here are tuned to the Civilisation economy and its fictional battlefield.
export const FORTS = Object.freeze({
  trap:fort("Trap",1,1,{wood:30,stone:10},5,"foot",240,75,0,true),
  abatis:fort("Abatis",2,2,{wood:65,iron:20},9,"mounted",320,150,0,true),
  archerTower:fort("Archer Tower",3,3,{wood:105,stone:70,iron:20},20,"any",980,85,350,false),
  rollingLog:fort("Rolling Log",4,5,{wood:145,stone:70},35,"foot",420,240,0,true),
  trebuchet:fort("Defensive Trebuchet",5,6,{wood:185,stone:225,iron:70},45,"siege",1450,500,0,true),
});
export const emptyForts = () => Object.fromEntries(Object.keys(FORTS).map(id=>[id,0]));

export const MAX_BATTLE_ROUNDS = 100;
// Classic Evony's published August 22, 2009 combat-report rule.
export function attackReportHasIntel(before={},after={}){
  let troops=0,removed=0;
  for(const {id} of TROOPS){
    const n=Number.isSafeInteger(before[id])?Math.max(0,before[id]):0;
    troops+=n;
    removed+=Math.max(0,n-(Number.isSafeInteger(after[id])?Math.max(0,after[id]):0));
  }
  return troops===0||removed*10>=troops;
}
export function classicOpeningDistance(attackerRange,defenderRange,forts={},wallLevel=0){
  if(forts.trap||forts.abatis||forts.trebuchet)return Math.max(5000,attackerRange,defenderRange);
  return Math.max(200,attackerRange,defenderRange,forts.archerTower?Math.round(1300*(1+.045*wallLevel)):0,forts.rollingLog?1300:0);
}
const count = (value,limit=TROOP_MAX) => Number.isSafeInteger(value) ? Math.max(0,Math.min(limit,value)) : 0;
const active = army => army.some(unit=>unit.n);
const ranged = unit => unit.stats.range > 150;
const maxRange = army => Math.max(0,...army.map(unit=>unit.n ? unit.stats.range : 0));
const move = army => Math.max(0,...army.map(unit=>unit.n ? unit.stats.speed : 0));
const roster = army => Object.fromEntries(army.map(unit=>[unit.stats.id,unit.n]));
const rank = unit => unit.stats.role === "Infantry" ? 5 : unit.stats.role === "Mounted" ? 4
  : unit.stats.role === "Ranged" ? 3 : unit.stats.role === "Siege" ? 2 : 1;

function stack(troop,number,tech,limit) {
  return {stats:troopStats({techLevels:tech},troop),n:count(number,limit),wound:0};
}

function hurt(target,raw) {
  const damage = Math.floor(raw / (1 + target.stats.defense / 100));
  const wounds = target.wound + damage;
  const killed = Math.min(target.n,Math.floor(wounds / target.stats.hp));
  target.n -= killed;
  target.wound = target.n ? wounds % target.stats.hp : 0;
}

function front(army,range,type = "any") {
  return army.filter(unit=>unit.n && (type === "any"
    || type === "mounted" && unit.stats.role === "Mounted"
    || type === "siege" && unit.stats.role === "Siege"
    || type === "foot" && !["Mounted","Siege"].includes(unit.stats.role)))
    .sort((a,b)=>range ? rank(b)-rank(a) : b.stats.speed-a.stats.speed)[0];
}

function attackDamage(attacker,target) {
  // Bodies outside the melee frontage have diminished returns. Ranged fire
  // is unaffected. Equal speed units act simultaneously rather than trading
  // the first turn based on input order.
  const extra = !ranged(attacker) ? Math.max(0,attacker.n-target.n) : 0;
  const populated = attacker.n - extra/2;
  let damage = 3.4 * attacker.stats.attack * populated;
  if (attacker.stats.id === "pikeman" && target.stats.role === "Mounted") damage *= 1.5;
  return damage;
}

/**
 * Fights grouped stacks, not individual units. Returned rosters are complete.
 * Defenders save surviving counts, wall HP and forts; injured troops recover
 * between separate expeditions. Untriggered one-use forts are preserved.
 */
export function resolveDungeonBattle({attackers={},defenders={},attackerTech={},defenderTech={},heroAttack=0,wallHp=0,forts={},defenderStackLimit=TROOP_MAX,classic=false,defenseWallLevel,defenderHeroAttack=0,roundLimit=MAX_BATTLE_ROUNDS,contact=false,defenderWounds}={}) {
  const a = TROOPS.map(t=>stack(t,attackers[t.id],attackerTech));
  if (heroAttack) for (const stack of a) stack.stats.attack = Math.round(stack.stats.attack * (1 + heroAttack / 100));
  const b = TROOPS.map(t=>stack(t,defenders[t.id],defenderTech,Math.min(20_000_000,defenderStackLimit)));
  if(defenderWounds)for(const unit of b)if(unit.n)unit.wound=count(defenderWounds[unit.stats.id],unit.stats.hp-1);
  if(defenderHeroAttack)for(const unit of b)unit.stats.attack=Math.round(unit.stats.attack*(1+defenderHeroAttack/100));
  const fortState = Object.fromEntries(Object.keys(FORTS).map(id=>[id,count(forts[id])]));
  let towerWounds = 0;
  let wall = Number.isSafeInteger(wallHp) ? Math.max(0,wallHp) : 0;
  // Walls and towers keep shooting until their respective defenses are gone.
  const wallLevel = wall ? ((classic?defenseWallLevel:undefined)??Math.max(1,Math.min(10,Math.ceil(wall/650)))) : 0;
  if(classic&&wallLevel)for(const unit of b)if(ranged(unit))unit.stats.range=Math.round(unit.stats.range*(1+.045*wallLevel));
  let distance = contact?10:classic?classicOpeningDistance(maxRange(a),maxRange(b),fortState,wallLevel):
    Math.max(200,maxRange(a),maxRange(b),...Object.keys(FORTS).map(id=>fortState[id] ? FORTS[id].range : 0));
  const openingDistance=distance;
  let rounds = 0;

  while (rounds < Math.min(MAX_BATTLE_ROUNDS,roundLimit) && active(a) && (active(b) || wall || fortState.archerTower)) {
    rounds++;
    const anyReach = a.some(x=>x.n && x.stats.range>=distance) ||
      (!wall && b.some(x=>x.n && x.stats.range>=distance));
    if (distance > 10) {
      // Close under fire as well. Slow siege keeps approaching even when
      // nobody currently has a valid target.
      const motion=move(a)+(!wall?move(b):0);
      const step=classic?Math.max(15,Math.floor(motion/(anyReach?4:1))):Math.max(15,Math.floor(motion/(anyReach?12:5)));
      distance = Math.max(10,distance-step);
    }
    for (const [id,def] of Object.entries(FORTS)) {
      const n = fortState[id];
      const reach=classic&&id==="archerTower"?Math.round(1300*(1+.045*wallLevel)):
        classic&&id==="rollingLog"?1300:def.range;
      if (!n || distance>reach) continue;
      const target = front(a,distance>20,def.target);
      if (!target) continue;
      const triggered = def.consumable ? Math.min(n,target.n) : n;
      hurt(target,triggered*(classic&&id==="archerTower"?300:def.attack));
      if (def.consumable) fortState[id] -= triggered;
    }

    const speeds = [...new Set([...a,...b].filter(u=>u.n).map(u=>u.stats.speed))].sort((x,y)=>y-x);
    for (const speed of speeds) {
      if (!active(a)) break;
      const hits = new Map();
      let breach = 0, towerHit = 0;
      const add = (unit,raw) => { if (unit) hits.set(unit,(hits.get(unit) ?? 0)+raw); };
      for (const unit of a) {
        if (!unit.n || unit.stats.speed !== speed || distance > unit.stats.range) continue;
        if (wall) {
          const multiplier = unit.stats.id === "batteringRam" ? 8 : unit.stats.role === "Siege" ? 5 : 1;
          breach += Math.floor(unit.n * unit.stats.attack * multiplier / (1 + wallLevel*.06));
        } else if (fortState.archerTower) {
          towerHit += Math.floor(unit.n * unit.stats.attack * (unit.stats.role === "Siege" ? 4 : 1.5));
        } else {
          const target = front(b,ranged(unit));
          if (target) add(target,attackDamage(unit,target));
        }
      }
      for (const unit of b) {
        if (!unit.n || unit.stats.speed !== speed || distance > unit.stats.range || (wall && !ranged(unit))) continue;
        const target = front(a,ranged(unit));
        if (target) add(target,attackDamage(unit,target));
      }
      wall = Math.max(0,wall-breach);
      if (towerHit) {
        towerWounds += towerHit;
        const hp=classic?2000:FORTS.archerTower.hp;
        fortState.archerTower = Math.max(0,fortState.archerTower-Math.floor(towerWounds / hp));
        towerWounds %=hp;
      }
      for (const [target,damage] of hits) hurt(target,damage);
    }
  }
  const won = active(a) && !active(b) && !wall && !fortState.archerTower;
  return {won,attackers:roster(a),defenders:roster(b),wallHp:wall,forts:won ? emptyForts() : fortState,rounds,...(classic?{openingDistance}:{}),
    ...(defenderWounds?{defenderWounds:Object.fromEntries(b.filter(unit=>unit.n&&unit.wound).map(unit=>[unit.stats.id,unit.wound]))}:{})};
}
