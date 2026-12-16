import test from "node:test";
import assert from "node:assert/strict";
import {STARLIGHT_STATION,addStarlightRadio,dueRadioProgramme,finishedRadioProgramme,starlightProgramUrl} from "../rpg/script/radio-program.js";
const song={path:"audio/song.mp3",title:"Song"};
const show={path:"show-episode-1",title:"The Starlight Show · Episode 1",program:true,url:"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/test.mp3?alt=media"};
test("only the dedicated Starlight channel gets the show; genre stations never do",()=>{
 const source=[{id:"mix",label:"Mix",tracks:[song]},{id:"metal",label:"Metal",tracks:[song]}];
 const all=addStarlightRadio(source,show);
 assert.equal(all.length,3);assert.equal(all[2].id,STARLIGHT_STATION);
 assert.deepEqual(all[2].tracks,[song]);assert.equal(all[2].program,show);
 assert.equal(dueRadioProgramme(all[1],{music:18,shows:0}),null);
 assert.equal(addStarlightRadio(source,{...show,url:"https://chatgpt.com/library?file_id=private"}),source);
 assert.equal(starlightProgramUrl({...show,url:show.url.replace("music-and-poetry","another-project")}),null);
});
test("the first show follows seven completed songs and reruns follow eighteen",()=>{
 const station={id:STARLIGHT_STATION,program:show};let progress=null;
 for(let i=0;i<7;i++){assert.equal(dueRadioProgramme(station,progress),null);progress=finishedRadioProgramme(station,progress,song);}
 assert.equal(dueRadioProgramme(station,progress),show);
 progress=finishedRadioProgramme(station,progress,show);assert.deepEqual(progress,{music:0,shows:1});
 for(let i=0;i<18;i++){assert.equal(dueRadioProgramme(station,progress),null);progress=finishedRadioProgramme(station,progress,song);}
 assert.equal(dueRadioProgramme(station,progress),show);
});
