import test from "node:test";
import assert from "node:assert/strict";
import {FIELD_COLS,FIELD_ROWS,FIELD_PAGE,FIELD_VIEW,fieldSite,makeFieldLandscape,makeFieldBuilding} from "../script/axolotl-civilisation-fields-art.mjs";
import {FIELD_BUILDINGS} from "../script/axolotl-civilisation-fields.mjs";

const doc={createElementNS(_ns,tag){return {tag,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=String(v)},append(...nodes){this.children.push(...nodes)}};}};
test("resource valley is a forty-plot isometric board with unique in-frame centers",()=>{
  assert.equal(FIELD_PAGE,40);
  const points=Array.from({length:FIELD_PAGE},(_,i)=>fieldSite(i));
  assert.equal(new Set(points.map(q=>q.x+","+q.y)).size,40);
  assert.deepEqual(points.at(-1),{col:FIELD_COLS-1,row:FIELD_ROWS-1,x:531,y:464});
  for(const {x,y} of points){
    assert.ok(x-61>=0&&x+61<=FIELD_VIEW[0]);
    assert.ok(y-28>=0&&y+28<=FIELD_VIEW[1]);
  }
  const backdrop=makeFieldLandscape(doc,0);
  assert.equal(backdrop.attrs.viewBox,"0 0 960 600");
  assert.notDeepEqual(backdrop,makeFieldLandscape(doc,1));
});
test("farm, sawmill, quarry and iron mine use distinct art within the same footing",()=>{
  const models=FIELD_BUILDINGS.map(id=>makeFieldBuilding(doc,id));
  assert.equal(new Set(models.map(model=>JSON.stringify(model.children))).size,4);
  assert.ok(models.every(model=>model.attrs.viewBox===models[0].attrs.viewBox));
});
test("the town visible from the fields uses the matching completed perimeter",()=>{
 const get=level=>makeFieldLandscape(doc,0,level).children.find(n=>n.attrs["data-field-town-boundary"]);
 assert.equal(get(0).attrs["data-field-town-boundary"],"fence");
 assert.equal(get(1).attrs["data-field-town-boundary"],"wall");
 assert.equal(JSON.stringify(get(1)),JSON.stringify(get(2)));
 assert.notEqual(JSON.stringify(get(0).children),JSON.stringify(get(1).children));
});
