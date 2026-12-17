// Shared empty service UI; merchandise and recipes can be populated later.
export class ServicesHUD{
  constructor(onClose,production){
    this.production=production;
    this.dialog=document.getElementById("service-dialog");
    this.title=document.getElementById("service-title");
    this.heading=document.getElementById("service-heading");
    this.content=document.getElementById("service-content");
    document.getElementById("close-service").addEventListener("click",()=>this.dialog.close());
    this.dialog.addEventListener("cancel",event=>{const back=this.content.querySelector("[data-production-back]");if(back){event.preventDefault();back.click();}});
    this.dialog.addEventListener("close",()=>{const after=this.afterClose;this.afterClose=null;onClose();after?.();});
  }
  open(service,station,afterClose=null){
    if(!service||document.querySelector("dialog[open]"))return false;
    this.afterClose=typeof afterClose==="function"?afterClose:null;
    this.dialog.dataset.station=station;this.title.textContent=service.name;this.heading.textContent=service.heading;
    const empty=document.createElement("p");empty.className="service-empty";empty.textContent=service.empty;
    this.content.classList.remove("production-content");this.content.setAttribute("role",station==="bank"?"group":"status");this.content.replaceChildren(empty);
    if(["shop","forge","blacksmith","portable","bank","sawmill","build-bench","ikea"].includes(station))this.production.render(this.content,station);
    this.dialog.showModal();return true;
  }
  close(){if(this.dialog.open)this.dialog.close();}
}
