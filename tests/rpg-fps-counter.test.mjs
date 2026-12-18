import test from "node:test";
import assert from "node:assert/strict";
import {mountFpsCounter,FPS_PREF} from "../rpg/script/fps-counter.js";
function ui(){
 const input=new EventTarget(),output={hidden:true,textContent:"FPS: measuring"};
 return {input,output};
}
test("the gameplay counter starts on, can be switched off, and remembers off on reload",()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const {input,output}=ui(),counter=mountFpsCounter(input,output,storage);
 assert.equal(input.checked,true);assert.equal(output.hidden,false);
 counter.sample(59.6);assert.equal(output.textContent,"60 FPS");
 input.checked=false;input.dispatchEvent(new Event("change"));
 assert.equal(counter.enabled,false);assert.equal(output.hidden,true);assert.equal(values.get(FPS_PREF),"off");
 counter.sample(5);assert.equal(output.textContent,"60 FPS");
 const second=ui(),reloaded=mountFpsCounter(second.input,second.output,storage);
 assert.equal(second.output.hidden,true);
 second.input.checked=true;second.input.dispatchEvent(new Event("change"));reloaded.sample(27);
 assert.equal(second.output.hidden,false);assert.equal(second.output.textContent,"27 FPS");assert.equal(values.get(FPS_PREF),"on");
});
test("blocked storage still allows toggling and no valid sample displays measuring",()=>{
 const {input,output}=ui(),counter=mountFpsCounter(input,output,{getItem(){throw Error("unavailable");},setItem(){throw Error("unavailable");}});
 counter.sample(NaN);assert.equal(counter.enabled,true);assert.equal(output.textContent,"FPS: measuring");
 input.checked=false;input.dispatchEvent(new Event("change"));assert.equal(output.hidden,true);
});

test("the world view publishes measured 3D and 2D fallback frame rates",async()=>{
 const {WorldView}=await import("../rpg/script/world-view-3d.js");
 const {input,output}=ui(),view=Object.assign(Object.create(WorldView.prototype),{view:{frameStats:{fps:51}},fpsCounter:mountFpsCounter(input,output,{getItem:()=>null})});
 view.publishFps(0,true);assert.equal(output.textContent,"51 FPS");
 view.publishFps(1,false);assert.equal(output.textContent,"FPS: measuring");
 for(let n=1;n<=120;n++)view.publishFps(1+n/60,false);
 assert.equal(output.textContent,"60 FPS");
});
