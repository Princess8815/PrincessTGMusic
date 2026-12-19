import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {groundLootArt,GroundLootView,groundLootOffset} from "../rpg/script/ground-loot-3d.js";
import {ensureItemArt,itemArtUrl} from "../rpg/script/item-art.js";
const read=rel=>JSON.parse(readFileSync(new URL(rel,import.meta.url),"utf8"));
test("every default loot table item uses the exact inventory asset",()=>{
 const items=ensureItemArt(read("../rpg/json/items.json")),tables=read("../rpg/json/loot-tables.json");
 const ids=new Set(Object.values(tables).flatMap(table=>table.entries.map(e=>e.item)).filter(Boolean));
 for(const id of ids){
  assert.ok(items[id],id);
  const url=groundLootArt(items[id],id).url;
  assert.equal(url,itemArtUrl(items[id],new URL("../rpg/script/inventory.js",import.meta.url).href));
  assert.ok(url.startsWith("data:image/svg+xml,")||existsSync(new URL(url)),url);
 }
});
test("slime is a low, irregular green gel mesh with highlights and no generic pickup rock",()=>{
 const view=new GroundLootView(T), root=new T.Group(),sibling=new T.Group();
 root.add(sibling);
 const item={name:"Slime",iconAsset:"images/items/slime.svg"};
 view.attach(root,item,"slime");
 const gel=root.userData.groundLootModel,body=gel.children[0],box=new T.Box3().setFromObject(gel);
 assert.equal(gel.children.length,4);
 assert.ok(box.min.y>=-.001&&box.max.y<.30);
 assert.ok(box.max.x-box.min.x>.62);
 const p=body.geometry.getAttribute("color"),color=new T.Color().fromBufferAttribute(p,0);
 assert.equal(color.getHex(),0x318654);
 assert.equal(gel.children[1].material.color.getHex(),0xc3f2a3);
 view.attach(root,item,"slime");assert.equal(root.userData.groundLootModel,gel);
 assert.equal(sibling.parent,root);assert.equal(view.icons.size,0);
 view.dispose();
});
test("drop images are shared by URL, and unused textures are evicted and disposed",()=>{
 const view=new GroundLootView(T);let loaded=0,disposed=0;
 view.loader={load(url,onLoad){
  loaded++;
  const texture=new T.Texture();texture.addEventListener("dispose",()=>disposed++);
  queueMicrotask(()=>onLoad(texture));return texture;
 }};
 const art={iconAsset:"images/items/coin.svg"},one=new T.Group(),two=new T.Group();
 view.attach(one,art,"coin");view.attach(two,art,"coin");
 assert.equal(one.children[0].material,two.children[0].material);assert.equal(loaded,1);
 one.userData.groundLootRelease();assert.equal([...view.icons.values()][0].users,1);
 for(let i=0;i<30;i++){
  const other=new T.Group();view.attach(other,{iconAsset:"images/items/frame-"+i+".svg"},"prize"+i);other.userData.groundLootRelease();
 }
 assert.equal(view.icons.size,25);assert.equal(disposed,6);
 two.userData.groundLootRelease();view.dispose();assert.equal(disposed,31);
});
test("drops sharing a tile display separately without changing pickup coordinates",()=>{
 assert.deepEqual(groundLootOffset(0),{x:0,z:0});
 const offsets=Array.from({length:8},(_,i)=>groundLootOffset(i));
 assert.equal(new Set(offsets.map(({x,z})=>x+","+z)).size,8);
 assert.ok(offsets.slice(1).every(({x,z})=>Math.hypot(x,z)>.54&&Math.hypot(x,z)<.761));
});
