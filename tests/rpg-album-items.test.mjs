import test from "node:test";
import assert from "node:assert/strict";
import {ALBUM_PRICE,albumItemsFromStore,buyAlbumItem,refreshAlbumItems,restoreAlbumItemDefinitions,restoreMissingAlbums} from "../rpg/script/album-items.js";
import {shopCategory} from "../rpg/script/general-store.js";
const volume={name:"Volume 1",priceCents:1000,songIds:["song"]};
const album=(name,coverUrl="https://example.com/cover.webp")=>({name,coverUrl,store:{sellable:true,volumes:[volume,{...volume,name:"Volume 2"}]}});
test("each published store album creates one record, not one per CD volume",()=>{
 assert.deepEqual(albumItemsFromStore([["god-s-love",album("God’s Love")],["draft",{name:"Draft"}],["invalid/id",album("Invalid")],["bad-art",album("Safe","javascript:alert(1)")]]),{
  "ptg_album_god-s-love":{title:"God’s Love",art:"https://example.com/cover.webp"},"ptg_album_bad-art":{title:"Safe",art:""}
 });
});
test("the shop refresh picks up new albums and unlists retired products without removing them from saves",async t=>{
 let now=100000;t.mock.method(Date,"now",()=>now);
 const w={items:{},shopStock:{}};
 await refreshAlbumItems(w,async()=>[["first",album("First")]]);
 assert.equal(shopCategory("ptg_album_first",w.items.ptg_album_first),"Albums");
 assert.equal(w.shopStock.ptg_album_first.price,ALBUM_PRICE);
 now+=31000;await refreshAlbumItems(w,async()=>[["next",album("Next")]]);
 assert(!w.shopStock.ptg_album_first);assert(w.items.ptg_album_first);assert(w.shopStock.ptg_album_next);
});
test("village coins buy a collectible once, and it restores even when the catalog is offline",async()=>{
 const w={items:{},shopStock:{}};await refreshAlbumItems(w,async()=>[["first",album("First")]]);
 const counts={coin:ALBUM_PRICE},g={world:w,featureState:{},dungeonRewards:{},bank:{stacks:{}},inventory:{count:id=>counts[id]??0,exchange([cost],[out]){assert.equal(cost.id,"coin");assert.equal(cost.quantity,ALBUM_PRICE);counts.coin-=cost.quantity;counts[out.id]=1;return true;}}};
 assert.equal(buyAlbumItem(g,"ptg_album_first"),"");assert.equal(counts.coin,0);assert.match(buyAlbumItem(g,"ptg_album_first"),/already/);
 g.world={items:{},shopStock:{}};delete counts.ptg_album_first;
 restoreAlbumItemDefinitions(g.world,g.featureState);restoreMissingAlbums(g);
 assert.equal(g.world.items.ptg_album_first.name,"First");assert.equal(g.dungeonRewards.ptg_album_first,1);
 restoreMissingAlbums(g);assert.equal(g.dungeonRewards.ptg_album_first,1);
});
