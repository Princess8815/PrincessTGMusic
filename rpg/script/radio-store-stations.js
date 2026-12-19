
// Fixed buildings have stable interior IDs. The placed arcade and lounge
// have generated IDs, so their business types are the stable setting keys.
export const RADIO_STORES=Object.freeze([
 ["shop","General Store"],["blacksmith","Blacksmith"],["forge","Smeltery"],
 ["bank","Bank"],["sawmill","Sawmill"],["ikea","AxKEA"],
 ["arcade","Starlight Village Arcade"],["arcade-lounge","Starlight Lounge"]
].map(Object.freeze));
const storeKeys=new Set(RADIO_STORES.map(([id])=>id));
export function storeRadioKey(scene){
 if(!scene||scene.dungeon||scene.devRoom)return null;
 if(scene.arcadeBar)return "arcade-lounge";
 if(scene.arcade)return "arcade";
 return storeKeys.has(scene.id)?scene.id:null;
}
export function readStoreStations(value){
 const entries=[];
 for(const [key] of RADIO_STORES){
  const station=Object.hasOwn(value??{},key)?value[key]:null;
  if(typeof station==="string"&&/^[a-z0-9][a-z0-9-]{0,69}$/.test(station)&&station!=="starlight-radio")entries.push([key,station]);
 }
 return new Map(entries);
}
export function applyStoreStationEdits(current,edits,choices){
 const stations=readStoreStations(current);
 for(const [key,{expected,value}] of edits){
  if(!storeKeys.has(key)||typeof value!=="string"||value==="starlight-radio"||(value&&!choices.has(value)))throw Error("Choose a valid music station.");
  if((stations.get(key)??"")!==expected)throw Error("A store station changed since you opened it. Refresh the lineup before saving.");
  if(value)stations.set(key,value);else stations.delete(key);
 }
 return stations;
}
