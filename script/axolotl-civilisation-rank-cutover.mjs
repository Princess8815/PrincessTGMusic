// New normal Solo campaigns use authoritative Firebase saves. Existing backups remain playable.
export const NORMAL_SOLO_AUTHORITY=true;

/** An outage is not the same as there being no ranked campaign. Never hide either save. */
export async function resolveNormalSolo({authority,loadLegacy,forceLegacy=false}){
  if(!forceLegacy&&authority){
    const result=await authority.read();
    if(!result.ok)throw Error(result.message??"Could not check the server-verified campaign.");
    if(result.campaign)return {kind:"authority",session:authority,record:result};
  }
  const saved=await loadLegacy();
  return saved?{kind:"legacy",saved}:{kind:"empty"};
}
