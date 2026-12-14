import assert from "node:assert/strict";
import test from "node:test";
import {
  THEME_PARK_GAMES,createThemeParkRound,advanceThemeParkRound,
  ringTossTrack,waterJetTarget,themeParkAction,openThemeParkGame,
} from "../rpg/script/theme-park-games.js";

test("each fair booth starts a short free round with a distinct goal",()=>{
 assert.deepEqual(Object.keys(THEME_PARK_GAMES),["ring-toss","water-race","lanterns"]);
 assert.equal(createThemeParkRound("constructor"),null);
 for(const id of Object.keys(THEME_PARK_GAMES)){
  const s=createThemeParkRound(id,{now:100});assert.ok(s.end>s.now&&s.end-s.now<=30000);
  assert.equal(s.score,0);assert.equal(s.done,false);
  advanceThemeParkRound(s,s.end+5);
  assert.deepEqual(s.result,{id,score:0,maxScore:s.def.maximum,won:false});
 }
});

test("Ring Toss tests both alignment and strength, grants six throws, and cannot score again",()=>{
 const s=createThemeParkRound("ring-toss");
 const stop=(targetKey,markerKey)=>{
  const start=s.now;
  while(Math.abs(ringTossTrack(s)[targetKey]-ringTossTrack(s)[markerKey])>.011){
   advanceThemeParkRound(s,s.now+5);assert.ok(s.now-start<=2000);
  }
  return themeParkAction(s,{type:"select"});
 };
 for(let i=0;i<6;i++){
  const before=s.score;
  stop("aimTarget","aim");assert.equal(s.phase,1);assert.equal(s.score,before);
  stop("powerTarget","power");assert.equal(s.phase,0);assert.equal(s.score,before+10);
 }
 assert.deepEqual(s.result,{id:"ring-toss",score:60,maxScore:60,won:true});
 assert.equal(themeParkAction(s,{type:"select"}),s.result);
 const fail=createThemeParkRound("ring-toss");themeParkAction(fail,{type:"select"});themeParkAction(fail,{type:"select"});
 assert.equal(fail.score,0);assert.equal(fail.attempt,1);
});

test("Water Jet Derby wins with sustained aim and loses with aim held away from the target",()=>{
 for(const aimDirectly of [true,false]){
  const s=createThemeParkRound("water-race");
  for(let ms=20;ms<=18000&&!s.done;ms+=20){
   const target=waterJetTarget(s,ms);
   themeParkAction(s,{type:"aim",value:aimDirectly?target:target>.5?0:1});advanceThemeParkRound(s,ms);
  }
  assert.equal(s.result.won,aimDirectly);
  if(aimDirectly)assert.equal(s.result.score,100);else assert.ok(s.result.score<45);
 }
 const s=createThemeParkRound("water-race");themeParkAction(s,{type:"steer",value:1});advanceThemeParkRound(s,100);assert.ok(s.aim>.55);
});

test("Lantern Reflex won't score early; quick, late, wrong and timed-out signals score correctly",()=>{
 const s=createThemeParkRound("lanterns",{random:()=>.61});
 themeParkAction(s,{type:"lantern",value:3});assert.equal(s.attempt,0);
 advanceThemeParkRound(s,500);assert.equal(s.target,3);themeParkAction(s,{type:"select"});assert.equal(s.score,2);
 advanceThemeParkRound(s,850);advanceThemeParkRound(s,1560);themeParkAction(s,{type:"lantern",value:3});assert.equal(s.score,3);
 advanceThemeParkRound(s,1910);themeParkAction(s,{type:"lantern",value:2});assert.equal(s.score,3);
 advanceThemeParkRound(s,2260);advanceThemeParkRound(s,3500);assert.equal(s.attempt,4);assert.equal(s.score,3);
 for(let n=0;n<4;n++){advanceThemeParkRound(s,s.now+350);themeParkAction(s,{type:"lantern",value:3});}
 assert.deepEqual(s.result,{id:"lanterns",score:11,maxScore:16,won:true});
});

function fakeDom(){
 const original=new Map();
 const set=(key,value)=>{original.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
 let document,now=100,seq=0;const frames=new Map();
 class Element extends EventTarget{
  constructor(tag){super();this.tagName=tag.toUpperCase();this.children=[];this.attrs=new Map();this.style={};this.dataset={};this.classes=new Set();this.classList={toggle:(key,on)=>on?this.classes.add(key):this.classes.delete(key)};this.textContent="";this.open=false;}
  append(...xs){xs.forEach(x=>{x.parentElement=this;this.children.push(x);});}
  setAttribute(key,value){this.attrs.set(key,value);}
  getAttribute(key){return this.attrs.get(key);}
  matches(selector){return selector.toLowerCase()===this.tagName.toLowerCase();}
  showModal(){this.open=true;}
  close(){if(this.open){this.open=false;this.dispatchEvent(new Event("close"));}}
  click(){if(!this.disabled)this.onclick?.();}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
  focus(){document.activeElement=this;}
  find(fn){return fn(this)?this:this.children.map(e=>e.find(fn)).find(Boolean);}
  getBoundingClientRect(){return {left:0,width:100};}
  setPointerCapture(){}
 }
 document={body:new Element("body"),head:new Element("head"),createElement:tag=>new Element(tag),getElementById:id=>document.body.find(e=>e.id===id)??document.head.find(e=>e.id===id),querySelector:selector=>selector==="dialog[open]"?document.body.find(e=>e.tagName==="DIALOG"&&e.open):null};
 set("document",document);set("performance",{now:()=>now});set("requestAnimationFrame",callback=>(frames.set(++seq,callback),seq));set("cancelAnimationFrame",id=>frames.delete(id));set("addEventListener",()=>{});set("removeEventListener",()=>{});
 return {tick(t){now=t;for(const [id,cb] of [...frames]){frames.delete(id);cb(t);}},restore(){for(const [k,v] of original){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}}};
}
test("booth entry supports keyboard, touch buttons and controller; replay and close report correctly",()=>{
 const dom=fakeDom();
 try{
  const reports=[],game={active:true},onFinish=r=>reports.push(r);
  assert.equal(openThemeParkGame(game,"ring-toss",{onFinish}),true);
  const ring=game.themeParkGame;
  assert.equal(openThemeParkGame(game,"water-race"),false);
  const pressKey=(dialog,key,code,target=dialog)=>{
   const e=new Event("keydown",{cancelable:true});Object.defineProperties(e,{key:{value:key},code:{value:code},target:{value:target}});
   dialog.dispatchEvent(e);
  };
  // Keyboard uses the same animate/throw controls as the rendered booth.
  pressKey(ring.dialog," ","Space");dom.tick(505);pressKey(ring.dialog," ","Space");
  assert.ok(ring.dialog.find(x=>x.textContent==="Throw ring"));
  dom.tick(870);pressKey(ring.dialog," ","Space");
  assert.equal(ring.dialog.find(x=>x.dataset.progress?.includes("rings thrown")).dataset.progress,"1 / 6 rings thrown");
  ring.controller({edge:n=>n===1});assert.equal(game.themeParkGame,null);assert.deepEqual(reports,[]);
  assert.ok(openThemeParkGame(game,"lanterns",{onFinish}));
  const lit=game.themeParkGame;
  lit.dialog.find(n=>n.textContent==="Start round").click(); // touch and mouse use the native button.
  dom.tick(1370);
  const lamp=lit.dialog.find(n=>n.classes.has("park-lit"));
  assert.ok(lamp);lamp.click();
  assert.equal(lit.dialog.find(x=>x.dataset.progress?.includes("signals")).dataset.progress,"1 / 8 signals");
  dom.tick(17000);assert.equal(reports.length,1);
  lit.controller({edge:n=>n===0}); // A starts a replay without closing the booth.
  assert.ok(lit.dialog.find(n=>n.textContent==="Playing…"));
  dom.tick(33000);assert.equal(reports.length,2);
  lit.dialog.close();assert.equal(game.themeParkGame,null);
  assert.ok(openThemeParkGame(game,"water-race",{onFinish}));
  const water=game.themeParkGame;
  water.controller({edge:n=>n===0});
  water.controller({x:1});
  dom.tick(33100);
  assert.ok(water.dialog.find(n=>n.className==="park-moving-marker").style.left>"50.0%");
  water.close();assert.equal(reports.length,2);
 }finally{dom.restore();}
});
