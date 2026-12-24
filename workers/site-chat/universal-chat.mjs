// Source identities come from dedicated server keys or the authenticated web route.
// No Firebase tokens, raw platform IDs or bridge secrets are included in a feed.
const enc=new TextEncoder();
const SOURCES=["website","rpg","minecraft","discord"];
const ID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const DISCORD_ID=/^[0-9]{17,20}$/;
export const allowedSources=value=>{
 if(value===null)return SOURCES;
 if(value==="")return [];
 const values=value.split(",");
 return SOURCES.filter(source=>values.includes(source));
};
export const sourceForRoom=room=>room==="axolotl-rpg"?"rpg":"website";
export const universalEnabled=env=>env.CHAT_UNIVERSAL_ENABLED==="yes"&&env.CHAT_OPENAI_MODERATION==="yes"&&typeof env.OPENAI_API_KEY==="string"&&env.OPENAI_API_KEY.trim().length>0;
const digest=async value=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value)));
const same=async(a,b)=>{
 if(typeof a!=="string"||typeof b!=="string"||b.length<32||a.length>512)return false;
 const [x,y]=await Promise.all([digest(a),digest(b)]);
 let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
};
export async function bridgeSource(req,env){
 // API is never CORS-enabled and is inaccessible to a browser session.
 if(req.headers.has("Origin"))return null;
 const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
 const minecraft=env.CHAT_MINECRAFT_BRIDGE_SECRET,discord=env.CHAT_DISCORD_BRIDGE_SECRET;
 // Refuse a misconfigured single shared credential rather than let a bridge spoof source.
 if(minecraft&&discord&&minecraft===discord)return null;
 if(await same(token,minecraft))return "minecraft";
 if(await same(token,discord))return "discord";
 return null;
}
export async function bridgeActor(source,platformId,secret){
 const normalized=typeof platformId==="string"?(source==="minecraft"?platformId.toLowerCase():platformId):"";
 const bedrock=/^bedrock:([1-9][0-9]{0,19})$/.exec(normalized);
 const verifiedId=ID.test(normalized)||bedrock&&BigInt(bedrock[1])<=18_446_744_073_709_551_615n;
 if(!(source==="minecraft"?verifiedId:source==="discord"&&DISCORD_ID.test(normalized)))return null;
 if(typeof secret!=="string"||secret.length<32)return null;
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const signed=new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("ptg-chat-bridge:"+source+":"+normalized)));
 return [...signed.slice(0,20)].map(n=>n.toString(16).padStart(2,"0")).join("");
}
export const safeBridgeName=value=>{
 if(typeof value!=="string")return null;
 const normalized=value.normalize("NFC").trim().replace(/\s+/g," ");
 return /^[\p{L}\p{M}\p{N}_ .'-]{1,32}$/u.test(normalized)&&!/\b[a-z][a-z0-9-]+\.(?:com|net|org|gg|io|dev|me|co|xyz)\b/i.test(normalized)?normalized:null;
};
export const parseCursor=value=>value===null?null:/^\d{1,15}$/.test(value)&&Number.isSafeInteger(Number(value))?Number(value):NaN;
