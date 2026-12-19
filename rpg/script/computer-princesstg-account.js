// First-party credentials stay in the RPG document. Never send them (or
// Firebase tokens) to a website preview or change the RPG's save account.
let sessionNumber=0;
export async function createPrincessTGComputerSession(){
 const [{app,usingLocalFirebaseEmulators},apps,sdk]=await Promise.all([
  import("../../script/firebase.js"),
  import("https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js")
 ]);
 const separate=apps.initializeApp(app.options,"ptg-computer-"+(++sessionNumber));
 try{
  const auth=sdk.initializeAuth(separate,{persistence:sdk.inMemoryPersistence});
  if(usingLocalFirebaseEmulators)sdk.connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
  await auth.authStateReady();
  return {
   async signIn(email,password){
    const {user}=await sdk.signInWithEmailAndPassword(auth,email,password);
    return {name:user.displayName||"",email:user.email||"",verified:user.emailVerified};
   },
   signOut:()=>sdk.signOut(auth),
   async dispose(){try{await sdk.signOut(auth);}finally{await apps.deleteApp(separate);}}
  };
 }catch(error){await apps.deleteApp(separate);throw error;}
}

const el=(tag,value)=>{const e=document.createElement(tag);if(value)e.textContent=value;return e;};
export function mountPrincessTGComputerAccount(root,{typeField,createSession=createPrincessTGComputerSession}={}){
 const heading=el("h3","PrincessTG Creations account"),desc=el("p","Sign in to PrincessTG inside PTGInternet. This session is separate from the RPG and ends when you close PTGInternet.");
 const form=el("form"),email=el("input"),password=el("input"),submit=el("button","Sign in to PrincessTG"),status=el("p"),profile=el("section"),identity=el("p"),logout=el("button","Sign out of PTGInternet");
 form.style.cssText="display:grid;gap:.65rem;max-width:28rem";form.autocomplete="off";
 status.setAttribute("role","status");
 for(const [field,label,type,limit] of [[email,"PrincessTG email","email",254],[password,"PrincessTG password","password",512]]){
  field.type=type;field.maxLength=limit;field.required=true;field.autocomplete="off";field.spellcheck=false;field.autocapitalize="none";
  field.setAttribute("aria-label",label);field.dataset.controllerKeyboard="computer-address";
  const row=el("label",label);row.style.cssText="display:grid;gap:.2rem";row.append(field);form.append(row);
  field.addEventListener("computer-keyboard",()=>typeField?.(field));
 }
 submit.type="submit";logout.type="button";
 form.append(submit);profile.append(el("h4","Signed in"),identity,logout);profile.hidden=true;
 root.append(heading,desc,form,status,profile);
 let closed=false,job=null,session=null;
 const clear=()=>{password.value="";};
 const run=work=>{
  if(job||closed)return;
  job=Promise.resolve().then(work).finally(()=>{job=null;if(!closed){submit.disabled=false;logout.disabled=false;}});
 };
 form.addEventListener("submit",event=>{
  event.preventDefault();if(job||closed||!form.reportValidity())return;
  const userEmail=email.value.trim(),secret=password.value;clear();submit.disabled=true;status.textContent="Signing in to PrincessTG…";
  run(async()=>{
   try{
    session??=await createSession();
    if(closed)return;
    const user=await session.signIn(userEmail,secret);
    if(closed)return;
    identity.textContent=(user.name?user.name+" · ":"")+user.email+(user.verified?" · Email verified":" · Email not verified");
    status.textContent="You logged in from a computer you built inside Axolotl RPG.";
    email.value="";form.hidden=true;profile.hidden=false;logout.focus();
   }catch(error){
    if(closed)return;
    status.textContent=error?.code==="auth/network-request-failed"?"Can’t reach PrincessTG right now. Try again.":"Couldn’t sign in. Check your PrincessTG email and password and try again.";
    password.focus();
   }
  });
 });
 logout.addEventListener("click",()=>{
  if(job||closed)return;logout.disabled=true;
  run(async()=>{
   try{await session?.signOut();if(closed)return;identity.textContent="";profile.hidden=true;form.hidden=false;status.textContent="Signed out of PTGInternet.";email.focus();}
   catch{if(!closed)status.textContent="Couldn’t sign out. Closing PTGInternet ends this session.";}
  });
 });
 return {hide(){clear();},show(){(form.hidden?logout:email).focus();},dispose(){
  if(closed)return;closed=true;clear();email.value="";identity.textContent="";
  // An in-flight sign-in cannot outlive cleanup or leave a persisted session.
  void Promise.resolve(job).catch(()=>{}).then(()=>session?.dispose()).catch(()=>{});
 }};
}
