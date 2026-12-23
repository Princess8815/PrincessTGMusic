// The streaming release date is catalogue metadata only, never site access.
// Actual publication controls are separate, deliberate fields and flags.
const normalized=v=>String(v??"").trim().toLowerCase();
const PRIVATE=new Set(["private","restricted","hidden","draft","unpublished","unlisted","member","members","members-only","member-only","paid","local","subscriber","subscribers","admin","archived","disabled"]);
export const PUBLICATION_ACCESS_FIELDS=Object.freeze(["visibility","access","accessLevel","tier","status"]);
export const PUBLICATION_FALSE_FLAGS=Object.freeze(["public","isPublic","published","approved","free","isFree","streamEnabled","websitePublished","radioEnabled"]);
export const PUBLICATION_TRUE_FLAGS=Object.freeze(["private","hidden","memberOnly","membersOnly","localOnly","restricted","paid","premium","requiresMembership","archived","disabled","streamDisabled","radioDisabled"]);
export const PUBLICATION_DATE_FIELDS=Object.freeze(["websiteAvailableFrom","siteAvailableFrom","radioAvailableFrom","availableFrom"]);
export const SONG_PUBLICATION_FIELDS=Object.freeze([...PUBLICATION_ACCESS_FIELDS,...PUBLICATION_FALSE_FLAGS,...PUBLICATION_TRUE_FLAGS,...PUBLICATION_DATE_FIELDS]);
export function songPublicationRestricted(row,today){
 if(!row||typeof row!=="object")return false;
 if(PUBLICATION_ACCESS_FIELDS.some(k=>PRIVATE.has(normalized(row[k]))))return true;
 if(PUBLICATION_FALSE_FLAGS.some(k=>row[k]===false)||PUBLICATION_TRUE_FLAGS.some(k=>row[k]===true))return true;
 for(const field of PUBLICATION_DATE_FIELDS){
  if(row[field]===undefined||row[field]===null||row[field]==="")continue;
  const date=typeof row[field]==="string"?row[field].trim():"";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return true;
  const ms=Date.parse(date+"T00:00:00Z");if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date||date>today)return true;
 }
 // releaseDate, originalReleaseDate and displayReleaseDate are external streaming metadata.
 return false;
}
export function streamingReleaseLabel(song){
 const label=String(song?.displayReleaseDate||song?.releaseDate||"TBD").trim();
 return !label||label.toLowerCase()==="tbd"?"TBD":label;
}
