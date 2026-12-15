// Private R2 binding only. There is deliberately no original-audio fallback.
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const MANIFEST = "approved-music.json";
const VERSIONS = new Set(["princesstg-signal-v1","princesstg-audiowmark-v2"]);
const MAX_BYTES = 24 * 1024 * 1024;
const TYPES = Object.freeze({"mp3":"audio/mpeg","wav":"audio/wav","m4a":"audio/mp4"});
const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply = (error,status) => Response.json({error},{status,headers});

function validTrack(track) {
  return track && ID.test(track.id) && typeof track.title === "string" &&
    track.title.trim().length > 0 && track.title.length <= 160 &&
    !/[\[\]\u0000-\u001f\u007f]/.test(track.title) &&
    track.rightsCleared === true && track.ownerApproved === true &&
    track.watermarkVerified === true && VERSIONS.has(track.watermarkVersion) &&
    SHA256.test(track.sha256) && Object.hasOwn(TYPES,track.format) &&
    track.objectKey === "approved-watermarked/" + track.id + "-" + track.sha256 + "." + track.format;
}

export function normalizeMemberMusicManifest(value) {
  if (!value || value.schema !== 1 || !Array.isArray(value.tracks) || value.tracks.length > 1000) return [];
  const ids = new Map();
  for(const t of value.tracks) if(t && typeof t.id === "string") ids.set(t.id,(ids.get(t.id)||0)+1);
  return value.tracks.filter(t=>validTrack(t)&&ids.get(t.id)===1);
}

// Call only after validating the Firebase token and preview enrollment, with role
// and active membership resolved server-side on every request.
export async function handleMemberMusic(req, env, {tier, owner=false}={}) {
  const path = new URL(req.url).pathname;
  if(path!=="/member-music"&&!path.startsWith("/member-music/")) return null;
  if(req.method!=="GET") return reply("Method not allowed",405);
  if(owner!==true&&!["aqualily","marina"].includes(String(tier||"").trim().toLowerCase())) {
    return reply("PrincessTG music exports require Aqualily or Marina.",403);
  }
  if(env.MEMBER_MUSIC_PREVIEW_ENABLED!=="1"||!env.MEMBER_MUSIC_ASSETS) {
    return reply("PrincessTG music exports are not enabled in this preview.",503);
  }
  const list = path==="/member-music";
  const id = list ? "" : path.slice("/member-music/".length);
  if(!list&&!ID.test(id)) return reply("Track is not approved for export.",404);
  try {
    const object = await env.MEMBER_MUSIC_ASSETS.get(MANIFEST);
    const rows = object && object.size <= 1024 * 1024 ? normalizeMemberMusicManifest(await object.json()) : [];
    const publicTrack = t=>({id:t.id,title:t.title,attribution:"Music: "+t.title+" · A PrincessTG Creation"});
    if(list) return Response.json({tracks:rows.map(publicTrack)},{headers});
    const track = rows.find(t=>t.id===id);
    if(!track) return reply("Track is not approved for export.",404);
    const copy = await env.MEMBER_MUSIC_ASSETS.get(track.objectKey);
    if(!copy || !copy.body || !Number.isSafeInteger(copy.size) || copy.size<1 || copy.size>MAX_BYTES ||
      copy.customMetadata?.watermarkVersion!==track.watermarkVersion || copy.customMetadata?.sha256!==track.sha256) {
      return reply("Approved watermarked copy is unavailable.",503);
    }
    return new Response(copy.body,{headers:{...headers,"Content-Type":TYPES[track.format],"Content-Length":String(copy.size)}});
  } catch {
    return reply("PrincessTG music catalog is temporarily unavailable.",503);
  }
}
