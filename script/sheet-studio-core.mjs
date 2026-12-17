export const MAX_ROWS=500, MAX_COLS=60;
export const uid=()=>globalThis.crypto.randomUUID();
export function col(n){let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
export const address=(r,c)=>col(c)+(r+1);
export function coords(s){
  const m=/^([A-Z]{1,2})([1-9]\d{0,2})$/i.exec(s);if(!m)return null;
  const c=[...m[1].toUpperCase()].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1,r=+m[2]-1;
  return r<MAX_ROWS&&c<MAX_COLS?[r,c]:null;
}
export const cssName=s=>s.normalize("NFKD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"sheet";
export const validToken=s=>/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(s);
export const validClass=s=>validToken(s)&&!/^(?:ss|ptg|row|col|sheet)-/i.test(s);
export const validId=s=>validToken(s)&&!/^(?:[a-z]{1,2}[1-9]\d*|ss-|ptg-)/i.test(s);
export const sheet=(name="Sheet 1")=>({id:uid(),name,hidden:false,rows:30,cols:12,widths:{},heights:{},cells:{}});
export function workbook(){const first=sheet();return {version:1,name:"Untitled workbook",active:first.id,sheets:[first]}}
export function newCell(){return {key:uid(),raw:"",mode:"value",domId:"",classes:[],fit:"contain",style:{},hideIf:"",lockIf:"",buttonLabel:""}}
export function cleanBook(input){
  if(!input||input.version!==1||!Array.isArray(input.sheets)||!input.sheets.length||input.sheets.length>30)throw Error("Invalid Sheet Studio workbook.");
  const b=workbook(), names=new Set(), ids=new Set(), keys=new Set(), customIds=new Set();
  b.name=String(input.name??b.name).trim().slice(0,100)||b.name;
  b.sheets=input.sheets.map(source=>{
    const name=String(source.name??"").trim().slice(0,50);
    if(!name||names.has(name.toLowerCase()))throw Error("Sheet names must be unique and nonempty.");
    names.add(name.toLowerCase());
    const s=sheet(name);if(validToken("s"+source.id)&&typeof source.id==="string"&&!ids.has(source.id))s.id=source.id;
    ids.add(s.id);s.hidden=source.hidden===true;
    const clip=(n,min,max,f)=>Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n))):f;
    s.rows=clip(source.rows,1,MAX_ROWS,30);s.cols=clip(source.cols,1,MAX_COLS,12);
    for(const [key,v] of Object.entries(source.widths??{}))if(/^[A-Z]{1,2}$/.test(key)&&coords(key+"1"))s.widths[key]=clip(v,60,640,118);
    for(const [key,v] of Object.entries(source.heights??{}))if(/^[1-9]\d{0,2}$/.test(key)&&coords("A"+key))s.heights[key]=clip(v,26,440,34);
    for(const [a,item] of Object.entries(source.cells??{})){
      const rc=coords(a);if(!rc||a!==a.toUpperCase()||!item||typeof item.raw!=="string")continue;
      const [r,c]=rc;s.rows=Math.max(s.rows,r+1);s.cols=Math.max(s.cols,c+1);
      const m=newCell();
      if(typeof item.key==="string"&&validToken("s"+item.key)&&!keys.has(item.key))m.key=item.key;
      keys.add(m.key);
      m.mode=["code","action","image","text"].includes(item.mode)?item.mode:"value";
      m.raw=m.mode==="image"?(imageAllowed(item.raw)?item.raw:""):item.raw.slice(0,20000);
      if(typeof item.domId==="string"&&validId(item.domId)&&!customIds.has(item.domId)){m.domId=item.domId;customIds.add(m.domId)}
      m.classes=Array.isArray(item.classes)?[...new Set(item.classes.filter(x=>typeof x==="string"&&validClass(x)))].slice(0,12):[];
      m.fit=item.fit==="cover"?"cover":"contain";
      for(const k of ["hideIf","lockIf"])if(typeof item[k]==="string")m[k]=item[k].trim().slice(0,4000);
      if(typeof item.buttonLabel==="string")m.buttonLabel=item.buttonLabel.trim().slice(0,48);
      for(const k of ["color","background"])if(/^#[0-9a-f]{6}$/i.test(item.style?.[k]??""))m.style[k]=item.style[k];
      if(item.style?.bold===true)m.style.bold=true;
      if(["left","center","right"].includes(item.style?.align))m.style.align=item.style.align;
      s.cells[a]=m;
    }
    return s;
  });
  if(b.sheets.every(s=>s.hidden))b.sheets[0].hidden=false;
  b.active=b.sheets.find(s=>s.id===input.active&&!s.hidden)?.id??b.sheets.find(s=>!s.hidden).id;
  return b;
}
export const imageAllowed=s=>/^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z\d+/=]+$/i.test(s)&&s.length<2_100_000;
export const lookup=(b,n)=>b.sheets.find(s=>s.name.toLowerCase()===String(n).toLowerCase());
export function parseDelimited(source,separator=","){
  const text=source.replace(/^\uFEFF/,"");let row=[],out=[],value="",quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++}else{quoted=false;closed=true}}else value+=c;continue}
    if(c===separator||c==="\r"||c==="\n"){
      row.push(value);value="";closed=false;
      if(row.length>MAX_COLS)throw Error("Import exceeds "+MAX_COLS+" columns.");
      if(c!==separator){out.push(row);row=[];if(c==="\r"&&text[i+1]==="\n")i++}
    }else if(c==='"'&&!value&&!closed)quoted=true;
    else if(closed)throw Error("Invalid quoted field.");
    else value+=c;
    if(out.length>MAX_ROWS)throw Error("Import exceeds "+MAX_ROWS+" rows.");
  }
  if(quoted)throw Error("The file has an unclosed quote.");
  if(value||row.length||closed)row.push(value);
  if(row.length)out.push(row);
  if(out.length>MAX_ROWS||out.some(r=>r.length>MAX_COLS))throw Error("Import exceeds the grid limits.");
  return out;
}
export function encodeDelimited(rows,sep=",",safe=false){
  return rows.map(row=>row.map(x=>{
    let v=String(x??"");if(safe&&typeof x==="string"&&/^[\s]*[=+\-@]/.test(v))v="'"+v;
    return v.includes(sep)||/["\r\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
  }).join(sep)).join("\r\n");
}
function bounded(value){
  const pending=[value];let nodes=0,chars=0;
  while(pending.length){
    const x=pending.pop();if(++nodes>7000)throw Error("Result has too many values.");
    if(typeof x==="number"&&!Number.isFinite(x))throw Error("Result is not a finite number.");
    if(typeof x==="string"){chars+=x.length;if(chars>25000)throw Error("Result is too long.")}
    if(x&&typeof x==="object")for(const [k,v] of Object.entries(x)){chars+=k.length;pending.push(v)}
  }
  return value;
}
export const display=v=>v==null?"":typeof v==="object"?JSON.stringify(v):String(v);
export function plain(s){return s===""?null:/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)&&Number.isFinite(+s)?+s:s}

function tokens(src){
  if(src.length>4000)throw Error("Code is limited to 4,000 characters.");
  const re=/\s*(?:(\d+(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|([a-z_$][\w$]*)|(===|!==|==|!=|<>|<=|>=|&&|\|\||\*\*|[,:.()[\]{}+\-*/%^<>!=&]))/iy;
  let at=0,out=[];
  while(at<src.length&&src.slice(at).trim()){
    re.lastIndex=at;const m=re.exec(src);
    if(!m)throw Error("Unsupported syntax near "+src.slice(at,at+14));
    out.push({k:m[1]?"num":m[2]?"str":m[3]?"id":"symbol",v:m[1]??m[2]??m[3]??m[4],from:re.lastIndex-(m[1]??m[2]??m[3]??m[4]).length,to:re.lastIndex});at=re.lastIndex;
    if(out.length>700)throw Error("Expression is too large.");
  }
  return out;
}
const precedence={"||":1,"&&":2,"=":3,"<>":3,"==":3,"===":3,"!=":3,"!==":3,"&":4.5,"<":4,">":4,"<=":4,">=":4,"+":5,"-":5,"*":6,"/":6,"%":6,"^":7,"**":7};
const unquote=s=>s[0]==='"'?JSON.parse(s):s.slice(1,-1).replace(/\\(.)/g,(_,c)=>({n:"\n",r:"\r",t:"\t"}[c]??c));
export function renameSheetReferences(b,oldName,newName){
  for(const s of b.sheets)for(const m of Object.values(s.cells))for(const field of ["raw","hideIf","lockIf"]){
    const value=m[field];
    if(!value||field==="raw"&&(!["value","code","action"].includes(m.mode)||m.mode==="value"&&!value.startsWith("=")))continue;
    const eq=value.startsWith("=")?1:0,raw=value.slice(eq);
    let ts;try{ts=tokens(raw)}catch{continue}
    const changes=[];
    for(let i=0;i+3<ts.length;i++){
      const [f,open,name,after]=ts.slice(i,i+4);
      if(f.k!=="id"||!["CELL","OPENSHEET","HIDESHEET","SHOWSHEET","SETCELL"].includes(f.v.toUpperCase())||open.k!=="symbol"||open.v!=="("||name.k!=="str"||after.k!=="symbol")continue;
      const separator=["CELL","SETCELL"].includes(f.v.toUpperCase())?",":")";
      if(after.v!==separator)continue;
      let value;try{value=unquote(name.v)}catch{continue}
      if(value.toLowerCase()===oldName.toLowerCase())changes.push(name);
    }
    for(const token of changes.reverse())m[field]=m[field].slice(0,token.from+eq)+JSON.stringify(newName)+m[field].slice(token.to+eq);
  }
}
export function pickFormulaReference(raw,start,end,coordinate,previous,extend=false){
  if(!raw.startsWith("=")||!coords(coordinate)||start<1||end<start||end>raw.length)return null;
  const same=previous?.raw===raw&&start===end&&start===previous.to;
  const from=same?previous.from:start;
  if(!same){
    const prefix=raw.slice(1,start).trimEnd();let last;
    try{last=tokens(prefix).at(-1)}catch{return null}
    if(last&&(last.k!=="symbol"||!["(","[",",",":","+","-","*","/","^","**","&","=","==","===","<>","!=","!==","<",">","<=",">="].includes(last.v))&&!/^\$?[A-Z]{1,2}\$?[1-9]\d{0,2}$/i.test(raw.slice(start,end)))return null;
  }
  const first=same&&extend?previous.first:coordinate;
  const text=first===coordinate?coordinate:first+":"+coordinate;
  return {raw:raw.slice(0,from)+text+raw.slice(end),from,to:from+text.length,first};
}
const GRID_NAMES=new Set(["ROW","COLUMN","INDEX","COORD"]);
function parse(source,spreadsheet=false){
  const t=tokens(source);let i=0,depth=0;
  const has=v=>t[i]?.k==="symbol"&&t[i].v===v;
  const take=v=>{if(!has(v))return false;i++;return true};
  const need=v=>{if(!take(v))throw Error("Expected "+v)};
  function list(end,read){const items=[];if(take(end))return items;do{if(take(end))return items;items.push(read())}while(take(","));need(end);return items}
  function expr(min=0){
    if(++depth>50)throw Error("Expression is nested too deeply.");
    let node;const a=t[i++];
    if(!a)throw Error("Expected a value.");
    if(a.k==="num")node=["lit",+a.v];
    else if(a.k==="str")node=["lit",unquote(a.v)];
    else if(a.k==="id"){
      const v=a.v.toUpperCase();
      if(take("("))node=["call",v,list(")",()=>expr())];
      else if(["TRUE","FALSE","NULL"].includes(v))node=["lit",v==="NULL"?null:v==="TRUE"];
      else if(coords(v.replace(/\$/g,""))){
        const ref=v.replace(/\$/g,"");
        if(take(":")){const b=t[i++],end=b?.k==="id"?b.v.replace(/\$/g,"").toUpperCase():"";if(!coords(end))throw Error("Expected an end cell.");node=["range",ref,end]}
        else node=["ref",ref];
      }else if(GRID_NAMES.has(v))node=["grid-var",v];else throw Error("Unknown name: "+a.v);
    }else if(a.v==="("){node=expr();need(")")}
    else if(a.v==="[")node=["array",list("]",()=>expr())];
    else if(a.v==="{")node=["object",list("}",()=>{const key=t[i++];if(!key||!["str","id","num"].includes(key.k))throw Error("Object keys must be names or strings.");need(":");return [key.k==="str"?unquote(key.v):key.v,expr()]})];
    else if(["-","+","!"].includes(a.v))node=["unary",a.v,expr(8)];
    else throw Error("Unexpected "+a.v);
    while(true){
      if(take(".")){const k=t[i++];if(k?.k!=="id")throw Error("Expected a property.");node=["get",node,["lit",k.v]];continue}
      if(take("[")){const index=expr();need("]");node=["get",node,index];continue}
      if(spreadsheet&&has("%")&&!(["num","str","id"].includes(t[i+1]?.k)||t[i+1]?.v==="(")){i++;node=["percent",node];continue;}
      const op=t[i]?.k==="symbol"?t[i].v:"",p=Object.hasOwn(precedence,op)?precedence[op]:-1;if(p<min||!spreadsheet&&["=","<>","&"].includes(op))break;
      i++;node=["binary",op,node,expr(p+(p===7?0:1))];
    }
    depth--;return node;
  }
  const node=expr();if(i<t.length)throw Error("Unexpected "+t[i].v);return node;
}
function nums(v){return bounded(v).flat(Infinity).filter(x=>typeof x==="number"&&Number.isFinite(x))}
const functions={
  SUM:(...v)=>nums(v).reduce((a,b)=>a+b,0), AVERAGE:(...v)=>{const n=nums(v);return n.length?functions.SUM(n)/n.length:null},
  MIN:(...v)=>{const n=nums(v);return n.length?Math.min(...n):null},MAX:(...v)=>{const n=nums(v);return n.length?Math.max(...n):null},
  COUNT:(...v)=>nums(v).length, COUNTA:(...v)=>bounded(v).flat(Infinity).filter(x=>x!=null&&x!=="").length,
  ROUND:(v,d=0)=>{const p=10**Math.max(-12,Math.min(12,Math.trunc(d)));return Math.round(Number(v)*p)/p},
  ABS:v=>Math.abs(Number(v)),PRODUCT:(...v)=>{const n=nums(v);return n.length?n.reduce((a,b)=>a*b,1):0},
  SQRT:v=>Math.sqrt(Number(v)),POWER:(v,e)=>Number(v)**Number(e),
  MOD:(v,d)=>{v=Number(v);d=Number(d);if(!d)throw Error("#DIV/0! Cannot divide by zero.");return v-Math.floor(v/d)*d},
  CONCAT:(...v)=>bounded(bounded(v).flat(Infinity).map(display)).join(""),LEN:v=>display(bounded(v)).length,
  UPPER:v=>display(bounded(v)).toUpperCase(),LOWER:v=>display(bounded(v)).toLowerCase(),NOT:v=>!v,AND:(...v)=>v.every(Boolean),OR:(...v)=>v.some(Boolean)
};
const GRID_FIELDS=new Set(["value","text","formula","code","action","label","id","classes","hideIf","lockIf","color","background","bold","align"]);
function generatedSheet(book,title,rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>MAX_ROWS||rows.some(row=>!Array.isArray(row)||row.length>MAX_COLS))throw Error("Supply a two-dimensional grid within the sheet limits.");
  const columns=Math.max(...rows.map(r=>r.length));
  if(!columns||columns*rows.length>1500)throw Error("Generate between 1 and 1,500 cells.");
  const result=sheet(title),ids=new Set();let totalText=0;
  for(const existing of book.sheets)for(const m of Object.values(existing.cells))if(m.domId)ids.add(m.domId);
  result.rows=Math.max(result.rows,rows.length);result.cols=Math.max(result.cols,columns);
  rows.forEach((row,r)=>row.forEach((value,c)=>{
    if(value===null)return;
    const a=address(r,c),m=newCell();
    const descriptor=value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).some(k=>GRID_FIELDS.has(k))?value:{value};
    try{
      if(Object.keys(descriptor).some(k=>!GRID_FIELDS.has(k)))throw Error("Unknown template field.");
      const input=["value","text","formula","code","action"].filter(k=>Object.hasOwn(descriptor,k));
      if(input.length>1)throw Error("Set only one of value, text, formula, code or action.");
      const field=input[0];
      if(field==="value"){
        const v=descriptor.value;
        m.mode=typeof v==="string"?"text":typeof v==="boolean"||v!==null&&typeof v==="object"?"code":"value";
        m.raw=typeof v==="string"?v:v===null?"":JSON.stringify(bounded(v));
      }else if(field){
        if(typeof descriptor[field]!=="string")throw Error(field+" must be text.");
        m.mode=field==="formula"?"value":field;
        m.raw=field==="formula"?"="+descriptor[field].trim().replace(/^=/,""):descriptor[field];
      }
      if(m.raw.length>(["action","code"].includes(m.mode)||field==="formula"?4000:20000))throw Error("Cell content is too long.");
      if(descriptor.id!=null){
        if(typeof descriptor.id!=="string"||!validId(descriptor.id)||ids.has(descriptor.id))throw Error("Use a unique custom ID.");
        m.domId=descriptor.id;ids.add(m.domId);
      }
      if(descriptor.classes!=null){
        const cls=typeof descriptor.classes==="string"?descriptor.classes.trim().split(/\s+/).filter(Boolean):descriptor.classes;
        if(!Array.isArray(cls)||cls.length>12||cls.some(k=>typeof k!=="string"||!validClass(k)))throw Error("Use up to 12 valid custom classes.");
        m.classes=[...new Set(cls)];
      }
      for(const k of ["hideIf","lockIf","label"])if(descriptor[k]!=null){
        if(typeof descriptor[k]!=="string"||descriptor[k].length>(k==="label"?48:4000))throw Error("Invalid "+k+" text.");
        m[k==="label"?"buttonLabel":k]=descriptor[k].trim();
      }
      for(const k of ["color","background"])if(descriptor[k]!=null){
        if(typeof descriptor[k]!=="string"||!/^#[0-9a-f]{6}$/i.test(descriptor[k]))throw Error("Colors must use #rrggbb.");
        m.style[k]=descriptor[k];
      }
      if(descriptor.bold===true)m.style.bold=true;
      if(["left","center","right"].includes(descriptor.align))m.style.align=descriptor.align;
      totalText+=m.raw.length+m.hideIf.length+m.lockIf.length;
      if(totalText>2_000_000)throw Error("Generated cell content exceeds 2 MB.");
      result.cells[a]=m;
    }catch(e){throw Error("Template "+a+": "+e.message)}
  }));
  return result;
}

export function evaluator(b){
  const cache=new Map(),stack=new Set(),keyIndex=new Map();
  for(const s of b.sheets)for(const [a,m] of Object.entries(s.cells)) {keyIndex.set(m.key,[s,a]);if(m.domId)keyIndex.set("#"+m.domId,[s,a])}
  function calc(s,a,budget={n:12000}){
    if(--budget.n<0)throw Error("Calculation limit reached.");
    const k=s.id+":"+a;
    if(cache.has(k))return cache.get(k);
    if(stack.has(k))throw Error("Circular reference at "+a);
    if(stack.size>=70)throw Error("Too many nested cell references.");
    const m=s.cells[a];if(!m||m.mode==="image"||m.mode==="action")return null;
    stack.add(k);
    const roll=budget.allowRoll,grid=budget.grid,generate=budget.allowGenerate;budget.allowRoll=false;budget.grid=null;budget.allowGenerate=false;
    try {
      const val=m.mode==="text"?m.raw:m.mode==="code"||m.raw.startsWith("=")?run(parse(m.raw.replace(/^=/,""),m.mode==="value"),s,budget):plain(m.raw);
      if(typeof val==="number"&&!Number.isFinite(val))throw Error("Result is not a finite number.");
      if(typeof val==="string"&&val.length>25000)throw Error("Result is too long.");
      bounded(val);cache.set(k,val);return val;
    }finally{budget.allowRoll=roll;budget.grid=grid;budget.allowGenerate=generate;stack.delete(k)}
  }
  function run(n,s,budget){
    if(--budget.n<0)throw Error("Calculation limit reached.");
    const go=x=>run(x,s,budget);
    const [k,a,y,z]=n;
    if(k==="lit")return a;
    if(k==="grid-var"){if(!budget.grid)throw Error(a+" is only available inside a grid template.");return budget.grid[a]}
    if(k==="ref")return calc(s,a,budget);
    if(k==="range"){
      const [r,c]=coords(a),[R,C]=coords(y),out=[];
      if((Math.abs(R-r)+1)*(Math.abs(C-c)+1)>5000)throw Error("Range exceeds 5,000 cells.");
      for(let i=Math.min(r,R);i<=Math.max(r,R);i++){const row=[];for(let j=Math.min(c,C);j<=Math.max(c,C);j++)row.push(calc(s,address(i,j),budget));out.push(row)}return out;
    }
    if(k==="array")return a.map(go);
    if(k==="object")return Object.assign(Object.create(null),Object.fromEntries(a.map(([key,v])=>[key,go(v)])));
    if(k==="get"){const value=go(a),p=go(y);if(!["string","number"].includes(typeof p))return null;return value!=null&&Object.hasOwn(value,p)?value[p]:null}
    if(k==="percent")return Number(go(a))/100;
    if(k==="unary"){const v=go(y);return a==="!"?!v:a==="-"?-v:+v}
    if(k==="binary"){
      const l=go(y);if(a==="&&")return l&&go(z);if(a==="||")return l||go(z);const r=go(z);
      switch(a){case "+":return bounded((typeof l==="object"&&l!==null?display(bounded(l)):l??0)+(typeof r==="object"&&r!==null?display(bounded(r)):r??0));case "-":return l-r;case "*":return l*r;case "/":if(Number(r)===0)throw Error("#DIV/0! Cannot divide by zero.");return l/r;case "%":return l%r;case "^":case "**":return l**r;case "&":return bounded(display(l)+display(r));case "=":case "==":case "===":return l===r;case "<>":case "!=":case "!==":return l!==r;case "<":return l<r;case ">":return l>r;case "<=":return l<=r;case ">=":return l>=r}
    }
    if(k==="call"){
      if(a==="MAKEGRID"){
        if(!budget.allowGenerate||budget.grid)throw Error("makeGrid is only available in Generate Sheet actions.");
        if(y.length!==3)throw Error("Use makeGrid(rows, columns, cellTemplate).");
        const rows=go(y[0]),cols=go(y[1]);
        if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows>MAX_ROWS||cols>MAX_COLS||rows*cols>1500)throw Error("Generate up to 1,500 cells within the grid's row and column limits.");
        const out=[];
        try{
          for(let r=0;r<rows;r++){
            const row=[];
            for(let c=0;c<cols;c++){
              budget.grid={ROW:r+1,COLUMN:c+1,INDEX:r*cols+c+1,COORD:address(r,c)};
              const value=bounded(go(y[2]));
              row.push(value);
            }
            out.push(row);
          }
        }finally{budget.grid=null}
        return out;
      }
      if(a==="IF"){if(y.length<2||y.length>3)throw Error("IF takes two or three values.");return go(y[0])?go(y[1]):y[2]?go(y[2]):null}
      const args=y.map(go);
      if(a==="CELL"){const target=args.length===1?s:lookup(b,args[0]),v=String(args.at(-1)).toUpperCase();if(!target||!coords(v))throw Error("Cell not found.");return calc(target,v,budget)}
      if(a==="CELLID"){const ref=keyIndex.get(String(args[0]))??keyIndex.get("#"+String(args[0]));if(!ref)throw Error("Cell ID not found.");return calc(ref[0],ref[1],budget)}
      if(a==="ROLL"){
        if(!budget.allowRoll)throw Error("ROLL only runs in a button action.");
        const sides=args[0];if(args.length!==1||!Number.isInteger(sides)||sides<2||sides>10000)throw Error("ROLL takes a whole number from 2 to 10,000.");
        return 1+Math.floor(Math.random()*sides);
      }
      if(Object.hasOwn(functions,a))return bounded(functions[a](...args));
      throw Error("Unknown function: "+a);
    }
    throw Error("Invalid expression.");
  }
  const ruleCache=new Map();
  function condition(s,raw){
    if(!raw?.trim())return false;
    const value=run(parse(raw.trim().replace(/^=/,"")),s,{n:12000});
    if(typeof value!=="boolean")throw Error("A condition must return true or false.");
    return value;
  }
  function presentation(s,a){
    const m=s.cells[a];
    if(!m?.hideIf&&!m?.lockIf)return {hidden:false,locked:false,error:""};
    const key=s.id+":"+a;if(ruleCache.has(key))return ruleCache.get(key);
    const result={hidden:false,locked:false,error:""};
    for(const [field,name] of [["hideIf","hidden"],["lockIf","locked"]]){
      try{result[name]=condition(s,m[field])}catch(e){result[name]=true;result.error+=(result.error?" ":"")+(name==="hidden"?"Visibility":"Lock")+" rule: "+e.message}
    }
    if(result.hidden)result.locked=true;
    ruleCache.set(key,result);return result;
  }
  return {cell:calc,condition,presentation,action(s,raw,validateOnly=false){
    const [kind,name,args]=parse(raw);
    const lengths={OPENSHEET:1,HIDESHEET:1,SHOWSHEET:1,SETCELL:3,GENERATESHEET:2};
    if(kind!=="call"||!Object.hasOwn(lengths,name)||args.length!==lengths[name])throw Error('Use openSheet("Name"), hideSheet("Name"), showSheet("Name"), setCell("Name", "A1", value), or generateSheet("Name", grid).');
    if(validateOnly)return {kind:name};
    if(name==="GENERATESHEET"){
      if(b.sheets.length>=30)throw Error("A workbook can hold up to 30 sheets.");
      const title=run(args[0],s,{n:12000});
      if(typeof title!=="string"||!title.trim()||title.trim().length>50)throw Error("Enter a sheet name between 1 and 50 characters.");
      if(lookup(b,title.trim()))throw Error("That sheet name is already in use. Pick a new name.");
      const rows=run(args[1],s,{n:60000,allowGenerate:true,allowRoll:true});
      return {kind:name,target:generatedSheet(b,title.trim(),rows)};
    }
    const result=run(args[0],s,{n:12000});if(typeof result!=="string")throw Error("Use a sheet name as text.");const target=lookup(b,result);
    if(!target)throw Error("Sheet not found: "+display(result));
    if(name==="SETCELL"){
      const a=String(run(args[1],s,{n:12000})).toUpperCase();
      if(!coords(a))throw Error("Enter a valid cell coordinate.");
      const v=bounded(run(args[2],s,{n:12000,allowRoll:true}));
      const raw=typeof v==="string"?v:v===null?"":JSON.stringify(v);
      if((typeof v==="object"&&v!==null&&raw.length>4000)||raw.length>20000)throw Error("Result is too large for one cell.");
      return {kind:name,target,a,raw,mode:typeof v==="string"?"text":typeof v==="boolean"||typeof v==="object"&&v!==null?"code":"value"};
    }
    return {kind:name,target};
  }};
}
