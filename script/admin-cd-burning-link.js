import {watchOwnerRole} from "./staff-auth.js";
const link=document.getElementById("cd-burning-owner-link");
if(link)watchOwnerRole(allowed=>{link.hidden=allowed!==true;});
