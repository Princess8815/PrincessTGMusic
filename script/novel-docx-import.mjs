const MAX_FILE_BYTES=25_000_000, MAX_XML_BYTES=20_000_000;
const FILES=new Set(["word/document.xml","word/styles.xml","word/comments.xml"]);
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const W_STRICT="http://purl.oclc.org/ooxml/wordprocessingml/main";
const isW=(node,name)=>node?.localName===name&&(node.namespaceURI===W||node.namespaceURI===W_STRICT);
const wattr=(node,name)=>node?.getAttributeNS(W,name)??node?.getAttributeNS(W_STRICT,name)??null;
const children=(node,name)=>Array.from(node.children).filter(c=>isW(c,name));

export function docxEntries(data){
 const bytes=new Uint8Array(data),view=new DataView(data),get32=p=>view.getUint32(p,true),get16=p=>view.getUint16(p,true);
 if(bytes.length<22||bytes.length>MAX_FILE_BYTES)throw Error("Choose a .docx file under 25 MB.");
 let end=-1;
 for(let p=bytes.length-22,last=Math.max(0,bytes.length-65557);p>=last;p--){
  if(get32(p)===0x06054b50&&p+22+get16(p+20)===bytes.length){end=p;break;}
 }
 if(end<0||get16(end+4)||get16(end+6)||get16(end+8)!==get16(end+10))throw Error("This is not a supported Word .docx file.");
 const count=get16(end+10),offset=get32(end+16),limit=offset+get32(end+12);
 if(count>4096||offset>limit||limit>end)throw Error("This Word file has an invalid directory.");
 const items=new Map(),decoder=new TextDecoder();
 for(let p=offset,i=0;i<count;i++){
  if(p+46>limit||get32(p)!==0x02014b50)throw Error("This Word file has an invalid entry.");
  const n=get16(p+28),extra=get16(p+30),comment=get16(p+32),next=p+46+n+extra+comment;
  if(next>limit)throw Error("This Word file has an incomplete directory.");
  const name=decoder.decode(bytes.subarray(p+46,p+46+n));
  if(FILES.has(name)){
   const flags=get16(p+8),method=get16(p+10),size=get32(p+24),packed=get32(p+20),local=get32(p+42);
   if(flags&1)throw Error("Save an unprotected copy in Word before importing.");
   if(![0,8].includes(method)||size>MAX_XML_BYTES||local+30>offset||get32(local)!==0x04034b50||items.has(name))
    throw Error("This Word document has an unsupported or oversized part.");
   const start=local+30+get16(local+26)+get16(local+28);
   if(start+packed>offset||(method===0&&packed!==size))throw Error("This Word document contains an incomplete part.");
   items.set(name,{method,size,bytes:bytes.subarray(start,start+packed)});
  }
  p=next;
 }
 if(!items.has("word/document.xml"))throw Error("No manuscript was found in this Word file. Save it as a .docx and try again.");
 return items;
}
export async function unpackDocxEntry(entry){
 if(entry.method===0)return new TextDecoder().decode(entry.bytes);
 if(typeof DecompressionStream!=="function")throw Error("This browser cannot open compressed Word files. Use a current browser.");
 const reader=new Blob([entry.bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
 const decode=new TextDecoder();let size=0,result="";
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;if(size>entry.size||size>MAX_XML_BYTES){await reader.cancel();throw Error("A Word file part is larger than declared.");}
   result+=decode.decode(value,{stream:true});
  }
  if(size!==entry.size)throw Error("A Word file part is incomplete.");
  return result+decode.decode();
 }finally{reader.releaseLock();}
}
function xml(source){
 if(/<!DOCTYPE\b|<!ENTITY\b/i.test(source))throw Error("This Word XML uses unsupported declarations.");
 const result=new DOMParser().parseFromString(source,"application/xml");
 if(result.getElementsByTagName("parsererror").length)throw Error("The Word document could not be read. Save a fresh .docx copy and try again.");
 return result;
}
function wordText(paragraph,comments=[]){
 let value="";
 function visit(n){
  if(n.nodeType!==1)return;
  if(isW(n,"del")||isW(n,"moveFrom")||isW(n,"drawing")||isW(n,"pict")||isW(n,"object")||(n!==paragraph&&isW(n,"p")))return;
  if(isW(n,"t")){value+=n.textContent;return;}
  if(isW(n,"tab")){value+="\t";return;}
  if(isW(n,"noBreakHyphen")){value+="‑";return;}
  if(isW(n,"br")||isW(n,"cr")){if(wattr(n,"type")!=="page")value+="\n";return;}
  if(isW(n,"commentReference")){const id=wattr(n,"id");if(id!==null)comments.push(id);return;}
  for(const c of n.children)visit(c);
 }
 visit(paragraph);return value.trim();
}
function paragraphs(node){
 return [...node.getElementsByTagNameNS("*","p")].filter(p=>{
  if(!isW(p,"p"))return false;
  for(let c=p.parentElement;c&&c!==node;c=c.parentElement)if(isW(c,"p")||isW(c,"del")||isW(c,"moveFrom")||isW(c,"drawing")||isW(c,"txbxContent"))return false;
  return true;
 });
}
const compactName=s=>String(s??"").toLowerCase().replace(/[\s_-]/g,"");
export function readWordParts(main,styles="",comments=""){
 const marked=new Map();
 if(styles){
  for(const style of xml(styles).getElementsByTagNameNS("*","style")){
   if(!isW(style,"style"))continue;
   const id=wattr(style,"styleId"),label=compactName(wattr(children(style,"name")[0],"val"));
   const level=wattr(children(children(style,"pPr")[0]??style,"outlineLvl")[0],"val");
   if(id)marked.set(id,{heading:level==="0"||label==="heading1"||label==="chaptertitle"||label==="chapterheading",toc:/^(toc|tableofcontents)(?:heading|[1-9])?$/.test(label)});
  }
 }
 const savedComments=new Map();
 if(comments)for(const comment of xml(comments).getElementsByTagNameNS("*","comment")){
  if(!isW(comment,"comment"))continue;
  const text=paragraphs(comment).map(p=>wordText(p)).filter(Boolean).join("\n\n");
  if(text)savedComments.set(wattr(comment,"id"),text);
 }
 const document=xml(main),body=[...document.getElementsByTagNameNS("*","body")].find(n=>isW(n,"body"));
 if(!body)throw Error("No manuscript was found in this Word document.");
 return paragraphs(body).flatMap(p=>{
  const pr=children(p,"pPr")[0],id=pr?wattr(children(pr,"pStyle")[0],"val"):null,style=marked.get(id);
  const name=compactName(id),heading=style?.heading||/^(heading1|chaptertitle|chapterheading)$/.test(name)||(pr&&wattr(children(pr,"outlineLvl")[0],"val")==="0");
  const toc=style?.toc||/^toc(?:heading|[1-9])?$/.test(name);
  const ids=[],text=wordText(p,ids),notes=[...new Set(ids)].map(id=>savedComments.get(id)).filter(Boolean);
  const tocLink=[...p.getElementsByTagNameNS("*","hyperlink")].some(n=>isW(n,"hyperlink")&&/^(?:_Toc|doc_heading_chapter_)/i.test(wattr(n,"anchor")||""));
  return text||notes.length?[{text,heading:!!heading,toc:!!toc,tocLink,notes}]:[];
 });
}
export async function readNovelDocx(file){
 if(file.size>MAX_FILE_BYTES||!/\.docx$/i.test(file.name))throw Error("Choose a Word .docx file under 25 MB.");
 const entries=docxEntries(await file.arrayBuffer());
 const [main,styles,comments]=await Promise.all([...FILES].map(name=>entries.has(name)?unpackDocxEntry(entries.get(name)):""));
 return readWordParts(main,styles,comments);
}

const roman="(?=[ivxlcdm]+\\b)m{0,4}(?:cm|cd|d?c{0,3})(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})";
const units="one|two|three|four|five|six|seven|eight|nine";
const spelled="(?:zero|"+units+"|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:"+units+"))?|(?:one|two|three|four|five|six|seven|eight|nine)[ -]hundred)";
const number="(?:#?\\d{1,4}(?:st|nd|rd|th)?|"+spelled+"|"+roman+")";
const chapterOnly=/^chapter(?:\s*[:—–]\s*\S.*)?$/i;
const numbered=new RegExp("^chapter\\s+"+number+"(?:\\s*[.:—–-]\\s*\\S.*)?$","i");
const numberedHeading=new RegExp("^chapter\\s+"+number+"(?:\\s+\\S.*|\\s*[.:—–-]\\s*\\S.*)?$","i");
const nonChapter=/^(?:prologue|epilogue|preface|afterword|introduction)(?:\s*[.:—–-]\s*\S.*)?$/i;
const notesLabel="(?:(?:chapter|plot|continuity|author(?:['’]s)?|writer(?:['’]s)?|editor(?:['’]s)?|writing|planning)\\s+notes?|notes?|outline)";
const storyLabel="(?:story(?: text)?|manuscript(?: text)?|draft(?: text)?|prose)";
function sectionLabel(line,label){
 const re=new RegExp("^(?:\\[("+label+")\\]|("+label+"))(?:\\s*[:—–]\\s*(.*))?$","i");
 const m=re.exec(line);return m?{inline:m[3]||""}:null;
}
const normalize=s=>String(s??"").trim().replace(/\s+/g," ");
export function splitWordChapters(blocks,{custom="",wordHeadings=true,separateNotes=true,split=true}={}){
 const sections=[];let current=null,mode="story",toc=false;
 const marker=normalize(custom),lower=marker.toLowerCase();
 const afterMarker=new RegExp("^\\s+"+number+"(?:$|\\s*[.:—–-]\\s*\\S)","i");
 function isCustom(line){
  if(!marker)return false;
  const c=line.toLowerCase();if(c===lower)return true;
  if(!c.startsWith(lower))return false;
  const suffix=line.slice(marker.length);
  if(/^\s*[:—–.]\s*\S/.test(suffix)||/^\s+-\s*\S/.test(suffix))return true;
  return afterMarker.test(suffix);
 }
 function next(title){current={title,body:[],notes:[]};sections.push(current);mode="story";return current;}
 function existing(){return current||next(split?"Front matter":"Chapter 1");}
 const append=(kind,text)=>{if(text)existing()[kind].push(text);};
 const explicitTitle=(line,styled)=>split&&(isCustom(line)||chapterOnly.test(line)||numbered.test(line)||nonChapter.test(line)||(styled&&numberedHeading.test(line)));
 // Word Shift+Enter breaks stay in the same paragraph. Split that paragraph only
 // when a later line is itself an unambiguous chapter, notes, or story marker.
 const grouped=function*(){
  for(const block of blocks){
   const source=(block.text||"").split(/\r?\n/),groups=[];let pending=[];
   for(const value of source){
    const line=normalize(value);
    if(pending.length&&(explicitTitle(line,false)||(separateNotes&&(sectionLabel(line,notesLabel)||sectionLabel(line,storyLabel))))){
     groups.push(pending.join("\n"));pending=[];
    }
    pending.push(value);
   }
   groups.push(pending.join("\n"));
   for(const [i,text] of groups.entries())yield {...block,text,heading:i===0&&block.heading,notes:i===groups.length-1?block.notes:[]};
  }
 };
 for(const b of grouped()){
  if(b.toc){toc=true;continue;}
  const raw=b.text||"",paragraph=raw.trim(),first=normalize(paragraph.split(/\r?\n/,1)[0]);
  const tail=paragraph.slice(paragraph.indexOf("\n")+1).trim();
  const hasTail=paragraph.includes("\n"),line=first;
  const isToc=split&&/^(?:table of contents|contents)$/i.test(line)&&!hasTail;
  if(isToc){toc=true;continue;}
  if(toc&&b.tocLink)continue;
  const notes=separateNotes&&sectionLabel(line,notesLabel),story=separateNotes&&sectionLabel(line,storyLabel);
  const explicit=explicitTitle(line,b.heading);
  const significantHeading=split&&wordHeadings&&b.heading&&line&&line.length<=160&&!b.tocLink&&!notes&&!story;
  if(explicit||significantHeading){
   next(line.slice(0,120));toc=false;
   if(hasTail)append("body",tail);
  }else if(toc&&!notes&&!story&&(!paragraph||b.tocLink||/\t\d+$/.test(paragraph)))continue;
  else if(notes||story){
   if(!current)existing();
   mode=notes?"notes":"story";
   append(notes?"notes":"body",[notes?.inline||story?.inline,hasTail?tail:""].filter(Boolean).join("\n"));
   toc=false;
  }else if(paragraph){append(mode==="notes"?"notes":"body",paragraph);toc=false;}
  if(b.notes?.length)for(const comment of b.notes)append("notes","Word comment: "+comment);
 }
 if(!sections.length)return [];
 if(sections.length===1&&sections[0].title==="Front matter")sections[0].title="Chapter 1";
 return sections.map(c=>({title:c.title,body:c.body.join("\n\n"),notes:c.notes.join("\n\n")}));
}
