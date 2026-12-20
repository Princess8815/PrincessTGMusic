export const PLAN_SIZE=7;
export const PLAN_CELLS=PLAN_SIZE**2;
export const HALL_WIDTH=3;
export const HALL_HEIGHT=2;
// Exact layout saved in the original playable city: 3-by-2 hall and cross streets.
export const DEFAULT_SOLO_PLAN=Object.freeze({hall:2,roads:Object.freeze([17,21,22,23,24,25,26,27,31,38,45])});
export const OLD_SOLO_PLAN=Object.freeze({hall:2,roads:Object.freeze([0,1,7,8,14,15,16,17,18,19,20])});
const validCell=i=>Number.isSafeInteger(i)&&i>=0&&i<PLAN_CELLS;
export function hallCells(anchor){
  if(!validCell(anchor)||anchor%PLAN_SIZE+HALL_WIDTH>PLAN_SIZE||Math.floor(anchor/PLAN_SIZE)+HALL_HEIGHT>PLAN_SIZE)return [];
  return [anchor,anchor+1,anchor+2,anchor+PLAN_SIZE,anchor+PLAN_SIZE+1,anchor+PLAN_SIZE+2];
}
export function normalizeTownPlan(raw){
  const hall=hallCells(raw?.hall).length?raw.hall:null, covered=new Set(hallCells(hall));
  const roads=Array.isArray(raw?.roads)?[...new Set(raw.roads.filter(i=>validCell(i)&&!covered.has(i)))].sort((a,b)=>a-b):[];
  return {hall,roads};
}
export function editTownPlan(raw, mode, cell, occupied=[]){
  const plan=normalizeTownPlan(raw);
  const reject=reason=>({plan,reason});
  if(!validCell(cell))return reject("Choose a tile inside the grid.");
  const blocked=new Set(occupied), roads=new Set(plan.roads), hall=new Set(hallCells(plan.hall));
  if(mode==="hall"){
    const cells=hallCells(cell);
    if(!cells.length)return reject("Town Hall needs three tiles across and two down.");
    if(cells.some(i=>blocked.has(i)))return reject("Town Hall can’t cover a building.");
    if(cells.some(i=>roads.has(i)))return reject("Clear the road first.");
    if(plan.hall===cell)return {plan};
    return {plan:{...plan,hall:cell}};
  }
  if(mode==="road"){
    if(blocked.has(cell))return reject("A road can’t cover a building.");
    if(hall.has(cell))return reject("Move Town Hall before paving here.");
    if(roads.has(cell))roads.delete(cell);else roads.add(cell);
    return {plan:{...plan,roads:[...roads].sort((a,b)=>a-b)}};
  }
  if(mode==="clear"){
    if(hall.has(cell))return {plan:{...plan,hall:null}};
    if(roads.delete(cell))return {plan:{...plan,roads:[...roads]}};
    if(blocked.has(cell))return reject("Buildings cannot be erased in layout mode.");
  }
  return {plan};
}
