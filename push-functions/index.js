const {onCall,HttpsError}=require("firebase-functions/v2/https");
const {initializeApp}=require("firebase-admin/app");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
const {getMessaging}=require("firebase-admin/messaging");
const core=require("./push-core.cjs");
initializeApp();const db=getFirestore(),devices=db.collection("pushDevices");
const uid=r=>{if(!r.auth)throw new HttpsError("unauthenticated","Sign in");return r.auth.uid};
function validate(fn){try{return fn()}catch(e){throw new HttpsError("invalid-argument",e.message)}}
function ref(token){return devices.doc(validate(()=>core.tokenId(token)))}
exports.registerPush=onCall(async r=>{
  const user=uid(r),{token,preferences}=r.data||{},p=validate(()=>core.preferences(preferences)),doc=ref(token);
  await doc.set({uid:user,token,preferences:p,updatedAt:FieldValue.serverTimestamp()});return {ok:true};
});
exports.getPushPreferences=onCall(async r=>{
  const user=uid(r),snap=await ref(r.data?.token).get(),data=snap.data();
  return {preferences:data?.uid===user?data.preferences||[]:[]};
});
exports.unregisterPush=onCall(async r=>{
  const user=uid(r),doc=ref(r.data?.token);
  await db.runTransaction(async t=>{const snap=await t.get(doc);if(snap.data()?.uid===user)t.delete(doc)});
  return {ok:true};
});
exports.sendPush=onCall({timeoutSeconds:300},async r=>{
  const user=uid(r),u=(await db.collection("users").doc(user).get()).data();
  if(!core.staff(u))throw new HttpsError("permission-denied","Staff only");
  const {category,title,body}=validate(()=>core.announcement(r.data));
  let sent=0,failed=0,removed=0,last;
  while(true){
    let q=devices.where("preferences","array-contains",category).orderBy("__name__").limit(500);
    if(last)q=q.startAfter(last);
    const page=await q.get();if(page.empty)break;
    const result=await getMessaging().sendEachForMulticast({tokens:page.docs.map(d=>d.data().token),data:{title,body,category}});
    sent+=result.successCount;failed+=result.failureCount;
    // Remove only permanently invalid tokens and do not erase a concurrently refreshed registration.
    const batch=db.batch();let count=0;
    result.responses.forEach((response,i)=>{if(core.expired(response.error?.code)){const d=page.docs[i];batch.delete(d.ref,{lastUpdateTime:d.updateTime});count++}});
    if(count)try{await batch.commit();removed+=count}catch(e){console.warn("Stale push cleanup deferred",e.code)}
    last=page.docs.at(-1);if(page.size<500)break;
  }
  return {sent,failed,removed};
});
