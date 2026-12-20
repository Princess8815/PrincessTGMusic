// Fixed, original candidates; only player progress is stored.
export const HEROES = Object.freeze({
  reed: Object.freeze({name:"Reed Hartgill", icon:"🛡️", politics:14, attack:34, intelligence:18, gold:20}),
  lotus: Object.freeze({name:"Lotus Amberfin", icon:"👑", politics:34, attack:12, intelligence:21, gold:25}),
  ink: Object.freeze({name:"Ink Moonwhisker", icon:"📚", politics:21, attack:15, intelligence:34, gold:25}),
});
export const HERO_IDS = Object.freeze(Object.keys(HEROES));
export const HERO_MAX_XP = 25 * 49 ** 2;
export const heroLevel = xp => 1 + Math.floor(Math.sqrt(xp / 25));
export function restoreHeroes(saved, tavern) {
  const heroes = {};
  if (!tavern) return heroes;
  const roles = ["idle","mayor","military"];
  for (const id of HERO_IDS) {
    const item = saved?.[id];
    if (!item || !Number.isSafeInteger(item.xp) || !roles.includes(item.role)) continue;
    heroes[id] = {xp: Math.max(0, Math.min(HERO_MAX_XP,item.xp)), role:
      item.role === "mayor" && Object.values(heroes).some(h=>h.role==="mayor") ? "idle" : item.role};
  }
  return heroes;
}
export function hireHero(state,id) {
  if (!HERO_IDS.includes(id) || !state.buildings.tavern || state.heroes[id] || state.resources.gold < HEROES[id].gold) return false;
  state.resources.gold = (Math.round(state.resources.gold * 100) - HEROES[id].gold * 100) / 100;
  state.heroes[id] = {xp:0,role:"idle"};
  return true;
}
export function assignHero(state,id,role) {
  if (!HERO_IDS.includes(id) || !["idle","mayor","military"].includes(role) || !state.heroes[id] ||
      state.heroes[id].role === role || state.expeditions?.march?.hero === id) return false;
  if (role==="mayor") for (const row of Object.values(state.heroes)) if(row.role==="mayor") row.role="idle";
  state.heroes[id].role=role;
  return true;
}
export function heroStats(state,id) {
  const row = state.heroes?.[id];
  if (!HERO_IDS.includes(id) || !row) return null;
  const {politics,attack,intelligence} = HEROES[id], level = heroLevel(row.xp);
  return {level, politics:politics+level-1, attack:attack+level-1, intelligence:intelligence+level-1,
    nextXp:level<50?25*level**2:null, ...row};
}
export function mayorStat(state,stat) {
  const id = HERO_IDS.find(id=>state.heroes?.[id]?.role==="mayor");
  return id ? heroStats(state,id)[stat] : 0;
}
export const mayorTimeFactor = (state,stat) => 0.995 ** mayorStat(state,stat);
export function awardHeroBattleXp(state,id,defeated,won) {
  if (!id || !state.heroes?.[id]) return 0;
  const hero = state.heroes[id], before=hero.xp;
  hero.xp = Math.min(HERO_MAX_XP,hero.xp+12*defeated+(won?25:0));
  return hero.xp-before;
}
