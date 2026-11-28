// Shared empty service UI; merchandise and recipes can be populated later.
export class ServicesHUD{
  constructor(onClose){
    this.dialog=document.getElementById("service-dialog");
    this.title=document.getElementById("service-title");
    this.heading=document.getElementById("service-heading");
    this.content=document.getElementById("service-content");
    document.getElementById("close-service").addEventListener("click",()=>this.dialog.close());
    this.dialog.addEventListener("close",onClose);
  }
  open(service){
    if(!service||document.querySelector("dialog[open]"))return false;
    this.title.textContent=service.name;this.heading.textContent=service.heading;
    const empty=document.createElement("p");empty.className="service-empty";empty.textContent=service.empty;
    this.content.replaceChildren(empty);this.dialog.showModal();return true;
  }
  close(){if(this.dialog.open)this.dialog.close();}
}
