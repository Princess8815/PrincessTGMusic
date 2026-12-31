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
 assert.equal(p.percent,100);
 const v=progressFromLog(job('PTG_PHASE verify\nReading toc data...'),p);
 assert.equal(v.percent,100);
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

test('preparation progress is separate, conservative, and identifies tracks',()=>{
 const a=progressFromLog(job('Album: Test - 4 tracks\nPreparing 1 : One\nPreparing 2 : Two\n'));
 assert.equal(a.prepTotal,4);assert.equal(a.prepCompleted,1);assert.equal(a.prepPercent,25);assert.equal(a.percent,0);
 assert.deepEqual(a.prepRows.map(r=>[r.title,r.state]),[['One','prepared'],['Two','preparing']]);
 const b=progressFromLog(job('Using cached audio for track 3\nPreparing 4 : Four\n'),a);
 assert.equal(b.prepPercent,75);assert.equal(b.prepRows[2].state,'cached');
 const c=progressFromLog(job('Permanent album master ready.\nPTG_DISC_START 1 2\n'),b);
 assert.equal(c.prepPercent,100);assert.equal(c.percent,0);assert.equal(c.prepRows[3].state,'prepared');
 assert.equal(progressFromLog(job('Album: Test - 4 tracks\nUsing permanently prepared album master. No downloads or conversions needed.')).prepPercent,100);
});
test('simulation never counts as physical recording; finalization and verification are distinct',()=>{
 const sim=progressFromLog(job('Album: Test - 4 tracks\nPTG_DISC_START 1 2\nPTG_PHASE simulate\nWrote 100 of 100 MB'));
 assert.equal(sim.percent,0);assert.equal(sim.prepPercent,100);
 const write=progressFromLog(job('PTG_DISC_START 1 2\nPTG_PHASE write\nWriting track 2\nWrote 99 of 100 MB'));
 assert.equal(write.percent,99);assert.equal(write.burnTrack,2);assert.equal(write.verified,false);
 const full=progressFromLog(job('PTG_DISC_START 1 2\nPTG_PHASE write\nWrote 100 of 100 MB'),write);
 assert.equal(full.percent,100);assert.equal(full.verified,false);
 const verify=progressFromLog(job('PTG_PHASE verify\nReading CD-Text'),full);
 assert.equal(verify.percent,100);assert.equal(verify.verified,false);assert.equal(verify.writtenMB,100);
 const done=progressFromLog(job('Copy 1 of 2 verified.'),verify);
 assert.equal(done.verified,true);assert.equal(done.percent,100);
 const next=progressFromLog(job('PTG_PHASE verify\nCopy 1 of 2 verified.\nPTG_DISC_START 2 2'),done);
 assert.equal(next.copy,2);assert.equal(next.percent,0);assert.equal(next.verified,false);assert.equal(next.phase,null);
 const dry=progressFromLog(job('Album: Test - 4 tracks\nDry run passed: 4 tracks, 12 minutes. No disc written.',{running:false,exit:0}));
 assert.equal(dry.prepPercent,100);assert.equal(dry.percent,0);assert.equal(dry.dryRun,true);
});

test('drive cache flushing is finalizing rather than fake progress',()=>{
 const s=progressFromLog(job('PTG_DISC_START 1 1\nPTG_PHASE write\nWrote 99 of 100 MB\nFlushing cache...'));
 assert.equal(s.percent,99);assert.equal(s.finalizing,true);assert.equal(s.verified,false);
 const complete=progressFromLog(job('PTG_DISC_START 1 1\nPTG_PHASE write\nWrote 99 of 100 MB\nFlushing cache...\nWriting finished successfully.'),s);
 assert.equal(complete.percent,100);assert.equal(complete.finalizing,true);assert.equal(complete.verified,false);
 const sim=progressFromLog(job('PTG_DISC_START 1 1\nPTG_PHASE simulate\nFlushing cache...\nWriting finished successfully.'));
 assert.equal(sim.finalizing,false);assert.equal(sim.percent,0);
});
