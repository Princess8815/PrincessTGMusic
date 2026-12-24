export const CHAT_CHANNELS=Object.freeze({website:"Website",rpg:"Axolotl RPG",minecraft:"Minecraft",discord:"Discord"});
export function parseChatChannels(value){
 try{
  const saved=typeof value==="string"?JSON.parse(value):value;
  if(Array.isArray(saved))return Object.keys(CHAT_CHANNELS).filter(source=>saved.includes(source));
 }catch{}
 return Object.keys(CHAT_CHANNELS);
}
export function filterChatChannels(messages,selected,fallback){
 const enabled=new Set(selected);
 return messages.filter(message=>enabled.has(message.source||fallback));
}
