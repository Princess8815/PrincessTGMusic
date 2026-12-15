const ENDPOINT="https://api.openai.com/v1/moderations";

export async function screenChatMessage(input,key){
 if(typeof key!=="string"||!key.trim())throw Error("Chat moderation is not configured.");
 const response=await fetch(ENDPOINT,{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(4500),
  headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
  body:JSON.stringify({model:"omni-moderation-latest",input})
 });
 if(!response.ok)throw Error("Chat moderation is unavailable.");
 const result=(await response.json()).results?.[0];
 if(typeof result?.flagged!=="boolean")throw Error("Chat moderation returned no decision.");
 const categories=result.categories||{},scores=result.category_scores||{};
 const severe=result.flagged&&["harassment","harassment/threatening","hate","hate/threatening"]
  .some(key=>categories[key]===true&&typeof scores[key]==="number"&&scores[key]>=.97);
 return {flagged:result.flagged,severe};
}
