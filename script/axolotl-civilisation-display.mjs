/** Display-only preference. No campaign or save data is read or changed. */
export function mountDisplayMode(doc=document) {
  const body=doc.body, tools=doc.querySelector("[data-civ-display-tools]");
  const button=tools?.querySelector("button"), label=button?.querySelector("span");
  const status=tools?.querySelector("[role=status]");
  if(!button||!label||!status||!doc.fullscreenEnabled||
     typeof body?.requestFullscreen!=="function"||typeof doc.exitFullscreen!=="function") return;
  tools.hidden=false;
  const sync=()=>{
    const active=doc.fullscreenElement===body;
    label.textContent=active?"Exit fullscreen":"Fullscreen";
    button.setAttribute("aria-pressed",String(active));
    status.textContent="";
  };
  doc.addEventListener("fullscreenchange",sync);
  let pending=false;
  button.addEventListener("click",async()=>{
    if(pending)return;
    pending=true;
    status.textContent="";
    try{
      if(doc.fullscreenElement===body)await doc.exitFullscreen();
      else await body.requestFullscreen();
    }catch{
      status.textContent="This browser could not switch fullscreen mode.";
    }finally{pending=false;}
  });
  sync();
}
if(typeof document!=="undefined")mountDisplayMode();
