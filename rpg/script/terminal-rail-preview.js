// Opt-in on local and preview builds. Run the same three trains and unchanged
// separation, ten times faster, rather than stacking trains on occupied rails.
export const railPreviewSpeed=(location)=>{
 if(!location||!(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.hostname.endsWith(".pages.dev")))return 1;
 return new URLSearchParams(location.search).get("railtest")==="1"?10:1;
};
export const RAIL_PREVIEW_SPEED=railPreviewSpeed(globalThis.location);
