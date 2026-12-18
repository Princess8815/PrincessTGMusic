import {ASSET_TYPES,BEHAVIORS,LOCAL_ASSET_LIMIT,assetSpec,readAssetFile,loadDrafts,saveDrafts,sceneAssetPlacements,draftShopRows,inspectDraft} from "./dev-asset-data.js";
const node=(tag,txt)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;return el;};
const button=(label,run)=>{const b=node("button",label);b.type="button";b.onclick=run;return b;};
const setOptions=(select,choices)=>select.replaceChildren(...choices.map(([value,label])=>{const o=node("option",label);o.value=value;return o;}));
const labels={item:"Item (PNG)",furniture:"Furniture (GLB)",npc:"NPC (GLB)",monster:"Monster (GLB)",prop:"World prop (GLB)"};
const shops={map:"Map placement",general:"General Store",axkea:"Axkea"};
const number=(input)=>input.valueAsNumber;
const coordinate=value=>Math.round(value*100)/100;

export class DevAssetEditor{
 constructor(dev){this.dev=dev;this.rows=[];this.urls=new Map();this.places=[];this.version=0;}
 allowed(){const d=this.dev,s=d.g.saves;return !!(d.active&&d.allowed&&s?.uid&&s.auth.currentUser?.uid===s.uid);}
 uid(){return this.dev.g.saves?.uid;}
 detachScene(){if(this.scene){this.scene.devAssetPlacements=[];this.scene.assetRevision=(this.scene.assetRevision??0)+1;}this.scene=null;}
 closeState(){this.dialog?.close();this.detachScene();this.rows=[];this.loadedUid=null;this.version++;for(const url of this.urls.values())URL.revokeObjectURL(url);this.urls.clear();}
 url(row){if(!this.urls.has(row.id))this.urls.set(row.id,URL.createObjectURL(row.blob));return this.urls.get(row.id);}
 refreshURLs(){
  const ids=new Set(this.rows.map(r=>r.id));
  for(const [id,url] of this.urls)if(!ids.has(id)){URL.revokeObjectURL(url);this.urls.delete(id);}
 }
 sync(){
  if(!this.allowed()||this.loadedUid!==this.uid()){this.detachScene();return;}
  const scene=this.dev.g.scene;if(!scene)return;
  if(this.scene===scene&&this.syncedVersion===this.version)return;
  if(this.scene!==scene)this.detachScene();
  this.scene=scene;this.syncedVersion=this.version;
  scene.devAssetPlacements=sceneAssetPlacements(this.rows,scene.id,row=>this.url(row));
  scene.assetRevision=(scene.assetRevision??0)+1;
 }
 async start(){
  if(!this.allowed())return false;
  const uid=this.uid();
  if(this.loadedUid===uid)return true;
  try{
   const rows=await loadDrafts(uid);
   if(!this.allowed()||this.uid()!==uid)return false;
   this.rows=rows;this.loadedUid=uid;this.version++;this.sync();return true;
  }catch(e){this.dev.message("Couldn’t open local asset drafts: "+e.message);return false;}
 }
 inspect(){
  if(!this.allowed()||this.loadedUid!==this.uid())return;
  const {x,y}=this.dev.aim(),g=this.dev.g;
  if(x===null||y===null)return this.dev.message("Aim at an imported asset on the ground.");
  const list=(g.scene.devAssetPlacements??[]).map(d=>({d,distance:Math.hypot(x+.5-d.x,y+.5-d.z)})).filter(q=>q.distance<=1.1).sort((a,b)=>a.distance-b.distance);
  if(!list.length)return this.dev.message("No imported asset near the crosshair.");
  this.dev.message(inspectDraft(list[0].d,g.world.monsters));
 }
 scenes(){
  const g=this.dev.g,all=[g.world,...Object.values(g.world.interiors??{}),g.scene];
  return new Map(all.filter(w=>w?.id).map(w=>[w.id,w]));
 }
 async open(){
  if(!this.allowed()||this.dialog||this.opening)return;
  this.opening=true;
  try{if(!await this.start())return;this.build();}finally{this.opening=false;}
 }
 build(){
  const d=this.dev,g=d.g,dialog=this.dialog=node("dialog"),form=node("form"),controls={},boxes={};
  dialog.id="rpg-dev-asset-editor";dialog.style.cssText="width:min(750px,93vw);max-height:85vh;overflow:auto;background:#163438;color:#fff0ce;border:1px solid #d7c79b;border-radius:10px;padding:18px;text-align:left";dialog.setAttribute("aria-labelledby","rpg-dev-asset-editor-title");
  form.style.cssText="display:grid;gap:10px";
  const title=node("h2","Import game assets");title.id="rpg-dev-asset-editor-title";title.style.margin="0";
  const notice=node("p","Local staff preview. Drafts stay in this browser. Saving here does not publish to the map or either live shop.");notice.style.margin="0";
  const fields=node("div");fields.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px";
  const field=(key,label,tag="input",type="text",attrs={})=>{
   const l=boxes[key]=node("label",label),el=controls[key]=node(tag);el.name=key;
   if(tag==="input")el.type=type;
   Object.assign(el,attrs);l.style.cssText="display:grid;gap:3px;align-content:start";l.append(el);fields.append(l);return el;
  };
  const pick=field("draft","Saved asset","select");
  const type=field("type","Asset type","select");setOptions(type,ASSET_TYPES.map(k=>[k,labels[k]]));
  const name=field("name","Name","input","text",{maxLength:48,placeholder:"Willowfin statue"});
  const file=field("file","Asset file","input","file");
  const target=field("destination","Add to","select");
  const behavior=field("behavior","Behavior","select");
  const desc=field("description","Description / dialogue","textarea","text",{maxLength:500,rows:2});
  const map=field("map","Map","select"),sceneList=this.scenes();setOptions(map,[...sceneList].map(([id,w])=>[id,w.name??id]));
  const x=field("x","X (tile)","input","number",{step:"any"}),y=field("y","Y (elevation)","input","number",{step:"any"}),z=field("z","Z (tile)","input","number",{step:"any"});
  const rot=field("rotation","Rotation","select");setOptions(rot,[[0,"0°"],[1,"90°"],[2,"180°"],[3,"270°"]]);
  const scale=field("scale","Scale multiplier","input","number",{step:"any"});
  const price=field("price","Price (Village Coins)","input","number",{min:1});
  const stock=field("stock","Stock","input","number",{min:1});
  const stack=field("stack","Stack limit","input","number",{min:1});
  const amount=field("amount","Restore points","input","number",{min:1});
  const blocks=field("blocks","Blocks movement when integrated","input","checkbox");
  const template=field("template","Monster template","select");setOptions(template,Object.entries(g.world.monsters??{}).map(([id,m])=>[id,m.name??id]));
  const status=node("p");status.setAttribute("role","status");status.style.margin="0";
  const img=node("img");img.alt="Imported item artwork";img.style.cssText="width:72px;height:72px;object-fit:contain";img.hidden=true;
  const position=button("Use my position",()=>usePosition(true));
  const preview=button("Test selected behavior",()=>{try{status.textContent=inspectDraft(getSpec(),g.world.monsters);}catch(e){status.textContent=e.message;}});
  const remove=button("Delete saved asset",()=>void removeEntry());
  const download=button("Export selected settings",()=>exportEntry());
  const source=button("Download asset file",()=>{const row=this.rows.find(d=>d.id===pick.value);if(row)saveFile(this.url(row),row.fileName);});
  const close=button("Close",()=>dialog.close());
  const submit=node("button","Save asset draft");submit.type="submit";
  const buttons=node("div");buttons.style.cssText="display:flex;flex-wrap:wrap;gap:7px";buttons.append(position,preview,submit,remove,download,source,close);
  const listing=node("details"),summary=node("summary","Preview shops and map placements"),lists=node("div");listing.append(summary,lists);
  form.append(title,notice,fields,img,buttons,status,listing);dialog.append(form);d.panel.append(dialog);
  let busy=false;const editId=()=>pick.value;
  const saveFile=(url,fileName)=>{const a=node("a");a.href=url;a.download=fileName;dialog.append(a);a.click();a.remove();};
  const list=()=>{
   lists.replaceChildren();
   for(const dest of ["general","axkea"]){
    const group=node("section"),list=node("ul");group.append(node("h4",shops[dest]),list);lists.append(group);
    const entries=draftShopRows(this.rows,dest);
    if(!entries.length)list.append(node("li","No drafts"));
    for(const row of entries){const item=node("li");if(row.spec.type==="item"){const icon=node("img");icon.alt="";icon.width=24;icon.height=24;icon.src=this.url(row);item.append(icon);}
     item.append(row.spec.name+" · "+row.spec.price+" Village Coins · ×"+row.spec.stock+(dest==="axkea"?" · rotation candidate":""));list.append(item);
    }
   }
   const placed=node("ul");lists.append(node("h4","Map placements"),placed);
   for(const row of this.rows.filter(i=>i.spec.destination==="map")){const s=row.spec;placed.append(node("li",s.name+" · "+(sceneList.get(s.mapId)?.name??s.mapId)+" · "+[s.x,s.y,s.z].join(", ")));}
   if(!placed.children.length)placed.append(node("li","No drafts"));
  };
  const refresh=(id="")=>{setOptions(pick,[["","New asset"],...this.rows.map(r=>[r.id,r.spec.name+" · "+shops[r.spec.destination]])]);pick.value=id;list();populate();};
  const populate=()=>{
   const row=this.rows.find(d=>d.id===editId()),s=row?.spec??{};
   type.value=s.type??"item";name.value=s.name??"";file.value="";desc.value=s.description??"";usePosition(false);
   if(s.mapId){map.value=s.mapId;x.value=s.x;y.value=s.y;z.value=s.z;}
   rot.value=s.rotation??0;scale.value=s.scale??1;price.value=s.price??100;stock.value=s.stock??1;stack.value=s.stack??1;amount.value=s.amount??1;blocks.checked=s.blocks??false;
   if(s.template)template.value=s.template;
   showFields(s.destination,s.behavior);
  };
  const usePosition=(message)=>{map.value=g.scene.id;x.value=coordinate(g.player.x/g.scene.tileSize);z.value=coordinate(g.player.y/g.scene.tileSize);y.value=coordinate(d.height??0);if(message)status.textContent="Copied your current map and position."};
  const showFields=(wantedDest=target.value,wantedBehavior=behavior.value)=>{
   const t=type.value,validDest=["map",...(["item","furniture"].includes(t)?["general"]:[]),...(t==="furniture"?["axkea"]:[])];
   setOptions(target,validDest.map(k=>[k,shops[k]]));target.value=validDest.includes(wantedDest)?wantedDest:"map";
   setOptions(behavior,Object.entries(BEHAVIORS[t]));if(Object.hasOwn(BEHAVIORS[t],wantedBehavior))behavior.value=wantedBehavior;
   file.accept=t==="item"?".png,image/png":".glb,model/gltf-binary";file.parentElement.firstChild.textContent=t==="item"?"PNG (item icon)":"GLB (embedded textures)";
   const placed=target.value==="map",item=t==="item";
   for(const key of ["map","x","y","z","rotation","scale"])boxes[key].hidden=!placed;
   for(const key of ["price","stock"])boxes[key].hidden=placed;
   boxes.stack.hidden=!item;boxes.amount.hidden=!item||behavior.value==="inspect";boxes.template.hidden=t!=="monster";boxes.blocks.hidden=!["furniture","prop"].includes(t);position.hidden=!placed;
   // Inline grid display would override the UA's hidden attribute.
   for(const l of Object.values(boxes))l.style.display=l.hidden?"none":"grid";
   const row=this.rows.find(d=>d.id===editId());for(const el of [remove,download,source])el.disabled=!row;
   img.hidden=!item||row?.spec.type!=="item";if(!img.hidden)img.src=this.url(row);else img.removeAttribute("src");
  };
  const getSpec=()=>{
   const spec=assetSpec({type:type.value,name:name.value,description:desc.value,destination:target.value,behavior:behavior.value,mapId:map.value,x:number(x),y:number(y),z:number(z),rotation:Number(rot.value),scale:number(scale),price:number(price),stock:number(stock),stack:number(stack),amount:number(amount),blocks:blocks.checked,template:template.value});
   if(spec.destination==="map"){
    const scene=sceneList.get(spec.mapId),inWorld=scene?.areaAt&&scene===g.world?scene.areaAt(Math.floor(spec.x),Math.floor(spec.z)):scene&&spec.x<scene.width&&spec.z<scene.height;
    if(!inWorld)throw Error("Those X/Z coordinates are outside the selected map.");
   }
   if(spec.type==="monster"&&!Object.hasOwn(g.world.monsters??{},spec.template))throw Error("Choose an existing monster template.");
   return spec;
  };
  const persist=async(next,uid)=>{
   if(!this.allowed()||uid!==this.uid())throw Error("Dev Mode closed.");
   await saveDrafts(uid,next);
   if(!this.allowed()||uid!==this.uid())return false;
   this.rows=next;this.refreshURLs();this.version++;this.sync();return true;
  };
  const removeEntry=async()=>{
   if(busy||!editId()||!this.allowed())return;
   const row=this.rows.find(r=>r.id===editId());if(!row||!confirm("Delete the local draft for "+row.spec.name+"?"))return;
   busy=true;submit.disabled=true;
   try{if(await persist(this.rows.filter(r=>r.id!==row.id),this.uid())){refresh();status.textContent="Deleted local draft.";}}
   catch(e){status.textContent=e.message;}finally{busy=false;submit.disabled=false;}
  };
  const exportEntry=()=>{
   const row=this.rows.find(r=>r.id===editId());if(!row)return;
   const blob=new Blob([JSON.stringify({version:1,sourceFile:row.fileName,...row.spec},null,2)],{type:"application/json"});
   const url=URL.createObjectURL(blob);saveFile(url,row.spec.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-asset.json");setTimeout(()=>URL.revokeObjectURL(url),800);
  };
  pick.onchange=populate;type.onchange=()=>showFields();target.onchange=()=>showFields();behavior.onchange=()=>showFields();
  file.onchange=()=>{if(!name.value&&file.files[0])name.value=file.files[0].name.replace(/\.(png|glb)$/i,"").slice(0,48);};
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!this.allowed())return;busy=true;submit.disabled=true;
   try{
    const uid=this.uid(),spec=getSpec(),row=this.rows.find(r=>r.id===editId()),input=file.files[0];
    if(!row&&this.rows.length>=LOCAL_ASSET_LIMIT)throw Error("You have "+LOCAL_ASSET_LIMIT+" drafts. Delete one first.");
    if(!input&&(!row||(row.spec.type==="item")!==(spec.type==="item")))throw Error("Select the required PNG or GLB.");
    const blob=input?await readAssetFile(input,spec.type):row.blob;
    if(input&&row&&this.urls.has(row.id)){URL.revokeObjectURL(this.urls.get(row.id));this.urls.delete(row.id);}
    const record={id:row?.id??crypto.randomUUID(),spec,blob,fileName:input?.name??row.fileName};
    if(await persist([...this.rows.filter(r=>r.id!==record.id),record],uid)){
     refresh(record.id);listing.open=true;
     status.textContent=spec.destination==="map"?"Saved. Close to see the map preview.":"Saved to "+shops[spec.destination]+" preview only.";
    }
   }catch(err){status.textContent=err.message||"This draft could not be saved.";}finally{busy=false;submit.disabled=false;}
  };
  dialog.addEventListener("close",()=>{dialog.remove();this.dialog=null;},{once:true});
  refresh();dialog.showModal();
 }
}
