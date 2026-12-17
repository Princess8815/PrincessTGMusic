import test from "node:test";
import assert from "node:assert/strict";
import {guardOpeningMedia,openingMediaInForeground} from "../rpg/script/willowfin-tutorial.js";

test("intro stops on blur, hide, navigation or close and never resumes on focus",()=>{
 const doc=new EventTarget(),win=new EventTarget(),dialog=new EventTarget(),video=new EventTarget();
 let focused=true,pauses=0;
 doc.hidden=false;doc.hasFocus=()=>focused;video.paused=false;
 video.pause=()=>{video.paused=true;pauses++;};
 guardOpeningMedia(video,doc,win,dialog);
 assert.equal(openingMediaInForeground(doc),true);
 focused=false;win.dispatchEvent(new Event("blur"));assert.equal(pauses,1);
 focused=true;win.dispatchEvent(new Event("focus"));assert.equal(video.paused,true);
 doc.hidden=true;doc.dispatchEvent(new Event("visibilitychange"));
 video.paused=false;video.dispatchEvent(new Event("playing"));assert.equal(pauses,2);
 video.paused=false;win.dispatchEvent(new Event("pagehide"));assert.equal(pauses,3);
 video.paused=false;dialog.dispatchEvent(new Event("close"));assert.equal(pauses,4);
 video.paused=false;win.dispatchEvent(new Event("blur"));assert.equal(pauses,4);
});

test("zero music hard-mutes the music bus and prevents new score after a scene change",async()=>{
 globalThis.window={};globalThis.document={hidden:false};
 const {RpgAudio}=await import("../rpg/script/audio.js");
 const musicEvents=[];let faded=0,musicScheduled=0,ambientScheduled=0;
 const audio=new RpgAudio(),bus=events=>({gain:{cancelScheduledValues(){},setValueAtTime(v){events.push(["exact",v]);},setTargetAtTime(v){events.push(["ramp",v]);}}});
 audio.context={state:"running",currentTime:3};
 audio.musicBus=bus(musicEvents);audio.effectsBus=bus([]);audio.ambienceBus=bus([]);
 audio.titleScore={fadeOut(){faded++;},update(){musicScheduled++;}};
 audio.scheduleAmbience=()=>ambientScheduled++;audio.scheduleAnimalIdle=()=>{};
 audio.playMusicStep=()=>musicScheduled++;
 audio.setVolumes(0,.7,.45);
 assert.deepEqual(musicEvents,[["exact",0]]);assert.equal(faded,1);
 audio.schedule();audio.soundscape="combat";audio.schedule();
 assert.equal(musicScheduled,0);assert.equal(ambientScheduled,2);
 audio.setNarrationActive(true);assert.deepEqual(musicEvents.at(-1),["exact",0]);
 audio.setVolumes(.5,.7,.45);audio.schedule();assert.ok(musicScheduled>0);
});
