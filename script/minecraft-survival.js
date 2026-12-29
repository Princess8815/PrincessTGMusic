import {auth, usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {validPrice} from "./starlight-model.mjs";
import {minecraft, byName, coins, matching, stale, el} from "./minecraft-store.js";

const $ = id => document.getElementById("mc-" + id);
const shop = $("shop"), player = $("player"), receipt = $("receipt");
const labels = {java: "Java", bedrock: "Bedrock"};
const storageKey = user => "minecraft-store:pending:" + user.uid;
let user, epoch = 0, busy = false, ready = false, pending = null;
let listings = [], links = [], limit = 24;

function products() {
  const matches = matching(listings, $("query").value);
  $("products").replaceChildren();
  $("filter").hidden = !listings.length;
  $("more").hidden = matches.length <= limit;
  if (listings.length) $("shop-status").textContent = matches.length
    ? matches.length.toLocaleString() + (matches.length === 1 ? " item" : " items")
    : "No items found. Try another name or item ID.";
  for (const item of matches.slice(0, limit)) {
    const card = document.createElement("article"), cost = el("p", coins(item.price));
    card.className = "sl-card";
    cost.className = "sl-cost";
    const buy = el("button", "Buy one");
    buy.type = "button";
    buy.setAttribute("aria-label", "Buy one " + item.name + " for " + cost.textContent);
    buy.onclick = () => purchase(item);
    card.append(el("h3", item.name), el("small", item.key));
    if (item.warning) card.append(el("p", item.warning));
    card.append(cost, buy);
    $("products").append(card);
  }
  controls();
}

function controls() {
  $("refresh").disabled = busy;
  $("retry").hidden = !pending;
  $("retry").disabled = busy;
  player.disabled = busy || !!pending;
  for (const button of $("products").querySelectorAll("button")) {
    button.disabled = busy || !!pending || !player.value;
  }
}

async function catalog(current) {
  $("shop-status").textContent = "Loading items…";
  try {
    const data = await minecraft("catalog");
    if (epoch !== current) return;
    listings = data.listings.filter(item => item.active === true && validPrice(item.price)).sort(byName);
    $("shop-status").textContent = stale(data.syncedAt)
      ? "Waiting for the Survival server to refresh its catalog." : "No Survival items are listed yet.";
  } catch {
    if (epoch === current) $("shop-status").textContent = "Minecraft store unavailable. Try refreshing in a moment.";
  }
  if (epoch === current) products();
}

async function account(current) {
  $("login").hidden = !!user;
  if (!user) {
    $("account").textContent = "Sign in to buy Survival items.";
    return;
  }
  if (!user.emailVerified) {
    $("account").textContent = "Verify your email before buying.";
    return;
  }
  try {
    pending = JSON.parse(localStorage.getItem(storageKey(user)));
  } catch {
    $("account").textContent = "Allow browser storage to safely track purchases.";
    return;
  }
  if (pending) receipt.textContent = "Purchase unconfirmed. Retry to check the original order for " + pending.name + ".";
  $("account").textContent = "Checking linked players…";
  try {
    const data = await minecraft("status", user);
    if (current !== epoch) return;
    links = data.links.filter(link => labels[link.edition] && data.available[link.edition]);
    for (const link of links) player.add(new Option(link.name + " · " + labels[link.edition], link.edition));
    $("player-field").hidden = !links.length;
    $("account").textContent = links.length ? "" : "Link a supported Minecraft account to buy items.";
    $("link").textContent = links.length ? "Manage linked accounts" : "Link Minecraft account";
    $("link").hidden = false;
  } catch (error) {
    if (current === epoch) $("account").textContent = error.message || "Could not check your linked player. Try refreshing.";
  }
}

function refresh() {
  epoch++;
  busy = ready = false;
  links = listings = [];
  pending = null;
  player.replaceChildren();
  $("player-field").hidden = $("link").hidden = $("login").hidden = true;
  $("account").textContent = receipt.textContent = $("query").value = "";
  limit = 24;
  products();
  if (shop.hidden || user === undefined) return;
  ready = true;
  if (usingLocalFirebaseEmulators) {
    $("shop-status").textContent = "Select Live Firebase in Settings to use the Minecraft store.";
    return;
  }
  const current = epoch;
  busy = true;
  controls();
  Promise.all([catalog(current), account(current)]).finally(() => {
    if (current === epoch) {
      busy = false;
      controls();
    }
  });
}

async function purchase(item) {
  if (busy || !user?.emailVerified || auth.currentUser?.uid !== user.uid || usingLocalFirebaseEmulators) return;
  const current = epoch, owner = user, storage = storageKey(owner);
  let order = pending;
  if (!order) {
    const link = links.find(row => row.edition === player.value);
    if (!link || !item) return;
    order = {
      name: item.name, playerName: link.name, warning: item.warning,
      request: {
        key: item.key, expectedPrice: item.price, requestId: crypto.randomUUID(),
        edition: link.edition, minecraftId: link.minecraftId
      }
    };
  }
  const request = order.request;
  const question = (pending ? "Retry the original purchase of " : "Buy one ") + order.name + " (" + request.key +
    ") for " + coins(request.expectedPrice) + "?\nDeliver to " + order.playerName + " (" + labels[request.edition] + ").";
  if (!confirm(question + (order.warning ? "\n" + order.warning : "") + "\n\nUse /claim in Survival to collect your item.")) return;

  // Store the complete, immutable request BEFORE sending it. A lost response or
  // reload must never create a second charge or swap the original recipient.
  try {
    const existing = JSON.parse(localStorage.getItem(storage));
    if (existing?.request.requestId !== pending?.request.requestId) {
      refresh();
      return;
    }
    localStorage.setItem(storage, JSON.stringify(order));
  } catch {
    receipt.textContent = "Purchase not sent. Allow browser storage to safely track your order.";
    return;
  }
  busy = true;
  pending = order;
  controls();
  receipt.textContent = "Checking purchase…";
  receipt.scrollIntoView({block: "nearest"});
  try {
    const result = await minecraft("buy", owner, request);
    if (current !== epoch) return;
    if (result.key !== request.key || !result.name) throw Error("Missing receipt.");
    pending = null;
    receipt.textContent = (result.alreadyPurchased ? "Purchase already recorded. No new charge. " : "Purchased " + result.name + ". ") +
      "Use /claim in Survival as " + order.playerName + " to collect unclaimed items.";
  } catch (error) {
    if (current !== epoch) return;
    if ([400, 403, 404, 409].includes(error.status)) {
      pending = null;
      receipt.textContent = error.message;
    } else {
      receipt.textContent = "Purchase unconfirmed. Retry this order to check it without paying twice.";
    }
  } finally {
    if (current === epoch) {
      if (!pending) {
        try {
          if (JSON.parse(localStorage.getItem(storage))?.request.requestId === request.requestId) localStorage.removeItem(storage);
        } catch {
          pending = order;
          receipt.textContent += " Could not clear this browser’s saved order.";
        }
      }
      busy = false;
      controls();
    }
  }
}

function navigate() {
  const show = location.hash === "#minecraft-survival";
  shop.hidden = !show;
  document.getElementById("sl-collectibles").hidden = show;
  for (const link of $("aisles").querySelectorAll("a")) {
    if ((link.hash === "#minecraft-survival") === show) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (show && !ready) refresh();
}
$("aisles").hidden = false;
$("login").onclick = () => document.getElementById("auth-open")?.click();
$("query").oninput = () => { limit = 24; products(); };
$("more").onclick = () => { limit += 24; products(); };
$("retry").onclick = () => purchase();
$("refresh").onclick = refresh;
window.addEventListener("hashchange", navigate);
window.addEventListener("princesstg:email-verified", () => {
  user = auth.currentUser;
  if (!busy) refresh();
});
onAuthStateChanged(auth, value => { user = value; refresh(); });
navigate();
