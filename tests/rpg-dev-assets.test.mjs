import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assetSpec,readAssetFile,sceneAssetPlacements,draftShopRows,inspectDraft} from "../rpg/script/dev-asset-data.js";
const map={name:"Friend",type:"npc",description:"Hello",behavior:"dialogue",destination:"map",mapId:"outside",x:2.5,y:1,z:3,rotation:1,scale:.8};
const shop={name:"Statue",type:"furniture",behavior:"inspect",destination:"axkea",price:200,stock:1};
test("normalizes asset behaviors, destinations and XYZ; rejects illegal combos",()=>{
 assert.deepEqual(assetSpec(map),map);
 assert.throws(()=>assetSpec({...map,x:-1}),/Check map/);
 assert.throws(()=>assetSpec({...map,behavior:"script"}),/behavior/);
 assert.throws(()=>assetSpec({...shop,price:0}),/price/);
 assert.throws(()=>assetSpec({...shop,type:"item",stack:1}),/destination/);
 assert.throws(()=>assetSpec({...map,description:""}),/NPC says/);
 assert.equal(inspectDraft(assetSpec(map)),"Friend: Hello");
 const records=[{id:"test",spec:assetSpec(map)},{id:"shop",spec:assetSpec(shop)}];
 assert.deepEqual(sceneAssetPlacements(records,"outside",()=>"blob:local"),[{...map,id:"test",url:"blob:local"}]);
 assert.deepEqual(sceneAssetPlacements(records,"other",()=>"blob:local"),[]);
 assert.equal(draftShopRows(records,"axkea")[0].id,"shop");
});
test("accepts actual pocket radio and statue GLBs, rejects wrong file types and remote dependencies",async()=>{
 for(const name of ["Willowfin Pocket Radio.glb","Willowfin Axolotl Statue.glb"]){
  const raw=await readFile(new URL("../rpg/assets/models/"+name,import.meta.url));
  assert.equal((await readAssetFile(new File([raw],name),"furniture")).type,"model/gltf-binary");
  await assert.rejects(readAssetFile(new File([raw],name),"item"),/PNG/);
 }
 const json=Buffer.from(JSON.stringify({asset:{version:"2.0"},meshes:[{}],buffers:[{byteLength:4,uri:"https://example.com/model.bin"}]}));
 const j=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
 const h=Buffer.alloc(20),bin=Buffer.alloc(12);
 h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(h.length+j.length+bin.length,8);h.writeUInt32LE(j.length,12);h.writeUInt32LE(0x4e4f534a,16);
 bin.writeUInt32LE(4,0);bin.writeUInt32LE(0x004e4942,4);
 await assert.rejects(readAssetFile(new File([h,j,bin],"remote.glb"),"prop"),/External files/);
});
