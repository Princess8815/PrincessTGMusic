import {auth} from "../../script/firebase.js";
import {signInWithEmailAndPassword,signOut,onAuthStateChanged,GoogleAuthProvider,signInWithPopup} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {currentTier,tierLabel} from "../../script/membership-presentation.mjs";
import {TIER_ORDER} from "../../script/membership-tiers.mjs";
import {MEMBERSHIP_URL} from "./console-mode.js";
const $=id=>document.getElementById(id);
const tiers=[
 "Explore Willowfin and start your adventure.",
 "Unlock paid RPG areas and members-only activities.",
 "Includes Flowey and access to Moonfern Hollow.",
 "Includes Aqualily. More Marina content is planned."
];
export function mountConsoleUI(game){
 const account=$("rpg-console-account"),shop=$("rpg-console-shop"),form=$("rpg-console-login");
 const state=$("rpg-console-account-state"),status=$("rpg-console-login-status"),member=$("rpg-console-membership");
 const play=$("play-button"),password=$("rpg-console-password"),email=$("rpg-console-email");
 const logout=$("rpg-console-sign-out"),google=$("rpg-console-google");
 let authKnown=false,busy=false,identity=null;
 let timer;
 function sync(){
  const user=identity,details=game.membership?.state;
  state.textContent=!authKnown?"Checking for a PrincessTG Creations session…":user
   ?(user.displayName?"Signed in as "+user.displayName:"PrincessTG Creations account connected")+(user.emailVerified?"":" · Verify your email on the website.")
   :"Play as a guest or sign in to your existing PrincessTG Creations account.";
  form.hidden=!authKnown||!!user;logout.hidden=!user;google.hidden=!authKnown||!!user;
  play.disabled=busy;
  logout.disabled=google.disabled=busy;
  member.textContent=!user?"Sign in at the title screen to see your current plan."
   : navigator.onLine===false?"Reconnect to check your membership."
   :details?.error?"Membership couldn’t be checked. Reconnect or sign in again."
   :details?.uid===user.uid&&details.ready?"Current plan: "+tierLabel(currentTier(details)):"Checking membership…";
  for(const card of shop.querySelectorAll("[data-tier]")){
   const yes=Boolean(user&&details?.uid===user.uid&&details.ready&&navigator.onLine!==false&&currentTier(details)===card.dataset.tier);
   if(yes)card.setAttribute("aria-current","true");else card.removeAttribute("aria-current");
  }
 }
 const open=d=>{game.clearKeys();if(!d.open)d.showModal();sync();};
 $("open-console-account").onclick=()=>open(account);
 for(const id of ["open-console-membership","open-console-membership-game"])$(id).onclick=()=>open(shop);
 for(const d of [account,shop])d.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
 account.addEventListener("close",()=>{password.value="";status.textContent="";});
 const action=async(work,oauth=false)=>{
  if(busy||game.active)return;
  busy=true;form.querySelector('[type="submit"]').disabled=true;
  sync();status.textContent="Connecting…";
  try{await work();password.value="";status.textContent="Account updated.";}
  catch(error){
   status.textContent=oauth&&["auth/unauthorized-domain","auth/popup-blocked","auth/operation-not-supported-in-this-environment"].includes(error?.code)
    ?"Google sign-in isn’t available in this preview browser. Use your existing email and password, or play as a guest."
    :error?.code==="auth/network-request-failed"?"Couldn’t connect. Try again when online.":"Sign-in didn’t complete. Check your details and try again.";
   password.value="";
  }finally{busy=false;form.querySelector('[type="submit"]').disabled=false;sync();}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const login=email.value.trim(),secret=password.value;
  if(login&&secret)void action(()=>signInWithEmailAndPassword(auth,login,secret));
 };
 google.onclick=()=>void action(()=>signInWithPopup(auth,new GoogleAuthProvider()),true);
 logout.onclick=()=>void action(()=>signOut(auth));
 for(const [i,tier] of TIER_ORDER.entries()){
  const li=document.createElement("li");li.dataset.tier=tier;
  const label=document.createElement("strong"),desc=document.createElement("span");label.textContent=tierLabel(tier);desc.textContent=tiers[i];li.append(label,desc);
  $("rpg-console-plans").append(li);
 }
 $("rpg-console-store-url").textContent=MEMBERSHIP_URL;
 $("rpg-console-store-open").onclick=async()=>{
  const b=$("rpg-console-store-open");b.disabled=true;
  try{
   if(game.active&&!await game.saves?.flush()){$("rpg-console-shop-note").textContent="Couldn’t save. Try again before opening the shop.";return;}
   if(typeof window.ptgDesktop?.openMembership==="function")window.ptgDesktop.openMembership();
   else window.location.assign(MEMBERSHIP_URL);
  }finally{b.disabled=false;}
 };
 onAuthStateChanged(auth,user=>{identity=user;authKnown=true;clearTimeout(timer);sync();},()=>{
  authKnown=true;identity=null;sync();state.textContent="Account service unavailable. You can still try playing as a guest.";
 });
 timer=setTimeout(()=>{if(!authKnown){authKnown=true;sync();}},7000);
 setInterval(()=>{if(account.open||shop.open)sync();},1000);
 window.addEventListener("online",sync);window.addEventListener("offline",sync);
 sync();
}
