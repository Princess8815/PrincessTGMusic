// Station-only editorial overrides. Music-catalog files and memberships are not changed.
export const AIR_RADIO_STATION = "starlight-radio";
export const RADIO_MEDIA_LIMIT = 100 * 1024 * 1024;
export const radioAssetKey = value => typeof value === "string" && /^radio-station-media\/[a-z0-9-]{1,100}\/[a-f0-9-]{36}\.mp3$/.test(value);
export const radioEditTitle = value => typeof value === "string" ? value.trim().slice(0, 120) : "";
export const radioDuration = (d,program=false) => Number.isFinite(d) && d >= 2 && d <= (program?14400:3600);
const record = (value, key) => value && Object.hasOwn(value,key) ? value[key] : undefined;
const media = (id, v, program=false) => radioAssetKey(v?.assetPath) && v.assetPath.split("/")[1]===id && radioDuration(v.durationSeconds,program);
export function applyStationEditorial(stations, registry={}, {includeEmpty=false}={}) {
 return stations.flatMap(station => {
  const edit=record(registry.editorStations,station.id);
  if(edit?.deleted===true)return [];
  const records=record(registry.editorTracks,station.id)??{};
  const patched=tracks=>(tracks??[]).flatMap(track=>{
   const v=record(records,track.path);
   if(v?.deleted===true)return [];
   return [{...track,
    ...(radioEditTitle(v?.title)?{title:radioEditTitle(v.title)}:{}),
    ...(media(station.id,v,track.program===true)?{assetPath:v.assetPath,durationSeconds:v.durationSeconds}:{})
   }];
  });
  const tracks=patched(station.tracks);
  for(const [path,v] of Object.entries(records)){
   if(v?.deleted===true||!path.startsWith("radio-station-media/")||!radioAssetKey(path)||!media(station.id,v)||!radioEditTitle(v.title))continue;
   tracks.push({path,title:radioEditTitle(v.title),assetPath:v.assetPath,durationSeconds:v.durationSeconds,genres:[],stationOnly:true});
  }
  const album=station.yearAlbum??[],yearAlbum=patched(album);
  // Apply the same track edits to scheduled album audio. The music clock
  // keeps the remaining month tracks in calendar order.
  if(!includeEmpty&&!tracks.length&&!yearAlbum.length)return [];
  return [{...station,tracks,...(album.length?{yearAlbum}:{}),label:radioEditTitle(edit?.label)||station.label}];
 });
}
