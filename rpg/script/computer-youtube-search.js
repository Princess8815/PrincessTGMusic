const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
let functionsClient=null;
async function searchPublicYouTube(query){
 functionsClient??=(async()=>{
  const [{app,usingLocalFirebaseEmulators},sdk]=await Promise.all([
   import("../../script/firebase.js"),
   import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js")
  ]);
  // A static or emulator preview can still play pasted links without contacting the live search API.
  if(usingLocalFirebaseEmulators)throw Object.assign(new Error(),{code:"functions/local-preview"});
  return sdk.httpsCallable(sdk.getFunctions(app,"us-central1"),"rpgYouTubeSearch",{timeout:12000});
 })().catch(e=>{functionsClient=null;throw e;});
 return (await (await functionsClient)({query})).data?.videos??[];
}
export function mountComputerYouTube(root,{openVideo,typeField,search=searchPublicYouTube}){
 const section=el("section"),form=el("form"),field=el("input"),submit=el("button","Search YouTube"),status=el("p"),list=el("ul"),privacy=el("a","Google Privacy Policy");
 section.setAttribute("aria-label","Search YouTube in PTGInternet");
 section.style.cssText="display:grid;gap:.6rem;max-width:850px";
 field.type="search";field.required=true;field.minLength=2;field.maxLength=120;
 field.placeholder="Find a video";field.setAttribute("aria-label","Search YouTube videos");
 field.autocomplete="off";field.dataset.controllerKeyboard="computer-address";field.dataset.controllerKey="ptg-youtube-query";
 field.style.cssText="flex:1 1 14rem;min-width:0";form.style.cssText="display:flex;flex-wrap:wrap;gap:.5rem";
 submit.type="submit";status.setAttribute("role","status");
 privacy.href="https://policies.google.com/privacy";privacy.target="_blank";privacy.rel="noopener noreferrer";
 const notice=el("small","Search terms go to YouTube. No YouTube sign-in is needed to play embedded videos. ");
 notice.append(privacy);form.append(field,submit);section.append(el("h3","YouTube search · PTGInternet"),form,status,list,notice);root.append(section);
 let serial=0,closed=false;
 field.addEventListener("computer-keyboard",()=>typeField?.(field));
 form.addEventListener("submit",async event=>{
  event.preventDefault();const query=field.value.trim();
  if(closed||submit.disabled||query.length<2)return;
  const request=++serial;submit.disabled=true;status.textContent="Searching YouTube…";list.replaceChildren();
  try{
   const videos=await search(query);
   if(closed||serial!==request)return;
   let count=0;
   for(const video of Array.isArray(videos)?videos:[]){
    if(!/^[A-Za-z0-9_-]{11}$/.test(video?.id??"")||typeof video.title!=="string")continue;
    const row=el("li"),play=el("button",video.title);play.type="button";play.dataset.controllerKey="ptg-youtube-"+video.id;
    play.addEventListener("click",()=>openVideo(video.id));row.append(play);
    if(video.channel)row.append(el("span"," · "+video.channel));list.append(row);count++;
   }
   status.textContent=count?"Select a video to open the YouTube player.":"No embeddable videos found.";
  }catch(error){
   if(closed||serial!==request)return;
   const code=error?.code?.split("/").at(-1);
   status.textContent=code==="unauthenticated"?"Sign in to the RPG to search. Pasted video links still work.":code==="permission-denied"?"Verify your PrincessTG email to search. Pasted video links still work.":code==="resource-exhausted"?"YouTube search limit reached. Pasted video links still work.":"YouTube search is unavailable here. You can still paste a YouTube video link in the address bar.";
  }finally{if(serial===request)submit.disabled=false;}
 });
 return {focus:()=>field.focus(),dispose(){closed=true;serial++;field.value="";section.remove();}};
}
