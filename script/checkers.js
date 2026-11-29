import { auth, usingLocalFirebaseEmulators } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { initialCheckers, initialRatings, moves, play, botMove, owner, BOT_ELO } from "./checkers-core.mjs";

const $ = id => document.getElementById("ck-" + id);
const endpoint = "https://princesstg-cd-store-live.transgirl1991.workers.dev/games/checkers";
let game = initialCheckers(), ratings = initialRatings(), remote = null;
let mode = "pvp", side = "b", level = 1, blackLevel = 1;
let selected = null, started = false, busy = false, paused = false, timer = null, epoch = 0;
let pieceStyle = "axolotl";
let flipped = false;
const bottomIsRed = () => (side === "r" && mode !== "pvp" && mode !== "bvb") !== flipped;
$("flip").onclick = () => {
  flipped = !flipped;
  render();
};
try {
  if (localStorage.getItem("ptg-checkers-piece-style") === "classic") pieceStyle = "classic";
} catch {
  // Storage is optional; the toggle still works in this session.
}

const name = s => pieceStyle === "axolotl" ? (s === "b" ? "Blue" : "Pink") : (s === "b" ? "Black" : "Red");

function updatePieceLabels() {
  const toggle = $("piece-style");
  toggle.setAttribute("aria-pressed", String(pieceStyle === "axolotl"));
  toggle.textContent = pieceStyle === "axolotl" ? "Use regular pieces" : "Use axolotl pieces";
  $("side").options[0].textContent = name("b");
  $("side").options[1].textContent = name("r");
  $("first-bot-label").textContent = name("b") + " bot difficulty";
  $("first-side").textContent = name("b");
}

$("piece-style").onclick = () => {
  pieceStyle = pieceStyle === "axolotl" ? "classic" : "axolotl";
  try { localStorage.setItem("ptg-checkers-piece-style", pieceStyle); } catch {}
  render();
};
$("close-settings").onclick = () => {
  $("board-settings").open = false;
  $("board-settings").querySelector("summary").focus();
};
$("board-settings").addEventListener("keydown", event => {
  if (event.key === "Escape" && $("board-settings").open) {
    $("board-settings").open = false;
    $("board-settings").querySelector("summary").focus();
  }
});
$("reset-colors").onclick = () => {
  for (const id of ["light", "dark"]) {
    $(id).value = $(id).defaultValue;
    $(id).dispatchEvent(new Event("input"));
  }
};
const message = text => { $("message").textContent = text; };
for (const id of ["level", "black-level"]) {
  BOT_ELO.forEach((elo, i) => $(""+id).add(new Option("Level " + (i + 1) + " · " + elo + " starting Elo", i + 1)));
}
function humanTurn() {
  return started && !game.winner && !busy && (mode === "pvp" || mode !== "bvb" && game.turn === side);
}
function render() {
  updatePieceLabels();
  $("flip").setAttribute("aria-pressed", String(flipped));
  $("flip").title = name(bottomIsRed() ? "r" : "b") + " is at the bottom";
  const board = $("board");
  const legal = moves(game);
  board.replaceChildren();
  for (let j = 0; j < 64; j++) {
    const i = bottomIsRed() ? 63 - j : j;
    const piece = game.board[i], button = document.createElement("button");
    const target = legal.find(m => m.from === selected && m.to === i);
    button.type = "button";
    button.className = "ch-square" + (((i >> 3) + i % 8) % 2 ? " dark" : "") +
      (i === selected ? " selected" : "") + (target ? " target" : "");
    button.setAttribute("aria-label", String.fromCharCode(97 + i % 8) + (8 - (i >> 3)) +
      (piece ? " " + name(owner(piece)) + (piece === piece.toUpperCase() ? " king" : " checker") : " empty"));
    button.disabled = !humanTurn();
    if (piece) {
      const token = document.createElement("span");
      token.className = "ck-piece " + (owner(piece) === "b" ? "ck-black" : "ck-red");
      const king = piece === piece.toUpperCase();
      if (pieceStyle === "axolotl") {
        token.classList.add("ck-axolotl");
        const img = document.createElement("img");
        img.src = "../images/games/checkers-" + (owner(piece) === "b" ? "blue" : "pink") + ".svg";
        img.alt = "";
        img.draggable = false;
        token.append(img);
        if (king) {
          const crown = document.createElement("span");
          crown.className = "ck-crown";
          crown.textContent = "♛";
          token.append(crown);
        }
      } else {
        token.textContent = king ? "♛" : "";
      }
      button.append(token);
    }
    button.onclick = () => select(i);
    board.append(button);
  }
  $("turn").textContent = !started ? "Start a match" : game.winner ?
    game.winner === "draw" ? "Draw" : name(game.winner) + " wins!" :
    name(game.turn) + " to move" + (game.forced !== null ? " · Continue jumping" : legal.some(m => m.captured !== null) ? " · Capture required" : "");
  $("ratings").textContent = auth.currentUser && remote ?
    "PvB Elo: " + ratings.pvb + " · Wins: " + ratings.wins + " · Losses: " + ratings.losses + " · Draws: " + ratings.draws :
    "Sign in with a verified account for saved ratings.";
  $("bots").replaceChildren(...ratings.bots.map((elo, i) => {
    const span = document.createElement("span");
    span.textContent = "Bot " + (i + 1) + ": " + elo;
    return span;
  }));
  $("coins").textContent = mode === "rated" ? "Pending base capture coins: " + (remote?.pendingCoins || 0) : "Practice: no coin rewards.";
  $("start").disabled = busy;
  $("resume").disabled = busy || !remote?.game;
  $("resign").disabled = busy || mode !== "rated" || !started || !!game.winner;
  $("pause").hidden = mode !== "bvb";
  $("pause").textContent = paused ? "Resume bots" : "Pause bots";
}
async function api(body) {
  const user = auth.currentUser;
  if (!user?.emailVerified || usingLocalFirebaseEmulators) throw Error("Rated play requires verified Live Firebase. Practice works locally.");
  const idToken = await user.getIdToken();
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, ...body }) });
  const data = await response.json();
  if (response.status === 404) throw Error("Rated Checkers is not deployed on the Worker yet. Local practice is available.");
  if (!response.ok) throw Error(data.error || "Checkers service unavailable.");
  if (auth.currentUser?.uid !== user.uid) throw Error("Account changed.");
  return data;
}
function accept(data) {
  remote = data;
  ratings = data.ratings;
  if (!data.game) return;
  mode = "rated"; started = true; game = data.game; side = data.side; level = data.level;
  selected = game.forced;
  $("mode").value = "rated"; $("level").value = level; $("side").value = side;
  if (data.coinAward) message("+" + data.coinAward + " Star Coins credited.");
}
async function send(action, extra = {}) {
  if (busy) return;
  const currentEpoch = epoch;
  busy = true;
  clearTimeout(timer);
  render();
  try {
    if (!remote) remote = await api({ action: "state" });
    const data = await api({ action, ...extra, revision: remote.revision, requestId: crypto.randomUUID() });
    if (currentEpoch === epoch) accept(data);
  } catch (error) {
    if (currentEpoch === epoch) message(error.message + " Resume to refresh the match.");
  } finally {
    if (currentEpoch === epoch) { busy = false; render(); }
  }
}
function queueBot() {
  clearTimeout(timer);
  if (!started || game.winner || paused || mode === "rated" || mode === "pvp" || humanTurn()) return;
  timer = setTimeout(() => {
    const move = botMove(game, game.turn === "b" && mode === "bvb" ? blackLevel : level);
    if (move) { game = play(game, move); selected = game.forced; render(); queueBot(); }
  }, Number($("speed").value));
}
function select(i) {
  if (!humanTurn()) return;
  const legal = moves(game);
  const move = legal.find(m => m.from === selected && m.to === i);
  if (move) {
    if (mode === "rated") { void send("move", { move }); return; }
    game = play(game, move); selected = game.forced; render(); queueBot();
  } else if (legal.some(m => m.from === i)) { selected = i; render(); }
}
$("start").onclick = () => {
  if (busy) return;
  clearTimeout(timer); message("");
  const choice = $("mode").value;
  const chosenLevel = Number($("level").value), chosenSide = $("side").value;
  if (choice === "rated") { void send("start", { level: chosenLevel, side: chosenSide }); return; }
  mode = choice; level = chosenLevel; blackLevel = Number($("black-level").value);
  side = chosenSide === "random" ? Math.random() < .5 ? "b" : "r" : chosenSide;
  game = initialCheckers(); selected = null; paused = false; started = true; render(); queueBot();
};
$("resume").onclick = async () => {
  if (busy) return;
  const currentEpoch = epoch;
  busy = true; clearTimeout(timer); render();
  try { const data = await api({ action: "state" }); if (currentEpoch === epoch) accept(data); }
  catch (error) { if (currentEpoch === epoch) message(error.message); }
  finally { if (currentEpoch === epoch) { busy = false; render(); } }
};
$("resign").onclick = () => { if (confirm("Resign and record a rated loss?")) void send("resign"); };
$("pause").onclick = () => { paused = !paused; render(); queueBot(); };
for (const id of ["light", "dark"]) $(""+id).oninput = () => $("board").style.setProperty("--ch-" + id, $(""+id).value);
onAuthStateChanged(auth, async user => {
  const currentEpoch = ++epoch;
  remote = null; ratings = initialRatings(); busy = false;
  if (mode === "rated") { game = initialCheckers(); started = false; mode = "pvp"; }
  render();
  $("service-status").textContent = "";
  if (!user?.emailVerified || usingLocalFirebaseEmulators) return;
  try {
    const data = await api({ action: "state" });
    if (currentEpoch === epoch && !busy && !remote) { remote = data; ratings = data.ratings; render(); }
  } catch (error) { if (currentEpoch === epoch) $("service-status").textContent = error.message; }
});
render();
