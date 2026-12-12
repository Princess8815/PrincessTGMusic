export const FORMAT="princesstg-playlist-v1";
const MAX_TRACKS=1000;
const norm=v=>String(v??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
export function parsePlaylist(text){
  if(typeof text!=="string"||text.length>1000000)throw Error("Playlist file is too large (maximum 1 MB).");
  text=text.replace(/^\uFEFF/,"").trim();
  if(!text)throw Error("Enter at least one song.");
  let name="Imported playlist",color="#8b5cf6",tracks;
  if(/^[\[{]/.test(text)){
    let data;try{data=JSON.parse(text)}catch{throw Error("Invalid playlist JSON.")}
    if(Array.isArray(data))tracks=data;
    else if(data&&typeof data==="object"){
      if(data.format&&data.format!==FORMAT)throw Error("Unsupported playlist format.");
      name=typeof data.name==="string"?data.name.trim():name;
      color=/^#[0-9a-f]{6}$/i.test(data.color||"")?data.color:color;tracks=data.tracks;
    }
  }else tracks=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>s.replace(/^\d+[.)]\s+/,""));
  if(!Array.isArray(tracks)||!tracks.length||tracks.length>MAX_TRACKS)throw Error("Import must contain 1 to 1,000 songs.");
  if(!name||name.length>90)throw Error("Playlist name must contain 1 to 90 characters.");
  tracks=tracks.map(t=>{
    if(typeof t==="string")t={title:t};
    if(!t||typeof t!=="object"||Array.isArray(t))throw Error("Invalid song entry.");
    const title=typeof t.title==="string"?t.title.trim():"",key=typeof t.key==="string"?t.key.trim():"";
    if((!title&&!key)||title.length>400||key.length>400)throw Error("Invalid song title or reference.");
    return {title,key};
  });
  return {name,color,tracks};
}
export function matchPlaylist(tracks,catalog){
  const byKey=new Map(),byTitle=new Map();
  for(const song of catalog){
    if(!song?.key||!song.title)continue;
    byKey.set(song.key,song);
    const title=norm(song.title);if(!title)continue;
    const group=byTitle.get(title)||[];
    if(!group.some(x=>x.key===song.key))group.push(song);
    byTitle.set(title,group);
  }
  const matched=[],unmatched=[],ambiguous=[],duplicates=[],seen=new Set();
  tracks.forEach((t,i)=>{
    const exact=byKey.get(t.key)||byKey.get(t.title);
    let options=exact?[exact]:(byTitle.get(norm(t.title))||[]);
    // Prefer a playable catalog reference over its metadata-only alias, but never guess between distinct recordings.
    if(!exact&&options.length>1){
      const playable=options.filter(x=>x.playable);
      if(playable.length===1&&options.every(x=>x===playable[0]||(x.pageId&&x.pageId===playable[0].pageId)))options=playable;
    }
    if(options.length!==1){
      (options.length?ambiguous:unmatched).push({position:i+1,title:t.title||t.key,options:options.map(x=>({title:x.title,key:x.key}))});return;
    }
    const song=options[0];
    if(seen.has(song.key)){duplicates.push({position:i+1,title:song.title});return}
    seen.add(song.key);matched.push({position:i+1,key:song.key,title:song.title,playable:!!song.playable});
  });
  return {matched,unmatched,ambiguous,duplicates};
}
export function exportPlaylist(playlist,lookup){
  return JSON.stringify({format:FORMAT,name:playlist.name,color:playlist.color,tracks:playlist.tracks.map(key=>({key,title:lookup(key)?.title||key}))},null,2)+"\n";
}
