import {CARDS,BY_ID} from "./realm-cards.js";
export const RES=["wood","stone","iron","food","gold"];
export const RULES={castleHP:20,buildingDamageMultiplier:0.25,siegeDamageMultiplier:2,storage:10,hand:5,turnSeconds:30,deckSize:60,timeoutLimit:3,copies:{Common:10,Uncommon:7,Rare:5,Epic:3,Legendary:1,Mythic:1}};
const obj=n=>Object.fromEntries(RES.map(r=>[r,n]));
const shuffle=(a,rng)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function makeDeck(level=1,style=0){
 const pool=CARDS.filter(c=>!c.exclusive&&c.effect!=="redistribute"&&(c.type!=="unit"||(!c.requires&&c.food<=Math.min(10,2+Math.ceil(level/2))))&&(c.type!=="building"||["production","storage","knowledge","wall","defense"].includes(c.effect)));
 const deck=[],counts={};const add=c=>{if(c&&(counts[c.id]||0)<RULES.copies[c.rarity]){deck.push(c.id);counts[c.id]=(counts[c.id]||0)+1;return true;}return false;};
 const groups=[pool.filter(c=>c.type==="resource"&&c.effect==="supply"&&c.amounts.food>0||c.type==="resource"&&c.effect==="production"),pool.filter(c=>c.type==="building"),pool.filter(c=>c.type==="unit")];
 const targets=style===0?[20,23,17]:style===1?[15,15,30]:[20,15,25];
 for(let k=0;k<3;k++){
 let g=groups[k]; if(k===2)g=[...g].sort((a,b)=>level<=5?a.food-b.food:(b.attack+b.hp+b.defense)/(b.food||1)-(a.attack+a.hp+a.defense)/(a.food||1));
 if(k===1)g=[...g].sort((a,b)=>(a.id==="034"?-1:b.id==="034"?1:0));
 if(k===2&&level<=5)g=g.slice(0,Math.max(5,level+4));
 let n=0;for(let i=0;i<targets[k]&&n<2000;n++){if(add(g[n%g.length]))i++;}
 }
 for(let i=0;deck.length<60&&i<4000;i++)add(pool[i%pool.length]);return deck;
}
export function createGame({width=5,difficulty=1,style=1,mode="conquest",rng=Math.random,decks,castleLevels=[{},{}]}={}){
 if(!Number.isInteger(width)||width<3||width>15)throw Error("Invalid width");
 const players=[0,1].map((_,i)=>({resources:obj(5),production:Object.fromEntries(RES.map(r=>[r,1+(castleLevels[i]?.[r]||0)])),castle:RULES.castleHP+5*(castleLevels[i]?.hp||0),castleMax:RULES.castleHP+5*(castleLevels[i]?.hp||0),castleAttack:1+(castleLevels[i]?.attack||0),castleDefense:castleLevels[i]?.defense||0,deck:shuffle(decks?.[i]||makeDeck(i?difficulty:8,i?difficulty%3:style),rng),hand:[],discard:[],timeouts:0,turns:0}));
 const board=Array.from({length:5*width},(_,i)=>({owner:i<width?1:i>=4*width?0:null,unit:null,building:null}));
 const g={width,players,board,active:0,turn:1,mode,winner:null,log:[],rng,uid:0,held:[0,0]};
 for(const p of players)p.hand=p.deck.splice(0,5);return g;
}
export const note=(g,s)=>{g.log.unshift(s);g.log=g.log.slice(0,40);};
export function capacity(g,p){const cap=obj(RULES.storage);for(const t of g.board){const b=t.building;if(!b||b.owner!==p||b.remaining)continue;const c=BY_ID[b.id],l=c.levels[b.level-1];if(c.effect==="storage")for(const r of RES)if(c.resource==="all"||c.resource===r)cap[r]+=l.amount;}return cap;}
function handCap(g,p){return RULES.hand+g.board.reduce((n,t)=>{let b=t.building,c=b&&BY_ID[b.id];return n+(b&&b.owner===p&&!b.remaining&&["050","051"].includes(c.id)?c.levels[b.level-1].amount:0);},0);}
function clamp(g,p){const c=capacity(g,p);for(const r of RES)g.players[p].resources[r]=Math.min(c[r],g.players[p].resources[r]);}
function gain(g,p,amounts){for(const r of RES)g.players[p].resources[r]+=amounts[r]||0;clamp(g,p);}
function canPay(p,cost){return RES.every(r=>p.resources[r]>=(cost[r]||0));}
function pay(p,cost){for(const r of RES)p.resources[r]-=cost[r]||0;}
function adjacent(g,i,j){return Math.abs(Math.floor(i/g.width)-Math.floor(j/g.width))+Math.abs(i%g.width-j%g.width)===1;}
function workerBonus(g,i,p){let u=g.board.find((t,j)=>t.unit?.owner===p&&BY_ID[t.unit.id].traits.includes("worker")&&t.unit.assigned===i&&adjacent(g,i,j));return u?BY_ID[u.unit.id].workerBonus:0;}
function draw(g,p){let a=g.players[p];if(a.deck.length)a.hand.push(a.deck.shift());}
export function beginTurn(g){if(g.winner!==null)return;const p=g.active,a=g.players[p];a.turns++;
 for(const t of g.board){if(t.unit?.owner===p)t.unit.acted=false;if(t.building?.owner===p&&t.building.remaining>0)t.building.remaining--;}
 let output={...a.production},draws=1;
 g.board.forEach((t,i)=>{let b=t.building;if(!b||b.owner!==p||b.remaining)return;let c=BY_ID[b.id],l=c.levels[b.level-1];if(c.effect==="production")output[c.resource]+=l.amount+workerBonus(g,i,p);if(c.effect==="knowledge"&&c.id!=="050")draws+=l.amount;});
 gain(g,p,output);
 for(const t of g.board){let u=t.unit;if(!u||u.owner!==p)continue;let cost=BY_ID[u.id].upkeep;if(a.resources.food>=cost)a.resources.food-=cost;else{a.resources.food=0;u.hp--;if(u.hp<=0)kill(g,t,"unit");}}
 for(let i=0;i<draws;i++)draw(g,p);
 note(g,"Player "+(p+1)+" begins turn "+g.turn);
}
export function discard(g,index){const p=g.players[g.active];if(index<0||index>=p.hand.length)return false;p.discard.push(p.hand.splice(index,1)[0]);return true;}
export const overHand=g=>g.players[g.active].hand.length>handCap(g,g.active);
// A shared, non-mutating placement validator for UI and engine.
export function placementError(g,h,i){
 if(g.winner!==null)return "The battle is over.";
 const p=g.active,a=g.players[p],c=BY_ID[a.hand[h]],t=g.board[i];
 if(!c)return "Select a card first.";
 // Playing a card reduces the hand by one. Allow it to resolve an overflow
 // instead of forcing players to discard before every ordinary turn.
 if(c.type==="resource")return null;
 if(!t)return "Select a battlefield tile.";
 if(t.owner!==p)return "You can only deploy on territory you own.";
 if(t.unit)return "This tile already contains a unit.";
 if(c.type==="unit"){
  if(t.building)return "This tile contains a building.";
  if(c.requires&&!g.board.some(x=>x.building?.owner===p&&x.building.id===c.requires&&!x.building.remaining))return "Requires a completed "+BY_ID[c.requires].name+".";
  if(!canPay(a,{food:c.food}))return "Need "+c.food+" food (you have "+a.resources.food+").";
 }else{
  const b=t.building;
  if(b&&(b.id!==c.id||b.owner!==p))return "Only a matching building card can upgrade this building.";
  if(b?.remaining)return "Wait for construction to finish.";
  if(b?.level>=3)return "This building is already level 3.";
  const cost=c.levels[b?b.level:0].cost;
  const missing=RES.filter(k=>a.resources[k]<(cost[k]||0));
  if(missing.length)return "Not enough resources: "+missing.map(k=>k+" "+a.resources[k]+"/"+cost[k]).join(", ")+".";
 }
 return null;
}
export function play(g,h,i){if(placementError(g,h,i))return false;const p=g.active,a=g.players[p],c=BY_ID[a.hand[h]],t=g.board[i];
 if(c.type==="resource"){if(c.effect==="redistribute"){const cap=capacity(g,p);let total=RES.reduce((n,r)=>n+a.resources[r],0);for(const r of RES)a.resources[r]=0;while(total>0){let changed=false;for(const r of RES)if(total>0&&a.resources[r]<cap[r]){a.resources[r]++;total--;changed=true;}if(!changed)break;}}else if(c.effect==="production"){for(const r of RES)a.production[r]+=c.amounts[r]||0;}else gain(g,p,c.amounts);a.discard.push(c.id);}
 else if(!t||t.owner!==p||t.unit)return false;
 else if(c.type==="unit"){if(t.building||!canPay(a,{food:c.food})||c.requires&&!g.board.some(x=>x.building?.owner===p&&x.building.id===c.requires&&!x.building.remaining))return false;pay(a,{food:c.food});t.unit={id:c.id,owner:p,hp:c.hp,acted:!c.traits.includes("haste"),kills:0,assigned:null,uid:++g.uid};}
 else {let b=t.building,level=b?b.level+1:1;if(b&&(b.id!==c.id||b.owner!==p||b.remaining||level>3))return false;const l=c.levels[level-1];if(!canPay(a,l.cost))return false;pay(a,l.cost);t.building={id:c.id,owner:p,level,remaining:l.time,hp:l.hp};clamp(g,p);}
 a.hand.splice(h,1);note(g,"Player "+(p+1)+" played "+c.name);return true;}
export function destination(g,i){let t=g.board[i],u=t?.unit;if(!u||u.owner!==g.active||u.acted)return -1;let step=u.owner===0?-g.width:g.width,j=i+step;while(g.board[j]?.building&&BY_ID[u.id].traits.includes("flying"))j+=step;if(!g.board[j]||g.board[j].building||g.board[j].unit)return -1;return j;}
export function move(g,i){if(overHand(g))return false;let j=destination(g,i);if(j<0)return false;let u=g.board[i].unit;g.board[i].unit=null;g.board[j].unit=u;u.acted=true;u.assigned=null;g.board[j].owner=u.owner;return true;}
export function assign(g,i,j){let u=g.board[i]?.unit,b=g.board[j]?.building;if(overHand(g)||!u||u.owner!==g.active||!BY_ID[u.id].traits.includes("worker")||b?.owner!==u.owner||!adjacent(g,i,j)||g.board.some(t=>t.unit?.assigned===j&&t.unit!==u))return false;u.assigned=j;return true;}
export function demolish(g,i){let t=g.board[i],b=t?.building;if(overHand(g)||!b||b.owner!==g.active)return false;kill(g,t,"building");return true;}
export function repair(g,i){let b=g.board[i]?.building;if(overHand(g)||!b||b.owner!==g.active||b.remaining)return false;let max=BY_ID[b.id].levels[b.level-1].hp,a=g.players[g.active];if(b.hp>=max||!canPay(a,{wood:1,stone:1}))return false;pay(a,{wood:1,stone:1});b.hp=Math.min(max,b.hp+3);return true;}
function kill(g,t,key){let e=t[key];if(!e)return;g.players[e.owner].discard.push(e.id);t[key]=null;if(key==="building")clamp(g,e.owner);}
function hurt(g,t,key,attack,multiplier=1){let e=t[key];if(!e)return false;let c=BY_ID[e.id],def=key==="building"?c.levels[e.level-1].defense:c.defense+Math.floor(e.kills/5);const damage=Math.max(0,attack-def)*multiplier;e.hp=Math.max(0,Math.round((e.hp-damage)*100)/100);if(e.hp<=0){kill(g,t,key);return true;}return false;}
function castleTurn(g,p){const a=g.players[p],start=p===0?4*g.width:0;let target=null;for(let i=start;i<start+g.width;i++){const t=g.board[i];if(!t.unit&&!t.building)t.owner=p;if(t.unit&&t.unit.owner!==p&&!target)target=t;}if(target)hurt(g,target,"unit",a.castleAttack);for(let i=start;i<start+g.width;i++){const t=g.board[i];if(!t.unit&&!t.building)t.owner=p;}}
function combat(g){let p=g.active,w=g.width,step=p===0?-1:1;
 for(let i=0;i<g.board.length;i++){let t=g.board[i],u=t.unit,b=t.building,source=u?.owner===p&&!u.acted?u:b?.owner===p&&!b.remaining&&BY_ID[b.id].effect==="defense"?b:null;if(!source)continue;let c=BY_ID[source.id],stats=source===b?c.levels[b.level-1]:c,traits=source===b?["ranged"]:c.traits,attack=stats.attack+(source===u?Math.floor(u.kills/3):0);if(!attack)continue;
 let hit=false;for(const dx of traits.includes("triple")?[0,-1,1]:[0]){let x=i%w+dx;if(x<0||x>=w)continue;for(let d=1;d<=stats.range;d++){let y=Math.floor(i/w)+step*d;if(y<0||y>=5){if(dx===0&&!hit){const siege=traits.includes("siege");const damage=Math.max(0,attack-g.players[1-p].castleDefense)*(siege?1:RULES.buildingDamageMultiplier);g.players[1-p].castle=Math.max(0,Math.round((g.players[1-p].castle-damage)*100)/100);if(damage>0)note(g,c.name+" dealt "+damage+" damage to the enemy castle.");hit=true;}break;}let q=g.board[y*w+x];if(q.unit){if(q.unit.owner===p)break;let target=q.unit,tc=BY_ID[target.id];if(tc.traits.includes("flying")&&!traits.some(z=>["ranged","magical","flying"].includes(z)))break;let dead=hurt(g,q,"unit",attack);if(dead&&source===u)u.kills++;if(!dead&&tc.traits.includes("flying")&&tc.range===1&&source===u)hurt(g,t,"unit",tc.attack);hit=true;break;}if(q.building){if(q.building.owner!==p){const multiplier=traits.includes("siege")?RULES.siegeDamageMultiplier:RULES.buildingDamageMultiplier;if(hurt(g,q,"building",attack,multiplier)&&source===u)u.kills++;hit=true;}break;}}
 if(source===u&&!t.unit)break;}
 }
}
export function checkWin(g){if(g.winner!==null)return;for(let p=0;p<2;p++){let neutral=g.board.slice(g.width,4*g.width);let won=g.mode==="conquest"?g.players[1-p].castle<=0:g.mode==="domination"?neutral.every(t=>t.owner===p):g.mode==="economy"?RES.every(r=>g.players[p].resources[r]>=20):g.mode==="hill"?g.held[p]>=3:g.mode==="siege"?g.players[1-p].turns>=3&&g.players[1-p].discard.some(id=>BY_ID[id].type==="building")&&!g.board.some(t=>t.building?.owner===1-p):g.mode==="annihilation"?g.players[1-p].turns>=3&&g.players[1-p].discard.some(id=>BY_ID[id].type==="unit")&&!g.board.some(t=>t.unit?.owner===1-p):false;if(won){g.winner=p;note(g,"Player "+(p+1)+" wins!");return;}}}
export function endTurn(g,{timeout=false}={}){if(g.winner!==null)return false;let p=g.active,a=g.players[p];if(overHand(g)&&!timeout)return false;while(overHand(g))discard(g,a.hand.length-1);a.timeouts=timeout?a.timeouts+1:0;if(a.timeouts>=3){g.winner=1-p;return true;}combat(g);castleTurn(g,p);if(g.mode==="hill"){let middle=g.board[2*g.width+Math.floor(g.width/2)];g.held[p]=middle.owner===p?g.held[p]+1:0;if(middle.owner!==p)g.held[p]=0;if(middle.owner===p)g.held[1-p]=0;}checkWin(g);if(g.winner!==null)return true;g.active=1-p;g.turn++;beginTurn(g);return true;}
export function botTurn(g){if(g.active!==1||g.winner!==null)return;while(overHand(g))discard(g,g.players[1].hand.length-1);let a=g.players[1];for(let i=a.hand.length-1;i>=0;i--)if(BY_ID[a.hand[i]].type==="resource")play(g,i,-1);
 const tiles=()=>g.board.map((t,i)=>({t,i})).filter(({t})=>t.owner===1&&!t.unit&&!t.building).sort((a,b)=>b.i-a.i);
 for(let k=0;k<60;k++){let options=a.hand.map((id,h)=>({c:BY_ID[id],h})).filter(x=>x.c.type!=="resource");let acted=false;options.sort((a,b)=>{const score=c=>c.id==="034"?20:c.type==="unit"?10+c.attack-c.food:c.effect==="production"?12:2;return score(b.c)-score(a.c);});for(let {c,h} of options){let positions=tiles();if(c.type==="building")positions.reverse();for(let {i} of positions){if(c.type==="unit"&&a.resources.food<c.food+1)continue;if(play(g,h,i)){acted=true;break;}}if(acted)break;}if(!acted)break;}
 for(let i=g.board.length-1;i>=0;i--){let u=g.board[i].unit;if(u?.owner!==1)continue;let c=BY_ID[u.id];if(c.traits.includes("worker")){let j=g.board.findIndex((t,j)=>t.building?.owner===1&&adjacent(g,i,j)&&BY_ID[t.building.id].effect==="production");if(j>=0&&assign(g,i,j))continue;}let enemy=false;for(let d=1;d<=c.range;d++){let t=g.board[i+d*g.width];if(i+d*g.width>=g.board.length){enemy=true;break;}if(t?.unit?.owner===0||t?.building?.owner===0){enemy=true;break;}}if(!enemy)move(g,i);}
 endTurn(g);}
