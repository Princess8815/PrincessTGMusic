import test from "node:test";
import assert from "node:assert/strict";
import {readRpgChatProfile} from "../workers/site-chat/rpg-chat-name.mjs";
import {rpgChatPortrait} from "../script/rpg-chat-portrait.mjs";
test("profile reads only approved fields from the authenticated user's save and no redirect",async(t)=>{
 t.mock.method(globalThis,"fetch",async(url,init)=>{
  const path=new URL(url);
  assert.equal(path.pathname,"/v1/projects/music-and-poetry/databases/(default)/documents/users/current-player/rpgSaves/character");
  assert.equal(init.redirect,"manual");
  assert.equal(init.headers.Authorization,"Bearer test-not-a-key");
  const keys=path.searchParams.getAll("mask.fieldPaths");
  assert.ok(keys.includes("state.character.name")&&keys.includes("state.character.skin"));
  for(const unsafe of ["state","state.stats","state.character","state.character.pronouns","state.bank","state.character.gear"]){assert.ok(!keys.includes(unsafe));}
  const appearance={name:{stringValue:"Puddle"},skin:{stringValue:"#535caa"},blush:{booleanValue:false},pronouns:{stringValue:"private"}};
  return Response.json({fields:{state:{mapValue:{fields:{character:{mapValue:{fields:appearance}}}}}}});
 });
 const profile=await readRpgChatProfile("music-and-poetry","current-player","test-not-a-key");
 assert.equal(profile.name,"Puddle");
 assert.equal(profile.portrait.skin,"#535caa");
 assert.equal(profile.portrait.blush,false);
 assert.ok(!Object.hasOwn(profile.portrait,"pronouns"));
});
test("lightweight portrait matches allowed colors and has no executable nodes or attributes",()=>{
 const document={createElementNS(ns,name){assert.equal(ns,"http://www.w3.org/2000/svg");return {name,attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v;},append(n){this.children.push(n);}};}};
 const model={skin:"#224455",gills:"#aabbcc",head:"Crown",accessoryColor:"#bbaa11",eyes:"Sleepy",face:"Square glasses"};
 const svg=rpgChatPortrait(document,model);
 assert.equal(svg.attributes["aria-hidden"],"true");
 assert.ok(svg.children.some(n=>n.attributes.fill==="#224455"));
 assert.ok(svg.children.some(n=>n.attributes.fill==="#aabbcc"));
 assert.ok(svg.children.some(n=>n.name==="path"&&n.attributes.fill==="#bbaa11"));
 assert.ok(svg.children.some(n=>n.name==="rect"&&n.attributes.stroke==="#bbaa11"));
 for(const n of svg.children){assert.ok(["ellipse","rect","path"].includes(n.name));assert.ok(Object.keys(n.attributes).every(k=>!/^on|href/.test(k)));}
});
