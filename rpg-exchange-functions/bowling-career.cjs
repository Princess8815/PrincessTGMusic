"use strict";
const {randomUUID}=require("node:crypto");
const {scoreGame}=require("./bowling-score.cjs");
module.exports=function({db,onCall,FieldValue,fail}){
 const opts={region:"us-central1",maxInstances:10};
 const modes=import("./bowling-modes.mjs");
 const fresh=()=>({xp:0,unlocked:0,wins:[],scores:[],gear:["classic"],equipped:"classic",accessories:{shoes:"shoes-house",glove:"glove-none"},achievement:false,league:null,game:null});
 const plan=f=>f.map(rolls=>({rolls}));
 const validAccount=u=>u&&(u.status??"active")==="active"&&u.role!=="banned";
 function publicState(s){return {...s,game:s.game?{...s.game,plan:s.game.plan.map(x=>x.rolls)}:null};}
 return onCall(opts,async req=>{
 const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in first.");
 const {action,city,mode,gear,gameId,frames,botFrames,bots}=req.data??{};
 const M=await modes, user=db.doc("users/"+uid),ref=user.collection("bowlingCareer").doc("progress"),wallet=user.collection("wallets").doc("starCoins"),ax=user.collection("axolotls").doc("bowlotl");
 return db.runTransaction(async tx=>{
 const [u,old,w,member,override,stats]=await Promise.all([tx.get(user),tx.get(ref),tx.get(wallet),tx.get(db.doc("memberships/"+uid)),tx.get(db.doc("staffMembershipOverrides/"+uid)),tx.get(db.doc("bowlingCareerStats/"+uid))]);
 if(!validAccount(u.data()))fail("permission-denied","Active account required.");
 const s={...fresh(),...old.data()},balance=w.data()?.balance??0;
 const paid=["admin","owner"].includes(u.data().role)?override.data()?.mode!=="free":(member.data()?.expiresAt?.toMillis?.()??0)>Date.now();
 let reward=0,xpEarned=0;
 const nextGame=()=>{const p=M.leagueOpponent(s.league);s.game={id:randomUUID(),plan:plan(M.botGame(p.average))};};
 if(action==="get")return {state:publicState({...s,scores:stats.data()?.scores??s.scores}),balance};
 if(action==="start"){
  if(s.league&&!s.league.finished)return {state:publicState(s),balance};
  if(!Number.isInteger(city)||city<0||city>s.unlocked||city>=M.CITIES.length||!["scratch","handicap"].includes(mode))fail("invalid-argument","Locked city or invalid format.");
  const history=stats.data()?.scores??s.scores;const avg=history.length?Math.round(history.reduce((a,b)=>a+b,0)/history.length):150;
  s.league=M.newLeague(city,mode,avg);nextGame();
 }else if(action==="abandon"){s.league=null;s.game=null;
 }else if(action==="recordXP"){
  if(typeof gameId!=="string"||!/^[a-f0-9-]{36}$/.test(gameId))fail("invalid-argument","Invalid game ID.");
  const receipt=ref.collection("xpReceipts").doc(gameId),existing=await tx.get(receipt);
  if(existing.exists)return {state:publicState(s),balance,xpEarned:existing.data().xp,duplicate:true};
  let score,opponents;try{score=scoreGame(frames);if(!Array.isArray(bots)||bots.length>3)throw Error("Invalid opponents.");opponents=bots.map(b=>{if(!Number.isInteger(b.level)||b.level<1||b.level>10||!Number.isInteger(b.difficulty)||b.difficulty<M.LEVELS[b.level-1][0]||b.difficulty>M.LEVELS[b.level-1][1])throw Error("Invalid bot difficulty.");return {difficulty:b.difficulty,score:scoreGame(b.frames)};});}catch(e){fail("invalid-argument",e.message);}
  xpEarned=M.matchXP(score,opponents);s.xp=Math.min(1000000000,(s.xp??0)+xpEarned);tx.create(receipt,{xp:xpEarned,createdAt:FieldValue.serverTimestamp()});
 }else if(action==="finish"){
  if(s.lastGame===gameId)return {state:publicState(s),balance,reward:0,xpEarned:s.lastXP??0,duplicate:true};
  if(!s.league||s.league.finished||s.game?.id!==gameId)fail("failed-precondition","League game is not active.");
  let human,bot;try{human=scoreGame(frames);bot=scoreGame(botFrames);}catch(e){fail("invalid-argument",e.message);}
  const opponent=M.leagueOpponent(s.league);xpEarned=M.matchXP(human,[{difficulty:opponent.average,score:M.adjusted(bot,opponent.average,s.league.mode)}],M.adjusted(human,s.league.players[0].average,s.league.mode));s.xp=Math.min(1000000000,(s.xp??0)+xpEarned);s.lastXP=xpEarned;M.completeLeagueGame(s.league,human,bot);s.lastGame=gameId;s.scores=[...s.scores,human].slice(-21);
  if(s.league.finished){s.game=null;const key=s.league.city+":"+s.league.mode;
   if(s.league.won&&!s.wins.includes(key)){s.wins.push(key);s.unlocked=Math.max(s.unlocked,Math.min(M.CITIES.length-1,s.league.city+1));reward=(200+100*s.league.city)*(paid?2:1);}
   if(reward){if(!Number.isSafeInteger(balance)||balance<0||balance+reward>1000000000)fail("failed-precondition","Wallet unavailable.");tx.set(wallet,{balance:balance+reward,updatedAt:FieldValue.serverTimestamp()},{merge:true});}
  }else nextGame();
 }else if(action==="buy"||action==="equip"){
  const item=M.GEAR.find(g=>g[0]===gear);if(!M.ballUnlocked(item,s))fail("failed-precondition","Ball requires more levels or league titles.");
  if(action==="buy"&&!s.gear.includes(gear)){if(!Number.isSafeInteger(balance)||balance<item[2])fail("failed-precondition","Not enough Star Coins.");reward=-item[2];s.gear.push(gear);tx.set(wallet,{balance:balance+reward,updatedAt:FieldValue.serverTimestamp()},{merge:true});}
  if(!s.gear.includes(gear))fail("failed-precondition","Purchase gear first.");s.equipped=gear;
 }else if(action==="buyAccessory"||action==="equipAccessory"){const item=M.ACCESSORIES.find(x=>x[0]===gear);if(!item||(!s.gear.includes(gear)&&(item[3]>s.unlocked||M.playerLevel(s.xp)<(item[8]??1))))fail("failed-precondition","Accessory locked.");if(action==="buyAccessory"&&!s.gear.includes(gear)&&item[2]>0){if(!Number.isSafeInteger(balance)||balance<item[2])fail("failed-precondition","Not enough Star Coins.");reward=-item[2];s.gear.push(gear);tx.set(wallet,{balance:balance+reward,updatedAt:FieldValue.serverTimestamp()},{merge:true});}if(item[2]>0&&!s.gear.includes(gear))fail("failed-precondition","Purchase gear first.");s.accessories={...M.DEFAULT_ACCESSORIES,...s.accessories,[item[6]]:gear};
 }else if(action==="encounter"){
  const existing=await tx.get(ax);if(!existing.exists)tx.create(ax,{foundAt:FieldValue.serverTimestamp()});s.achievement=true;
 }else fail("invalid-argument","Unknown bowling action.");
 tx.set(ref,s);return {state:publicState(s),balance:balance+reward,reward,xpEarned};
 });
 });
};
