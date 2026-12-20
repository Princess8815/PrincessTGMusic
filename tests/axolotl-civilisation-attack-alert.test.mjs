import test from "node:test";
import assert from "node:assert/strict";
import {attackAlertKey,CIV_ATTACK_ALERT_PREF,mountCivilisationAttackAlert} from "../script/axolotl-civilisation-attack-alert.mjs";

const live={id:"notice-1",attacker:"rival-1",cityId:12,issuedAt:1000,arrivesAt:4000};
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
class Target{
 constructor(){this.listeners=new Map();this.attrs=new Map();this.children=[];}
 addEventListener(type,fn){const handlers=this.listeners.get(type)??new Set();handlers.add(fn);this.listeners.set(type,handlers);}
 removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}
 emit(type,properties={}){for(const handler of this.listeners.get(type)??[])handler({isTrusted:true,...properties});}
 setAttribute(key,value){this.attrs.set(key,value);}
 querySelector(){return null;}
 append(child){this.children.push(child);}
 remove(){}
}
function shared(){
 const backing=new Map(), storage={getItem:k=>backing.get(k)??null,setItem:(k,v)=>backing.set(k,v)};
 let queued=Promise.resolve(),gate=null;
 const locks={request:(_name,fn)=>queued=queued.then(async()=>{await gate;return fn();})};
 return {storage,locks,flush:()=>queued,
  block(){let release;gate=new Promise(r=>release=r);return ()=>{release();gate=null;};}};
}
function fixture({device=shared(),campaign="save",beeps=[]}={}){
 const win=new Target(),doc=new Target(),root=new Target();
 let paused=false,at=2000;
 win.localStorage=device.storage;win.navigator={locks:device.locks};
 win.AudioContext=class {
  constructor(){this.state="suspended";}
  async resume(){this.state="running";}
  async close(){this.state="closed";}
 };
 root.ownerDocument=doc;
 doc.createElement=()=>new Target();
 const alert=mountCivilisationAttackAlert(root,{scope:()=>campaign,paused:()=>paused,now:()=>at,win,sound:()=>beeps.push("beep")});
 return {alert,button:root.children[0],doc,win,device,beeps,setPaused:v=>paused=v,setNow:v=>at=v};
}

test("alert identities distinguish the campaign and different waves, not an adjusted arrival time",()=>{
 const first=attackAlertKey("older-save",live);
 assert.equal(first,attackAlertKey("older-save",{...live,cityId:"12",arrivesAt:5000}));
 assert.notEqual(first,attackAlertKey("other-save",live));
 assert.notEqual(first,attackAlertKey("older-save",{...live,issuedAt:1001}));
 assert.equal(attackAlertKey("older-save",{...live,attacker:""}),null);
});

test("default mute and gesture unlock; persistent preference will not replay a heard wave after reload",async()=>{
 const a=fixture();
 assert.equal(a.button.attrs.get("aria-pressed"),"false");
 a.alert.observe([live]);await settle();
 assert.equal(a.beeps.length,0);
 a.button.emit("click");await settle();
 assert.equal(a.device.storage.getItem(CIV_ATTACK_ALERT_PREF),"on");
 assert.equal(a.beeps.length,0,"turning on does not replay what arrived while muted");
 const newWave={...live,id:"notice-2"};
 a.alert.observe([newWave]);await a.device.flush();await settle();
 assert.equal(a.beeps.length,1);
 a.alert.destroy();
 const reload=fixture({device:a.device,beeps:a.beeps});
 reload.alert.observe([newWave]);await settle();
 assert.equal(reload.beeps.length,1);
 reload.doc.emit("pointerdown");await settle();await reload.device.flush();
 assert.equal(reload.beeps.length,1);
 reload.alert.observe([{...newWave,id:"notice-3"}]);await reload.device.flush();await settle();
 assert.equal(reload.beeps.length,2);
});

test("two unlocked game tabs claim one beep for the same attack via Web Locks",async()=>{
 const device=shared(),beeps=[];
 device.storage.setItem(CIV_ATTACK_ALERT_PREF,"on");
 const first=fixture({device,beeps}),second=fixture({device,beeps});
 first.doc.emit("keydown");second.doc.emit("pointerdown");await settle();
 first.alert.observe([live]);second.alert.observe([live]);
 await device.flush();await settle();
 assert.equal(beeps.length,1);
 second.alert.observe([{...live,id:"notice-2"}]);await device.flush();await settle();
 assert.equal(beeps.length,2);
});

test("a resolved, expired, or paused attack will not play after its queued claim",async()=>{
 const device=shared(),a=fixture({device});
 a.button.emit("click");await settle();
 let release=device.block();
 a.alert.observe([live]);await settle();
 a.alert.observe([]);release();await device.flush();await settle();
 assert.equal(a.beeps.length,0);
 release=device.block();
 a.alert.observe([{...live,id:"expired"}]);await settle();
 a.setNow(live.arrivesAt+1);release();await device.flush();await settle();
 assert.equal(a.beeps.length,0);
 a.setNow(2200);a.setPaused(true);
 a.alert.observe([{...live,id:"paused"}]);await device.flush();await settle();
 assert.equal(a.beeps.length,0);
 a.setPaused(false);
 a.alert.observe([{...live,id:"new"}]);await device.flush();await settle();
 assert.equal(a.beeps.length,1);
});
