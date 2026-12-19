import test from "node:test";
import assert from "node:assert/strict";
import {cityRadioStations} from "../script/axolotl-civilisation-radio.mjs";
test("city radio omits Starlight even if renamed, while keeping custom stations",()=>{
 const all=[{id:"metal",name:"PTG Metal"},{id:"starlight-radio",name:"Renamed"},{id:"custom-town",name:"Town Radio"}];
 assert.deepEqual(cityRadioStations(all),[all[0],all[2]]);
});
