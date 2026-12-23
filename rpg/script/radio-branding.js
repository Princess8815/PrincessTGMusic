// Display profiles never change routing IDs, track membership, or saved presets.
export const RADIO_BRANDS=Object.freeze({
 mix:["Mosaic FM 101.7","All genres • PrincessTG music mix"],
 "lobster-party":["Lobster Beach 98.3","Party and novelty music"],
 metal:["Ironwave 105.9","Metal, metalcore and heavy music"],
 rock:["The Rift 97.3","Rock, punk, grunge and emo"],
 pop:["Glow FM 96.5","Pop and dance"],
 faith:["Grace FM 91.5","Christian music"],
 folk:["Timber 94.7","Country, folk and acoustic"],
 electronic:["Pulse 102.9","Electronic, EDM and industrial"],
 rhythm:["The Groove 93.7","Hip hop, R&B and soul"],
 cinematic:["Cinema 88.5","Classical, orchestral and cinematic"],
 jazz:["Blue Note 90.1","Jazz and blues"],
 holiday:["Winterlight 104.3","Christmas and holiday music"],
 "genre-extreme-metelcore":["The Furnace 103.7","Extreme metalcore"],
 "genre-foreign":["Worldwave 89.9","International and foreign-language music"],
 "custom-ptg-pop-7hj3ud":["Cherry FM 100.3","PrincessTG pop and dance"],
 "custom-ptg-metal-wcgyg5":["Havoc 106.7","PrincessTG industrial, heavy metal and metalcore"],
 "custom-ptg-rock-1xyhkn3":["Voltage 99.5","PrincessTG rock and punk"],
 "custom-christian-s4kbdk":["Beacon Radio 92.3","PrincessTG Christian music"],
 "starlight-radio":["Starlight 107.9","The Starlight Show, music and special programs"],
 "harbor-drive":["Harbor FM 95.1","Pop, dance, soul and acoustic driving mix"],
 "summit-sessions":["Summit 104.9","Rock and metal driving mix"],
 "grandtour-afterhours":["Nightdrive 88.9","Cinematic, electronic, jazz and ambient driving mix"]
});
const clean=(v,max)=>typeof v==="string"&&v.trim().length<=max&&!/[\p{Cc}\p{Cf}]/u.test(v)?v.trim():"";
export function readStationProfile(v){
 const name=clean(v?.name,60),genreHint=clean(v?.genreHint,180);
 return {name,genreHint};
}
export function radioProfile(id,label,profiles={}){
 const custom=readStationProfile(profiles[id]),brand=RADIO_BRANDS[id];
 const fallback=typeof label==="string"&&label.trim()?label.trim():id;
 return {name:custom.name||brand?.[0]||(id.startsWith("genre-")?fallback+" FM":fallback),
 genreHint:custom.genreHint||brand?.[1]||(id.startsWith("genre-")?fallback:"Custom music station")};
}
export function brandStation(station,profiles={}){
 const {name,genreHint}=radioProfile(station.id,station.label??station.name,profiles);
 return {...station,label:name,name,genreHint};
}
