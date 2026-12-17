import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
test("RPG menus suppress only the passive chat overlay and HUD badge",()=>{
 const css=readFileSync(new URL("../styles/site-global-chat.css",import.meta.url),"utf8");
 const rule=css.split("body:has(#rpg-game-actions:not([hidden]),dialog[open]:not(#ptg-global-chat-panel))")[1]?.split("}")[0];
 assert.ok(rule,"reacts to the game menu and other open dialogs, not Chat's own dialog");
 assert.ok(rule.includes(".gc-rpg #ptg-global-chat-panel[data-rpg-mode=game]"));
 assert.ok(rule.includes(".game-hud .rpg-chat-hud-alert"));
 assert.ok(rule.includes("display:none!important"));
 assert.ok(!rule.includes("data-rpg-mode=chat"));
});
