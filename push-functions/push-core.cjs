const {createHash}=require("node:crypto");
const categories=Object.freeze(["songs","albums","games","events","membership","rewards"]);
function tokenId(token){if(typeof token!=="string"||token.length<20||token.length>4096||/\s/.test(token))throw Error("Invalid token");return createHash("sha256").update(token).digest("hex")}
function preferences(value){if(!Array.isArray(value)||value.length>categories.length||value.some(x=>!categories.includes(x)))throw Error("Invalid preferences");return [...new Set(value)]}
function announcement(value){const {category,title,body}=value||{};if(!categories.includes(category)||typeof title!=="string"||!title.trim()||title.length>100||typeof body!=="string"||!body.trim()||body.length>300)throw Error("Invalid announcement");return {category,title:title.trim(),body:body.trim()}}
function staff(user){return !!user&&["admin","owner"].includes(user.role)&&(user.status||"active")==="active"}
function expired(code){return ["messaging/registration-token-not-registered","messaging/invalid-registration-token"].includes(code)}
module.exports={categories,tokenId,preferences,announcement,staff,expired};
