const $=id=>document.getElementById(id);
const status=message=>{$("status").textContent=message;};
if(location.protocol!=="http:"||!["127.0.0.1","localhost"].includes(location.hostname)){
 status("This rehearsal only runs on your computer through VS Code Live Server.");
}else{
 try{
  const {auth,usingLocalFirebaseEmulators}=await import("./firebase.js");
  const {onAuthStateChanged}=await import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js");
  if(usingLocalFirebaseEmulators)throw Error("Open Live Server with the real site sign-in, not the Firebase emulator.");
  let serial=0,busy=false,audioURL;
  const clear=()=>{
   if(audioURL)URL.revokeObjectURL(audioURL);
   audioURL=null;$("audio").pause();$("audio").removeAttribute("src");$("audio").hidden=true;$("download").removeAttribute("href");$("download").hidden=true;
  };
  async function request(user,path,data){
   if(!user||auth.currentUser!==user)throw Error("Sign in on the main page of this same Live Server tab first, then reopen the test.");
   const token=await user.getIdToken();
   let r;
   try{r=await fetch("http://127.0.0.1:8787/elevenlabs-rehearsal/"+path,{
    cache:"no-store",headers:{Authorization:"Bearer "+token,...(data?{"Content-Type":"application/json"}:{})},
    ...(data?{method:"POST",body:JSON.stringify(data)}:{})
   });}catch{throw Error("Start the updated community test server in the VS Code terminal, then reload.");}
   if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||"The local test could not finish.");
   if(auth.currentUser!==user)throw Error("Your sign-in changed. No audio was displayed.");
   return r;
  }
  async function refresh(user,n){
   const {remaining}=await (await request(user,"status")).json();
   if(n!==serial)return;
   $("rehearsal").hidden=false;$("generate").disabled=busy||remaining<=0;
   $("remaining").textContent=remaining+" of 3 test attempts left in this server run.";
  }
  onAuthStateChanged(auth,async user=>{
   const n=++serial;busy=false;clear();$("rehearsal").hidden=true;
   try{await refresh(user,n);if(n===serial)status("Ready. Generating a line may use ElevenLabs credits.");}
   catch(e){if(n===serial)status(e.message);}
  });
  $("rehearsal").onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const script=$("line").value.trim(),n=serial,user=auth.currentUser;
   if(!script){status("Enter a short line first.");return;}
   busy=true;$("generate").disabled=true;clear();status("Generating one test recording…");
   try{
    const r=await request(user,"generate",{script,requestId:crypto.randomUUID()});
    const audio=await r.blob();if(n!==serial||user!==auth.currentUser)return;
    audioURL=URL.createObjectURL(audio);$("audio").src=audioURL;$("audio").hidden=false;
    $("download").href=audioURL;$("download").hidden=false;
    status("Recording ready. Play it, download it, and check the test workspace’s usage.");
   }catch(e){if(n===serial)status(e.message);}
   finally{if(n===serial){busy=false;await refresh(user,n).catch(()=>{});}}
  };
 }catch(e){status(e.message);}
}
