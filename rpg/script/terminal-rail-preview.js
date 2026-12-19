// The temporary timetable uses the same fleet and spacing, running 10x faster.
export const railPreviewSpeed=(location)=>{
 if(!location)return 1;
 const host=location.hostname,local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(host);
 const preview=host.endsWith(".pages.dev")&&host.split(".").length>=4;
 if(!local&&!preview)return 1;
 return new URLSearchParams(location.search).get("railtest")==="0"?1:10;
};
export const RAIL_PREVIEW_SPEED=railPreviewSpeed(globalThis.location);
