
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const existsRoute=href=>{
  const p=decodeURIComponent(new URL(href,'https://princesstg-creations.com').pathname).replace(/^\/+/,'');
  return [p,p+'.html',path.join(p,'index.html')].some(f=>{try{return fs.statSync(path.join(root,f)).isFile()}catch{return false}});
};
test('homepage directory contains public destinations and preserves the original interactions',()=>{
 const home=read('index.html');
 const cardLinks=[...home.matchAll(/class="ptg-discovery-card" href="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(cardLinks.length,20);assert.equal(new Set(cardLinks).size,20);
 cardLinks.forEach(href=>assert.ok(existsRoute(href),href));
 for(const id of ['discover-music','discover-games','discover-writing','discover-tools','home-mystery-friend','home-forbidden-button'])assert.ok(home.includes('id="'+id+'"'),id);
 for(const match of home.matchAll(/class="ptg-game-promo-art" src="([^"]+)"/g))assert.ok(existsRoute(match[1]),match[1]);
 assert.match(home,/href="\/audioPlayer\/pages\/song\?id=amplified-not-replaced"/);
 assert.match(home,/href="\/audioPlayer\/pages\/song\?id=back-to-earth"/);
});
test('static sitemap targets only real public routes, with one canonical host',()=>{
 const sitemap=read('sitemap.xml');
 const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1].replaceAll('&amp;','&'));
 assert.ok(urls.length>250);assert.equal(new Set(urls).size,urls.length);
 for(const value of urls){const url=new URL(value);assert.equal(url.hostname,'princesstg-creations.com');assert.ok(existsRoute(value),value);assert.doesNotMatch(url.pathname,/\/(?:admin|profile|settings|health|voice-studio|map-editor)(?:\/|$)/);}
 assert.match(read('robots.txt'),/Sitemap: https:\/\/princesstg-creations\.com\/sitemap\.xml/);
});
test('music and poetry remain visible in ordinary HTML without JavaScript',()=>{
 const music=read('pages/music-library.html');assert.ok([...music.matchAll(/\/audioPlayer\/pages\/song\?id=/g)].length>=200);
 assert.match(music,/Amplified, Not Replaced/);
 const sampler=read('pages/poetry-sampler.html');assert.equal([...sampler.matchAll(/class="ptg-poem-text"/g)].length,6);
 assert.match(sampler,/Marina the axolotl, lively and spry/);
 const poetry=read('pages/poems-home.html');assert.equal([...poetry.matchAll(/class="poem-card" href=/g)].length,JSON.parse(read('data/poems.json')).poems.length);
});
