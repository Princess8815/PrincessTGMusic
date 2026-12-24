import test from 'node:test';
import assert from 'node:assert/strict';
import {progressFromLog} from '../script/cd-burn-progress.mjs';
const job=(log,more={})=>({id:'burn1',running:true,exit:null,log,...more});
test('real cdrdao buffer noise is not percent',()=>{
 const s=progressFromLog(job('Wrote 235 of 522 MB (Buffers 100% 81%).Wrote 261 of 522 MB (Buffers 100% 80%).'));
 assert.equal(s.percent,50);assert.deepEqual(s.errors,[]);
});
test('completion waits for readback and survives truncation',()=>{
 const p=progressFromLog(job('PTG_DISC_START 1 2\nPTG_PHASE write\nWrote 522 of 522 MB (Buffers 100% 81%).'));
 assert.equal(p.percent,99);
 const v=progressFromLog(job('PTG_PHASE verify\nReading toc data...'),p);
 assert.equal(v.percent,99);
 assert.equal(progressFromLog(job('Copy 1 of 2 verified.'),v).percent,100);
 assert.equal(progressFromLog(job('PTG_DISC_START 2 2\nPTG_PHASE write\nWrote 1 of 522 MB')).percent,0);
 assert.equal(progressFromLog(job('Writing finished successfully.',{running:false,exit:0})).percent,100);
});
test('shows errors, not discarded raw output',()=>{
 const log='Wrote 235 of 522 MB (Buffers 100% 81%).\nNo blank compatible CD recognized after waiting 25 seconds. No disc written.\n+ throw error\nWARNING: Automatic eject failed.';
 const s=progressFromLog(job(log,{running:false,exit:1}));
 assert.equal(s.errors.length,2);assert.match(s.errors[0],/No blank/);assert.doesNotMatch(s.errors.join(''),/Buffers|throw error/);
 assert.equal(progressFromLog(job('unknown',{running:false,exit:2})).errors.length,1);
});
