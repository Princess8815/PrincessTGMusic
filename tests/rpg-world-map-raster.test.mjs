import test from "node:test";
import assert from "node:assert/strict";
import {WorldMapRaster,MAP_TERRAIN_CACHE_LIMIT,terrainRasterCells} from "../rpg/script/world-map-raster.js";

const view=(left,top,right,bottom)=>({left,top,right,bottom});
const fakeCanvas=()=>({getContext(){return {fillRect(){}};}});
const drawContext=()=>({drawn:[],save(){},restore(){},beginPath(){},stroke(){},moveTo(){},lineTo(){},drawImage(...args){this.drawn.push(args);}});
const project=a=>a*120;

test("Willowfin raster cells exactly share the authored tile boundaries",()=>{
 const [a,b,c,d]=terrainRasterCells(48.2,48.3,49.9,49.8);
 assert.equal(a.x0+a.w,b.x0);
 assert.equal(a.y0+a.h,c.y0);
 assert.deepEqual([a.w,b.w,a.h,c.h],[24,36,22,24]);
 assert.equal(d.x0,b.x0);
 assert.deepEqual(terrainRasterCells(96,96,98,98),[]);
});

test("painting and zooming never sample the terrain synchronously",()=>{
 let reads=0;const c=drawContext(),cache=new WorldMapRaster(()=>{reads++;return "#abc";},fakeCanvas,()=>0);
 const world={};cache.sync(world,{});
 const shown=view(49.1,49.1,49.9,49.9);
 cache.paint(c,shown,project,project,85);
 assert.equal(reads,0);
 assert.equal(cache.work(),true);
 const coarse=reads;assert.ok(coarse>0);
 cache.paint(c,shown,project,project,85);
 assert.equal(c.drawn.length,1);
 assert.equal(reads,coarse);
 while(cache.jobs.length){if(cache.work())cache.paint(c,shown,project,project,85);}
 cache.paint(c,shown,project,project,900);
 assert.equal(cache.cache.get(49*96+49).levels.get(2).done,true);
 assert.equal(cache.work(),false,"full-detail pass can yield mid-cell");
 while(cache.jobs.length){if(cache.work())cache.paint(c,shown,project,project,900);}
 const full=reads;
 cache.paint(c,shown,project,project,2100);
 assert.equal(cache.work(),false);
 assert.equal(reads,full,"full raster is reused at a different zoom");
 world.mapResourceRevision=1;cache.sync(world,{});
 assert.equal(cache.cache.size,0,"harvesting a resource invalidates stale colours");
});

test("new terrain generation yields to the frame budget and cached cells stay bounded",()=>{
 let n=0,now=0;const cache=new WorldMapRaster(()=>{now+=.35;n++;return "#abc";},fakeCanvas,()=>now),ctx=drawContext();
 cache.sync({},{});
 cache.paint(ctx,view(0,0,96,96),project,project,90);
 assert.equal(cache.cache.size,MAP_TERRAIN_CACHE_LIMIT);
 cache.work();
 assert.ok(n>=1&&n<12,"the renderer never processes the whole view in one frame");
 cache.paint(ctx,view(47.5,47.5,49.5,49.5),project,project,59);
 assert.equal(cache.jobs.length,0,"no detailed work once zoomed out");
});

