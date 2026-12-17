import {GROVE_AXOLOTL} from "../../script/gilded-grove-collectible.mjs";
import {activeMembershipStaff,effectiveMembership} from "../../script/staff-membership-core.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const str=(v)=>({stringValue:v}),int=(v)=>({integerValue:String(v)});
const number=v=>Number(v?.integerValue??v?.doubleValue??NaN);
const decodeAccount=d=>d?{role:d.fields?.role?.stringValue,status:d.fields?.status?.stringValue??"active"}:null;
export function debitVillageCoins(values,unlockedSlots,price){
 if(!Array.isArray(values)||!Number.isSafeInteger(unlockedSlots)||unlockedSlots<10||unlockedSlots>100||unlockedSlots%10!==0||!Number.isSafeInteger(price)||price<=0)fail("Character inventory unavailable.",409);
 const slots=structuredClone(values);let remaining=price;
 for(let i=0;i<Math.min(slots.length,unlockedSlots)&&remaining>0;i++){
  const fields=slots[i]?.mapValue?.fields;if(fields?.id?.stringValue!=="coin")continue;
  const n=number(fields.quantity);if(!Number.isSafeInteger(n)||n<=0||n>9999)fail("Invalid coin stack.",409);
  const take=Math.min(remaining,n);remaining-=take;
  if(n===take)slots[i]={nullValue:null};else fields.quantity=int(n-take);
 }
 if(remaining)fail("Not enough village coins.",409);
 return slots;
}
export async function buyGroveWithStorage({read,commit,root,uid,expectedPrice,expectedRevision,saveId="character"}){
 if(!["character","character2","character3"].includes(saveId))fail("Invalid character slot.");
 const item=GROVE_AXOLOTL;if(expectedPrice!==item.price)fail("The village coin price changed. Reload the RPG.",409);
 if(typeof expectedRevision!=="string"||!expectedRevision||expectedRevision.length>80)fail("Save your RPG character first.",409);
 const userPath="users/"+uid,savePath=userPath+"/rpgSaves/"+saveId,ownedPath=userPath+"/starlightCollectibles/"+item.id,membershipPath="memberships/"+uid,overridePath="staffMembershipOverrides/"+uid;
 const [account,save,owned,membership,override]=await Promise.all([read(userPath),read(savePath),read(ownedPath),read(membershipPath),read(overridePath)]);
 const a=decodeAccount(account);if(!a||a.status!=="active")fail("An active account is required.",403);
 if(owned)return {alreadyOwned:true,charged:0,currency:"villageCoins"};
 const staff=activeMembershipStaff(a),expiresAt=membership?.fields?.expiresAt?.timestampValue??null,mode=override?.fields?.mode?.stringValue??"actual";
 if(effectiveMembership(expiresAt,mode,staff).status!=="paid")fail("Paid membership required.",403);
 if(!account?.updateTime||!save?.updateTime||save.fields?.revision?.stringValue!==expectedRevision)fail("Character changed. Reload the RPG.",409);
 const state=structuredClone(save.fields.state);
 if(state?.mapValue?.fields?.features?.mapValue?.fields?.hardcoreDeath?.mapValue)fail("This character is no longer playable.",403);
 const pos=state?.mapValue?.fields?.position?.mapValue?.fields,inv=state?.mapValue?.fields?.inventory?.mapValue?.fields;
 // Saved player must be physically within interaction range of the merchant at (73,6).
 const x=number(pos?.x),y=number(pos?.y);
 if(pos?.mapId?.stringValue!=="outside"||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x-73.5*48,y-6.5*48)>=64)fail("Visit the Gilded Grove merchant in the RPG.",403);
 if(!inv?.slots?.arrayValue)fail("Character inventory unavailable.",409);
 inv.slots.arrayValue.values=debitVillageCoins(inv.slots.arrayValue.values??[],number(inv.unlockedSlots??int(10)),item.price);
 const revision=crypto.randomUUID(),now=new Date().toISOString(),verify=(path,d)=>({verify:root+"/"+path,currentDocument:d?.updateTime?{updateTime:d.updateTime}:{exists:false}});
 const writes=[verify(userPath,account),...(staff?[verify(overridePath,override)]:[verify(membershipPath,membership)]),
  {update:{name:root+"/"+savePath,fields:{state,revision:str(revision),updatedAt:{timestampValue:now}}},updateMask:{fieldPaths:["state","revision","updatedAt"]},currentDocument:{updateTime:save.updateTime}},
  {update:{name:root+"/"+ownedPath,fields:{itemId:str(item.id),name:str(item.name),typeId:str(item.typeId),image:str(item.image),pricePaid:int(item.price),currency:str("villageCoins"),source:str("rpg-gilded-grove"),foundAt:{timestampValue:now}}},currentDocument:{exists:false}}];
 if(!await commit(writes))fail("Character or ownership changed. Reload the RPG.",409);
 return {alreadyOwned:false,charged:item.price,currency:"villageCoins",revision,saveId};
}
