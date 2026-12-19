// This flag selects a denser timetable only. The track and all travel speeds stay the same.
export function railPreviewEnabled(location){
 if(!location)return false;
 const host=location.hostname,local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(host);
 const preview=host.endsWith(".pages.dev")&&host.split(".").length>=4;
 return (local||preview)&&new URLSearchParams(location.search).get("railtest")!=="0";
}
export const RAIL_PREVIEW_ENABLED=railPreviewEnabled(globalThis.location);
