import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../rpg/script/gamepad-controls.js",import.meta.url),"utf8");
test("A/Cross jumps in gameplay, B/Circle opens inventory or dismounts, menu controls unchanged",()=>{
 const start=source.indexOf("  this.scope=null;this.clearFocus();this.help.hidden=true;this.navKey=");
 const end=source.indexOf("\n movement(keys)",start);
 const game=source.slice(start,end);
 assert.ok(game.includes("if(edge(0)&&!g.player.mount)g.jump();"));
 assert.ok(game.includes('if(edge(1)){if(g.player.mount)g.mountButton.click();else{press("open-inventory");return;}}'));
 assert.ok(!game.includes('if(edge(0)){press("open-inventory")'));
 assert.ok(source.includes("if(edge(0))this.confirm(root);"));
 assert.ok(source.includes("if(d){closeDialog(d);this.clearFocus();}"));
});