import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chatSeen,chatUnread} from "../script/chat-message-parts.mjs";
import {renderRpgChatAlert,rpgChatArrival,rpgChatCornerState} from "../script/rpg-chat-alert.mjs";

test("RPG unread is yellow, an unread self mention takes priority in green, and reading clears both",()=>{
 const label={},badge={},slot={dataset:{},setAttribute(name,value){this[name]=value;}},hud={dataset:{},querySelector(s){return s.endsWith("label")?label:badge;}};
 const doc={getElementById:id=>id==="rpg-chat-hud-alert"?hud:slot};
 const previous=[{id:"1",created:100,body:"An older message"}];
 const own={id:"2",created:101,own:true,body:"@A12F567 your own post"};
 const newChat={id:"3",created:102,body:"Hello @F458A33"};
 const mention={id:"4",created:103,body:"Hi @a12f567"};
 const seen=chatSeen(previous);
 const messages=[...previous,own,newChat];
 renderRpgChatAlert(doc,chatUnread(messages,"A12F567",seen),"Open Axolotl RPG Chat · 1 unread");
 assert.equal(hud.hidden,false); assert.equal(hud.dataset.chatAlert,"unread");
 assert.equal(label.textContent,"New chat"); assert.equal(badge.textContent,"1"); assert.equal(slot.dataset.chatAlert,"unread");
 messages.push(mention);
 renderRpgChatAlert(doc,chatUnread(messages,"A12F567",seen),"Open Axolotl RPG Chat · 1 mention");
 assert.equal(hud.dataset.chatAlert,"mention"); assert.equal(badge.textContent,"@");
 assert.equal(slot.dataset.chatAlert,"mention"); assert.match(slot["aria-label"],/1 mention/);
 renderRpgChatAlert(doc,chatUnread(messages,"A12F567",chatSeen(messages,seen)),"Chat");
 assert.equal(hud.hidden,true); assert.equal(hud.dataset.chatAlert,"none"); assert.equal(badge.textContent,"");
 assert.equal(slot.dataset.chatAlert,"none");
 renderRpgChatAlert(doc,{unread:1,mentions:0},"Chat off",{showHud:false});
 assert.equal(hud.hidden,true);assert.equal(slot.dataset.chatAlert,"unread");
});

test("only the RPG HUD gets the new colors and preserves the D-pad cue",()=>{
 const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
 const css=read("../rpg/styles/quick-wheel.css"), html=read("../rpg/index.html");
 assert.ok(css.includes("rpg-chat-hud-alert[data-chat-alert=unread]{--rpg-chat-glow:#ffe176}"));
 assert.ok(css.includes("rpg-chat-hud-alert[data-chat-alert=mention]{--rpg-chat-glow:#77f3a2}"));
 const hud=html.split('id="rpg-chat-hud-alert"')[1].split("</div>")[0];
 assert.ok(hud.includes(" hidden>") && hud.includes("D-pad Right"));
 assert.ok(read("../script/site-global-chat.mjs").includes("if(rpgRoom)renderRpgChatAlert"));
});

test("incoming ping skips history and own posts, and identifies a new mention",()=>{
 const old={id:"a",created:1,body:"@AAAAAAA"},own={id:"b",created:2,own:true,body:"hey"};
 const next={id:"c",created:2,body:"hi"},mention={id:"d",created:2,body:"hi @AAAAAAA"};
 assert.equal(rpgChatArrival(null,[old],"AAAAAAA"),null);
 assert.equal(rpgChatArrival([old],[old,own],"AAAAAAA"),null);
 assert.deepEqual(rpgChatArrival([old,own],[old,own,next],"AAAAAAA"),{mentioned:false});
 assert.deepEqual(rpgChatArrival([old,own,next],[old,own,next,mention],"AAAAAAA"),{mentioned:true});
 assert.equal(rpgChatArrival([old,own,next,mention],[old,own,next,mention],"AAAAAAA"),null);
});

test("corner feed defaults on, while off prevents Right D-pad from activating chat",()=>{
 const game={inGame:true,signedIn:true};
 assert.equal(rpgChatCornerState(game),"game");
 assert.equal(rpgChatCornerState({...game,interactive:true}),"chat");
 assert.equal(rpgChatCornerState({...game,enabled:false,interactive:true}),"hidden");
 assert.equal(rpgChatCornerState({...game,inGame:false}),"hidden");
 assert.equal(rpgChatCornerState({...game,signedIn:false}),"hidden");
 const layouts=readFileSync(new URL("../styles/site-global-chat.css",import.meta.url),"utf8").split("RPG chat lives")[1];
 const css=layouts.split("Touch players")[0];
 assert.match(layouts,/body\.touch-rpg[^\n]+\[data-rpg-mode=game\]\{display:none!important\}/);
 assert.match(layouts,/body\.touch-rpg[^\n]+\[data-rpg-mode=chat\]\{[\s\S]+?width:min\(680px/);
 assert.match(readFileSync(new URL("../rpg/index.html",import.meta.url),"utf8"),/id="open-rpg-mobile-chat"[^>]*>Chat<\/button>/);
 assert.match(css,/data-rpg-mode=chat\]\{background:#111322e8/);
 assert.match(css,/background:transparent;border:0;box-shadow:none/);
 assert.doesNotMatch(css,/data-rpg-mode=(?:game|chat)\]\s*\{[^}]*\b(?:height|width|inset):/);
});
