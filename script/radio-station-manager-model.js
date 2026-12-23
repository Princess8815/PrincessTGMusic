import {radioProfile,readStationProfile} from "../rpg/script/radio-branding.js";

import {applyRadioSongSettings,radioStationChoices,validRadioPath,radioTrackRestricted} from "../rpg/script/radio-catalog.js?v=show-songs-ads-2";
import {christianGenre,isRadioDuration,radioStationRefs,radioStationKey,readRadioSetting,customStationId,isCustomRadioKey,stationName} from "./radio-song-settings.js?v=streaming-date-metadata-1";

const key=s=>String(s??"").trim().normalize("NFKC").toLowerCase();
const ids=s=>s.map(radioStationKey);
const radioId=id=>/^[a-z0-9-]{1,220}$/.test(id);
const genreText=s=>[s.genre,s.genres].flat().filter(x=>typeof x==="string").join(" ");
const get=(map,id)=>Object.hasOwn(map,id)?map[id]:undefined;
const fail=message=>Object.assign(Error(message),{radioManagerIssue:true});

export function buildManagerCatalog({baseline,all,streams,songs,registry={},today}){
 const settings=registry.songs??{};
 const named=Object.entries(registry.names??{}).flatMap(([id,name])=>{
  const radio=readRadioSetting({mode:"station",id:"custom",key:id,name,durationSeconds:2});
  return radio&&radioStationKey(radio)===id?[{radio}]:[];
 });
 const rows=[...named,...songs.filter(s=>radioId(s.id)&&get(settings,s.id)).map(s=>({...s,radio:get(settings,s.id)}))];
 const baselineTracks=baseline.find(s=>s.id==="mix")?.tracks??[];
 const tracks=all.find(s=>s.id==="mix")?.tracks??[];
 const byPath=new Map(tracks.map(t=>[t.path,t])),byTitle=new Map();
 for(const t of tracks){const list=byTitle.get(key(t.title))??[];list.push(t);byTitle.set(key(t.title),list);}
 const active=new Set(baselineTracks.map(t=>t.path));
 const scheduled=new Set(tracks.map(t=>t.path).filter(p=>!active.has(p)));
 const applied=applyRadioSongSettings(baseline,rows,streams,today,scheduled,all,registry.profiles);
 const byId=new Map(applied.map(s=>[s.id,s]));
 const choices=new Map([["mix",radioProfile("mix","PrincessTG Mix",registry.profiles).name],...radioStationChoices(all,rows,registry.profiles)]);
 const stations=[...choices].map(([id,label])=>{
  const station=byId.get(id),regular=station?.tracks??[],special=station?.yearAlbum??[];
  return {id,label,genreHint:radioProfile(id,label,registry.profiles).genreHint,regular,special};
 }).sort((a,b)=>a.id==="mix"?-1:b.id==="mix"?1:a.label.localeCompare(b.label));
 const matches=new Map(),existing=new Map(),defaults=new Map();
 const membership=(map,path,id)=>{if(!map.has(path))map.set(path,[]);map.get(path).push(id);};
 for(const s of stations)for(const t of s.regular)membership(existing,t.path,s.id);
 for(const s of all)for(const t of s.tracks)membership(defaults,t.path,s.id);
 const blocked=new Set(songs.filter(s=>radioTrackRestricted(s,"9999-12-31")&&validRadioPath(s.file)).map(s=>s.file));
 const showBlocked=new Set(songs.filter(s=>validRadioPath(s.file)&&(radioTrackRestricted(s,today)||readRadioSetting(get(settings,s.id))?.mode==="off")).map(s=>s.file));
 for(const s of songs){
  if(!radioId(s.id)||typeof s.title!=="string"||!s.title.trim()||radioTrackRestricted(s,"9999-12-31"))continue;
  const filename=String(s.file??"").replace(/^\.\.\//,"");
  const names=byTitle.get(key(s.title));
  const path=validRadioPath(filename)?filename:!filename&&names?.length===1?names[0].path:null;
  if(!path||blocked.has(path)||(!streams.has(path)&&!byPath.has(path)))continue;
  const row={id:s.id,path,title:s.title,song:s,radio:readRadioSetting(get(settings,s.id)),
   duration:byPath.get(path)?.durationSeconds??readRadioSetting(get(settings,s.id))?.durationSeconds,
   stations:existing.get(path)??[],defaults:defaults.get(path)??[],christian:christianGenre(genreText(s)),
   future:scheduled.has(path)||radioTrackRestricted(s,today),stream:streams.get(path)};
  const matched=matches.get(path)??[];matched.push(row);matches.set(path,matched);
 }
 const result=[...matches.values()].map(([first,...others])=>({...first,editable:others.length===0,
  reason:others.length?"Multiple song records share this audio file.":""}));
 for(const [path,stations] of existing){
  if(matches.has(path))continue;
  const t=byPath.get(path);
  if(t)result.push({id:null,title:t.title,path,stations,editable:false,reason:"Save this recording in Edit Songs before assigning stations."});
 }
 result.sort((a,b)=>a.title.localeCompare(b.title)||a.path.localeCompare(b.path));
 // Show selections are playback choices, not station assignment edits.
 // Multiple metadata records or an unknown duration do not make a released
 // recording unplayable; select by its unique public audio object instead.
 const showSongs=new Map();
 for(const row of result){
  if(row.future||scheduled.has(row.path)||showBlocked.has(row.path)||!streams.has(row.path)||row.radio?.mode==="off")continue;
  const track=byPath.get(row.path),title=row.title;
  if(title)showSongs.set(row.path,{path:row.path,title,stream:streams.get(row.path),duration:row.duration??track?.durationSeconds,genres:genreText(row.song??{})});
 }
 for(const track of baselineTracks){
  if(!showSongs.has(track.path)&&!showBlocked.has(track.path)&&!scheduled.has(track.path)&&streams.has(track.path))showSongs.set(track.path,{path:track.path,title:track.title,stream:streams.get(track.path),duration:track.durationSeconds,genres:(track.genres??[]).join(" ")});
 }
 const catalogByPath=new Map(result.map(row=>[row.path,row]));
 for(const station of stations){
  const scheduled=new Set(station.special.map(track=>track.path));
  const regular=station.regular.filter(track=>!scheduled.has(track.path)).sort((a,b)=>a.title.localeCompare(b.title));
  const tracks=new Map([...regular,...station.special].map(track=>[track.path,track]));
  station.lineup=[...tracks.values()].map(track=>scheduled.has(track.path)?{
   id:null,title:track.title,path:track.path,special:true,editable:false,reason:"Scheduled album block (managed separately)"
  }:catalogByPath.get(track.path)??{
   id:null,title:track.title,path:track.path,stations:[station.id],editable:false,reason:"Save this recording in Edit Songs before assigning stations."
  });
  station.count=station.lineup.length;
 }
 const profileStations=[...stations,...["starlight-radio","harbor-drive","summit-sessions","grandtour-afterhours"].map(id=>({id,label:radioProfile(id,id,registry.profiles).name,genreHint:radioProfile(id,id,registry.profiles).genreHint}))];
 return {stations,choices,rows:result,showSongs:[...showSongs.values()].sort((a,b)=>a.title.localeCompare(b.title)),profileStations,profiles:registry.profiles??{}};
}

export function planRadioChanges(catalog,rows,{action,source,targets}){
 if(!["add","move","remove"].includes(action))throw fail("Choose a radio action.");
 if(action!=="add"&&(!source||source==="mix"||!catalog.choices.has(source)))throw fail("Choose a station other than PrincessTG Mix to move or remove songs.");
 const targetIds=[...new Set(targets)].filter(id=>id!=="mix");
 if(action!=="remove"&&(!targetIds.length||targetIds.some(id=>!catalog.choices.has(id))))throw fail("Choose at least one destination station.");
 if(action==="move"&&targetIds.includes(source))throw fail("Choose a destination other than the source station.");
 if(!rows.length||rows.length>50)throw fail("Select between 1 and 50 songs.");
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw fail("A song was selected more than once.");
 return rows.flatMap(row=>{
  if(!row.editable)throw fail(row.title+" cannot be edited from this list.");
  const manual=radioStationRefs(row.radio);
  const prior=(row.radio?.mode==="off"?[]:row.radio?.mode==="station"?ids(manual):row.defaults).filter(id=>id!=="mix");
  if(action!=="add"&&(!row.stations.includes(source)||!prior.includes(source)))throw fail(row.title+" isn't an editable assignment on this station.");
  if(action!=="remove"&&targetIds.includes("faith")&&!row.christian)throw fail(row.title+" needs a Christian genre to join PTG Christian Radio.");
  const desired=new Set(prior);
  if(action!=="add")desired.delete(source);
  if(action!=="remove")for(const id of targetIds)desired.add(id);
  if(row.radio?.mode!=="off"&&desired.size===prior.length&&prior.every(id=>desired.has(id)))return [];
  const refs=[...desired].map(id=>manual.find(ref=>radioStationKey(ref)===id)??
   (id.startsWith("custom-")?{id:"custom",key:id,name:catalog.choices.get(id)}:{id}));
  if(refs.length>100)throw fail("A song can be assigned to at most 100 stations.");
  return [{row,refs:refs.length?refs:[{id:"mix"}]}];
 });
}

export function buildManagerSetting(refs,duration){
 if(!isRadioDuration(duration))throw fail("Couldn't confirm a playable length for this song.");
 const [primary,...additionalStations]=refs;
 const radio=readRadioSetting({mode:"station",...primary,durationSeconds:Math.round(duration*1000)/1000,
  ...(additionalStations.length?{additionalStations}:{})});
 if(!radio||radioStationRefs(radio).length!==refs.length)throw fail("A station isn't valid. Refresh and try again.");
 return radio;
}
export function changeCustomStation(registry,{action,id,name,expected},choices){
 const names=Object.fromEntries(Object.entries(registry.names??{}).filter(([id,name])=>isCustomRadioKey(id)&&stationName(name)));
 const songs={...registry.songs};
 const custom=new Map(Object.entries(names));
 for(const value of Object.values(songs))for(const ref of radioStationRefs(readRadioSetting(value)))if(ref.id==="custom"&&!custom.has(radioStationKey(ref)))custom.set(radioStationKey(ref),ref.name);
 if(!["create","rename","delete"].includes(action))throw fail("Choose a station action.");
 if(action!=="create"&&(!isCustomRadioKey(id)||custom.get(id)!==expected))throw Object.assign(fail("That station changed. Refresh the lineup and try again."),{radioManagerStale:true});
 if(action!=="delete"){
  name=stationName(name);
  if(!name)throw fail("Enter a station name between 1 and 60 characters.");
  const used=new Map([...choices,...custom,["starlight-radio","Starlight Radio"]]);
  if([...used].some(([other,label])=>other!==id&&key(label)===key(name)))throw fail("A station with that name already exists.");
 }
 if(action==="create"){
  const stem=customStationId(name);id=stem;
  for(let n=2;custom.has(id);n++)id=stem+"-"+n;
  names[id]=name;
 }else{
  if(action==="delete")delete names[id];else names[id]=name;
  for(const [songId,value] of Object.entries(songs)){
   const radio=readRadioSetting(value),refs=radioStationRefs(radio);
   if(!refs.some(ref=>radioStationKey(ref)===id))continue;
   const next=refs.flatMap(ref=>radioStationKey(ref)!==id?[ref]:action==="delete"?[]:[{id:"custom",key:id,name}]);
   songs[songId]=buildManagerSetting(next.length?next:[{id:"mix"}],radio.durationSeconds);
  }
 }
 return {names,songs,id};
}

export function stationProfileChange(registry,{id,name,genreHint},choices){
 if(!choices.has(id)&&!["starlight-radio","harbor-drive","summit-sessions","grandtour-afterhours"].includes(id))throw fail("Station not found.");
 const profile=readStationProfile({name,genreHint});
 if(!profile.name||!profile.genreHint||profile.name!==String(name).trim()||profile.genreHint!==String(genreHint).trim())throw fail("Enter a valid name and genre tooltip.");
 for(const [other,title] of choices)if(other!==id&&key(title)===key(profile.name))throw fail("That station name is already in use.");
 return {...registry.profiles,[id]:profile};
}
