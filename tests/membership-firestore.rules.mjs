import {readFileSync} from "node:fs";
import {test,after,before} from "node:test";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import {collection,deleteDoc,doc,getDoc,getDocs,serverTimestamp,setDoc} from "firebase/firestore";

let env;
before(async()=>{
 env=await initializeTestEnvironment({projectId:process.env.GCLOUD_PROJECT||"demo-princesstg",firestore:{rules:readFileSync("security/firestore.rules","utf8")}});
 await env.withSecurityRulesDisabled(async ctx=>{
  const db=ctx.firestore();
  for(const [uid,role,status] of [["copy-owner","owner","active"],["copy-admin","admin","active"],["copy-user","user","active"],["copy-banned-owner","owner","banned"]])await setDoc(doc(db,"users",uid),{role,status});
 });
});
after(async()=>await env?.cleanup());
const as=uid=>uid?env.authenticatedContext(uid).firestore():env.unauthenticatedContext().firestore();
const copy=(bubbles="Pink bubbles")=>({bubbles,flowey:"Orange",aqualily:"Aqua",marina:"Pink crown",updatedAt:serverTimestamp()});
const item=()=>({name:"Membership fixture",typeId:"axolotls",image:"data:image/webp;base64,AAAA",price:100,active:true,updatedAt:serverTimestamp()});

test("tier descriptions are public, owner-only, bounded display text isolated by environment",async()=>{
 const owner=as("copy-owner"),live=db=>doc(db,"membershipPresentation","live"),preview=db=>doc(db,"membershipPresentation","preview");
 await assertSucceeds(setDoc(live(owner),copy("Live copy")));
 await assertSucceeds(setDoc(preview(owner),copy("Preview copy")));
 assert.equal((await assertSucceeds(getDoc(live(as())))).data().bubbles,"Live copy");
 assert.equal((await assertSucceeds(getDoc(preview(as())))).data().bubbles,"Preview copy");
 await assertFails(getDocs(collection(as(),"membershipPresentation")));
 await assertFails(setDoc(doc(owner,"membershipPresentation","other"),copy()));
 await assertFails(deleteDoc(live(owner)));
 for(const uid of ["copy-admin","copy-user","copy-banned-owner",null])await assertFails(setDoc(live(as(uid)),copy()));
 for(const data of [copy(""),copy("a".repeat(361)),{...copy(),priceCents:1},{...copy(),marina:false}]){
  await assertFails(setDoc(live(owner),data));
 }
});
test("exclusive collectible settings are optional and require an active staff write",async()=>{
 const itemRef=(db,id)=>doc(db,"starlightItems",id);
 await assertSucceeds(setDoc(itemRef(as("copy-admin"),"membership-legacy-test"),item()));
 await assertSucceeds(setDoc(itemRef(as("copy-admin"),"membership-exclusive-test"),{...item(),aqualilyExclusive:true}));
 assert.equal((await assertSucceeds(getDoc(itemRef(as(),"membership-exclusive-test")))).data().aqualilyExclusive,true);
 await assertFails(setDoc(itemRef(as("copy-admin"),"membership-exclusive-test"),{...item(),aqualilyExclusive:"false"}));
 await assertFails(setDoc(itemRef(as("copy-user"),"membership-exclusive-test"),{...item(),aqualilyExclusive:false}));
});

test("active staff can select all four own tiers without modifying purchases or another account",async()=>{
 const role=as("copy-admin"), data=mode=>({mode,updatedAt:serverTimestamp()});
 for(const collectionName of ["staffMembershipOverrides","staffTestMembershipOverrides"]){
  const own=doc(role,collectionName,"copy-admin");
  for(const mode of ["free","flowey","aqualily","marina"]){
   await assertSucceeds(setDoc(own,data(mode)));
   assert.equal((await assertSucceeds(getDoc(own))).data().mode,mode);
  }
  await assertFails(setDoc(own,data("vip")));
  await assertFails(setDoc(own,{...data("marina"),credits:100000}));
  await assertFails(setDoc(doc(role,collectionName,"copy-user"),data("marina")));
  await assertFails(setDoc(doc(as("copy-user"),collectionName,"copy-user"),data("marina")));
  await assertFails(setDoc(doc(as("copy-banned-owner"),collectionName,"copy-banned-owner"),data("marina")));
 }
 await assertFails(setDoc(doc(role,"memberships","copy-admin"),{tier:"marina",expiresAt:serverTimestamp()}));
});
