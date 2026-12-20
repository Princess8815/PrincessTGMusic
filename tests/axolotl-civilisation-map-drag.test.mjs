import test from "node:test";
import assert from "node:assert/strict";
import {mountMapDrag} from "../script/axolotl-civilisation-map-drag.mjs";
function fake(view=new EventTarget(),getStep){
 const ownerDocument=new EventTarget();
 ownerDocument.defaultView=view;
 const grid=new EventTarget(), offsets=[];
 let captured=null;
 Object.assign(grid,{ownerDocument,dataset:{},firstElementChild:{getBoundingClientRect:()=>({width:40,height:30})},
   setPointerCapture:id=>{captured=id;},hasPointerCapture:id=>captured===id,releasePointerCapture:()=>{captured=null;}});
 const emit=(target,type,extra={})=>{
   const event=Object.assign(new Event(type,{cancelable:true}),{button:0,isPrimary:true,pointerId:1,pointerType:"mouse",clientX:100,clientY:100},extra);
   target.dispatchEvent(event);return event;
 };
 const dispose=mountMapDrag(grid,{pan:(x,y)=>offsets.push([x,y]),getStep});
 return {doc:ownerDocument,grid,offsets,emit,dispose,capture:()=>captured};
}
test("drags starting on tiles pan continuously, retain fractional distance, and suppress the resulting click",()=>{
 const f=fake();
 f.emit(f.grid,"pointerdown",{targetTile:true});
 f.emit(f.doc,"pointermove",{clientX:57,clientY:100});
 assert.deepEqual(f.offsets,[[1,0]]);
 assert.equal(f.capture(),1);
 assert.ok("mapDragging" in f.grid.dataset);
 f.emit(f.doc,"pointermove",{clientX:42,clientY:63});
 assert.deepEqual(f.offsets,[[1,0],[0,1]]);
 f.emit(f.doc,"pointermove",{clientX:10,clientY:62});
 assert.deepEqual(f.offsets,[[1,0],[0,1],[1,0]]);
 f.emit(f.doc,"pointerup",{clientX:10,clientY:62});
 assert.equal(f.capture(),null);
 assert.equal(f.grid.dataset.mapDragging,undefined);
 assert.equal(f.emit(f.grid,"click",{detail:0}).defaultPrevented,false,"keyboard activation is never eaten");
 assert.equal(f.emit(f.grid,"click",{detail:1}).defaultPrevented,true);
 f.emit(f.grid,"pointerdown");
 f.emit(f.doc,"pointerup",{clientX:98,clientY:101});
 assert.equal(f.emit(f.grid,"click",{detail:1}).defaultPrevented,false);
 f.dispose();
 assert.equal(f.grid.dataset.mapDraggable,undefined);
});
test("touch drag captures only the active pointer and safely releases on cancellation",()=>{
 const f=fake();
 f.emit(f.grid,"pointerdown",{pointerType:"touch"});
 f.emit(f.doc,"pointermove",{pointerId:2,clientX:1,clientY:1});
 assert.deepEqual(f.offsets,[]);
 const drag=f.emit(f.doc,"pointermove",{pointerType:"touch",clientY:134});
 assert.ok(drag.defaultPrevented);
 assert.deepEqual(f.offsets,[[0,-1]]);
 f.emit(f.doc,"pointercancel",{pointerType:"touch"});
 assert.equal(f.capture(),null);
 assert.equal(f.grid.dataset.mapDragging,undefined);
 assert.equal(f.emit(f.grid,"click",{detail:1}).defaultPrevented,true);
 f.dispose();
 f.emit(f.grid,"pointerdown");
 f.emit(f.doc,"pointermove",{clientY:-100});
 assert.deepEqual(f.offsets,[[0,-1]]);
});

test("a burst of touch movement pans once per frame and flushes the final movement on release",()=>{
 const owner=new EventTarget();let scheduled=null,pitchReads=0;
 owner.requestAnimationFrame=cb=>{scheduled=cb;return 1;};
 owner.cancelAnimationFrame=()=>{scheduled=null;};
 const f=fake(owner,()=>{pitchReads++;return {x:40,y:30};});
 f.emit(f.grid,"pointerdown",{pointerType:"touch"});
 f.emit(f.doc,"pointermove",{pointerType:"touch",clientX:58});
 f.emit(f.doc,"pointermove",{pointerType:"touch",clientX:18});
 assert.deepEqual(f.offsets,[]);
 scheduled();
 assert.deepEqual(f.offsets,[[2,0]]);
 f.emit(f.doc,"pointerup",{pointerType:"touch",clientX:-23});
 assert.deepEqual(f.offsets,[[2,0],[1,0]]);
 assert.equal(pitchReads,1);
 assert.equal(scheduled,null);
});
