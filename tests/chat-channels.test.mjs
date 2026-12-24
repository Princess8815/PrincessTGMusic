import {test} from "node:test";
import assert from "node:assert/strict";
import {CHAT_CHANNELS,parseChatChannels,filterChatChannels} from "../script/chat-channels.mjs";
test("channel settings default to all channels and restore independent preferences",()=>{
 assert.deepEqual(parseChatChannels(null),Object.keys(CHAT_CHANNELS));
 assert.deepEqual(parseChatChannels("not-json"),Object.keys(CHAT_CHANNELS));
 assert.deepEqual(parseChatChannels('["discord","rpg","rpg","unknown"]'),["rpg","discord"]);
 assert.deepEqual(parseChatChannels("[]"),[]);
});
test("filtered feed excludes hidden channels and also honors old local messages",()=>{
 const rows=[{id:1,source:"website"},{id:2,source:"rpg"},{id:3,source:"minecraft"},{id:4,source:"discord"},{id:5}];
 assert.deepEqual(filterChatChannels(rows,["rpg","minecraft"],"rpg").map(m=>m.id),[2,3,5]);
 assert.deepEqual(filterChatChannels(rows,[],"rpg"),[]);
 assert.deepEqual(filterChatChannels(rows,["website"],"rpg").map(m=>m.id),[1]);
});
