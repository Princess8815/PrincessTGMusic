import test from "node:test";import assert from "node:assert/strict";
import {leftHandModel,leftHandPose,syncLeftHand} from "../rpg/script/first-person-hands-3d.js";
class Group{constructor(){this.children=[];this.position={set:(...v)=>this.xyz=v};this.rotation={set:(...v)=>this.angles=v};}add(o){o.removeFromParent();o.parent=this;this.children.push(o);}removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(o=>o!==this);this.parent=null;}}traverse(f){f(this);for(const c of this.children)c.traverse(f);}}
test("left hand has palm, wrist, forearm and digits; glove covers grasp",()=>{const rows=[],add=(...args)=>{rows.push(args);return {rotation:{}}};leftHandModel(add,0xe991b4,null,true);assert.ok(rows.length>=7);assert.ok(rows.some(r=>r[3]<-.15&&r[6]>.4));assert.ok(rows.some(r=>r[3]>.04&&r[4]>.05));const armored=[];leftHandModel((...r)=>armored.push(r),0xe991b4,{id:"steel_gloves"},true);assert.ok(armored.some(r=>r.at(-1)==="metal"));assert.ok(armored.length>rows.length);});
test("left hand, supply and shield share the animated grip and never duplicate",()=>{const view={T:{Group},hand:new Group()},appearance={skin:"#e991b4",gear:{}},shrimp={id:"cooked_shrimp"},shield={id:"steel_shield"};const build=(g)=>g.add(new Group()),calls=[build,build,build];const a=syncLeftHand(view,appearance,shrimp,null,{},true,...calls);assert.equal(a.parent,view.hand);assert.equal(a.children.length,2);assert.deepEqual(a.children[1].xyz,[.01,-.07,.015]);assert.deepEqual(a.children[1].angles,[0,-.12,.10]);const b=syncLeftHand(view,appearance,shrimp,null,{handY:.03},true,...calls);assert.equal(a,b);assert.ok(b.xyz[1]>-.49);const c=syncLeftHand(view,appearance,null,shield,{},false,...calls);assert.notEqual(c,a);assert.equal(c.children.length,2);assert.equal(view.hand.children.length,1);assert.equal(a.parent,null);const d=syncLeftHand(view,appearance,null,null,{},false,...calls);assert.equal(d.children.length,1);assert.ok(d.xyz[1]<c.xyz[1]);assert.equal(view.hand.children.length,1);assert.ok(leftHandPose({},true).x<0);});

test("right palm stays comfortably inside first-person view with or without a weapon",async()=>{
 const {rightHandModel,rightHandPose}=await import("../rpg/script/first-person-hands-3d.js");
 const pose=rightHandPose();
 for(const occupied of [false,true]){
  const pieces=[];rightHandModel((...p)=>pieces.push(p),"#f392b2",{id:"bronze_gloves"},occupied);
  assert.ok(pieces.length>=8);
  const palms=pieces.slice(-5),bottom=Math.tan(65*Math.PI/360);
  for(const [, , ,y,z, ,h] of palms)assert.ok(pose.y+y-h/2>-(Math.abs(pose.z+z)*bottom));
 }
 assert.equal(rightHandPose({},true).y,-.19);
});
