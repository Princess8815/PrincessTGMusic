"use strict";
const {initializeApp}=require("firebase-admin/app");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
const {onCall,HttpsError}=require("firebase-functions/v2/https");
const {defineSecret}=require("firebase-functions/params");
const {youtubeSearchHandler}=require("./youtube-search.cjs");
const {randomUUID}=require("node:crypto");
const catalog=require("./catalog.json");
initializeApp();const db=getFirestore(),MAX=1000000000;
const fail=(code,msg)=>{throw new HttpsError(code,msg);};
const youtubeKey=defineSecret("YOUTUBE_DATA_API_KEY");
exports.rpgYouTubeSearch=onCall({region:"us-central1",secrets:[youtubeKey],maxInstances:3,timeoutSeconds:15},youtubeSearchHandler({db,apiKey:()=>youtubeKey.value(),fail}));
const integer=(n,min=1,max=MAX)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const tradeable=id=>typeof id==="string"&&Object.hasOwn(catalog,id)&&!["coin","broken_fishing_rod","repaired_fishing_rod","combat_xp_lamp"].includes(id)&&catalog[id].tradeable&&!catalog[id].questItem&&!["Quest","Currency"].includes(catalog[id].category);
const {validSaveId,orderKey,belongsTo,tradeBlocked}=require("./character-slots.cjs");
const orders=db.collection("rpgExchangeOrders");
const account=(uid,saveId)=>db.doc("users/"+uid+"/rpgSaves/"+saveId);
function remove(inv,id,n){
 if(id==="coin"){if(!integer(inv.coins??0,0)||inv.coins<n)fail("failed-precondition","Not enough Village Coins.");inv.coins-=n;return;}
 for(let i=0;i<inv.unlockedSlots&&n;i++){const s=inv.slots[i];if(s?.id!==id||!integer(s.quantity))continue;const q=Math.min(s.quantity,n);s.quantity-=q;n-=q;if(!s.quantity)inv.slots[i]=null;}
 if(n)fail("failed-precondition","Not enough inventory items.");
}
function add(inv,id,n,override){
 if(!n)return;
 if(id==="coin"){const total=(inv.coins??0)+n;if(!integer(total,0))fail("failed-precondition","Currency pouch full.");inv.coins=total;return;}
 const item=catalog[id],limit=item.equipmentSlot&&item.equipmentSlot!=="ammo"?1:integer(override,1,9999)?override:item.stackLimit??(["wood","stone","stick","slime"].includes(id)?99:item.maxStack??(["Tool","Weapon","Armor","Ammo","Material","Ore","Fuel","Bar","Forage","Supply","Food"].includes(item.category)?1:99));
 for(let i=0;i<inv.unlockedSlots&&n;i++){const s=inv.slots[i];if(s?.id!==id)continue;const q=Math.min(n,Math.max(0,limit-s.quantity));s.quantity+=q;n-=q;}
 for(let i=0;i<inv.unlockedSlots&&n;i++){if(inv.slots[i])continue;const q=Math.min(n,limit);inv.slots[i]={id,quantity:q};n-=q;}
 if(n)fail("failed-precondition","Not enough inventory space. Make room and collect again.");
}
function publicOffer(o){return {side:o.side,id:o.id,qty:o.qty,price:o.price,filled:o.filled,claimed:o.claimed,canceled:o.canceled===true,coinsReady:o.coinsReady??0,itemsReady:o.itemsReady??0};}
exports.rpgExchange=onCall({region:"us-central1",maxInstances:10},async req=>{
 const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in first.");
 const {action,slot,id,side,qty,price,revision,saveId="character"}=req.data??{};
 if(!validSaveId(saveId))fail("invalid-argument","Invalid character slot.");
 const saveRef=account(uid,saveId);
 if(!["list","post","collect","cancel"].includes(action))fail("invalid-argument","Invalid exchange action.");
 if(action!=="list"&&!integer(slot,0,7))fail("invalid-argument","Invalid offer slot.");
 return db.runTransaction(async tx=>{
  const [user,member,override,saved]=await Promise.all([tx.get(db.doc("users/"+uid)),tx.get(db.doc("memberships/"+uid)),tx.get(db.doc("staffMembershipOverrides/"+uid)),tx.get(saveRef)]);
  const u=user.data();if(!u||(u.status??"active")!=="active"||u.role==="banned")fail("permission-denied","Active account required.");
  const paid=["admin","owner"].includes(u.role)?override.data()?.mode!=="free":(member.data()?.expiresAt?.toMillis?.()??0)>Date.now();
  const limit=paid?8:4;
  const prior=saved.data()?.state;
  if(tradeBlocked(prior))fail("permission-denied","Trading is unavailable for this character.");
  if(action==="list"){const own=await Promise.all(Array.from({length:8},(_,i)=>tx.get(orders.doc(orderKey(uid,saveId,i)))));return {saveId,limit,offers:own.map(s=>s.exists&&belongsTo(s.data(),uid,saveId)?publicOffer(s.data()):null)};}
  if(!saved.exists||saved.data().revision!==revision)fail("aborted","Character save changed. Reload before trading.");
  const state=structuredClone(saved.data().state),inv=state?.inventory;
  if(!Number.isFinite(state?.position?.x)||!Number.isFinite(state?.position?.y)||!inv||!Array.isArray(inv.slots)||!integer(inv.unlockedSlots,10,100)||inv.slots.length<inv.unlockedSlots)fail("failed-precondition","Invalid character inventory.");
  // Require physical presence at the exchange counter (global tile 42,-39).
  if(state.position?.mapId!=="outside"||Math.hypot(state.position.x-42.5*48,state.position.y+38.5*48)>96)fail("failed-precondition","Visit the Grand Exchange counter first.");
  const ref=orders.doc(orderKey(uid,saveId,slot)),snap=await tx.get(ref);let result=null;
  if(action==="post"){
   if(slot>=limit||snap.exists)fail("failed-precondition","Offer slot unavailable.");
   if(!tradeable(id)||!["buy","sell"].includes(side)||!integer(qty)||!integer(price)||!integer(qty*price))fail("invalid-argument","Invalid offer.");
   // One item book document serializes matching, including simultaneous new offers.
   const book=db.doc("rpgExchangeBooks/"+id);await tx.get(book);
   const opposite=side==="buy"?"sell":"buy";
   const query=orders.where("id","==",id).where("side","==",opposite).where("open","==",true).where("price",side==="buy"?"<=":">=",price).orderBy("price",side==="buy"?"asc":"desc").orderBy("createdAt","asc").limit(100);
   const matches=await tx.get(query);
   remove(inv,side==="buy"?"coin":id,side==="buy"?qty*price:qty);
   const o={uid,saveId,slot,id,side,qty,price,filled:0,claimed:0,coinsReady:0,itemsReady:0,open:true,canceled:false,createdAt:FieldValue.serverTimestamp()};
   for(const doc of matches.docs){const other=doc.data();if(other.uid===uid||other.filled>=other.qty)continue;const n=Math.min(qty-o.filled,other.qty-other.filled);if(!n)break;const execution=other.price;
    const buy=side==="buy"?o:other,sell=side==="sell"?o:other;
    buy.itemsReady+=n;buy.coinsReady+=n*(buy.price-execution);sell.coinsReady+=n*execution;
    o.filled+=n;other.filled+=n;other.open=other.filled<other.qty;tx.update(doc.ref,{filled:other.filled,open:other.open,coinsReady:other.coinsReady,itemsReady:other.itemsReady});
   }
   o.open=o.filled<o.qty;tx.set(ref,o);tx.set(book,{updatedAt:FieldValue.serverTimestamp()});result=publicOffer(o);
  }else{
   if(!snap.exists)fail("not-found","Offer not found.");const o=snap.data();if(!belongsTo(o,uid,saveId))fail("permission-denied","Not this character’s offer.");
   const book=db.doc("rpgExchangeBooks/"+o.id);await tx.get(book);
   const stack=await tx.get(db.doc("rpgItemStacking/"+o.id));
   const cancel=action==="cancel",remaining=cancel&&!o.canceled?o.qty-o.filled:0;
   add(inv,"coin",o.coinsReady+(o.side==="buy"?remaining*o.price:0));
   add(inv,o.id,o.itemsReady+(o.side==="sell"?remaining:0),stack.data()?.limit);
   if(cancel||o.filled===o.qty)tx.delete(ref);else{ o.claimed=o.filled;o.coinsReady=0;o.itemsReady=0;tx.set(ref,o);result=publicOffer(o);}
   tx.set(book,{updatedAt:FieldValue.serverTimestamp()});
  }
  const next=randomUUID();tx.update(saveRef,{state,revision:next,updatedAt:FieldValue.serverTimestamp()});
  return {saveId,revision:next,inventory:inv,offer:result,limit};
 });
});

const {scoreGame}=require("./bowling-score.cjs");
exports.submitBowlingScore=onCall({region:"us-central1",maxInstances:5},async req=>{
 const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in to save scores.");
 const {gameId,frames,averageEpoch=null}=req.data??{};
 if(typeof gameId!=="string"||!/^[a-f0-9-]{36}$/.test(gameId))fail("invalid-argument","Invalid game ID.");
 let score;try{score=scoreGame(frames);}catch(e){fail("invalid-argument",e.message);}
 const ref=db.doc("bowlingLeaderboard/"+uid),receipt=ref.collection("games").doc(gameId),stats=db.doc("bowlingCareerStats/"+uid);
 return db.runTransaction(async tx=>{
  const [user,previous,existing,history]=await Promise.all([tx.get(db.doc("users/"+uid)),tx.get(ref),tx.get(receipt),tx.get(stats)]);
  const u=user.data();if(!u||(u.status??"active")!=="active"||u.role==="banned")fail("permission-denied","Active account required.");
  const old=previous.data()??{};if(existing.exists)return {score:existing.data().score,bestScore:old.bestScore,perfectGames:old.perfectGames,duplicate:true};
  const name=String(u.auth?.displayName||req.auth.token.name||"Bowler").trim().slice(0,80)||"Bowler";
  const bestScore=Math.max(old.bestScore??0,score),perfectGames=(old.perfectGames??0)+(score===300?1:0),gamesPlayed=(old.gamesPlayed??0)+1;
  tx.set(ref,{name,bestScore,perfectGames,gamesPlayed,updatedAt:FieldValue.serverTimestamp()});
  tx.create(receipt,{score,frames:frames.map(rolls=>({rolls})),createdAt:FieldValue.serverTimestamp()});
  const h=history.data()??{},ids=Array.isArray(h.recordedGameIds)?h.recordedGameIds:[];
  if((h.averageEpoch??null)===averageEpoch&&!ids.includes(gameId))tx.set(stats,{scores:[...(h.scores??[]),score].slice(-21),recordedGameIds:[...ids,gameId].slice(-64)},{merge:true});
  return {score,bestScore,perfectGames};
 });
});

exports.bowlingCareer=require("./bowling-career.cjs")({db,onCall,FieldValue,fail});

exports.bowlingRoom=require("./bowling-room.cjs")({db,onCall,FieldValue,fail});

exports.rpgClaimCharacterName=require("./character-names.cjs").createCharacterNameApi({db,onCall,FieldValue,fail});
