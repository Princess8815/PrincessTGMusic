import {usingLocalFirebaseEmulators} from "./firebase.js";
import {previewGameSanction} from "./game-access-preview.js";
const result=document.querySelector("[role=status]");
document.querySelector("form").onsubmit=async event=>{
 event.preventDefault();
 if(!usingLocalFirebaseEmulators){result.textContent="Staff changes are disabled outside the local test emulator.";return;}
 const fields=new FormData(event.currentTarget),remove=event.submitter?.value==="remove";
 if(!confirm(remove?"Remove this test game ban?":"Apply this game ban to the test account?"))return;
 try{await previewGameSanction(fields.get("uid"),{reason:fields.get("reason"),days:Number(fields.get("days")),remove});result.textContent="Test game access updated.";}
 catch(e){result.textContent=e.message;}
};
