(() => {
 const params=new URLSearchParams(location.search),state=params.get("state"),code=params.get("code"),error=params.get("error");
 const expected=sessionStorage.getItem("ptg-discord-oauth-state");
 sessionStorage.removeItem("ptg-discord-oauth-state");history.replaceState(null,"",location.pathname);
 if(expected&&state===expected&&/^[a-f0-9]{64}$/.test(state)&&typeof code==="string"&&/^[a-zA-Z0-9._~-]{6,1024}$/.test(code)&&!error)sessionStorage.setItem("ptg-discord-oauth-result",JSON.stringify({state,code}));
 else{sessionStorage.removeItem("ptg-discord-oauth-result");sessionStorage.setItem("ptg-discord-oauth-notice","Discord authorization canceled or expired. Start again.");}
 location.replace("/pages/profile.html#tab-discord");
})();
