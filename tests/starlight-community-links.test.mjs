import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";

const read=(p)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("contact bar, RPG home and Options share the same Discord invite",()=>{
 const site=read("script/site-shell.js"), rpg=read("rpg/index.html");
 const contact=site.match(/\["The Starlight Team on Discord","(https:\/\/(?:discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]+)","https:\/\/cdn\.simpleicons\.org\/discord"\]/);
 assert.ok(contact,"Discord is part of the shared footer social list");
 assert.match(site,/a\.target="_blank";a\.rel="noopener noreferrer"/);
 const home=rpg.match(/<main class="home">[\s\S]*?<\/main>/)?.[0]??"";
 const help=rpg.match(/<section[^>]*data-option-section="guides"[^>]*>[\s\S]*?<\/section>/)?.[0]??"";
 for(const [source,id] of [[home,"rpg-home-discord"],[help,"rpg-options-discord"]]){
  const link=source.match(new RegExp('<a id="'+id+'"[^>]+>'))?.[0]??"";
  assert.ok(link,'missing '+id);
  assert.ok(link.includes('href="'+contact[1]+'"'));
  assert.match(link,/target="_blank" rel="noopener noreferrer"/);
  assert.match(link,/aria-label="[^"]+Discord \(opens in a new tab\)"/);
 }
 assert.match(read("rpg/script/home.js"),/document\.getElementById\("game-options"\)\.addEventListener\("click", \(\) => \{[\s\S]*?openDialog\("options-dialog"\);/);
});
