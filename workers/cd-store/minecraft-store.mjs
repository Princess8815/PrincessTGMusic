import { minecraftLinkAvailability, requireMinecraftServer, verifySiteAccount } from "./minecraft-links.mjs";
import { starCoinBalance } from "./minecraft-sidebar.mjs";
import { eligibleStaffAccount, accessToken } from "./rewards.js";
import { validPrice } from "../../script/starlight-model.mjs";

const CATALOG = "minecraftSurvival/catalog";
const LISTINGS = "minecraftSurvival/listings";
const DAY = 86400000;
const fail = (message, status = 400) => { throw Object.assign(Error(message), {status}); };
const uuid = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
const validKey = key => typeof key === "string" && key.length <= 180 && key !== "minecraft:air" &&
  /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(key);
const text = (value, max) => typeof value === "string" && value.length <= max && !/[\p{C}]/u.test(value);
const only = (obj, keys) => {
  if (!obj || typeof obj !== "object" || Array.isArray(obj) || Object.keys(obj).some(k => !keys.includes(k)))
    fail("Unexpected store request.");
};
const encode = data => Object.fromEntries(Object.entries(data).map(([key,value]) =>
  [key, typeof value === "string" ? {stringValue:value} : {integerValue:String(value)}]));
const readJson = doc => doc ? JSON.parse(doc.fields.rows.stringValue) : [];
const condition = doc => doc ? {updateTime:doc.updateTime} : {exists:false};
const verify = (doc) => ({verify:doc.name, currentDocument:condition(doc)});
const write = (name, data, previous) => ({update:{name, fields:encode(data)}, currentDocument:condition(previous)});
const userPath = uid => "users/" + uid;
const receiptPath = (uid, requestId) => userPath(uid) + "/survivalPurchases/" + requestId;
const queuePath = (uid, edition, id) => userPath(uid) + "/survivalPlayers/" + edition + "_" + id + "/pending";

function checkIdentity(env, {edition, minecraftId}) {
  if (!["java","bedrock"].includes(edition) || !minecraftLinkAvailability(env)[edition])
    fail("This edition is unavailable for Survival purchases.", 403);
  if (edition === "java" ? !uuid(minecraftId) : typeof minecraftId !== "string" ||
      !/^[1-9][0-9]{0,19}$/.test(minecraftId) || BigInt(minecraftId) > 18446744073709551615n)
    fail("Invalid Minecraft identity.");
}

function validateCatalog(items) {
  if (!Array.isArray(items) || !items.length || items.length > 10000) fail("Invalid item catalog.");
  const keys = new Set();
  const rows = items.map(item => {
    only(item, ["key","name","warning"]);
    const {key,name,warning=""} = item;
    if (!validKey(key) || keys.has(key) || !text(name,120) || !name.trim() || !text(warning,240))
      fail("Invalid server item.");
    keys.add(key);
    return {key, name:name.trim(), ...(warning ? {warning:warning.trim()} : {})};
  });
  return serialize(rows);
}
function serialize(rows) {
  const value = JSON.stringify(rows);
  if (new TextEncoder().encode(value).length > 900000) fail("Catalog is too large.",413);
  return value;
}

// Same Firestore database and wallet as Starlight. The client has no permission
// to update these collections. A commit includes both delivery and payment.
export function firestoreStore(project, token, base = "https://firestore.googleapis.com/v1/") {
  const root = "projects/" + project + "/databases/(default)/documents";
  const headers = {Authorization:"Bearer " + token, "Content-Type":"application/json"};
  const url = path => base + root + "/" + path.split("/").map(encodeURIComponent).join("/");
  async function get(target) {
    const response = await fetch(target, {headers, cf:{cacheTtl:0}});
    if (response.status === 404) return null;
    if (!response.ok) fail("Survival store records unavailable.",503);
    return response.json();
  }
  return {
    name: path => root + "/" + path,
    read: path => get(url(path)),
    async first(path) {
      const result = await get(url(path) + "?pageSize=1&orderBy=createdAt%20asc");
      return result?.documents?.[0] ?? null;
    },
    async commit(writes) {
      const response = await fetch(base + root + ":commit", {
        method:"POST", headers, body:JSON.stringify({writes})
      });
      if (response.ok) return true;
      const error = (await response.json().catch(() => ({}))).error?.status;
      if ([409,412].includes(response.status) || ["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(error))
        return false;
      fail("Store update could not be confirmed. Retry the same request.",503);
    }
  };
}
async function storage(env) {
  return firestoreStore(env.FIREBASE_PROJECT, await accessToken(env, env.FIREBASE_PROJECT));
}

async function snapshot(api, now) {
  const [catalog, prices] = await Promise.all([api.read(CATALOG),api.read(LISTINGS)]);
  const items = readJson(catalog), syncedAt = Number(catalog?.fields.syncedAt.integerValue || 0);
  const byKey = new Map(items.map(item => [item.key,item]));
  const rows = new Map(readJson(prices).map(row => [row.key,row]));
  const fresh = syncedAt > now - DAY;
  function view(admin) {
    const listings = [];
    for (const row of rows.values()) {
      const item = byKey.get(row.key);
      if (admin || (fresh && item && row.active)) listings.push({...row,...item});
    }
    return {syncedAt,listings,...(admin ? {items} : {})};
  }
  return {catalog,prices,rows,byKey,fresh,view};
}

export async function minecraftStore(env, input, {now=Date.now(), getUid=verifySiteAccount, storageFactory=storage}={}) {
  const available = minecraftLinkAvailability(env);
  if (!available.java && !available.bedrock) fail("Minecraft store is offline.",503);
  const action = input?.action;
  if (action === "catalog") {
    only(input,["action"]);
    return (await snapshot(await storageFactory(env),now)).view(false);
  }
  if (!["admin","save","buy"].includes(action)) fail("Unknown store action.");
  const uid = await getUid(env,input.idToken,now);
  const api = await storageFactory(env);
  if (action === "buy") return buy(env,api,uid,input,now);

  only(input, action === "save" ? ["action","idToken","key","price","active"] : ["action","idToken"]);
  const staff = await api.read(userPath(uid));
  if (!eligibleStaffAccount(staff)) fail("Administrator access required.",403);
  const state = await snapshot(api,now);
  if (action === "save") {
    const {key,price,active} = input;
    const item = state.byKey.get(key);
    if (!item || !validPrice(price) || typeof active !== "boolean") fail("Choose a server item and a whole Star Coin price.");
    state.rows.set(key,{key,name:item.name,price,active});
    const data = {rows:serialize([...state.rows.values()]), updatedBy:uid, updatedAt:now};
    if (!await api.commit([verify(staff),verify(state.catalog),write(api.name(LISTINGS),data,state.prices)]))
      fail("Store changed. Reload the catalog before saving.",409);
  }
  return state.view(true);
}

async function buy(env, api, uid, input, now) {
  only(input,["action","idToken","key","expectedPrice","edition","minecraftId","requestId"]);
  const {key,expectedPrice,edition,minecraftId,requestId} = input;
  if (!validKey(key) || !validPrice(expectedPrice) || !uuid(requestId)) fail("Invalid Survival purchase.");
  checkIdentity(env,input);
  const walletPath = userPath(uid) + "/wallets/starCoins";
  const receipt = receiptPath(uid,requestId);
  const queue = queuePath(uid,edition,minecraftId);
  for (let attempt = 0; attempt < 4; attempt++) {
    // Resolve lost responses before consulting today's listing, balance or link.
    const paid = (await api.read(receipt))?.fields;
    if (paid) {
      if (paid.key.stringValue !== key || Number(paid.price.integerValue) !== expectedPrice ||
          paid.edition.stringValue !== edition || paid.minecraftId.stringValue !== minecraftId)
        fail("This order number is already in use.",409);
      return {key,name:paid.name.stringValue,balance:Number(paid.balance.integerValue),alreadyPurchased:true};
    }
    const [state,account,wallet] = await Promise.all([
      snapshot(api,now),api.read(userPath(uid)),api.read(walletPath)
    ]);
    const item = state.byKey.get(key), listing = state.rows.get(key);
    if (!state.fresh || !item || !listing?.active) fail("Item unavailable. Refresh the store.",409);
    if (listing.price !== expectedPrice) fail("The price changed. Refresh the store.",409);
    if (!account || (account.fields.status?.stringValue || "active") !== "active" ||
        account.fields.role?.stringValue === "banned") fail("An active account is required.",403);
    const balance = starCoinBalance(wallet) - listing.price;
    if (balance < 0) fail("Not enough Star Coins.",409);

    // The browser supplies an expected recipient, never authority to choose one.
    const link = await env.ORDERS.prepare("SELECT minecraft_id FROM minecraft_links WHERE uid=? AND edition=?")
      .bind(uid,edition).first();
    if (!link || link.minecraft_id !== minecraftId) fail("Check your linked Minecraft player and refresh.",409);
    const id = crypto.randomUUID();
    const order = {id,key,name:item.name,createdAt:now,edition,minecraftId:link.minecraft_id};
    const debit = write(api.name(walletPath),{balance},wallet);
    debit.updateMask = {fieldPaths:["balance"]};
    if (await api.commit([
      verify(account),verify(state.catalog),verify(state.prices),debit,
      write(api.name(receipt),{...order,balance,price:listing.price}),
      write(api.name(queue + "/" + id),{...order,requestId})
    ])) return {key,name:item.name,balance,alreadyPurchased:false};
  }
  fail("Store busy. Retry the same purchase.",503);
}

export async function minecraftServerStore(env,request,input,{now=Date.now(),storageFactory=storage}={}) {
  await requireMinecraftServer(env,request);
  const action = input?.action;
  if (action === "sync") {
    only(input,["action","items"]);
    const rows = validateCatalog(input.items);
    const api = await storageFactory(env);
    if (!await api.commit([{update:{name:api.name(CATALOG),fields:encode({rows,syncedAt:now})}}]))
      fail("Try catalog sync again.",409);
    return {accepted:true};
  }
  if (!["next","ack"].includes(action)) fail("Unknown delivery action.");
  only(input,action === "ack" ? ["action","edition","minecraftId","id"] : ["action","edition","minecraftId"]);
  checkIdentity(env,input);
  const {edition,minecraftId,id} = input;
  if (action === "ack" && !uuid(id)) fail("Invalid order number.");
  const find = () => env.ORDERS.prepare("SELECT uid,linked_at FROM minecraft_links WHERE edition=? AND minecraft_id=?")
    .bind(edition,minecraftId).first();
  const link = await find();
  if (!link) fail("Link this player to a PrincessTG account.",409);
  const api = await storageFactory(env);
  const queue = queuePath(link.uid,edition,minecraftId);
  if (action === "next") {
    const pending = await api.first(queue);
    if (!pending) return {claim:null};
    const current = await find();
    if (current?.uid !== link.uid || current.linked_at !== link.linked_at) fail("Player link changed.",409);
    const fields = pending.fields;
    return {claim:{id:fields.id.stringValue,key:fields.key.stringValue,name:fields.name.stringValue}};
  }

  // Pending records are scoped to both verified accounts. Receiving the same
  // confirmation twice cannot dequeue the next purchase.
  const pending = await api.read(queue + "/" + id);
  if (pending) {
    const path = receiptPath(link.uid,pending.fields.requestId.stringValue);
    const receipt = await api.read(path);
    if (receipt?.fields.id.stringValue !== id) fail("Receipt unavailable.",409);
    const delivered = write(api.name(path),{deliveredAt:now},receipt);
    delivered.updateMask = {fieldPaths:["deliveredAt"]};
    if (!await api.commit([delivered,{delete:pending.name,currentDocument:condition(pending)}]))
      fail("Retry delivery confirmation.",409);
  }
  return {accepted:true};
}
