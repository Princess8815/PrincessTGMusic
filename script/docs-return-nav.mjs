// Only the named same-site tool can change the fixed return destination.
export function docsReturnRoute(search=""){
 return new URLSearchParams(search).get("from")==="novel-crafter"
  ? {backHref:"./novel-crafter.html",backLabel:"Back to Novel Crafter",otherHref:"../index.html",otherLabel:"Website home"}
  : {backHref:"../index.html",backLabel:"Back to website",otherHref:"./novel-crafter.html",otherLabel:"Novel Crafter"};
}
export function configureDocsReturn(document,search){
 const link=document.getElementById("doc-back-link"),label=document.getElementById("doc-back-label"),other=document.getElementById("doc-other-tool");
 if(!link||!label||!other)return;
 const route=docsReturnRoute(search);
 link.setAttribute("href",route.backHref);label.textContent=route.backLabel;
 other.setAttribute("href",route.otherHref);other.textContent=route.otherLabel;
}
if(typeof document!=="undefined")configureDocsReturn(document,location.search);
