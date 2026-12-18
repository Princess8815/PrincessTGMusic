import test from "node:test";
import assert from "node:assert/strict";
import {address,coords,cssName,validId,workbook,sheet,newCell,cleanBook,evaluator,parseDelimited,encodeDelimited,pickFormulaReference} from "../script/sheet-studio-core.mjs";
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

test("cell rules recalculate, survive native saves, and do not reveal hidden cells in Excel",async()=>{
  const b=workbook(),[s]=b.sheets;
  put(s,"A1","0");
  put(s,"D1","private note","text",{hideIf:"A1 === 0",lockIf:"A1 < 2",buttonLabel:"Play"});
  assert.deepEqual(evaluator(b).presentation(s,"D1"),{hidden:true,locked:true,error:""});
  const saved=cleanBook(JSON.parse(JSON.stringify(b)));
  assert.equal(saved.sheets[0].cells.D1.buttonLabel,"Play");
  assert.equal(saved.sheets[0].cells.D1.hideIf,"A1 === 0");
  const zip=await exportXlsx(saved);
  assert.doesNotMatch(await zip.text(),/private note/);
  put(s,"A1","1");
  assert.deepEqual(evaluator(b).presentation(s,"D1"),{hidden:false,locked:true,error:""});
  put(s,"A1","2");
  assert.deepEqual(evaluator(b).presentation(s,"D1"),{hidden:false,locked:false,error:""});
  s.cells.D1.hideIf="A1";
  assert.match(evaluator(b).presentation(s,"D1").error,/true or false/);
  assert.equal(evaluator(b).presentation(s,"D1").hidden,true);
});
test("game buttons can roll dice without randomizing formulas",()=>{
  const b=workbook(),[s]=b.sheets;
  put(s,"A1","=ROLL(6)");
  const calc=evaluator(b);
  assert.throws(()=>calc.cell(s,"A1"),/button action/);
  assert.throws(()=>calc.action(s,'setCell("Sheet 1","B1",A1)'),/button action/);
  const action=calc.action(s,'setCell("Sheet 1","B1",ROLL(6))');
  assert.ok(+action.raw>=1&&+action.raw<=6);
});
test("sheet generation fills a template with per-cell data and unique CSS hooks",()=>{
  const b=workbook(),[s]=b.sheets;
  const calc=evaluator(b);
  const {target}=calc.action(s,'generateSheet("Board",makeGrid(2, 3, {text: "Tile " + COORD, id: "tile-" + COORD, classes:[(ROW + COLUMN) % 2 === 0 && "light" || "dark"], lockIf:"TRUE"}))');
  assert.equal(target.cells.C2.raw,"Tile C2");
  assert.equal(target.cells.B2.domId,"tile-B2");
  assert.deepEqual(target.cells.B2.classes,["light"]);
  assert.equal(target.cells.B2.lockIf,"TRUE");
  assert.equal(b.sheets.length,1);
  assert.throws(()=>calc.action(s,'generateSheet("Board",makeGrid(2, 3,{id:"same"}))'),/unique custom ID/);
  assert.throws(()=>calc.action(s,'generateSheet("Sheet 1",[[1]])'),/already in use/);
  assert.throws(()=>calc.action(s,'generateSheet("Board",makeGrid(30, 60, 0))'),/1,500/);
  assert.throws(()=>calc.condition(s,"COORD==='A1'"),/only available/);
  const spec=JSON.stringify([[{formula:"1+2"},{action:'setCell("Rooms","C1",9)',label:"Go"}]]);
  const list=calc.action(s,'generateSheet("Rooms",'+spec+')').target;
  assert.equal(evaluator({...b,sheets:[s,list]}).cell(list,"A1"),3);
  assert.equal(list.cells.B1.buttonLabel,"Go");
});
test("Excel-style arithmetic and absolute cell references preserve programmable code",()=>{
  const b=workbook(),[s]=b.sheets;
  put(s,"A1","80");put(s,"A2","4");put(s,"B1","=($A$1 + A$2) / 2^2");
  put(s,"B2","=A1*25%+A2");put(s,"B3","=IF(A2<>0,PRODUCT(A2,3)+SQRT(16)+MOD(-3,2),0)");
  put(s,"B4",'=IF(A2=4,"Total: "&A1,"wrong")');put(s,"B5","=A1/0");put(s,"B6","13 % 5","code");
  const e=evaluator(b);assert.equal(e.cell(s,"B1"),21);assert.equal(e.cell(s,"B2"),24);
  assert.equal(e.cell(s,"B3"),17);assert.equal(e.cell(s,"B4"),"Total: 80");
  assert.throws(()=>e.cell(s,"B5"),/#DIV\/0!/);assert.equal(e.cell(s,"B6"),3);
});
test("pointing inserts references, replaces the last pick, and extends a range",()=>{
  const p=pickFormulaReference("=SUM(",5,5,"A1");assert.equal(p.raw,"=SUM(A1");
  const r=pickFormulaReference(p.raw,p.to,p.to,"A3",p,true);assert.equal(r.raw,"=SUM(A1:A3");
  const shifted=pickFormulaReference(r.raw,r.to,r.to,"A4",r,true);assert.equal(shifted.raw,"=SUM(A1:A4");
  const expression="=A1+";assert.equal(pickFormulaReference(expression,4,4,"B8").raw,"=A1+B8");
  assert.equal(pickFormulaReference("=A1+B2",4,6,"B8").raw,"=A1+B8");
  assert.equal(pickFormulaReference('=CONCAT("hi',11,11,"A1"),null);
  assert.equal(pickFormulaReference("=A1",3,3,"B8"),null);
});
