import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { RADIO_DJ } from '../rpg/script/radio-dj.js';

const { tracks } = JSON.parse(readFileSync(new URL('../rpg/json/radio-lineup.json', import.meta.url), 'utf8'));

test('all songs with recorded intros have a timed, vendored radio clip', () => {
  const announced=tracks.filter(track=>track.djIntro!==false);
  assert.deepEqual(Object.keys(RADIO_DJ), announced.map(track => track.path));
  const seen = new Set();
  for (const track of announced) {
    const intro = RADIO_DJ[track.path];
    assert.equal(intro.announcement, true, track.path);
    assert.equal(intro.title, 'Up next: ' + track.title);
    assert.ok(intro.durationSeconds >= 0.75 && intro.durationSeconds <= 10, track.path);
    assert.match(intro.path, /^\/rpg\/assets\/radio\/dj\/[a-f0-9]{16}\.mp3$/);
    assert.equal(seen.has(intro.path), false);
    seen.add(intro.path);
    assert.ok(statSync(new URL('..' + intro.path, import.meta.url)).size > 1000, intro.path);
  }
});
