import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {requireRpgEmail} from "../rpg/script/email-access.mjs";
const auth=user=>({currentUser:user,authStateReady:async()=>{}});
const player=(confirmed=true)=>({uid:"fixture",isAnonymous:false,emailVerified:confirmed,async getIdTokenResult(){return {claims:{email_verified:this.emailVerified}};}});
test("guests and an unconfirmed account cannot enter the RPG",async()=>{
 for(const user of [null,{...player(),isAnonymous:true}])await assert.rejects(requireRpgEmail(auth(user)),{code:"rpg/sign-in-required"});
 const unconfirmed=player(false);unconfirmed.reload=async()=>{};
 await assert.rejects(requireRpgEmail(auth(unconfirmed)),{code:"rpg/email-unconfirmed"});
});
test("confirmed email opens RPG and confirming mid-session refreshes the token",async()=>{
 const verified=player();assert.equal(await requireRpgEmail(auth(verified)),verified);
 const updated=player(false);updated.reload=async()=>{updated.emailVerified=true;};
 let refreshed=0;updated.getIdToken=async force=>{assert.equal(force,true);refreshed++;};
 assert.equal(await requireRpgEmail(auth(updated)),updated);assert.equal(refreshed,1);
});
test("the browser does not accept a stale token or a different account",async()=>{
 const stale=player();stale.getIdTokenResult=async()=>({claims:{email_verified:false}});
 await assert.rejects(requireRpgEmail(auth(stale)),{code:"rpg/email-unconfirmed"});
 const old=player(false),session=auth(old);old.reload=async()=>{session.currentUser={...player(),uid:"new"};};
 await assert.rejects(requireRpgEmail(session),/account changed/i);
});
test("Civilisation publishing still checks a confirmed token on the server",()=>{
 const service=readFileSync(new URL("../workers/cd-store/civilisation-verified.mjs",import.meta.url),"utf8");
 assert.match(service,/verified-rank-publish/);
 assert.match(service,/await verifyFirebaseIdentity\(project,input\.idToken,true\)/);
});
