import test from "node:test";
import assert from "node:assert/strict";
import {mountPrincessTGComputerAccount} from "../rpg/script/computer-princesstg-account.js";
import {computerYouTubeEmbed,mountComputerWebBrowser} from "../rpg/script/computer-web-browser.js";
class Element{
 constructor(tag,text=""){this.tagName=tag.toUpperCase();this.textContent=text;this.children=[];this.events={};this.dataset={};this.style={};this.value="";this.attrs={};}
 append(...c){this.children.push(...c);}
 setAttribute(k,v){this.attrs[k]=v;}
 removeAttribute(k){delete this[k];}
 addEventListener(k,fn){this.events[k]=fn;}
 reportValidity(){return true;}
 focus(){this.focused=true;}
 remove(){this.removed=true;}
 find(fn){return fn(this)?this:this.children.map(c=>c.find(fn)).find(Boolean);}
}
globalThis.document={createElement:tag=>new Element(tag)};
const tick=()=>new Promise(r=>setImmediate(r));
test("PrincessTG login clears the password and closes a separate session",async()=>{
 const root=new Element("div"),calls=[];
 const account=mountPrincessTGComputerAccount(root,{createSession:async()=>({
  async signIn(email,password){calls.push([email,password]);return {name:"Tester",email,verified:true};},
  async dispose(){calls.push("closed");}
 })});
 const form=root.find(e=>e.tagName==="FORM"),email=root.find(e=>e.type==="email"),password=root.find(e=>e.type==="password");
 email.value="test@example.test";password.value="example-only";
 form.events.submit({preventDefault(){}});
 assert.equal(password.value,"");await tick();
 assert.deepEqual(calls,[["test@example.test","example-only"]]);
 assert.ok(root.find(e=>e.textContent==="Tester · test@example.test · Email verified"));
 assert.equal(form.hidden,true);account.dispose();await tick();
 assert.equal(calls.at(-1),"closed");
});
test("closing during sign-in disposes the session after it finishes",async()=>{
 const root=new Element("div");let finish,disposed=0;
 const account=mountPrincessTGComputerAccount(root,{createSession:async()=>({
  signIn:()=>new Promise(r=>finish=r),dispose:()=>{disposed++;}
 })});
 root.find(e=>e.type==="email").value="test@example.test";root.find(e=>e.type==="password").value="example-only";
 root.find(e=>e.tagName==="FORM").events.submit({preventDefault(){}});
 await tick();account.dispose();finish({email:"test@example.test",verified:true});await tick();
 assert.equal(disposed,1);assert.equal(root.find(e=>e.textContent.includes("Email verified")),undefined);
});
test("YouTube links route only exact public video URLs to the official player",()=>{
 for(const url of ["https://youtube.com/watch?v=M7lc1UVf-VE","https://youtu.be/M7lc1UVf-VE","https://m.youtube.com/shorts/M7lc1UVf-VE","https://www.youtube.com/live/M7lc1UVf-VE"]){
  assert.equal(computerYouTubeEmbed(url),"https://www.youtube-nocookie.com/embed/M7lc1UVf-VE");
 }
 for(const url of ["https://youtube.com","https://youtube.com.evil.test/watch?v=M7lc1UVf-VE","https://youtube.com@evil.org/watch?v=M7lc1UVf-VE","https://youtube.com/watch?v=bad","https://accounts.google.com/"]){
  assert.equal(computerYouTubeEmbed(url),null);
 }
});
test("PTGInternet hides first-party sign-in on YouTube and stays out of the ordinary preview frame",()=>{
 const root=new Element("main");
 const stop=mountComputerWebBrowser(root);
 const account=root.find(e=>e.dataset.controllerKey==="computer-web-princesstg-sign-in");
 const iframe=root.find(e=>e.title==="Isolated website preview"),video=root.find(e=>e.title==="YouTube video player");
 assert.equal(account.hidden,false);
 account.events.click();assert.equal(iframe.hidden,true);
 assert.ok(root.find(e=>e.type==="password"));
 root.find(e=>e.dataset.controllerKey==="computer-web-youtube").events.click();
 assert.equal(account.hidden,true);assert.equal(video.hidden,true);assert.equal(iframe.hidden,true);
 const address=root.find(e=>e.dataset.controllerKey==="computer-web-address");
 address.value="https://youtu.be/M7lc1UVf-VE";
 root.find(e=>e.tagName==="FORM").events.submit({preventDefault(){}});
 assert.equal(video.src,"https://www.youtube-nocookie.com/embed/M7lc1UVf-VE");assert.equal(video.hidden,false);
 assert.equal(iframe.hidden,true);stop();assert.equal(video.src,undefined);
});
