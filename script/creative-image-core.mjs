import {creditsForUsd,meetsTier} from "./membership-tiers.mjs";
export const IMAGE_QUALITIES=["low","medium","high"];
export const imageTier=q=>q==="low"?"flowey":"aqualily";
export function imageQuote(quality,prices){if(!IMAGE_QUALITIES.includes(quality)||!Number.isFinite(prices?.[quality])||prices[quality]<=0)throw Error("Image pricing unavailable");return creditsForUsd(prices[quality]);}
export function canGenerateImage(tier,quality){return IMAGE_QUALITIES.includes(quality)&&meetsTier(tier,imageTier(quality));}
