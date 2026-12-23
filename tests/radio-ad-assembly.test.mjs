import test from "node:test";
import assert from "node:assert/strict";
import {normalizeAdPcm,adAssemblyFrames,assembleAdWav,AD_SAMPLE_RATE} from "../script/radio-ad-assembly.js";
import {broadcastAssetGates} from "../script/radio-broadcast-assets.js";
import {STATIC_RADIO_ADS,adSegment} from "../rpg/script/radio-ad-library.js";
import {wallTime} from "../rpg/script/radio-show-schedule.js";
test("WAV assembly concatenates decoded mono/stereo pieces in order without overlap",async()=>{
 const first=normalizeAdPcm({sampleRate:8000,channels:[new Float32Array(8000).fill(.5)]});
 const second=normalizeAdPcm({sampleRate:44100,channels:[new Float32Array(44100).fill(-.5),new Float32Array(44100).fill(.25)]});
 const out=assembleAdWav([first,second]),v=new DataView(await out.blob.arrayBuffer());
 assert.equal(out.durationSeconds,2);assert.equal(out.blob.type,"audio/wav");assert.equal(v.getUint32(0),0x52494646);assert.equal(v.getUint16(22,true),2);assert.equal(v.getUint32(24,true),AD_SAMPLE_RATE);assert.equal(v.getUint32(40,true),AD_SAMPLE_RATE*4*2);
 assert.equal(v.getInt16(44,true),16384);assert.equal(v.getInt16(46,true),16384);
 const end=44+AD_SAMPLE_RATE*4;assert.equal(v.getInt16(end-4,true),16384);assert.equal(v.getInt16(end,true),-16384);assert.equal(v.getInt16(end+2,true),8192);
 assert.equal(out.blob.size,44+AD_SAMPLE_RATE*4*2);
 const inverted=assembleAdWav([second,first]),iv=new DataView(await inverted.blob.arrayBuffer());assert.equal(iv.getInt16(44,true),-16384);assert.equal(iv.getInt16(end,true),16384);
});
test("assembly validates minimum, total duration and number of pieces",()=>{
 const tiny=normalizeAdPcm({sampleRate:8000,channels:[new Float32Array(80)]});
 assert.throws(()=>assembleAdWav([tiny]),/at least one second/);
 assert.throws(()=>adAssemblyFrames(Array(41).fill(tiny)),/40 audio pieces/);
 const large=normalizeAdPcm({sampleRate:8000,channels:[new Float32Array(8000*46)]});
 assert.throws(()=>assembleAdWav([large,large]),/90 seconds/);
 assert.throws(()=>normalizeAdPcm({sampleRate:8000,channels:[new Float32Array(1),new Float32Array(2)]}),/mono or stereo/);
});
test("saved commercial gate stays private, scheduled show retains access when regular rotation stops, unpublish revokes",()=>{
 const at=wallTime("2027-01-04","10:00","America/Chicago"),now=at-86400000;
 const ad={id:"ad-library1234",path:"radio-shows/library1234.mp3",title:"Private commercial",durationSeconds:15,stations:[]};
 const show={id:"show-adgate123",title:"Ad show",segments:[adSegment(ad),adSegment(STATIC_RADIO_ADS[0])],airings:[{station:"metal",zone:"America/Chicago",date:"2027-01-04",time:"10:00",repeat:"once"}],pools:{metal:[]},effectiveFrom:now};
 assert.equal(broadcastAssetGates([],[ad],now).has(ad.path),false);
 assert.deepEqual(broadcastAssetGates([show],[ad],now).get(ad.path),{start:at,showId:show.id});
 assert.deepEqual(broadcastAssetGates([show],[{...ad,stations:["metal","pop"]}],now).get(ad.path),{start:now-60000,showId:ad.id});
 assert.equal(broadcastAssetGates([show],[ad],now).size,1);
 assert.equal(broadcastAssetGates([],[ad],now).has(ad.path),false);
});


import {makeAdLibraryDraft,readAdLibraryDraft,publicCommercialLibrary,mergeCommercialLibrary} from "../script/radio-broadcast-assets.js";
test("unassigned ad metadata remains private until a real show reference or station assignment",()=>{
 const ad={id:"ad-privatelibrary",path:"radio-shows/privatelibrary.mp3",title:"Private idea",durationSeconds:20,stations:[]};
 const draft=makeAdLibraryDraft(ad);assert.equal(draft.id,"show-adlib-privatelibrary");assert.deepEqual(readAdLibraryDraft(draft),ad);
 assert.deepEqual(publicCommercialLibrary([ad],[]),[]);
 const show={id:"show-adcatalog",title:"Commercial show",segments:[adSegment(ad)],airings:[{station:"metal",zone:"America/Chicago",date:"2027-01-04",time:"10:00",repeat:"once"}],pools:{metal:[]}};
 assert.deepEqual(publicCommercialLibrary([ad],[show]),[ad]);
 const active={...ad,stations:["metal"]};assert.deepEqual(publicCommercialLibrary([active],[]),[active]);
 assert.deepEqual(mergeCommercialLibrary([ad],[active]),[active]);
 assert.deepEqual(publicCommercialLibrary([ad],[]),[]);
});
