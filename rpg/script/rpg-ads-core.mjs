// Keep the publishing gate closed until the custom domain is Ready and the
// certified CMP is published. Local promos and previews do not contact the ad provider.
export const LIVE_RPG_ADS=false;
export const RPG_AD_ORIGIN="https://princesstg-creations.com";
export const RPG_AD_PLACEMENTS={title:{width:468,height:60},changelog:{width:300,height:250}};
export function rpgAdMode({origin,path,preview,standalone,embedded,settings,state,status,ready=LIVE_RPG_ADS}){
 if(standalone||embedded||!/^\/rpg(?:\/|\/index(?:\.html)?)?$/i.test(path)||!settings||!state||state.error)return null;
 if(state.uid&&(!state.ready||!state.active||status!=="free"))return null;
 // Approval and consent have their own publishing gate. Staff never see
 // real inventory when using the Free test view.
 if(origin===RPG_AD_ORIGIN&&ready&&settings.realAdsRequested&&!state.staff)return "live";
 if(settings.testBanners&&(origin===RPG_AD_ORIGIN||origin==="https://princesstgcreations.pages.dev"||preview))return "house";
 return null;
}
export function rpgAdPlacement({wide,gameActive,visible=true,dialogs=[]}){
 if(!wide||gameActive||!visible)return null;
 if(dialogs.length===0)return "title";
 return dialogs.length===1&&dialogs[0]==="changelog-dialog"?"changelog":null;
}
