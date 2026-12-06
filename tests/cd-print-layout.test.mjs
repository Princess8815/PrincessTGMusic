import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {printArtwork,balancedVolumes,splitVolumes} from "../script/cd-print-layout.js";
for(const name of ["Accidental Songwriter Challenge","Accidental Songwriters Challenge","Around the World","Challenges","Dedication","Fragile","Holidays","Sorrow and Lost","Unrestrained","Untold"])assert.ok(printArtwork(name),name);
assert.equal(printArtwork("Hope"),null);
assert.equal(printArtwork("Accidental Songwriters Challenge").file,"accidental-songwriter-challenge.png");
assert.equal(printArtwork("Accidental Songwriters Challenge").back,"accidental-songwriter-challenge-back.avif");
assert.equal(printArtwork("Sorrow and Lost").side,"left");
for(const name of ["Accidental Songwriter Challenge","Around the World","Challenges","Dedication","Fragile","Holidays","Sorrow and Lost","Unrestrained","Untold"]){const art=printArtwork(name);assert.notEqual(art.file,art.back);assert.match(art.back,/-back\.avif$/);assert.equal(art.side,"left");const bytes=readFileSync(new URL("../assets/cd-printables/"+art.back,import.meta.url));assert.equal(bytes.subarray(4,12).toString(),"ftypavif");assert.ok(!existsSync(new URL("../assets/cd-printables/"+art.back.replace(/\.avif$/,".svg"),import.meta.url)));}

assert.deepEqual(balancedVolumes(25,2),[13,12]);
assert.deepEqual(balancedVolumes(7,3),[3,2,2]);
assert.throws(()=>balancedVolumes(2,3));
const tracks=["A","B","C","D","E"];
assert.deepEqual(splitVolumes(tracks,[2,3],["Dawn",""] ),[{number:1,label:"Volume 1",name:"Dawn",tracks:["A","B"]},{number:2,label:"Volume 2",name:"",tracks:["C","D","E"]}]);
assert.throws(()=>splitVolumes(tracks,[2,2]));
assert.throws(()=>splitVolumes(tracks,[0,5]));
assert.equal(splitVolumes(tracks,[5])[0].label,"");
