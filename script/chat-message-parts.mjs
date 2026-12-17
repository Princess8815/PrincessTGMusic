// Only these hard-coded, same-site shortcuts become links.
export const CHAT_TAGS=Object.freeze({
 audio:{label:"Music",path:"audioPlayer/index.html"},
 games:{label:"Games",path:"pages/games.html"},
 tools:{label:"Creative Tools",path:"pages/community-preview.html#creative-tools"},
 rpg:{label:"Axolotl RPG",path:"rpg/index.html"},
 video:{label:"Video Studio",path:"pages/video-studio.html"},
 voice:{label:"Member Voice Studio",path:"pages/starlight-member-studio.html"}
});
const token=/(?<![\p{L}\p{N}_@#-])(?:@(?:Member[ ]+)?([a-f0-9]{7})(?![\p{L}\p{N}_-])|#([a-z][a-z0-9-]*)(?![\p{L}\p{N}_-]))/giu;
const code=/^Member ([a-f0-9]{7})$/i;
export const memberCode=name=>String(name??"").match(code)?.[1].toUpperCase()??null;
export function chatMessageParts(message){
 const text=String(message??""),parts=[];let last=0;
 for(const found of text.matchAll(token)){
  const tag=found[2]?.toLowerCase(),link=tag&&Object.hasOwn(CHAT_TAGS,tag)?CHAT_TAGS[tag]:null;
  if(!found[1]&&!link)continue;
  if(found.index>last)parts.push({type:"text",text:text.slice(last,found.index)});
  parts.push(found[1]?{type:"mention",text:found[0],code:found[1].toUpperCase()}:{type:"tag",text:found[0],...link});
  last=found.index+found[0].length;
 }
 if(last<text.length)parts.push({type:"text",text:text.slice(last)});
 return parts;
}
export function chatUnread(messages,ownCode,seen={}){
 const last=Number.isFinite(seen.at)?seen.at:-1,ids=new Set(Array.isArray(seen.ids)?seen.ids:[]);
 let unread=0,mentions=0;
 for(const m of messages){
  if(m.own||m.created<last||m.created===last&&ids.has(m.id))continue;
  unread++;
  if(ownCode&&chatMessageParts(m.body).some(x=>x.type==="mention"&&x.code===ownCode))mentions++;
 }
 return {unread,mentions};
}
export function chatSeen(messages,previous={}){
 const at=Math.max(Number.isFinite(previous.at)?previous.at:-1,...messages.map(m=>m.created));
 const old=at===previous.at&&Array.isArray(previous.ids)?previous.ids:[];
 return {at,ids:[...new Set([...old,...messages.filter(m=>m.created===at).map(m=>m.id)])].slice(-150)};
}
