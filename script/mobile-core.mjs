export const categories=Object.freeze(["songs","albums","games","events","membership","rewards"]);
export function normalizeTrack(t,origin){
  if(!t||typeof t.title!=="string"||!t.title.trim()||typeof t.url!=="string")return null;
  try{
    const u=new URL(t.url);
    if(u.username||u.password||u.hash)return null;
    const local=u.origin===origin&&/^\/audioPlayer\/audio\/[^/]+\.mp3$/i.test(u.pathname)&&!/%2f|%5c/i.test(u.pathname);
    const remote=u.origin==="https://firebasestorage.googleapis.com"&&u.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")&&/\.mp3$/i.test(decodeURIComponent(u.pathname));
    if(!local&&!remote)return null;
    return {title:t.title.trim().slice(0,300),url:u.href};
  }catch{return null;}
}
export function acceptQueue(data,origin,owner,ready){
  if(data?.type!=="ptg-play-queue"||!Array.isArray(data.tracks))return null;
  if(data.owner!==undefined&&(!ready||owner==="guest"||data.owner!==owner))return null;
  const requested=Number.isInteger(data.index)?data.tracks[data.index]:null;
  const tracks=data.tracks.slice(0,1000).map(t=>normalizeTrack(t,origin)).filter(Boolean);
  if(!tracks.length)return null;
  const target=normalizeTrack(requested,origin);
  const index=target?Math.max(0,tracks.findIndex(t=>t.url===target.url)):0;
  return {tracks,index,name:String(data.name||"Music queue").slice(0,150)};
}
export function wrapIndex(i,length){return length>0?((i%length)+length)%length:0;}
export function isAppParent(win){
  if(win.parent===win)return false;
  try{return win.parent.location.origin===win.location.origin&&/^\/app(?:\.html)?\/?$/.test(win.parent.location.pathname);}catch{return false;}
}
export function isAppMusicRoute(path){
  return /^\/(?:pages\/(?:profile|app-playlists)(?:\.html)?|audioPlayer(?:\/index(?:\.html)?)?)\/?$/.test(path);
}
export function isAppPlaylistView(win){
  return isAppParent(win)&&(
    /^\/pages\/app-playlists(?:\.html)?\/?$/.test(win.location.pathname)||
    new URLSearchParams(win.location.search).get("view")==="app-playlists"
  );
}
export function cleanLibrary(raw,origin){
  const result=Object.create(null);
  if(!raw||typeof raw!=="object")return result;
  for(const [id,p] of Object.entries(raw)){
    if(!p||typeof p.owner!=="string"||p.owner==="guest"||typeof p.name!=="string"||!Array.isArray(p.tracks))continue;
    const tracks=p.tracks.slice(0,1000).map(t=>normalizeTrack(t,origin)).filter(Boolean);
    if(tracks.length)result[id]={owner:p.owner,name:p.name.slice(0,150),tracks};
  }
  return result;
}
