import {auth,db} from "./firebase.js";
import {PHOENIX_ID} from "./phoenix-secret.mjs";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {doc,getDocFromServer} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
let epoch=0;
onAuthStateChanged(auth,async user=>{const current=++epoch,status=document.getElementById("phoenix-status"),content=document.getElementById("phoenix-content");content.hidden=true;status.hidden=false;if(!user){status.textContent="This secret has not awakened.";return;}try{const owned=await getDocFromServer(doc(db,"users",user.uid,"starlightCollectibles",PHOENIX_ID));if(epoch!==current)return;if(owned.exists()){content.hidden=false;status.hidden=true;}else status.textContent="This secret has not awakened.";}catch{if(epoch===current)status.textContent="Unable to check your collection.";}});