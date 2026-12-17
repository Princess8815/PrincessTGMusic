import test from "node:test";
import assert from "node:assert/strict";
import {address,coords,cssName,validId,workbook,sheet,newCell,cleanBook,evaluator,parseDelimited,encodeDelimited} from "../script/sheet-studio-core.mjs";
import {exportXlsx} from "../script/sheet-studio-xlsx.mjs";
const put=(s,a,raw,mode="value",props={})=>s.cells[a]={...newCell(),raw,mode,...props};
test("coordinates round-trip and CSS names stay valid",()=>{
  assert.deepEqual(coords(address(499,59)),[499,59]);assert.equal(coords("BI501"),null);
  assert.equal(cssName("Marketing & Résumé"),"marketing-resume");assert.equal(validId("myTotal"),true);assert.equal(validId("A1"),false);
});
test("formulas, arrays, object access, cross-sheet and custom IDs",()=>{
  const b=workbook(),[s]=b.sheets,t=sheet("Second");b.sheets.push(t);
  put(s,"A1","{name:'Willowfin', values:[2,4,6]}","code",{domId:"myData"});
  put(s,"A2","=SUM(CELLID('myData').values)");
  put(s,"A3","=A1.values[1]");
  put(t,"A1","=CELL('Sheet 1','A2')*2");
  put(t,"B1","5");put(t,"B2","8");put(t,"B3","=SUM(B1:B2)");
  const calc=evaluator(b);
  assert.equal(calc.cell(s,"A1").name,"Willowfin");assert.equal(calc.cell(s,"A2"),12);assert.equal(calc.cell(s,"A3"),4);
  assert.equal(calc.cell(t,"A1"),24);assert.equal(calc.cell(t,"B3"),13);
});
test("formulas cannot call actions or reach inherited globals",()=>{
  const b=workbook(),[s]=b.sheets,t=sheet("Private");b.sheets.push(t);
  put(s,"A1","=hideSheet('Private')");put(s,"A2","=fetch('https://example.org')");put(s,"A3","=({a:1}).constructor");
  put(s,"A4","=A5");put(s,"A5","=A4");put(s,"A6","001","text");put(s,"A7","=SUM(A1:BH100)");
  const calc=evaluator(b);
  assert.throws(()=>calc.cell(s,"A1"),/Unknown function/);assert.throws(()=>calc.cell(s,"A2"),/Unknown function/);
  assert.equal(calc.cell(s,"A3"),null);assert.throws(()=>calc.cell(s,"A4"),/Circular reference/);
  assert.equal(calc.cell(s,"A6"),"001");assert.throws(()=>calc.cell(s,"A7"),/Range exceeds/);
  assert.equal(t.hidden,false);assert.equal(calc.action(s,'hideSheet("Private")').target,t);
  assert.throws(()=>calc.action(s,'openSheet("Private"); fetch("https://example.org")'));
});
test("native backup preserves images and custom metadata and rejects unsafe imports",()=>{
  const b=workbook(),[s]=b.sheets;
  put(s,"B4","data:image/png;base64,AAAA","image",{domId:"same",classes:["nice","wrong class"],fit:"cover",style:{color:"#abc123",bold:true}});
  put(s,"B5","data:image/svg+xml;base64,AAAA","image",{domId:"same"});
  const c=cleanBook(b).sheets[0].cells;
  assert.equal(c.B4.raw,s.cells.B4.raw);assert.equal(c.B4.key,s.cells.B4.key);assert.equal(c.B4.fit,"cover");assert.deepEqual(c.B4.classes,["nice"]);
  assert.equal(c.B5.domId,"");assert.equal(c.B5.raw,"");
});
test("CSV escaping and Excel ZIP output",async()=>{
  assert.deepEqual(parseDelimited('one,"two,three"\r\n"quoted ""word""",four'),[["one","two,three"],['quoted "word"',"four"]]);
  assert.equal(encodeDelimited([["=cmd",3]],",",true),"'=cmd,3");
  const b=workbook(),[s]=b.sheets;put(s,"A1","=2*3");put(s,"A2","=HYPERLINK(1)","text");
  const blob=await exportXlsx(b),z=new Uint8Array(await blob.arrayBuffer()),source=new TextDecoder().decode(z);
  assert.deepEqual([...z.slice(0,4)],[80,75,3,4]);assert.match(source,/<c r="A1"><v>6<\/v>/);
  assert.match(source,/<c r="A2" t="inlineStr">/);assert.doesNotMatch(source,/<f>/);
});
