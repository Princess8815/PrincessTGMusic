import test from "node:test";
import assert from "node:assert/strict";
import {mountComputerYouTube} from "../rpg/script/computer-youtube-search.js";
class El{
 constructor(tag,value){this.tag=tag;this.textContent=value;this.children=[];this.dataset={};this.events={};this.style={};}
 append(...kids){this.children.push(...kids);}
 replaceChildren(...kids){this.children=kids;}
 setAttribute(){}
 addEventListener(name,fn){this.events[name]=fn;}
 focus(){}
 remove(){}
 find(fn){return fn(this)?this:this.children.map(el=>el.find(fn)).find(Boolean);}
}
globalThis.document={createElement:tag=>new El(tag)};
test("controller-ready search lists safe selectable videos",async()=>{
 const root=new El("section"),queries=[],opened=[];
 const ui=mountComputerYouTube(root,{openVideo:id=>opened.push(id),search:async q=>{queries.push(q);return [{id:"M7lc1UVf-VE",title:"Axolotl care",channel:"Creator"},{id:"<bad>",title:"Rejected"}];}});
 const field=root.find(e=>e.tag==="input"),form=root.find(e=>e.tag==="form");
 assert.equal(field.dataset.controllerKeyboard,"computer-address");
 field.value=" axolotl ";await form.events.submit({preventDefault(){}});
 assert.deepEqual(queries,["axolotl"]);
 assert.equal(root.find(e=>e.tag==="ul").children.length,1);
 root.find(e=>e.dataset.controllerKey==="ptg-youtube-M7lc1UVf-VE").events.click();assert.deepEqual(opened,["M7lc1UVf-VE"]);
 ui.dispose();
});
test("server errors keep paste-to-watch available",async()=>{
 const root=new El("section");
 mountComputerYouTube(root,{search:async()=>{throw Object.assign(new Error(),{code:"functions/unauthenticated"});}});
 root.find(e=>e.tag==="input").value="axolotl";
 await root.find(e=>e.tag==="form").events.submit({preventDefault(){}});
 assert.ok(root.find(e=>e.textContent?.includes("Pasted video links still work")));
});
