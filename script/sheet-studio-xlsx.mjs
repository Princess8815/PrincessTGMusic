// SpreadsheetML interchange for cells and sheets. Native .ptgsheet files preserve Studio-only features.
import {coords,workbook,sheet,newCell,display,evaluator,MAX_ROWS,MAX_COLS} from "./sheet-studio-core.mjs?v=keyboard-formulas-1";
import {writeRecordingZip} from "../scripts/recording-zip.js";
const MAIN="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const DOC="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
const TYPES="http://schemas.openxmlformats.org/package/2006/content-types";
const dec=new TextDecoder("utf-8",{fatal:true});
const esc=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const relation=(type,id,target)=>'<Relationship Id="'+id+'" Type="'+DOC+'/'+type+'" Target="'+esc(target)+'"/>';
const rels=entries=>xml('<Relationships xmlns="'+PKG+'">'+entries.join("")+"</Relationships>");
const mime="application/vnd.openxmlformats-officedocument.spreadsheetml";
const parts=(path,body)=>({name:path,blob:new Blob([body])});
const child=(n,name)=>[...n.children].find(x=>x.localName===name);
const all=(n,name)=>[...n.getElementsByTagNameNS("*",name)];
const prop=(n,name)=>[...n.attributes].find(x=>x.localName===name)?.value;
const pathTo=(base,target)=>{
  if(typeof target!=="string"||/[\\:%?#\x00-\x1f]/.test(target))throw Error("Unsupported Excel workbook path.");
  const out=target.startsWith("/")?[]:base.split("/").slice(0,-1);
  for(const part of target.split("/")){
    if(part===".."&&!out.length)throw Error("Invalid Excel workbook path.");
    if(part==="..")out.pop();else if(part&&part!==".")out.push(part);
  }
  return out.join("/");
};
const relPath=path=>{const i=path.lastIndexOf("/")+1;return path.slice(0,i)+"_rels/"+path.slice(i)+".rels"};
function directory(buffer){
  const a=new Uint8Array(buffer),v=new DataView(buffer),end=a.length-22;
  const u=(i)=>v.getUint16(i,true),U=(i)=>v.getUint32(i,true);
  let eof=end;while(eof>=Math.max(0,end-65535)&&(U(eof)!==0x06054b50||eof+22+u(eof+20)!==a.length))eof--;
  if(eof<0||eof<end-65535||u(eof+4)||u(eof+6))throw Error("Invalid or unsupported Excel ZIP archive.");
  const count=u(eof+10),size=U(eof+12),start=U(eof+16),byName=new Map();
  if(count>2000||start+size>eof)throw Error("Excel archive is too large or unsupported.");
  let at=start;
  for(let i=0;i<count;i++){
    if(at+46>start+size||U(at)!==0x02014b50)throw Error("Invalid Excel ZIP directory.");
    const pathStart=at+46,len=u(at+28),next=pathStart+len+u(at+30)+u(at+32);
    if(next>start+size)throw Error("Invalid Excel ZIP entry.");
    const name=dec.decode(a.subarray(pathStart,pathStart+len));
    if(byName.has(name))throw Error("Duplicate Excel ZIP entry.");
    byName.set(name,{flags:u(at+8),method:u(at+10),compressed:U(at+20),bytes:U(at+24),start:U(at+42)});
    at=next;
  }
  let total=0;
  return {has:name=>byName.has(name),async read(name){
    const item=byName.get(name);
    if(!item||item.start+30>start||U(item.start)!==0x04034b50||(item.flags&1)||![0,8].includes(item.method))throw Error("Missing, encrypted or unsupported Excel data.");
    const pos=item.start+30+u(item.start+26)+u(item.start+28), stop=pos+item.compressed;
    if(item.bytes>12_000_000||stop>start||total+item.bytes>24_000_000)throw Error("Excel file expands beyond the import limit.");
    total+=item.bytes;
    if(item.method===0){if(item.bytes!==item.compressed)throw Error("Invalid Excel ZIP entry size.");return dec.decode(a.subarray(pos,stop))}
    const reader=new Blob([a.subarray(pos,stop)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const output=new Uint8Array(item.bytes);let cursor=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;if(cursor+value.length>output.length){await reader.cancel();throw Error("Invalid Excel ZIP entry size.")}output.set(value,cursor);cursor+=value.length}}
    finally{reader.releaseLock()}
    if(cursor!==output.length)throw Error("Invalid Excel ZIP entry size.");
    return dec.decode(output);
  }};
}
async function xmlPart(zip,path){
  const tex=await zip.read(path);
  if(/<!DOCTYPE|<!ENTITY/i.test(tex))throw Error("Unsupported XML declarations.");
  const doc=new DOMParser().parseFromString(tex,"application/xml");
  if(doc.getElementsByTagName("parsererror").length)throw Error("Could not read Excel XML.");
  return doc.documentElement;
}
const activeRelationships=root=>all(root,"Relationship").filter(x=>x.getAttribute("TargetMode")!=="External");
const textRuns=node=>node?all(node,"t").filter(x=>x.parentElement?.localName!=="rPh").map(x=>x.textContent).join(""):"";
const compatible=/^(?:(?:"(?:[^"]|"")*")|(?:\b(?:SUM|AVERAGE|MIN|MAX|COUNT|COUNTA|ROUND|ABS|PRODUCT|SQRT|POWER|MOD|LEN|UPPER|LOWER|IF|AND|OR|NOT|TRUE|FALSE)\b)|(?:\$?[A-Z]{1,2}\$?[1-9]\d{0,2}\b)|(?:\d+(?:\.\d*)?(?:E[+-]?\d+)?|\.\d+)|[\s()+\-*/^,:%=<>&])+$/i;
export async function importXlsx(file){
  const zip=directory(await file.arrayBuffer());
  const packageRels=await xmlPart(zip,"_rels/.rels");
  const mainRel=activeRelationships(packageRels).find(x=>x.getAttribute("Type")?.endsWith("/officeDocument"));
  if(!mainRel)throw Error("No workbook found in this Excel file.");
  const main=pathTo("",mainRel.getAttribute("Target")),root=await xmlPart(zip,main);
  const relationships=activeRelationships(await xmlPart(zip,relPath(main)));
  const ss=relationships.find(x=>x.getAttribute("Type")?.endsWith("/sharedStrings"));
  const strings=ss?all(await xmlPart(zip,pathTo(main,ss.getAttribute("Target"))),"si").map(textRuns):[];
  const b=workbook(),names=new Set();b.name=file.name.replace(/\.xlsx$/i,"").slice(0,100)||"Excel workbook";b.sheets=[];
  let omitted=0;
  const tabs=all(root,"sheet");
  if(tabs.length>30)throw Error("Workbooks may contain up to 30 sheets.");
  for(const tab of tabs){
    const ref=relationships.find(x=>x.getAttribute("Id")===prop(tab,"id")&&x.getAttribute("Type")?.endsWith("/worksheet"));
    if(!ref){omitted++;continue}
    const name=tab.getAttribute("name")?.slice(0,50);
    if(!name||names.has(name.toLowerCase()))throw Error("Excel sheet names are invalid or duplicated.");
    names.add(name.toLowerCase());
    const s=sheet(name);s.hidden=["hidden","veryHidden"].includes(tab.getAttribute("state"));
    const root=await xmlPart(zip,pathTo(main,ref.getAttribute("Target"))),data=child(root,"sheetData");
    for(const node of data?all(data,"c"):[]){
      const a=node.getAttribute("r")?.toUpperCase()??"", t=node.getAttribute("t"),v=child(node,"v")?.textContent??"",f=child(node,"f");
      if(!v&&!f&&!child(node,"is"))continue;
      const rc=coords(a);if(!rc)throw Error("Excel sheet exceeds "+MAX_ROWS+" rows or "+MAX_COLS+" columns.");
      const [r,c]=rc;s.rows=Math.max(s.rows,r+1);s.cols=Math.max(s.cols,c+1);
      const m=newCell();m.mode="text";
      if(t==="s")m.raw=strings[Number(v)]??"";
      else if(t==="inlineStr")m.raw=textRuns(child(node,"is"));
      else if(!t||t==="n"){m.raw=v;m.mode="value"}
      else if(t==="b"){m.raw=v==="1"?"=TRUE":"=FALSE";m.mode="value"}
      else m.raw=v;
      if(f){
        if(!f.getAttribute("t")&&f.textContent.length<=4000&&compatible.test(f.textContent)){
          m.raw="="+f.textContent.replace(/"(?:[^"]|"")*"/g,x=>JSON.stringify(x.slice(1,-1).replaceAll('""','"')));m.mode="value";
        }else{omitted++;if(!m.raw){m.raw="Unsupported Excel formula";m.mode="text"}}
      }
      m.raw=m.raw.slice(0,20000);s.cells[a]=m;
    }
    b.sheets.push(s);
  }
  if(!b.sheets.length)throw Error("No worksheet tabs found.");
  if(b.sheets.every(x=>x.hidden))b.sheets[0].hidden=false;
  b.active=b.sheets.find(x=>!x.hidden).id;
  return {book:b,omitted};
}
export async function exportXlsx(book){
  const engine=evaluator(book),entries=[],names=new Set(),tabs=[],relationships=[],overrides=[];
  book.sheets.forEach((s,i)=>{
    const n=i+1,id="rId"+n;
    let base=s.name.replace(/[:\\/?*[\]]/g,"_").replace(/^'+|'+$/g,"").slice(0,31)||"Sheet",name=base,counter=1;
    while(names.has(name.toLowerCase())){const tail=" "+ ++counter;name=base.slice(0,31-tail.length)+tail}
    names.add(name.toLowerCase());
    tabs.push('<sheet name="'+esc(name)+'" sheetId="'+n+'" '+(s.hidden?'state="hidden" ':"")+'r:id="'+id+'"/>');
    relationships.push(relation("worksheet",id,"worksheets/sheet"+n+".xml"));
    overrides.push('<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="'+mime+'.worksheet+xml"/>');
    const rows=new Map();
    for(const [a,cell] of Object.entries(s.cells)){
      if(!cell.raw||["image","action"].includes(cell.mode)||engine.presentation(s,a).hidden)continue;
      let v=null;try{v=engine.cell(s,a)}catch{v="#ERROR!"}
      if(v==null)continue;
      const at=coords(a);if(!at)continue;
      const [r,c]=at;
      const body=typeof v==="number"?'<c r="'+a+'"><v>'+v+'</v></c>':typeof v==="boolean"?'<c r="'+a+'" t="b"><v>'+(v?1:0)+'</v></c>':'<c r="'+a+'" t="inlineStr"><is><t xml:space="preserve">'+esc(display(v))+'</t></is></c>';
      const row=rows.get(r)??[];row.push([c,body]);rows.set(r,row);
    }
    const data=[...rows].sort((a,b)=>a[0]-b[0]).map(([r,row])=>'<row r="'+(r+1)+'">'+row.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join("")+"</row>").join("");
    entries.push(parts("xl/worksheets/sheet"+n+".xml",xml('<worksheet xmlns="'+MAIN+'"><sheetData>'+data+"</sheetData></worksheet>")));
  });
  entries.push(parts("[Content_Types].xml",xml('<Types xmlns="'+TYPES+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'.sheet.main+xml"/>'+overrides.join("")+"</Types>")));
  entries.push(parts("_rels/.rels",rels([relation("officeDocument","rId1","xl/workbook.xml")])));
  entries.push(parts("xl/_rels/workbook.xml.rels",rels(relationships)));
  entries.push(parts("xl/workbook.xml",xml('<workbook xmlns="'+MAIN+'" xmlns:r="'+DOC+'"><sheets>'+tabs.join("")+"</sheets></workbook>")));
  const bytes=[];await writeRecordingZip(entries,x=>bytes.push(x));return new Blob(bytes,{type:mime+".sheet"});
}
