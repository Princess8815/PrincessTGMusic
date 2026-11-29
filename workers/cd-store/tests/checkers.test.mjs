import test from "node:test";
import assert from "node:assert/strict";
import { initialCheckers, initialRatings, recordRated, moves, play, botMove } from "../../../script/checkers-core.mjs";

test("initial board has twelve pieces per side and seven legal moves", () => {
  const game = initialCheckers();
  assert.equal(game.board.filter(p => p === "b").length, 12);
  assert.equal(game.board.filter(p => p === "r").length, 12);
  assert.equal(moves(game).length, 7);
});
test("mandatory capture and consecutive jump", () => {
  const game = initialCheckers();
  game.board.fill(null);
  game.board[42] = "b";
  game.board[46] = "b";
  game.board[33] = "r";
  game.board[17] = "r";
  assert.deepEqual(moves(game), [{ from: 42, to: 24, captured: 33 }]);
  const next = play(game, { from: 42, to: 24 });
  assert.equal(next.forced, 24);
  assert.equal(next.turn, "b");
  const end = play(next, { from: 24, to: 10 });
  assert.equal(end.winner, "b");
});
test("crowning ends a capture turn", () => {
  const game = initialCheckers();
  game.board.fill(null);
  game.board[17] = "b";
  game.board[10] = "r";
  game.board[12] = "r";
  const next = play(game, { from: 17, to: 3 });
  assert.equal(next.board[3], "B");
  assert.equal(next.turn, "r");
  assert.equal(next.forced, null);
});
test("ratings track draws independently", () => {
  const ratings = initialRatings();
  const next = recordRated(ratings, 5, .5);
  assert.equal(next.draws, 1);
  assert.equal(ratings.draws, 0);
  assert.ok(next.pvb > ratings.pvb);
});
test("all bot levels return a legal move", () => {
  const game = initialCheckers();
  for (let level = 1; level <= 10; level++) {
    assert.ok(moves(game).some(m => JSON.stringify(m) === JSON.stringify(botMove(game, level, () => .5))));
  }
});
