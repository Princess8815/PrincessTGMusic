import assert from "node:assert/strict";
import test from "node:test";
import {
  THEME_PARK_GAMES,createThemeParkRound,advanceThemeParkRound,
  ringTossTrack,waterJetTarget,themeParkAction,openThemeParkGame,midwayPointerAction,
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
  constructor(tag){super();this.tagName=tag.toUpperCase();this.children=[];this.attrs=new Map();this.style={};this.dataset={};this.classes=new Set();this.classList={toggle:(key,on)=>on?this.classes.add(key):this.classes.delete(key),add:key=>this.classes.add(key),remove:key=>this.classes.delete(key)};this.textContent="";this.open=false;}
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
  getBoundingClientRect(){return {top:0,left:0,width:100,height:100};}
  setPointerCapture(){}
 }
 document={body:new Element("body"),head:new Element("head"),createElement:tag=>new Element(tag),getElementById:id=>document.body.find(e=>e.id===id)??document.head.find(e=>e.id===id),querySelector:selector=>selector==="dialog[open]"?document.body.find(e=>e.tagName==="DIALOG"&&e.open):null};
 set("document",document);set("performance",{now:()=>now});set("requestAnimationFrame",callback=>(frames.set(++seq,callback),seq));set("cancelAnimationFrame",id=>frames.delete(id));set("addEventListener",()=>{});set("removeEventListener",()=>{});
 return {tick(t){now=t;for(const [id,cb] of [...frames]){frames.delete(id);cb(t);}},restore(){for(const [k,v] of original){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}}};
}

test("midway sessions stay on the same map without a modal and give controls back",()=>{
 const dom=fakeDom(),reports=[];
 try{
  const screen=document.createElement("main"),canvas=document.createElement("canvas");
  document.body.append(screen);screen.append(canvas);
  const scene={id:"outside",tileSize:48,parkourSurfaceAt:()=>6},player={mapId:"outside",x:90,y:120},renderer={mode:"third",yaw:1.7,pitch:.12};
  const game={active:true,screen,canvas,scene,player,renderer};
  const booth={id:"park-game-ring-toss",x:2,y:4};
  const opts={booth,stand:{x:2.5,z:6.15},now:()=>performance.now(),random:()=>.61,onFinish:x=>reports.push(x)};
  const key=(key,repeat=false)=>({key,repeat});
  assert.ok(openThemeParkGame(game,"ring-toss",opts));
  assert.ok(!document.querySelector("dialog[open]"));
  assert.equal(game.scene,scene);assert.equal(player.mapId,"outside");assert.equal(renderer.mode,"first");
  assert.equal(player.parkMidwayView.y,6);assert.equal(player.parkMidwayView.boothId,booth.id);
  const ring=game.themeParkGame;
  ring.keyDown(key(" "));dom.tick(505);ring.tick(performance.now());ring.keyDown(key(" "));
  assert.equal(ring.view.round.phase,1);
  dom.tick(870);ring.keyDown(key(" "));
  assert.equal(ring.view.round.attempt,1);assert.ok(ring.view.round.lastThrow.at>=870);
  assert.equal(openThemeParkGame(game,"water-race",opts),false);
  ring.controller({edge:n=>n===1});
  assert.equal(game.themeParkGame,null);assert.equal(player.parkMidwayView,undefined);
  assert.equal(renderer.mode,"third");assert.equal(renderer.yaw,1.7);assert.deepEqual(reports,[]);
  assert.ok(openThemeParkGame(game,"lanterns",{...opts,booth:{...booth,id:"park-game-lanterns"}}));
  const lanterns=game.themeParkGame;
  lanterns.controller({edge:n=>n===0});dom.tick(1370);lanterns.tick(performance.now());
  assert.equal(lanterns.view.round.target,3);
  lanterns.keyDown(key("4"));
  assert.equal(lanterns.view.round.score,2);assert.equal(lanterns.view.round.lastHit.index,3);
  dom.tick(17000);lanterns.tick(performance.now());lanterns.tick(performance.now());
  assert.equal(reports.length,1);
  lanterns.controller({edge:n=>n===7});dom.tick(34000);lanterns.tick(performance.now());
  assert.equal(reports.length,2);
  game.dying=true;
  assert.equal(lanterns.tick(performance.now()),false);assert.equal(game.themeParkGame,null);
  game.dying=false;
  assert.ok(openThemeParkGame(game,"water-race",{...opts,booth:{...booth,id:"park-game-water-race"}}));
  const water=game.themeParkGame;
  water.hud.find(e=>e.textContent==="Start round").click();
  water.controller({x:1});dom.tick(34100);water.tick(performance.now());
  assert.ok(water.view.round.aim>.55);
  water.controller({x:0});water.keyDown(key("a"));dom.tick(34200);water.tick(performance.now());
  assert.ok(water.view.round.aim<.55);
  water.keyUp(key("a"));water.keyDown(key("Escape"));assert.equal(game.themeParkGame,null);
  assert.equal(reports.length,2);
 }finally{dom.restore();}
});
test("a click directly on a projected physical lantern chooses the matching lamp",async()=>{
 const T=await import("../rpg/vendor/three/three.module.min.js"),cam=new T.PerspectiveCamera(65,1.6,.025,80);
 cam.position.set(2.5,7.05,6.15);cam.lookAt(2.5,6.91,4);cam.updateMatrixWorld(true);
 const g={renderer:{view:{T,perspective:cam,shown:true}},canvas:{getBoundingClientRect:()=>({left:20,top:50,width:640,height:400})}};
 const booth={x:2.5,y:6,z:4.5},q=new T.Vector3(booth.x+.84,7.05,booth.z-.16).project(cam);
 const e={clientX:20+(q.x+1)*320,clientY:50+(1-q.y)*200};
 assert.deepEqual(midwayPointerAction(g,booth,"lanterns",e),{type:"lantern",value:4});
 assert.equal(midwayPointerAction(g,booth,"lanterns",{clientX:1,clientY:1}),null);
 assert.equal(midwayPointerAction(g,booth,"water-race",{clientX:340,clientY:257}).type,"aim");
});
