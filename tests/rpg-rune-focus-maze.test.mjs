import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRuneBoard, traceRuneBall } from '../rpg/script/rune-focus-maze.js';

test('the four focus balls start on different sides and take increasingly long routes', () => {
  const lengths = [];
  const sides = [];
  for (let i = 0; i < 4; i++) {
    const board = makeRuneBoard(i);
    sides.push(board.side);
    assert.equal(traceRuneBall(board), null);
    const solved = { ...board, pieces: board.solution };
    const path = traceRuneBall(solved);
    assert.equal(path[0], board.start);
    assert.equal(path.at(-1), board.center);
    assert.equal(new Set(path).size, path.length);
    lengths.push(path.length);
    for (const id of path.slice(0, -1)) {
      const pieces = solved.pieces.slice();
      const m = pieces[id];
      pieces[id] = ((m << 1) & 15) | (m >> 3);
      assert.equal(traceRuneBall({ ...board, pieces }), null);
    }
    board.pieces[board.start] = 0;
    assert.notEqual(makeRuneBoard(i).pieces[board.start], 0, 'reset restores independent board state');
  }
  assert.deepEqual(sides, ['N', 'E', 'S', 'W']);
  assert.deepEqual(lengths, [5, 8, 10, 14]);
});
