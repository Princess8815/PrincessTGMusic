export const TIER_ORDER=Object.freeze(["bubbles","flowey","aqualily","marina"]);
export const TIERS=Object.freeze({
 bubbles:Object.freeze({name:"Bubbles",priceCents:0,credits:0,multiplier:1,description:"Free membership with ads and standard Star Coins."}),
 flowey:Object.freeze({name:"Flowey",priceCents:1000,credits:2000,multiplier:2,description:"No ads, paid game benefits, offline music and standard video editing."}),
 aqualily:Object.freeze({name:"Aqualily",priceCents:3000,credits:10000,multiplier:2.5,description:"Flowey benefits plus exclusive purchases and higher-quality video."}),
 marina:Object.freeze({name:"Marina",priceCents:9900,credits:50000,multiplier:5,description:"Aqualily benefits plus future exclusive quest and chat title."})
});
export const tierRank=t=>TIER_ORDER.indexOf(t);
export const meetsTier=(actual,required)=>tierRank(required)>=0&&tierRank(actual)>=tierRank(required);
export function activeTier({expiresAt,tier,staff=false,override="actual",active=true}={},now=Date.now()){
 if(!active)return "bubbles";
 if(staff)return override==="free"?"bubbles":TIER_ORDER.includes(override)?override:"marina";
 const end=typeof expiresAt==="number"?expiresAt:Date.parse(expiresAt||"");
 return end>now?(tierRank(tier)>0?tier:"flowey"):"bubbles";
}
export const CREDIT_UNIT_USD=.001;
export function creditsForUsd(usd){if(!Number.isFinite(usd)||usd<0)throw Error("Invalid API price");return Math.ceil(usd*1150);}
export function textCredits(input,output,{inputPerMillion=.75,outputPerMillion=4.5}={}){
 if(!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input<0||output<0)throw Error("Invalid token counts");
 return creditsForUsd((input*inputPerMillion+output*outputPerMillion)/1e6);
}
export const ANNUAL_BILLED_MONTHS=10;
export function membershipPack(tier,annual=false){
 if(!meetsTier(tier,"flowey"))throw Error("Invalid paid tier");
 return {id:tier+(annual?"-annual":"-monthly"),name:TIERS[tier].name+(annual?" Annual":" Monthly"),tier,kind:"membership",priceCents:TIERS[tier].priceCents*(annual?ANNUAL_BILLED_MONTHS:1),days:annual?365:30,creditPeriods:annual?12:1,description:TIERS[tier].description,active:true};
}
