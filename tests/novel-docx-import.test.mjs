import test from "node:test";
import assert from "node:assert/strict";
import {deflateRawSync} from "node:zlib";
import {docxEntries,splitWordChapters,unpackDocxEntry} from "../script/novel-docx-import.mjs";
import {zipStore} from "../script/docs-word-export.js";
import {buildChapterRequest,manuscriptModel,newProject,planChapter} from "../script/novel-core.mjs";
const paragraph=(text,other={})=>({text,...other});

test("a Word archive reads only document, styles and comments parts",async()=>{
 const saved=zipStore([["word/document.xml","<local>draft</local>"],["word/styles.xml","<styles/>"],["word/comments.xml","<comment/>"],["word/media/unneeded.png",new Uint8Array([1,2])]]);
 const archive=await saved.arrayBuffer(),parts=docxEntries(archive);
 assert.deepEqual([...parts.keys()],["word/document.xml","word/styles.xml","word/comments.xml"]);
 assert.equal(await unpackDocxEntry(parts.get("word/document.xml")),"<local>draft</local>");
 assert.throws(()=>docxEntries(archive.slice(0,archive.byteLength-1)),/not a supported Word/);
 const wrong=await zipStore([["word/styles.xml","<styles/>"]]).arrayBuffer();
 assert.throws(()=>docxEntries(wrong),/No manuscript/);
});

test("standard raw-deflate Word content is read without fetching a third-party parser",async()=>{
 const value="Draft words + accented café ⛄";
 const bytes=deflateRawSync(value),size=Buffer.byteLength(value);
 assert.equal(await unpackDocxEntry({method:8,bytes,size}),value);
 await assert.rejects(unpackDocxEntry({method:8,bytes,size:size-1}),/larger than declared/);
});

test("numeric, spelled and Roman headings split chapters without splitting prose",()=>{
 const blocks=[
  paragraph("A Foreword sentence."),paragraph("Prologue"),paragraph("The trees rose above her."),
  paragraph("Chapter One: The cave"),paragraph("Chapter two was always the longest, she thought."),
  paragraph("CHAPTER 2 — Northbound"),paragraph("They followed the tracks."),
  paragraph("Chapter III"),paragraph("We waited."),
  paragraph("Unnumbered tide", {heading:true}),paragraph("Water rose."),
 ];
 const result=splitWordChapters(blocks);
 assert.deepEqual(result.map(x=>x.title),["Front matter","Prologue","Chapter One: The cave","CHAPTER 2 — Northbound","Chapter III","Unnumbered tide"]);
 assert.match(result[2].body,/Chapter two was always the longest/);
 assert.deepEqual(splitWordChapters(blocks,{wordHeadings:false}).map(x=>x.title).slice(-1),["Chapter III"]);
});

test("a literal separator uses whole lines or bounded prefixes, not words in story paragraphs",()=>{
 const blocks=[paragraph("***"),paragraph("The stars were bright."),paragraph("Scene 1"),paragraph("Scene opens with a whisper."),paragraph("The biggest Scene 3 is later."),
  paragraph("SCENE: Back home"),paragraph("Doing well!")];
 let result=splitWordChapters(blocks,{custom:"sCeNe"});
 assert.deepEqual(result.map(c=>c.title),["Front matter","Scene 1","SCENE: Back home"]);
 assert.match(result[1].body,/Scene opens with a whisper./);
 assert.match(result[1].body,/biggest Scene 3/);
 assert.equal(splitWordChapters(blocks,{custom:"***"})[0].title,"***");
 assert.equal(splitWordChapters(blocks,{custom:"Scene",split:false})[0].body,blocks.map(x=>x.text).join("\n\n"));
});

test("chapter notes, Word comments and prose have separate destinations including soft line breaks",()=>{
 const blocks=[
  paragraph("Contents",{heading:true}),paragraph("Chapter 1",{tocLink:true}),
  paragraph("Chapter 1\nOpening line.\nSoft wrapping continues."),
  paragraph("Chapter Notes: Plan a mystery.\nAdd a clue.\nStory: Tessa opened the book.\nQuietly."),
  paragraph("Writer's notes on the board made her uneasy.",{notes:["Revise the setting."]}),
  paragraph("Chapter 2"),paragraph("Notes:"),paragraph("Bring back the bookmark."),
  paragraph("Story text:"),paragraph("The sun rose.")
 ];
 const result=splitWordChapters(blocks);
 assert.deepEqual(result.map(x=>x.title),["Chapter 1","Chapter 2"]);
 assert.equal(result[0].body,"Opening line.\nSoft wrapping continues.\n\nTessa opened the book.\nQuietly.\n\nWriter's notes on the board made her uneasy.");
 assert.equal(result[0].notes,"Plan a mystery.\nAdd a clue.\n\nWord comment: Revise the setting.");
 assert.equal(result[1].body,"The sun rose."); assert.equal(result[1].notes,"Bring back the bookmark.");
 const passThrough=splitWordChapters(blocks,{separateNotes:false});
 assert.match(passThrough[1].body,/Story text:/);
 assert.equal(passThrough[0].notes,"Word comment: Revise the setting.");
});

test("author notes are only context for requested generation and omitted from the manuscript export",()=>{
 const p=newProject(),c=p.chapters[0];
 Object.assign(c,{body:"Story body.",notes:"Never print this reminder.",min:25,max:100});
 const task=planChapter(p,c);
 assert.match(buildChapterRequest(p,task).prompt,/Author notes \(context only, not manuscript prose\):\nNever print this reminder/);
 const text=manuscriptModel(p).pages.map(p=>p.html).join("");
 assert.match(text,/Story body/);assert.doesNotMatch(text,/Never print/);
});
