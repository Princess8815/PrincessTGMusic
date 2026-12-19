import test from "node:test";
import assert from "node:assert/strict";
import { mountWillowfinVoiceGuide, willowfinVoiceFile } from "../rpg/script/willowfin-voice-guide.js";
class El extends EventTarget {
  constructor(ownerDocument) { super(); Object.assign(this,{ownerDocument,children:[],paused:true,isConnected:true}); }
  append(...c) { this.children.push(...c); }
  get lastElementChild() { return this.children.at(-1); }
  setAttribute() {}
  hasAttribute(name) { return Boolean(this[name]); }
  closest(selector) { return selector === "dialog" ? this.dialog : null; }
  contains(child) { return this.children.includes(child); }
  play() { if (this.blocked) return Promise.reject(Error("unavailable")); this.paused=false; this.dispatchEvent(new Event("playing")); return Promise.resolve(); }
  pause() { this.paused=true; this.dispatchEvent(new Event("pause")); }
  remove() {}
  click() { this.dispatchEvent(new Event("click")); }
}
test("selects recordings safely", () => {
  assert.equal(willowfinVoiceFile("farming"),"willowfin-farming-guide.mp3");
  assert.equal(willowfinVoiceFile("controls","playstation"),"willowfin-playstation-controls.mp3");
  assert.equal(willowfinVoiceFile("controls","bad"),"willowfin-keyboard-controls.mp3");
  assert.equal(willowfinVoiceFile("constructor"),null);
});
test("plays only on demand and releases ducking on pause, close, and removal", async () => {
  let mutate;
  const doc = {baseURI:"https://example.test/rpg/index.html",createElement:()=>new El(doc),defaultView:{MutationObserver:class{constructor(cb){mutate=cb;} observe(){} disconnect(){}}}};
  const container=new El(doc);
  container.dialog=new El(doc);
  const duck=[];
  const game={audio:{setNarrationActive:(v)=>duck.push(v)}};
  const guide=mountWillowfinVoiceGuide(container,game,{chapter:"controls",inputMode:"xbox",assetBase:"./assets/tutorial/"});
  const [,play,,audio,status]=guide.element.children;
  assert.deepEqual(duck,[]);
  play.click();
  assert.match(audio.src,/willowfin-xbox-controls.mp3$/);
  assert.equal(mountWillowfinVoiceGuide(container,game),guide);
  mutate();
  assert.equal(audio.paused,false);
  audio.pause();
  await audio.play();
  container.dialog.dispatchEvent(new Event("close"));
  assert.deepEqual(duck,[true,false,true,false]);
  assert.equal(audio.hidden,true);
  audio.blocked=true;
  play.click();
  await Promise.resolve();
  assert.match(status.textContent,/still read/);
  audio.blocked=false;
  play.click();
  container.isConnected=false;
  mutate();
  assert.deepEqual(duck,[true,false,true,false,true,false]);
});
test("changing chapters replaces current playback but never starts unattended audio", () => {
  const doc = {baseURI:"https://example.test/rpg/index.html",createElement:()=>new El(doc)};
  const root = new El(doc);
  const guide=mountWillowfinVoiceGuide(root,{}, {chapter:"controls",inputMode:"xbox"});
  const [chapter,play,,audio]=guide.element.children;
  chapter.value="farming"; chapter.dispatchEvent(new Event("change"));
  assert.equal(audio.hidden,true);
  play.click();
  assert.match(audio.src,/willowfin-farming-guide.mp3$/);
  chapter.value="smithing"; chapter.dispatchEvent(new Event("change"));
  assert.equal(audio.paused,false);
  assert.match(audio.src,/willowfin-smithing-guide.mp3$/);
  audio.pause();
  chapter.value="arrival"; chapter.dispatchEvent(new Event("change"));
  assert.equal(audio.hidden,true);
});
