import { initialCheckers, initialRatings, recordRated, validLevel, play, botMove } from "../../script/checkers-core.mjs";
import { gameCoinAward } from "./game-coin-rewards.mjs";
import { chessDifficultyCoins } from "../../script/chess-core.mjs";

const fail = (message, status = 400) => { throw Object.assign(Error(message), { status }); };
const str = stringValue => ({ stringValue });
const pre = doc => doc ? { updateTime: doc.updateTime } : { exists: false };

export async function checkersWithStorage({ read, commit, root, uid, input, preview = false, clock = Date.now }) {
  const user = "users/" + uid, path = user + "/privateGames/checkers";
  if (!["state", "start", "move", "resign"].includes(input?.action)) fail("Unknown checkers action.");
  for (let attempt = 0; attempt < 4; attempt++) {
    const [account, old] = await Promise.all([read(user), read(path)]);
    if (!account?.updateTime || (account.fields?.status?.stringValue || "active") !== "active" ||
        account.fields?.role?.stringValue === "banned") fail("Active verified account required.", 403);
    const state = old ? JSON.parse(old.fields.payload.stringValue) :
      { revision: 0, ratings: initialRatings(), game: null, pendingCoins: 0 };
    if (input.action === "state") return { ...state, coinAward: 0 };
    if (typeof input.requestId !== "string" || !/^[a-z0-9-]{1,64}$/.test(input.requestId) ||
        !Number.isSafeInteger(input.revision)) fail("Refresh checkers first.");
    if (state.lastRequest === input.requestId) return state;
    if (state.revision !== input.revision) fail("Match changed in another tab. Resume it.", 409);
    state.coinAward = 0;
    let baseCoins = 0;
    function botTurn() {
      while (!state.game.winner && state.game.turn !== state.side) {
        state.game = play(state.game, botMove(state.game, state.level));
      }
    }
    if (input.action === "start") {
      if (state.game && !state.game.winner) fail("Finish or resign the active rated match.", 409);
      if (!validLevel(input.level) || !["b", "r", "random"].includes(input.side)) fail("Invalid match settings.");
      state.level = input.level;
      state.side = input.side === "random" ? (Math.random() < .5 ? "b" : "r") : input.side;
      state.game = initialCheckers();
      state.pendingCoins = 0;
      botTurn();
    } else {
      if (!state.game || state.game.winner || state.game.turn !== state.side) fail("No active player turn.");
      if (input.action === "resign") {
        state.game = { ...state.game, winner: state.side === "b" ? "r" : "b" };
        state.pendingCoins = 0;
      } else {
        state.game = play(state.game, input.move);
        if (state.game.last.captured !== null) state.pendingCoins += 2;
        botTurn();
      }
      if (state.game.winner) {
        const score = state.game.winner === "draw" ? .5 : Number(state.game.winner === state.side);
        state.ratings = recordRated(state.ratings, state.level, score);
        baseCoins = state.pendingCoins + (score === 1 ? 20 : 0);
        state.pendingCoins = 0;
      }
    }
    const checks = [];
    if (baseCoins) {
      const award = await gameCoinAward({ read, root, uid, account,
        coins: chessDifficultyCoins(baseCoins, state.level), preview, clock });
      state.coinAward = award.coins;
      checks.push(...award.checks);
    }
    state.revision++;
    state.lastRequest = input.requestId;
    const writes = [
      { verify: root + "/" + user, currentDocument: pre(account) },
      { update: { name: root + "/" + path, fields: { payload: str(JSON.stringify(state)) } },
        currentDocument: pre(old) },
      ...checks
    ];
    if (state.coinAward) writes.push({
      update: { name: root + "/" + user + "/wallets/starCoins", fields: { currency: str("starCoins") } },
      updateMask: { fieldPaths: ["currency"] },
      updateTransforms: [{ fieldPath: "balance", increment: { integerValue: String(state.coinAward) } }]
    });
    if (await commit(writes)) return state;
  }
  fail("Checkers save changed. Retry or resume.", 409);
}
