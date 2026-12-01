// Load admin panels only when visible and authorized, including keyboard/hash navigation.
export function lazyAdminPanel(id,load,reset){
 const panel=document.getElementById("rpg-admin-panel-"+id);
 let role=null,started=false;
 const check=()=>{if(role!==true||started||!panel||panel.closest("[hidden]"))return;started=true;Promise.resolve().then(load).catch(console.error);};
 const observer=new MutationObserver(check);
 for(let e=panel;e;e=e.parentElement)observer.observe(e,{attributes:true,attributeFilter:["hidden"]});
 return value=>{role=value;if(value!==true){started=false;reset(value);return;}check();};
}
