import assert from "node:assert/strict";
import test from "node:test";
import {CHAT_TAGS,chatMessageParts,memberCode,chatSeen,chatUnread} from "../script/chat-message-parts.mjs";
import {allowedChatModes,chatPresetColors,validateChatAppearance,chatAppearanceStyle} from "../script/chat-appearance.mjs";
import {clampBubble,chatPanelBounds} from "../script/chat-bubble-position.mjs";
test("only known shortcut tags and exact mention codes are interactive",()=>{
 assert.deepEqual(chatMessageParts("Try #audio and @Member ab12cdf!"),[
  {type:"text",text:"Try "},{type:"tag",text:"#audio",...CHAT_TAGS.audio},
  {type:"text",text:" and "},{type:"mention",text:"@Member ab12cdf",code:"AB12CDF"},{type:"text",text:"!"}
 ]);
 const unsafe="<img src=x onerror=alert(1)> #nothing javascript:alert(1) a@ab12cdf.net #audio-evil @ab12cdf0";
 assert.deepEqual(chatMessageParts(unsafe),[{type:"text",text:unsafe}]);
 assert.equal(memberCode("Member 123ABCD"),"123ABCD");assert.equal(memberCode("Other user"),null);
});
test("an unseen mention takes priority, and same-timestamp arrivals are not lost",()=>{
 const even=[{id:"a",created:100,body:"Hi"},{id:"own",own:true,created:100,body:"@123ABCD"}];
 const seen=chatSeen(even);
 const next=[...even,{id:"b",created:100,body:"Hi @123ABCD"},{id:"c",created:101,body:"#tools"}];
 assert.deepEqual(chatUnread(next,"123ABCD",seen),{unread:2,mentions:1});
 assert.deepEqual(chatUnread(next,"123ABCD",chatSeen(next,seen)),{unread:0,mentions:0});
});
test("free, RGB, two-color and multi-color are progressive and gated",()=>{
 assert.deepEqual(allowedChatModes("bubbles"),["preset"]);
 assert.deepEqual(allowedChatModes("flowey"),["preset"]);
 assert.ok(chatPresetColors("flowey").length>chatPresetColors("bubbles").length);
 assert.deepEqual(allowedChatModes("aqualily"),["preset","rgb"]);
 assert.deepEqual(allowedChatModes("marina"),["preset","rgb","linear","radial","multi-linear","multi-radial"]);
 const fallback=validateChatAppearance(null,"bubbles");
 assert.deepEqual(validateChatAppearance({mode:"rgb",colors:["url(https://invalid.test)"]},"marina"),fallback);
 const multi={mode:"multi-radial",colors:["#000000","#abcdef","#222222"]};
 assert.deepEqual(validateChatAppearance(multi,"aqualily"),fallback);
 assert.match(chatAppearanceStyle(multi,"marina").background,/^radial-gradient\(circle at 34% 28%, #000000, #abcdef, #222222\)$/);
 assert.equal(chatAppearanceStyle({mode:"rgb",colors:["#000000"]},"aqualily").foreground,"#ffffff");
});
test("drag positions remain reachable after viewport shrink",()=>{
 assert.deepEqual(clampBubble(-400,999,360,640,48),{x:12,y:580});
 assert.deepEqual(clampBubble(90,110,310,500),{x:90,y:110});
});

test("chat stays large without swallowing its launcher or overflowing a phone",()=>{
 const desktop=chatPanelBounds({x:1090,y:720},1200,820,48);
 assert.equal(desktop.height,650);assert.ok(desktop.top+desktop.height<720);
 const middle=chatPanelBounds({x:980,y:290},1050,660,48);
 assert.ok(middle.left+570<980);assert.equal(middle.height,636);
 const phone=chatPanelBounds({x:320,y:612},380,690,48);
 assert.equal(phone.left,12);assert.ok(phone.height>540);assert.ok(phone.top>=12&&phone.top+phone.height<612);
});
