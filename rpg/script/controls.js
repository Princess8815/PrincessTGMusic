export const DEFAULT_KEYS=Object.freeze({up:"w",down:"s",left:"a",right:"d",interact:"e",target:"r",tool:"t",inventory:"i",skills:"k",map:"m",messages:"j",craft:"c",eat:"g",use:"f",jump:" ",sprint:"shift",recover:"u",sheath:"h",slot1:"1",slot2:"2",slot3:"3",slot4:"4",slot5:"5",slot6:"6",slot7:"7",slot8:"8",slot9:"9",slot10:"0"});
const labels={up:"Move up",down:"Move down",left:"Move left",right:"Move right",interact:"Interact / fight",target:"Switch combat target",tool:"Switch tool",inventory:"Inventory",skills:"Skills",map:"Map",messages:"Messages",craft:"Crafting",eat:"Quick eat",use:"Use selected hotbar item",jump:"Jump",sprint:"Hold to sprint",recover:"Recover from terrain",sheath:"Sheath / unsheathe weapon"};
const storage="axolotl-rpg:controls-v2",legacyStorage="axolotl-rpg:controls-v1";
export const keyLabel=k=>k===" "?"Space":k?.startsWith("arrow")?k.slice(5).toUpperCase():(k??"").toUpperCase();
export function validKey(k){return typeof k==="string"&&(/^[a-z0-9 ]$/.test(k)||["shift","arrowup","arrowdown","arrowleft","arrowright"].includes(k));}
export function normalizeBindings(raw){const out={...DEFAULT_KEYS};if(raw){const used=new Set();for(const k of Object.keys(out).filter(k=>!["target","jump","sprint","recover","sheath"].includes(k))){const v=validKey(raw[k])?raw[k]:out[k];if(used.has(v))return {...DEFAULT_KEYS};out[k]=v;used.add(v);}for(const id of ["target","jump","sprint","recover","sheath"]){out[id]=[raw[id],DEFAULT_KEYS[id],..."abcdefghijklmnopqrstuvwxyz","shift"].find(k=>validKey(k)&&!used.has(k));used.add(out[id]);}}return out;}
// Upgrade the old keyboard configuration once, without resetting unrelated
// custom keys. Space becomes jump and its former action receives the old jump key.
export function migrateSpaceJump(raw){
 if(!raw)return {...DEFAULT_KEYS};
 const previous=normalizeBindings({...raw,jump:raw.jump??"g",eat:raw.eat??" "});
 const owner=Object.keys(previous).find(id=>previous[id]===" ");
 if(owner&&owner!=="jump")previous[owner]=previous.jump;
 previous.jump=" ";
 return normalizeBindings(previous);
}
export class Controls{
 constructor(onChange){this.onChange=onChange;let saved;try{const current=localStorage.getItem(storage);if(current!==null)saved=JSON.parse(current);else{saved=migrateSpaceJump(JSON.parse(localStorage.getItem(legacyStorage)));localStorage.setItem(storage,JSON.stringify(saved));}}catch{}this.keys=normalizeBindings(saved);this.capture=null;this.fields=document.getElementById("rpg-key-bindings");this.status=document.getElementById("rpg-key-status");
 document.getElementById("rpg-keys-reset").addEventListener("click",()=>{this.keys={...DEFAULT_KEYS};this.capture=null;this.persist();this.status.textContent="Default controls restored.";});
 document.getElementById("options-dialog").addEventListener("close",()=>{this.capture=null;this.render();});
 this.render();}
 action(key){const direct=Object.keys(this.keys).find(a=>this.keys[a]===key);if(direct)return direct;return ({arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right"})[key]??null;}
 persist(){try{localStorage.setItem(storage,JSON.stringify(this.keys));}catch{}this.render();this.onChange?.();}
 render(){this.fields.replaceChildren();for(const [id,k] of Object.entries(this.keys)){const row=document.createElement("label"),button=document.createElement("button");row.textContent=labels[id]??"Hotbar "+id.slice(4);button.type="button";button.textContent=this.capture===id?"Press a key…":keyLabel(k);button.addEventListener("click",()=>{this.capture=id;this.status.textContent="Press a letter, digit, Shift, Space or arrow key. Escape cancels.";this.render();});row.append(button);this.fields.append(row);}}
 handleCapture(e){if(!this.capture)return false;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return true;const key=e.key.toLowerCase(),id=this.capture;if(key==="escape"){this.capture=null;this.render();this.status.textContent="Binding unchanged.";return true;}if(e.ctrlKey||e.metaKey||e.altKey||!validKey(key)){this.status.textContent="Choose a letter, digit, Shift, Space or arrow key.";return true;}const other=Object.keys(this.keys).find(a=>a!==id&&this.keys[a]===key);if(other){this.status.textContent=keyLabel(key)+" is already assigned to "+(labels[other]??other)+". Choose another key.";return true;}this.keys[id]=key;this.capture=null;this.persist();this.status.textContent="Control updated.";return true;}
}
