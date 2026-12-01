export const PHOENIX_ID="break-the-loop-phoenix";
export const PHOENIX_CARD_ID="201";
export const PHOENIX_NAME="Phoenix";
export const PHOENIX_ART="../assets/realm/phoenix.svg";
export function isPhoenixSong(value){
 const name=String(value||"").split("/").pop().replace(/\.mp3$/i,"").toLowerCase().replace(/[^a-z0-9]/g,"");
 return name==="breaktheloop";
}
