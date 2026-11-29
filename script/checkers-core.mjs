import { BOT_ELO, eloUpdate } from "./chess-core.mjs";

export { BOT_ELO };
export const other = side => side === "b" ? "r" : "b";
export const owner = piece => piece?.toLowerCase() || null;
export const validLevel = level => Number.isInteger(level) && level >= 1 && level <= 10;
export const initialRatings = () => ({ pvb: 1000, bots: [...BOT_ELO], wins: 0, losses: 0, draws: 0 });
export function recordRated(ratings, level, score) {
  const next = { ...ratings, bots: [...ratings.bots] };
  const result = eloUpdate(next.pvb, next.bots[level - 1], score);
  next.pvb = result.a;
  next.bots[level - 1] = result.b;
  next[score === 1 ? "wins" : score === 0 ? "losses" : "draws"]++;
  return next;
}

export function initialCheckers() {
  const board = Array.from({ length: 64 }, (_, i) => {
    const row = i >> 3, col = i % 8;
    return (row + col) % 2 ? row < 3 ? "r" : row > 4 ? "b" : null : null;
  });
  return { board, turn: "b", forced: null, winner: null, quiet: 0, positions: {} };
}

function pieceMoves(board, from, capture) {
  const piece = board[from];
  if (!piece) return [];
  const directions = piece === piece.toUpperCase() ? [-1, 1] : piece === "b" ? [-1] : [1];
  const result = [];
  for (const dr of directions) {
    for (const dc of [-1, 1]) {
      const row = (from >> 3) + dr, col = from % 8 + dc;
      if (row < 0 || row > 7 || col < 0 || col > 7) continue;
      const mid = row * 8 + col;
      if (!capture && !board[mid]) result.push({ from, to: mid, captured: null });
      if (!capture || !board[mid] || owner(board[mid]) === owner(piece)) continue;
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8 && !board[r * 8 + c]) {
        result.push({ from, to: r * 8 + c, captured: mid });
      }
    }
  }
  return result;
}

export function moves(game) {
  if (game.winner) return [];
  const pieces = game.board.flatMap((p, i) => owner(p) === game.turn &&
    (game.forced === null || game.forced === i) ? [i] : []);
  const captures = pieces.flatMap(i => pieceMoves(game.board, i, true));
  return captures.length || game.forced !== null ? captures : pieces.flatMap(i => pieceMoves(game.board, i, false));
}

export function play(game, input) {
  const move = moves(game).find(m => m.from === input?.from && m.to === input?.to);
  if (!move) throw Error("Illegal checkers move.");
  const board = [...game.board], piece = board[move.from];
  board[move.from] = null;
  if (move.captured !== null) board[move.captured] = null;
  const crowned = piece === "b" && move.to < 8 || piece === "r" && move.to >= 56;
  board[move.to] = crowned ? piece.toUpperCase() : piece;
  const next = { ...game, board, last: move, forced: null, winner: null };
  if (move.captured !== null && !crowned && pieceMoves(board, move.to, true).length) {
    next.forced = move.to;
    next.quiet = 0;
    return next;
  }
  next.turn = other(game.turn);
  next.quiet = move.captured !== null || crowned || piece === piece.toLowerCase() ? 0 : game.quiet + 1;
  if (!moves(next).length) {
    next.winner = game.turn;
    return next;
  }
  const key = board.map(p => p || ".").join("") + next.turn;
  next.positions = { ...game.positions, [key]: (game.positions[key] || 0) + 1 };
  if (next.quiet >= 80 || next.positions[key] >= 3) next.winner = "draw";
  return next;
}

function evaluate(game, side) {
  if (game.winner) return game.winner === "draw" ? 0 : game.winner === side ? 10000 : -10000;
  return game.board.reduce((score, piece, i) => {
    if (!piece) return score;
    const king = piece === piece.toUpperCase();
    const progress = owner(piece) === "b" ? 7 - (i >> 3) : i >> 3;
    const value = king ? 180 : 100 + progress * 4;
    return score + (owner(piece) === side ? value : -value);
  }, 0);
}

export function botMove(game, level, random = Math.random) {
  if (!validLevel(level)) throw Error("Invalid bot level.");
  const options = moves(game);
  if (!options.length) return null;
  if (level === 1) return options[Math.floor(random() * options.length)];
  const depth = 1 + Math.floor((level - 2) / 2);
  let budget = 10000;
  function search(state, remaining, alpha, beta) {
    if (state.winner || remaining <= 0 || --budget <= 0) return evaluate(state, game.turn);
    const maximize = state.turn === game.turn;
    let best = maximize ? -Infinity : Infinity;
    for (const move of moves(state)) {
      const next = play(state, move);
      const score = search(next, remaining - (next.turn !== state.turn ? 1 : 0), alpha, beta);
      best = maximize ? Math.max(best, score) : Math.min(best, score);
      if (maximize) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = -Infinity, choice = options[0];
  for (const move of options) {
    const score = search(play(game, move), depth - 1, -Infinity, Infinity) + random() * (11 - level) * 3;
    if (score > best) { best = score; choice = move; }
  }
  return choice;
}
