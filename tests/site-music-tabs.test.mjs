import test from "node:test";
import assert from "node:assert/strict";
import {createMusicTabs,MUSIC_COMMAND_KEY} from "../script/site-music-tabs.mjs";
const transport=()=>{
  const storage=new Map(),hosts=[],queue=[];
  function window(){
    const host=new EventTarget();hosts.push(host);
    function send(key,value){
      for(const h of hosts)if(h!==host)queue.push(()=>h.dispatchEvent(Object.assign(new Event("storage"),{key,newValue:value})));
    }
    host.localStorage={
      getItem:k=>storage.get(k)??null,
      setItem:(k,v)=>{storage.set(k,v);send(k,v);},
      removeItem:k=>{storage.delete(k);send(k,null);},
    };
    return host;
  }
  return {window,flush(){while(queue.length)queue.shift()();}};
};
function source(bus,title){
  let playing=false,lost=0;
  const owner=bus.bind({title:()=>title,isPlaying:()=>playing,pause:()=>{playing=false;},
    resume:()=>{playing=true;owner.update();},yield:()=>{playing=false;lost++;}});
  return {start:()=>{playing=true;owner.claim();},get playing(){return playing;},get lost(){return lost;},owner};
}
test("a second site tab controls the original stream without taking ownership",()=>{
  const t=transport(), first=createMusicTabs(t.window()), second=createMusicTabs(t.window());
  const a=source(first,"First song");
  a.start();t.flush();
  assert.equal(second.state().title,"First song");
  second.send("pause");t.flush();
  assert.equal(a.playing,false);assert.equal(second.state().playing,false);
  second.send("resume");t.flush();
  assert.equal(a.playing,true);assert.equal(second.state().playing,true);
  assert.ok(a.owner.owns());assert.equal(a.lost,0);
});
test("the newest play wins, late events cannot reclaim control, and closing clears the controls",()=>{
  const t=transport(), w1=t.window(), w2=t.window();
  const s1=createMusicTabs(w1),s2=createMusicTabs(w2);
  const a=source(s1,"Catalog"),b=source(s2,"Radio");
  a.start();b.start();t.flush();
  assert.equal(a.playing,false);assert.equal(a.lost,1);assert.equal(b.playing,true);
  a.owner.update(true);a.owner.release();
  assert.equal(s1.state().title,"Radio");
  w1.localStorage.setItem(MUSIC_COMMAND_KEY,"not a command");t.flush();
  assert.equal(b.playing,true);
  w2.dispatchEvent(new Event("pagehide"));t.flush();
  assert.equal(b.playing,false);assert.equal(s1.state(),null);
});
test("expired state hides controls if a browser kills the original tab without pagehide",()=>{
  let now=10;
  const t=transport(), first=createMusicTabs(t.window(),{now:()=>now}),second=createMusicTabs(t.window(),{now:()=>now});
  source(first,"Station").start();
  assert.ok(second.state());
  now+=181_000;
  assert.equal(second.state(),null);
});
