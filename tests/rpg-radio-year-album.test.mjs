import test from "node:test";
import {buildManagerCatalog} from "../script/radio-station-manager-model.js";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {buildFixedRadioStations,applyRadioSongSettings,YEAR_ALBUM_PATHS} from "../rpg/script/radio-catalog.js";
import {radioMusicSlot,radioClipUrl,yearAlbumPromoPhase,YEAR_ALBUM_PREMIERE as premiere,YEAR_ALBUM_INTERVAL as interval,YEAR_ALBUM_STREAMING_DAY as streaming} from "../rpg/script/radio-music-clock.js";
import {addStarlightRadio} from "../rpg/script/radio-program.js";
import {FurnitureRadio} from "../rpg/script/furniture-radio.js";
import {YEAR_ALBUM_PROMOS,STARLIGHT_EP2_PROMO} from "../rpg/script/radio-ads.js";

const manifest=JSON.parse(readFileSync(new URL("../rpg/json/radio-lineup.json",import.meta.url),"utf8"));
const all=buildFixedRadioStations(manifest,{today:"9999-12-31"});
const stationsFor=(day,rows=[])=>applyRadioSongSettings(buildFixedRadioStations(manifest,{today:day}),rows,new Map(),day,null,all);
test("Holiday alone airs the twelve recordings early in order, every three hours without interruption",()=>{
 const early=stationsFor("2026-12-17"),holiday=early.find(s=>s.id==="holiday");
 assert.ok(early.every(s=>s.tracks.every(t=>!YEAR_ALBUM_PATHS.includes(t.path))));
 assert.equal(stationsFor("2027-01-01").find(s=>s.id==="mix").tracks.filter(t=>YEAR_ALBUM_PATHS.includes(t.path)).length,12);
 assert.deepEqual(holiday.yearAlbum.map(song=>song.path),YEAR_ALBUM_PATHS);
 assert.ok(holiday.tracks.length&&!holiday.tracks.some(song=>YEAR_ALBUM_PATHS.includes(song.path)));
 assert.ok(!YEAR_ALBUM_PATHS.includes(radioMusicSlot(holiday,premiere-1).track.path));
 const presentation={releasePromo:YEAR_ALBUM_PROMOS[2],featuredPromo:STARLIGHT_EP2_PROMO};
 for(const start of [premiere,premiere+interval,premiere+8*interval]){
  let next=start;
  for(const song of holiday.yearAlbum){
   const slot=FurnitureRadio.prototype.desiredSlot.call({airing:()=>null,albumPresentations:[null,null,presentation],legacySlot:FurnitureRadio.prototype.legacySlot,canonicalShow:(_station,_now,_shows,slot)=>slot},holiday,next);
   assert.equal(slot.start,next);
   assert.equal(slot.track.path,song.path);
   assert.equal(radioMusicSlot(holiday,next+7000,presentation).offsetSeconds,7);
   next=slot.end;
  }
  assert.ok(!YEAR_ALBUM_PATHS.includes(radioMusicSlot(holiday,next,presentation).track.path));
  assert.equal(radioMusicSlot(holiday,start+interval-1,presentation).end,start+interval);
 }
});

test("a privacy or radio block prevents the affected track from entering the album block",()=>{
 const today="2026-12-17",row={file:YEAR_ALBUM_PATHS[3],private:true};
 const stations=stationsFor(today,[row]);
 assert.ok(!stations.find(s=>s.id==="holiday").yearAlbum);
 assert.ok(!stations.find(s=>s.id==="mix").tracks.some(song=>song.path===row.file));
});

test("Christmas and New Year change the recurring promo on every station, including Starlight",()=>{
 const christmas=Date.UTC(2026,11,25,6);
 for(const [time,phase] of [[christmas-1,0],[christmas,1],[streaming-1,1],[streaming,2]]){
  assert.equal(yearAlbumPromoPhase(time),phase);
  const promo=YEAR_ALBUM_PROMOS[phase];
  assert.ok(radioClipUrl(promo,"https://example.com/rpg/script/radio-ads.js"));
  assert.ok(statSync(new URL(".."+promo.path,import.meta.url)).size>30000);
  const stations=addStarlightRadio(buildFixedRadioStations(manifest,{today:"2026-12-20"}));
  for(const station of stations){
   const presentation={releasePromo:promo,featuredPromo:STARLIGHT_EP2_PROMO};
   const paths=new Set();
   let time=Number(timeFromStart(phase));
   for(let step=0;step<12;step++){
    const slot=radioMusicSlot(station,time,presentation);
    paths.add(slot.track.path);
    time=slot.end;
   }
   assert.ok(paths.has(promo.path),station.id);
   assert.ok(paths.has(STARLIGHT_EP2_PROMO.path),station.id);
  }
 }
});
function timeFromStart(phase){return [Date.UTC(2026,11,20),Date.UTC(2026,11,26),Date.UTC(2027,0,2,7)][phase];}

test("Holiday lists all 15 counted songs, including 12 scheduled recordings",()=>{
 const today="2026-12-18";
 const catalog=buildManagerCatalog({baseline:buildFixedRadioStations(manifest,{today}),all,streams:new Map(),songs:[],today});
 const holiday=catalog.stations.find(s=>s.id==="holiday");
 assert.equal(holiday.count,15);assert.equal(holiday.lineup.length,15);
 assert.deepEqual(holiday.lineup.filter(r=>r.special).map(r=>r.path),YEAR_ALBUM_PATHS);
 assert.ok(holiday.lineup.filter(r=>r.special).every(r=>!r.editable));
 assert.equal(new Set(holiday.lineup.map(r=>r.path)).size,15);
 assert.equal(holiday.lineup.filter(r=>!r.special).length,3);
});
