
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ensureItemArt} from "../rpg/script/item-art.js";

const read=name=>readFileSync(new URL("../rpg/"+name,import.meta.url),"utf8");
async function runtimeCatalog(){
 const items=JSON.parse(read("json/items.json")),stock={},source=read("script/world.js");
 const imports=[...source.matchAll(/import \{([^}]+)\} from "([^"]+)";/g)];
 const calls=[...source.matchAll(/\b(register[A-Z]\w*)\((?:items|world\.items)(?:,shopStock)?\)/g)];
 assert.ok(calls.length>=10,"audit covers the world item registration path");
 for(const name of new Set(calls.map(m=>m[1]))){
  const imported=imports.find(m=>m[1].split(",").map(x=>x.trim()).includes(name));
  assert.ok(imported,"missing catalog registrar "+name);
  (await import(new URL("../rpg/script/"+imported[2].slice(2),import.meta.url)))[name](items,stock);
 }
 return ensureItemArt(items);
}
const crate="M10 24 32 12 54 24 54 47 32 58";
const svg=i=>decodeURIComponent(i.iconAsset);
test("the complete built-in item catalog has no generic crate icons",async()=>{
 const items=await runtimeCatalog();
 assert.ok(Object.keys(items).length>2000);
 assert.deepEqual(Object.entries(items).filter(([,i])=>!i.iconAsset||i.iconAsset.startsWith("data:image/svg+xml,")&&svg(i).includes(crate)).map(([id])=>id),[]);
});
test("every standard rune has a distinct glyph even in monochrome",async t=>{
 const items=await runtimeCatalog();
 const runes=Object.values(items).filter(i=>i.arcaneRune);
 if(!runes.length){t.skip("arcane runes are not installed on this branch");return;}
 assert.equal(runes.length,15);
 const glyphs=runes.map(r=>svg(r).match(/stroke-width="3" d="([^"]+)"/)?.[1]);
 assert(glyphs.every(Boolean));assert.equal(new Set(glyphs).size,15);
});
