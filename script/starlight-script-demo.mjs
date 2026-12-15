import {autoTagMemberScript,memberVoiceTag,parseMemberScript} from "./member-script.mjs";
export const sample = ["June: Tonight on Willowfin Radio, someone left a lantern burning on the old dock.","Fin: That was me. I thought the ferry could use a night-light.","June: Fin, the last ferry left three hours ago.","Fin: Then it worked. Nobody crashed."].join("\n");
const voices=[{id:"demo-june",name:"June"},{id:"demo-fin",name:"Fin"}], song={id:"demo-theme",title:"Willowfin Radio Theme"};
export const cue="[Song: "+song.title+"]";
export const tag=script=>voices.reduce((text,voice)=>text.replaceAll(memberVoiceTag(voice),"["+voice.name+"]"),autoTagMemberScript(script,voices,voices[0].id));
export const plan=script=>parseMemberScript(tag(script),{voices,songs:[song],defaultId:voices[0].id});
export function studioScript(script,workspaceVoices){
 if(!workspaceVoices.length)throw Error("Connect your workspace first.");
 const parts=plan(script), speech=parts.filter(part=>part.type==="speech");
 if(!speech.length)throw Error("Add dialogue before copying your script.");
 return {text:speech.map(part=>memberVoiceTag(part.voiceId===voices[1].id?(workspaceVoices[1]??workspaceVoices[0]):workspaceVoices[0])+" "+part.text).join("\n"), hadCue:speech.length!==parts.length};
}
export function mountDemo(root,useScript){
 const get=id=>root.querySelector("#demo-"+id), editor=get("script"), result=get("result"), order=get("order");
 const report=message=>{result.textContent=message;order.replaceChildren();};
 const bind=(id,fn)=>{get(id).onclick=()=>{try{fn();}catch(e){report(e.message);}};};
 editor.value=sample;editor.oninput=()=>report("");
 bind("load",()=>{
  if(editor.value!==sample&&editor.value.trim()&&!confirm("Replace the demo text with the sample?"))return;
  editor.value=sample;report("Sample loaded. Try Auto-tag speakers.");
 });
 bind("tag",()=>{
  if(!editor.value.trim())throw Error("Write a line or reload the sample first.");
  const tagged=tag(editor.value);
  if(tagged.length>editor.maxLength)throw Error("This script is too long.");
  editor.value=tagged;report("Speakers tagged. Check the script to see the play order.");
 });
 bind("music",()=>{
  const end=editor.value.indexOf("\n",editor.selectionEnd), at=end<0?editor.value.length:end+1;
  const text=(at&&editor.value[at-1]!=="\n"?"\n":"")+cue+"\n";
  if(editor.value.length+text.length>editor.maxLength)throw Error("This script is too long.");
  editor.setRangeText(text,at,at,"end");editor.focus();report("Sample music cue inserted after that line.");
 });
 bind("check",()=>{
  const parts=plan(editor.value), speech=parts.filter(part=>part.type==="speech");
  const count=speech.reduce((sum,part)=>sum+[...part.text].length,0);
  report(count+" spoken characters · "+speech.length+" voice sections · "+(parts.length-speech.length)+" music cues. No credits used.");
  for(const part of parts){
   const li=document.createElement("li");
   li.textContent=part.type==="song"?"Music: "+song.title:voices.find(voice=>voice.id===part.voiceId).name+": "+part.text;
   order.append(li);
  }
 });
 bind("copy",()=>useScript(editor.value));
 return connected=>{get("copy").hidden=!connected;get("connect-hint").hidden=connected;};
}
