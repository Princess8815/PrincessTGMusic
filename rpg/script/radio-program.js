// Programming is independent of the public song catalog. A show airs only on
// Starlight Radio. The same tune can be heard across short play sessions.
export const STARLIGHT_STATION="starlight-radio";
export const STARLIGHT_EPISODE=null; // Install only a verified public streaming URL.
const firstInterval=7,rerunInterval=18;
const audioHost="https://firebasestorage.googleapis.com";
export function addStarlightRadio(stations,program=STARLIGHT_EPISODE){
 if(!starlightProgramUrl(program)||!program.title)return stations;
 const songs=stations.find(s=>s.id==="mix")?.tracks;
 if(!songs?.length)return stations;
 return [...stations,{id:STARLIGHT_STATION,label:"Starlight Radio (Music & Shows)",tracks:songs,program}];
}
export function starlightProgramUrl(track){
 if(track?.program!==true||!track.url)return null;
 try{const u=new URL(track.url);return u.protocol==="https:"&&u.origin===audioHost&&u.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")&&u.searchParams.get("alt")==="media"?u.href:null;}catch{return null;}
}
export function starlightHistory(value){
 const n=(k,max)=>Number.isSafeInteger(value?.[k])?Math.max(0,Math.min(max,value[k])):0;
 return {music:n("music",rerunInterval),shows:n("shows",100000)};
}
export function dueRadioProgramme(station,value){
 if(station?.id!==STARLIGHT_STATION||!station.program)return null;
 const history=starlightHistory(value);
 return history.music>=(history.shows?rerunInterval:firstInterval)?station.program:null;
}
export function finishedRadioProgramme(station,value,track){
 if(station?.id!==STARLIGHT_STATION||!track)return null;
 const history=starlightHistory(value);
 if(track.program===true)return {music:0,shows:Math.min(100000,history.shows+1)};
 return {music:Math.min(rerunInterval,history.music+1),shows:history.shows};
}
