import { verifySiteAccount } from "./minecraft-links.mjs";
import { starCoinBalance } from "./minecraft-sidebar.mjs";
import { eligibleStaffAccount, accessToken } from "./rewards.js";
import { firestoreStore } from "./minecraft-store.mjs";
import { grantTrial } from "./membership-fulfillment.mjs";

const tiers = ["flowey", "aqualily", "marina"];
const fail = (message, status = 400) => { throw Object.assign(Error(message), {status}); };
const string = stringValue => ({stringValue});
const integer = value => ({integerValue:String(value)});
const stamp = value => ({timestampValue:new Date(value).toISOString()});
const uidValid = uid => typeof uid === "string" && uid.length > 0 && uid.length <= 128 &&
  !/[\/\p{C}]/u.test(uid) && uid !== "." && uid !== "..";
const guard = doc => doc ? {updateTime:doc.updateTime} : {exists:false};
const verify = doc => ({verify:doc.name,currentDocument:guard(doc)});
const write = (api,path,fields,old) => ({update:{name:api.name(path),fields},currentDocument:guard(old)});
const active = doc => !!doc && (doc.fields?.status?.stringValue || "active") === "active" &&
  doc.fields?.role?.stringValue !== "banned";

export async function memberBenefits(env,input,{
  now=Date.now(), authenticate=verifySiteAccount, getStorage=async env =>
    firestoreStore(env.FIREBASE_PROJECT,await accessToken(env,env.FIREBASE_PROJECT))
}={}) {
  const action = input?.action;
  const keys = {trialStatus:[],startTrial:["tier"],grantCoins:["targetUid","amount","requestId"]};
  if (!Object.hasOwn(keys,action) || Object.keys(input).some(k => !["action","idToken",...keys[action]].includes(k)))
    fail("Invalid member benefits request.");
  const actor = await authenticate(env,input.idToken,now);
  const api = await getStorage(env);
  if (action === "grantCoins") return grantCoins(api,actor,input,now);
  if (action === "startTrial" && !tiers.includes(input.tier)) fail("Choose a membership tier.");

  const memberPath = "memberships/" + actor;
  for (let attempt=0; attempt<5; attempt++) {
    const [account,member] = await Promise.all([api.read("users/"+actor),api.read(memberPath)]);
    if (!active(account) || eligibleStaffAccount(account)) fail("An active member account is required.",403);
    const fields = member?.fields || {};
    const used = fields.trialStartedAt?.timestampValue;
    const expiry = Date.parse(fields.expiresAt?.timestampValue || "");
    const trialEndsAt = fields.trialEndsAt?.timestampValue || null;
    const eligible = !used && !(expiry > now);
    if (action === "trialStatus" || used) return {eligible,used:!!used,trialEndsAt};
    if (!eligible) fail("A trial is available to members without current or prepaid membership.",409);
    const next = grantTrial(fields,input.tier,now);
    if (await api.commit([verify(account),write(api,memberPath,next,member)]))
      return {eligible:false,used:true,trialEndsAt:next.trialEndsAt.timestampValue};
  }
  fail("Trial could not be confirmed. Try again.",503);
}

async function grantCoins(api,actor,{targetUid,amount,requestId},now) {
  if (!uidValid(targetUid) || !Number.isSafeInteger(amount) || amount < 1 || amount > 100000000 ||
      typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))
    fail("Choose a member and enter a whole Star Coin amount from 1 to 100,000,000.");
  const member = "users/"+targetUid;
  const walletPath = member+"/wallets/starCoins";
  const receiptPath = "adminStarCoinGrants/"+requestId;
  for (let attempt=0; attempt<5; attempt++) {
    const [staff,target,wallet,receipt] = await Promise.all([
      api.read("users/"+actor),api.read(member),api.read(walletPath),api.read(receiptPath)
    ]);
    if (!eligibleStaffAccount(staff)) fail("Administrator access required.",403);
    if (receipt) {
      const f = receipt.fields;
      if (f.actor.stringValue !== actor || f.targetUid.stringValue !== targetUid || Number(f.amount.integerValue) !== amount)
        fail("This grant request number is already in use.",409);
      return {amount,balance:Number(f.balance.integerValue),alreadyGranted:true};
    }
    if (!active(target)) fail("Select an active recipient.",409);
    const balance = starCoinBalance(wallet)+amount;
    if (!Number.isSafeInteger(balance)) fail("Wallet exceeds its limit.",409);
    const credit = write(api,walletPath,{currency:string("starCoins"),balance:integer(balance)},wallet);
    credit.updateMask = {fieldPaths:["currency","balance"]};
    const record = write(api,receiptPath,{
      actor:string(actor),targetUid:string(targetUid),amount:integer(amount),balance:integer(balance),createdAt:stamp(now)
    });
    const writes = [verify(staff)];
    if (actor !== targetUid) writes.push(verify(target));
    if (await api.commit([...writes,credit,record])) return {amount,balance,alreadyGranted:false};
  }
  fail("Grant could not be confirmed. Retry the same grant.",503);
}
