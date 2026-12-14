// This is a browser/desktop playtest mode, not an Xbox or PS platform identity.
export const isConsoleBuild=()=>globalThis.document?.documentElement?.dataset.rpgConsole==="true";
const SAVE_PREFIX="axolotl-rpg:standalone-save-v1:";
export const consoleSaveKey=uid=>SAVE_PREFIX+(uid?"account:"+encodeURIComponent(uid):"guest");
export function readConsoleSave(storage,key){return JSON.parse(storage.getItem(key)||"null");}
export function writeConsoleSave(storage,key,expected,state,revision,now=Date.now()){
 const prior=readConsoleSave(storage,key);
 if((prior?.revision??null)!==expected)throw Error("SAVE_CONFLICT");
 storage.setItem(key,JSON.stringify({version:1,revision,state,updatedAt:now}));
 return revision;
}
export const MEMBERSHIP_URL="https://princesstg-creations.com/pages/upgrade-membership";
