import test from "node:test";
import assert from "node:assert/strict";
import {songPublicationRestricted,streamingReleaseLabel} from "../script/song-publication.js";
const today="2026-12-23";
test("external streaming date values retain their visible metadata and never determine actual web availability",()=>{
 for(const releaseDate of ["tbd","TBD","2029-06-20","unreleased","2025-01-01"]){
  const song={title:"Amplified, Not Replaced",releaseDate,originalReleaseDate:releaseDate,public:true,published:true};
  assert.equal(songPublicationRestricted(song,today),false);assert.equal(streamingReleaseLabel(song),releaseDate.toLowerCase()==="tbd"?"TBD":releaseDate);assert.equal(song.releaseDate,releaseDate);
 }
 assert.equal(streamingReleaseLabel({displayReleaseDate:"Custom date",releaseDate:"tbd"}),"Custom date");
});
test("privacy, status, unpublished and explicit website/radio controls still restrict playback",()=>{
 for(const flags of [{private:true},{published:false},{approved:false},{public:false},{isPublic:false},{hidden:true},{memberOnly:true},{access:"members-only"},{visibility:"draft"},{status:"unpublished"},{requiresMembership:true},{premium:true},{streamEnabled:false},{radioDisabled:true},{disabled:true},{siteAvailableFrom:"2027-01-01"},{radioAvailableFrom:"2027-01-01"},{websiteAvailableFrom:"2027-01-01"},{availableFrom:"2027-02-31"}])assert.equal(songPublicationRestricted({releaseDate:"tbd",...flags},today),true,JSON.stringify(flags));
 assert.equal(songPublicationRestricted({releaseDate:"2099-01-01",websiteAvailableFrom:today,published:true},today),false);
});
