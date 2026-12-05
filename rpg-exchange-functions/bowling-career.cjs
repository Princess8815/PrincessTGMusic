"use strict";
const {randomUUID}=require("node:crypto");
const {scoreGame}=require("./bowling-score.cjs");
module.exports=function({db,onCall,FieldValue,fail}){
 const opts={region:"us-central1",maxInstances:10};
 const modes=import("./bowling-modes.mjs");
 const fresh=()=>({averageEpoch:null,xp:0,unlocked:0,wins:[],scores:[],gear:["classic"],equipped:"classic",accessories:{shoes:"shoes-house",glove:"glove-none"},achievement:false,league:null,game:null});
 const plan=f=>f.map(rolls=>({rolls}));
 const validAccount=u=>u&&(u.status??"active")==="active"&&u.role!=="banned";
 function publicState(s){return {...s,handicapVersion:3,game:s.game?{...s.game,plan:s.game.plan.map(x=>x.rolls)}:null};}
 return onCall(opts,async req=>{
 const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in first.");
 const {action,city,mode,gear,gameId,frames,botFrames,bots,gamesPerMatch=1,resetAverage=false}=req.data??{};
 const M=await modes, user=db.doc("users/"+uid),ref=user.collection("bowlingCareer").doc("progress"),wallet=user.collection("wallets").doc("starCoins"),ax=user.collection("axolotls").doc("bowlotl"),statsRef=db.doc("bowlingCareerStats/"+uid);
 return db.runTransaction(async tx=>{
 const [u,old,w,member,override,stats]=await Promise.all([tx.get(user),tx.get(ref),tx.get(wallet),tx.get(db.doc("memberships/"+uid)),tx.get(db.doc("staffMembershipOverrides/"+uid)),tx.get(statsRef)]);
 if(!validAccount(u.data()))fail("permission-denied","Active account required.");
 const s={...fresh(),...old.data()},balance=w.data()?.balance??0;
 const paid=["admin","owner"].includes(u.data().role)?override.data()?.mode!=="free":(member.data()?.expiresAt?.toMillis?.()??0)>Date.now();
 let reward=0,xpEarned=0;
 const historyDoc=stats.data()??{};
 const accountHistory=(historyDoc.averageEpoch??null)===(s.averageEpoch??null)?historyDoc.scores:undefined;
 const migrated=M.recoverLeagueHistory(s.league,s.scores,accountHistory);
 const savedHistory=Array.isArray(accountHistory)&&accountHistory.length>=s.scores.length?accountHistory:s.scores;
 let returnedHistory=savedHistory;
 const nextGame=()=>{const p=M.leagueOpponent(s.league);s.game={id:randomUUID(),plan:plan(M.botGame(p.average))};};
 if(action==="get"){if(migrated)tx.set(ref,s);return {state:publicState({...s,scores:savedHistory}),balance};}
 if(action==="start"){
  if(s.league&&!s.league.finished){if(migrated)tx.set(ref,s);return {state:publicState({...s,scores:returnedHistory}),balance};}
  if(!Number.isInteger(city)||city<0||city>s.unlocked||city>=M.CITIES.length||!["scratch","handicap"].includes(mode))fail("invalid-argument","Locked city or invalid format.");
  if(![1,2,3].includes(gamesPerMatch)||typeof resetAverage!=="boolean")fail("invalid-argument","Choose one, two or three games per matchup.");
  let history=savedHistory;
  if(resetAverage){if(!Number.isSafeInteger(balance)||balance<M.AVERAGE_RESET_COST)fail("failed-precondition","You need 250 Star Coins to clear your average.");if(!history.length&&!s.scores.length)fail("failed-precondition","No established average to clear.");reward=-M.AVERAGE_RESET_COST;s.averageEpoch=randomUUID();s.scores=[];history=[];returnedHistory=[];tx.set(statsRef,{scores:[],averageEpoch:s.averageEpoch,recordedGameIds:[],resetAt:FieldValue.serverTimestamp()},{merge:true});tx.set(wallet,{balance:balance+reward,updatedAt:FieldValue.serverTimestamp()},{merge:true});}
  const avg=M.bowlingAverage(history);
  s.league=M.newLeague(city,mode,avg,history,gamesPerMatch);s.league.averageReset=resetAverage;nextGame();
 }else if(action==="abandon"){s.league=null;s.game=null;
 }else if(action==="recordXP"){
  if(typeof gameId!=="string"||!/^[a-f0-9-]{36}$/.test(gameId))fail("invalid-argument","Invalid game ID.");
  const receipt=ref.collection("xpReceipts").doc(gameId),existing=await tx.get(receipt);
  if(existing.exists)return {state:publicState({...s,scores:returnedHistory}),balance,xpEarned:existing.data().xp,duplicate:true};
  let score,opponents;try{score=scoreGame(frames);if(!Array.isArray(bots)||bots.length>3)throw Error("Invalid opponents.");opponents=bots.map(b=>{if(!Number.isInteger(b.level)||b.level<1||b.level>10||!Number.isInteger(b.difficulty)||b.difficulty<M.LEVELS[b.level-1][0]||b.difficulty>M.LEVELS[b.level-1][1])throw Error("Invalid bot difficulty.");return {difficulty:b.difficulty,score:scoreGame(b.frames)};});}catch(e){fail("invalid-argument",e.message);}
  xpEarned=M.matchXP(score,opponents);s.xp=Math.min(1000000000,(s.xp??0)+xpEarned);tx.create(receipt,{xp:xpEarned,createdAt:FieldValue.serverTimestamp()});
 }else if(action==="finish"){
  if(s.lastGame===gameId)return {state:publicState({...s,scores:returnedHistory}),balance,reward:0,xpEarned:s.lastXP??0,duplicate:true};
  if(!s.league||s.league.finished||s.game?.id!==gameId)fail("failed-precondition","League game is not active.");
  let human,bot;try{human=scoreGame(frames);bot=scoreGame(botFrames);}catch(e){fail("invalid-argument",e.message);}
  const opponent=M.leagueOpponent(s.league);xpEarned=M.matchXP(human,[{difficulty:opponent.average,score:M.leagueAdjusted(bot,opponent,s.league.mode)}],M.leagueAdjusted(human,s.league.players[0],s.league.mode));s.xp=Math.min(1000000000,(s.xp??0)+xpEarned);s.lastXP=xpEarned;M.completeLeagueGame(s.league,human,bot);s.lastGame=gameId;s.scores=[...s.scores,human].slice(-21);
  const ids=Array.isArray(historyDoc.recordedGameIds)?historyDoc.recordedGameIds:[];if(!ids.includes(gameId)){returnedHistory=[...savedHistory,human].slice(-21);tx.set(statsRef,{scores:returnedHistory,averageEpoch:s.averageEpoch??null,recordedGameIds:[...ids,gameId].slice(-64)},{merge:true});}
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
 tx.set(ref,s);return {state:publicState({...s,scores:returnedHistory}),balance:balance+reward,reward,xpEarned};
 });
 });
};
