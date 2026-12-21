import test from "node:test";
import assert from "node:assert/strict";
import {challengePaymentUrl,CHALLENGE_LINKS,isLegacyReference} from "../script/challenge-stripe.mjs";
const ref="e6a0d600-bb66-4d2d-8bb6-a7e2aadd4565";

test("each form has a separate Stripe destination with an opaque reference",()=>{
 assert.notEqual(CHALLENGE_LINKS.regular,CHALLENGE_LINKS.accidental);
 for(const kind of ["regular","accidental"]){
   const url=new URL(challengePaymentUrl(kind,ref));
   assert.equal(url.origin,"https://buy.stripe.com");
   assert.deepEqual([...url.searchParams],[["client_reference_id",ref]]);
   assert.equal(url.pathname,new URL(CHALLENGE_LINKS[kind]).pathname);
 }
});

test("a pre-switch form can use its original code, but unsafe links and identifiers are rejected",()=>{
 assert.equal(isLegacyReference("1234"),true);
 assert.equal(new URL(challengePaymentUrl("regular","1234")).searchParams.get("client_reference_id"),"1234");
 assert.equal(challengePaymentUrl("accidental","name@example.test"),null);
 assert.equal(challengePaymentUrl("toString",ref),null);
 for(const url of ["https://buy.stripe.com@evil.test/x","http://buy.stripe.com/test","https://buy.stripe.com/x?secret=1","javascript:alert(1)"])
   assert.equal(challengePaymentUrl("regular",ref,{regular:url}),null);
});
