export const CHALLENGE_LINKS=Object.freeze({
  regular:"https://buy.stripe.com/4gM6oG67sfOidex7aC73G01",
  accidental:"https://buy.stripe.com/5kQ6oG7bwatYcatgLc73G00"
});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isLegacyReference=reference=>typeof reference==="string"&&/^\d{4}$/.test(reference);
export function validChallengeReference(reference){
  return typeof reference==="string"&&(uuid.test(reference)||isLegacyReference(reference));
}
export function challengePaymentUrl(kind,reference,links=CHALLENGE_LINKS){
  if(!Object.hasOwn(CHALLENGE_LINKS,kind)||!validChallengeReference(reference))return null;
  try{
    const url=new URL(links[kind]);
    if(url.origin!=="https://buy.stripe.com"||url.username||url.password||url.search||url.hash||
       !/^\/[a-zA-Z0-9]+$/.test(url.pathname))return null;
    url.searchParams.set("client_reference_id",reference);
    return url.href;
  }catch{return null;}
}
