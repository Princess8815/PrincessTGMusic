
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
 assert.equal(cardLinks.length,21);assert.equal(new Set(cardLinks).size,21);
 cardLinks.forEach(href=>assert.ok(existsRoute(href),href));
 for(const id of ['discover-music','discover-games','discover-writing','discover-tools','home-mystery-friend','home-forbidden-button'])assert.ok(home.includes('id="'+id+'"'),id);
 for(const match of home.matchAll(/class="ptg-game-promo-art" src="([^"]+)"/g))assert.ok(existsRoute(match[1]),match[1]);
 assert.match(home,/href="\/audioPlayer\/pages\/song\?id=amplified-not-replaced"/);
 assert.match(home,/href="\/audioPlayer\/pages\/song\?id=back-to-earth"/);
});
test('Minecraft Server is a Coming Soon game without public connection details',()=>{
 const home=read('index.html');
 const games=home.match(/<section[^>]+id="discover-games"[\s\S]*?<\/section>/)?.[0];
 assert.ok(games);
 assert.match(games,/<a class="ptg-discovery-card" href="\/pages\/minecraft-server\.html">[\s\S]*?<span class="ptg-discovery-tag">Coming Soon<\/span><h3>Minecraft Server<\/h3>/);
 const shell=read('script/site-shell.js');
 assert.match(shell,/\["Minecraft Server","pages\/minecraft-server\.html","challenges"\]/);
 assert.match(shell,/if\(path==="pages\/minecraft-server\.html"\)\{[\s\S]*?status\.textContent="Coming Soon"/);
 const page=read('pages/minecraft-server.html');
 assert.match(page,/<h1 id="minecraft-title">Minecraft Server<\/h1>/);
 assert.match(page,/<span class="ptg-discovery-tag">Coming Soon<\/span>/);
 assert.match(page,/href="\.\/profile\.html"/);
 assert.match(page,/name="robots" content="noindex,follow"/);
 assert.doesNotMatch(page,/minecraft:\/\/|\b(?:[a-z0-9-]+\.)+(?:playit\.gg|ply\.gg)\b|\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b|\b[a-z0-9.-]+\.[a-z]{2,}:[0-9]{2,5}\b/i);
 assert.doesNotMatch(read('sitemap.xml'),/\/pages\/minecraft-server(?:\.html)?<\/loc>/);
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
