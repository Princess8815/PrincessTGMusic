import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
import {createGame,makeDeck,play,move,assign,repair,demolish,discard,endTurn,checkWin,RULES,overHand} from "../../script/realm-engine.js";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const modes=["conquest","domination","economy","hill","siege","annihilation"];
const string=v=>({stringValue:v});
export function publicView(room,uid,now=Date.now()){
 const seat=room.members.indexOf(uid);if(seat<0)fail("Not a participant.",403);
 if(!room.game)return {seat,code:room.code,width:room.width,mode:room.mode,waiting:true,visibility:room.visibility||"private",version:room.version,serverNow:now};
 const g=structuredClone(room.game);g.log=[];
 for(let i=0;i<2;i++){g.players[i].deckCount=g.players[i].deck.length;g.players[i].handCount=g.players[i].hand.length;delete g.players[i].deck;if(i!==seat)delete g.players[i].hand;delete g.players[i].discard;}
 return {seat,code:room.code,version:room.version,deadline:room.deadline,serverNow:now,game:g};
}
export function applyAction(room,uid,input,now=Date.now()){
 const seat=room.members.indexOf(uid);if(seat<0)fail("Not a participant.",403);
 const g=room.game;if(!g||g.winner!==null)fail("Match is not active.",409);
 if(input.action==="resign"){g.winner=1-seat;return;}
 if(now>=room.deadline){endTurn(g,{timeout:true});room.deadline=now+RULES.turnSeconds*1000;return;}
 if(input.action==="poll")return false;
 if(input.version!==room.version)fail("Board changed. Refresh and retry.",409);
 if(g.active!==seat)fail("Wait for your turn.",409);
 const a=input.a,b=input.b,idx=x=>Number.isInteger(x)&&x>=0&&x<g.board.length,hand=x=>Number.isInteger(x)&&x>=0&&x<g.players[seat].hand.length;
 let ok=false;
 switch(input.action){
 case "play":if(hand(a)&&(b===-1||idx(b)))ok=play(g,a,b);break;
 case "move":if(idx(a))ok=move(g,a);break;
 case "assign":if(idx(a)&&idx(b))ok=assign(g,a,b);break;
 case "repair":if(idx(a))ok=repair(g,a);break;
 case "demolish":if(idx(a))ok=demolish(g,a);break;
 case "discard":if(hand(a))ok=discard(g,a);break;
 case "end":ok=endTurn(g);if(ok)room.deadline=now+RULES.turnSeconds*1000;break;
 }
 if(!ok)fail("Action not allowed.",409);
 checkWin(g);
}
export async function realmMultiplayer(env,input){
 if(env.STORE_MODE!=="live"||!env.FIREBASE_PROJECT)fail("Multiplayer unavailable.",503);
 const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,input.idToken,true);
 const token=await accessToken(env,env.FIREBASE_PROJECT),root="projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents",base="https://firestore.googleapis.com/v1/"+root;
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const read=async path=>{const res=await fetch(base+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});if(res.status===404)return null;if(!res.ok)fail("Match service unavailable.",503);return res.json();};
 const write=async(path,room,old)=>{const res=await fetch(base+":commit",{method:"POST",headers,body:JSON.stringify({writes:[{update:{name:root+"/"+path,fields:{payload:string(JSON.stringify(room)),openPublic:{booleanValue:room.visibility==="public"&&!room.game&&!room.cancelled},expiresAt:{timestampValue:new Date(room.created+3600000).toISOString()}}},currentDocument:old?{updateTime:old.updateTime}:{exists:false}}]})});if(res.ok)return true;const err=await res.json().catch(()=>({}));if([409,412].includes(res.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(err.error?.status))return false;fail("Match update unavailable.",503);};
 const account=await read("users/"+uid);if(!account||!["active",undefined].includes(account.fields?.status?.stringValue))fail("Active account required.",403);
 const starter=async id=>{const d=await read("users/"+id+"/realmSettings/starter");const v=Number(d?.fields?.style?.integerValue);if(![0,1,2].includes(v))fail("Choose your starter deck first.",409);return v;};
 const action=input.action;
 if(action==="list"){
 const response=await fetch(base+":runQuery",{method:"POST",headers,body:JSON.stringify({structuredQuery:{from:[{collectionId:"realmMatches"}],where:{fieldFilter:{field:{fieldPath:"openPublic"},op:"EQUAL",value:{booleanValue:true}}},limit:200}})});
 if(!response.ok)fail("Room list unavailable.",503);
 const rows=await response.json();const rooms=rows.flatMap(row=>{if(!row.document)return [];const room=JSON.parse(row.document.fields.payload.stringValue);return room.visibility==="public"&&!room.cancelled&&!room.game&&Date.now()-room.created<3600000?[{code:room.code,width:room.width,mode:room.mode,mine:room.members.includes(uid),created:room.created}]:[];});return {rooms:rooms.sort((a,b)=>b.created-a.created)};
 }
 if(action==="create"){
 const width=input.width,mode=input.mode;if(!Number.isInteger(width)||width<3||width>15||!modes.includes(mode))fail("Invalid match settings.");
 const style=await starter(uid);
 for(let i=0;i<4;i++){const code=crypto.randomUUID().replace(/-/g,"").slice(0,10).toUpperCase(),room={code,width,mode,visibility:input.visibility==="public"?"public":"private",members:[uid],styles:[style],version:0,deadline:null,game:null,created:Date.now()};if(await write("realmMatches/"+code,room,null))return publicView(room,uid);}
 fail("Could not create room.",503);
 }
 const code=String(input.code||"").toUpperCase();if(!/^[A-F0-9]{10}$/.test(code))fail("Invalid room code.");
 const path="realmMatches/"+code;
 for(let i=0;i<4;i++){const old=await read(path);if(!old)fail("Room not found.",404);const room=JSON.parse(old.fields.payload.stringValue);
 if(room.cancelled)fail("Room closed.",409);
 if(action==="cancel"){if(room.members[0]!==uid||room.game)fail("Cannot close this room.",409);room.cancelled=true;room.version++;if(await write(path,room,old))return {closed:true};continue;}
 if(action==="join"){
 if(room.members.includes(uid))return publicView(room,uid);
 if(room.members.length!==1||Date.now()-room.created>3600000)fail("Room full or expired.",409);
 const style=await starter(uid);room.members.push(uid);room.styles.push(style);
 room.game=createGame({width:room.width,mode:room.mode,decks:room.styles.map(s=>makeDeck(8,s)),rng:random});delete room.game.rng;for(const p of room.game.players)for(const key of Object.keys(p.production))p.production[key]=2;room.deadline=Date.now()+RULES.turnSeconds*1000;
 }else{
 if(!room.members.includes(uid))fail("Not a participant.",403);
 if(action==="poll"&&(!room.game||room.game.winner!==null||Date.now()<room.deadline))return publicView(room,uid);
 applyAction(room,uid,input);
 }
 room.version++;if(await write(path,room,old))return publicView(room,uid);
 }
 fail("Match changed. Retry.",409);
}
