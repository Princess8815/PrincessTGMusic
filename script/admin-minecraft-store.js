import {auth} from "./firebase.js";
import {watchStaffRole} from "./staff-auth.js";
import {validPrice} from "./starlight-model.mjs";
import {minecraft, byName, coins, matching, stale, el} from "./minecraft-store.js";

const $ = id => document.getElementById("mc-" + id);
const panel = document.getElementById("admin-panel-minecraft");
const store = document.getElementById("admin-main-panel-store");
const search = $("search"), select = $("item"), price = $("price"), active = $("active");
let staff = false, busy = false, loaded = false, epoch = 0, items = [], saved = new Map();

function updateButton() {
  const existing = saved.get(select.value);
  $("save").disabled = !select.value || !validPrice(price.valueAsNumber);
  $("save").textContent = !select.value ? "Save listing" : active.checked
    ? (existing?.active ? "Update listing" : "Publish listing")
    : (existing?.active ? "Hide listing" : "Save hidden listing");
}

function loadSelection() {
  const existing = saved.get(select.value);
  const warning = items.find(item => item.key === select.value)?.warning;
  $("warning").hidden = !warning;
  $("warning").textContent = warning ? "Server restriction · " + warning + ". Check this item before publishing." : "";
  price.value = existing?.price ?? "";
  active.checked = existing?.active === true;
  price.disabled = active.disabled = !select.value;
  updateButton();
}

function filterItems(key = "") {
  const rows = matching(items, search.value);
  const options = rows.map(item => new Option((item.warning ? "[Restricted] " : "") + item.name + " · " + item.key, item.key));
  select.replaceChildren(new Option(rows.length ? "Choose an item" : "No matches", ""), ...options);
  select.disabled = !rows.length;
  select.value = key || (rows.length === 1 ? rows[0].key : "");
  $("match").textContent = rows.length.toLocaleString() + " of " + items.length.toLocaleString() + " server items";
  loadSelection();
}

function renderCatalog({items: catalog, listings, syncedAt}, key) {
  items = catalog.sort(byName);
  saved = new Map(listings.sort(byName).map(item => [item.key, item]));
  $("sync").textContent = !syncedAt ? "Waiting for the Survival server to send its catalog."
    : "Last sync " + new Date(syncedAt).toLocaleString() +
      (stale(syncedAt) ? " · Sales paused until the server syncs again." : "");
  $("editor").hidden = !items.length;
  filterItems(key);
  $("saved").hidden = !saved.size;
  $("listings").replaceChildren();
  const available = new Set(items.map(item => item.key));
  for (const item of saved.values()) {
    const line = document.createElement("div"), description = el("strong", item.name);
    line.className = "mc-listing";
    description.append(el("small", item.key));
    const edit = el("button", "Edit");
    edit.type = "button";
    edit.className = "secondary";
    edit.setAttribute("aria-label", "Edit " + item.name);
    edit.disabled = !available.has(item.key);
    edit.onclick = () => {
      if (busy) return;
      search.value = "";
      filterItems(item.key);
      price.focus();
      price.select();
    };
    const visibility = edit.disabled ? "Unavailable" : item.active ? "Listed" : "Hidden";
    line.append(description, el("span", coins(item.price)), el("span", visibility), edit);
    $("listings").append(line);
  }
}

async function request(change) {
  if (!staff || busy || !auth.currentUser) return;
  const current = epoch, user = auth.currentUser;
  busy = true;
  $("fields").disabled = $("reload").disabled = true;
  $("admin-status").textContent = change ? "Saving listing…" : "Loading server items…";
  try {
    const data = await minecraft(change ? "save" : "admin", user, change);
    if (current !== epoch || auth.currentUser?.uid !== user.uid) return;
    loaded = true;
    if (!change) search.value = "";
    renderCatalog(data, change?.key);
    $("admin-status").textContent = change
      ? saved.get(change.key).name + (change.active ? " listed for " + coins(change.price) + "." : " saved and hidden.")
      : "";
  } catch (error) {
    if (current === epoch) $("admin-status").textContent = error.message || "Store unavailable. Try refreshing the catalog.";
  } finally {
    if (current === epoch) busy = $("fields").disabled = $("reload").disabled = false;
  }
}

search.oninput = () => filterItems();
select.onchange = loadSelection;
price.oninput = active.onchange = updateButton;
$("reload").onclick = () => request();
$("editor").onsubmit = event => {
  event.preventDefault();
  if (!select.value || !validPrice(price.valueAsNumber)) return;
  const item = items.find(row => row.key === select.value);
  if (active.checked && item?.warning &&
      !confirm(item.warning + "\n\nPublish " + item.name + " (" + item.key + ") for " + coins(price.valueAsNumber) + "?")) return;
  void request({key: select.value, price: price.valueAsNumber, active: active.checked});
};

function maybeLoad() {
  if (!loaded && !panel.hidden && !store.hidden) void request();
}
const observer = new MutationObserver(maybeLoad);
for (const node of [store, panel]) observer.observe(node, {attributes: true, attributeFilter: ["hidden"]});
watchStaffRole(value => {
  if (staff && value === true) return;
  epoch++;
  staff = value === true;
  busy = loaded = false;
  items = [];
  saved.clear();
  select.replaceChildren();
  $("editor").reset();
  $("listings").replaceChildren();
  $("sync").textContent = "";
  $("editor").hidden = $("saved").hidden = true;
  $("reload").disabled = !staff;
  $("admin-status").textContent = staff ? "" : value === null ? "Checking staff access…" : "Staff access required.";
  maybeLoad();
});
