import assert from "node:assert/strict";
import test from "node:test";
import {adEligible,musicPreroll,AD_GRACE_MS} from "../script/music-preroll.js";

const promo="/assets/ads/axolotl-rpg-princess.mp3";
const map=new Map();
Object.defineProperty(globalThis,"localStorage",{value:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}});
class Audio extends EventTarget{
 src="/song.mp3";currentTime=0;volume=1;paused=true;attempts=[];
 getAttribute(){return this.src;}
 play(){this.attempts.push(this.src);this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 emit(name){this.dispatchEvent(new Event(name));}
}
function session(audio=new Audio(),account={uid:null}){
 return [audio,musicPreroll(audio,{watchMembership:f=>f(account)})];
}
test("eligibility fails closed while authentication is unknown; paid and staff stay ad-free",()=>{
 assert.equal(adEligible(null),false);
 assert.equal(adEligible({uid:"paid",ready:true,active:true,status:"paid"}),false);
 assert.equal(adEligible({uid:"staff",ready:true,active:true,staff:true,status:"free"}),false);
 assert.equal(adEligible({uid:"guest-free",ready:true,active:true,status:"free"}),true);
});
test("the spot owns its ending; another player on this device gets the song directly for 30 minutes",async()=>{
 map.clear();
 const [a,p]=session();let ended=0;
 a.addEventListener("ended",()=>ended++);
 const first=p.start();assert.equal(a.src,promo);a.emit("playing");
 for(let i=1;i<=10;i++){a.currentTime=i*.25;a.emit("timeupdate");}
 a.emit("ended");await first;assert.equal(ended,0);assert.deepEqual(a.attempts,[promo,"/song.mp3"]);
 const [second,next]=session();await next.start();assert.deepEqual(second.attempts,["/song.mp3"]);
 map.set("ptg-music-ad-heard-v1",String(Date.now()-AD_GRACE_MS));
 const [third,again]=session();const pending=again.start();assert.equal(third.src,promo);again.cancel();await pending;
});
test("media failure skips the spot without consuming the grace window",async()=>{
 map.clear();const [a,p]=session();const play=p.start();
 a.emit("error");await play;
 assert.deepEqual(a.attempts,[promo,"/song.mp3"]);assert.equal(map.size,0);
});
test("replacing the queued track cancels its old spot without starting a stale song",async()=>{
 map.clear();const [a,p]=session();const pending=p.start();
 p.cancel();await pending;a.src="/next.mp3";
 assert.equal(a.src,"/next.mp3");assert.deepEqual(a.attempts,[promo]);
 a.currentTime=15;await p.start();assert.deepEqual(a.attempts,[promo,"/next.mp3"]);
});

test("upgrade notice has its own three-hour device grace and does not show when storage fails",async()=>{
 const {claimUpgradePromo,UPGRADE_GRACE_MS}=await import("../script/music-upgrade-promo.js");
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const now=Date.now();assert.equal(claimUpgradePromo(storage,now),true);
 assert.equal(claimUpgradePromo(storage,now+30*60000),false);
 assert.equal(claimUpgradePromo(storage,now+UPGRADE_GRACE_MS-1),false);
 assert.equal(claimUpgradePromo(storage,now+UPGRADE_GRACE_MS),true);
 assert.equal(claimUpgradePromo({getItem(){throw Error();}},now),false);
});
