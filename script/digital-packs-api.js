import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {STORE_WORKER_URL} from "./store-config.js";
const LIVE_ADMIN_URL="https://princesstg-cd-store-live.transgirl1991.workers.dev";
export const digitalCatalogRequest=()=>digitalRequest("catalog",{},false);
export const digitalAdminRequest=(action,extra={})=>digitalRequest(action,extra,true,LIVE_ADMIN_URL);
export const digitalMode=()=>STORE_WORKER_URL.includes("-live.")?"live":"test";
export const digitalAvailable=()=>!usingLocalFirebaseEmulators;
export const liveDigital=()=>digitalMode()==="live"&&digitalAvailable();
export async function digitalRequest(action,extra={},authenticated=true,endpoint=STORE_WORKER_URL){
 if(authenticated&&!digitalAvailable())throw Error("Use Live Firebase authentication to test Stripe sandbox checkout. No real payment or rewards will be issued on a preview.");
 let idToken;const user=auth.currentUser;
 if(authenticated){if(!user?.emailVerified)throw Error("Sign in and verify your email.");idToken=await user.getIdToken();if(auth.currentUser?.uid!==user.uid)throw Error("Account changed.");}
 const r=await fetch(endpoint+"/digital-packs",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({action,...extra,idToken})});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||"Digital store unavailable."),{status:r.status});if(["catalog","list","save"].includes(action)&&!Array.isArray(d.packs))throw Error("Catalog response is incomplete. Check the Worker deployment; existing packs have not been loaded.");if(d.mode&&d.mode!==(endpoint.includes("-live.")?"live":"test"))throw Error("Store environment mismatch. Reload before using the catalog.");return d;
}
export const money=c=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(c/100);
export const packBenefit=p=>p.kind==="membership"?p.days.toLocaleString()+" days of "+(p.tier? p.tier[0].toUpperCase()+p.tier.slice(1):"Flowey")+" membership":p.kind==="creative"?p.credits.toLocaleString()+" purchased Creative Credits":p.coins.toLocaleString()+" Star Coins";
