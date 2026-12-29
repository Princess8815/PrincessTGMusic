import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

const panel=document.getElementById("membership-trial");
const form=document.getElementById("membership-trial-form");
const status=document.getElementById("membership-trial-status");
const button=form.querySelector("button");
let revision=0;

async function request(user,action,extra={}) {
  const idToken=await user.getIdToken(true);
  if (auth.currentUser?.uid !== user.uid) throw Error("Your sign-in changed.");
  const response=await fetch("https://princesstg-cd-store-live.transgirl1991.workers.dev/member-benefits",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,idToken,...extra})
  });
  const result=await response.json();
  if (!response.ok) throw Error(result.error || "Trial unavailable.");
  return result;
}

function render(result) {
  form.hidden=!result.eligible;
  const end=Date.parse(result.trialEndsAt || "");
  status.textContent=result.eligible ? "Your account is eligible." :
    end>Date.now() ? "Trial access ends " + new Date(end).toLocaleDateString() + "." :
    result.used ? "Your account has already used its trial." :
    "Trials are available to members without current or prepaid membership.";
}

onAuthStateChanged(auth,async user => {
  const current=++revision;
  panel.hidden=usingLocalFirebaseEmulators;
  form.hidden=true;
  button.disabled=false;
  if (panel.hidden) return;
  if (!user?.emailVerified) {
    status.textContent=user ? "Verify your email to check eligibility." : "Sign in to check trial eligibility.";
    return;
  }
  status.textContent="Checking trial eligibility…";
  try {
    const result=await request(user,"trialStatus");
    if (current===revision) render(result);
  } catch(error) { if (current===revision) status.textContent=error.message; }
});

form.addEventListener("submit",async event => {
  event.preventDefault();
  const user=auth.currentUser,current=revision,tier=form.elements.tier;
  if (!user || form.hidden || button.disabled || usingLocalFirebaseEmulators) return;
  if (!confirm("Start your 30-day " + tier.selectedOptions[0].text + " trial now? You can use one trial per account.")) return;
  button.disabled=true;
  status.textContent="Starting your trial…";
  try {
    const result=await request(user,"startTrial",{tier:tier.value});
    if (current===revision) render(result);
  } catch(error) { if (current===revision) status.textContent=error.message; }
  finally { if (current===revision) button.disabled=false; }
});
