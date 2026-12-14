// Keep the publishing gate closed until the custom domain is Ready and the
// certified CMP is published. The preview does not contact the ad provider.
export const LIVE_RPG_ADS=false;
export const RPG_AD_ORIGIN="https://princesstg-creations.com";
export const RPG_AD_PLACEMENTS={title:{width:468,height:60},changelog:{width:300,height:250}};
export function rpgAdMode({origin,path,preview,standalone,embedded,settings,state,status,ready=LIVE_RPG_ADS}){
 if(standalone||embedded||!/^\/rpg(?:\/|\/index(?:\.html)?)?$/i.test(path)||!settings||!state||state.error)return null;
 if(state.uid&&(!state.ready||!state.active||status!=="free"))return null;
 if(preview&&settings.testBanners&&(origin!==RPG_AD_ORIGIN||state.staff&&state.override==="free"))return "preview";
 if(origin!==RPG_AD_ORIGIN||!ready||!settings.realAdsRequested)return null;
 // Staff using the Free test view see samples, never real inventory.
 if(state.staff)return null;
 return "live";
}
export function rpgAdPlacement({wide,gameActive,visible=true,dialogs=[]}){
 if(!wide||gameActive||!visible)return null;
 if(dialogs.length===0)return "title";
 return dialogs.length===1&&dialogs[0]==="changelog-dialog"?"changelog":null;
}
