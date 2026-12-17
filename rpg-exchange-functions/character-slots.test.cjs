const test=require("node:test");
const assert=require("node:assert/strict");
const {validSaveId,orderKey,belongsTo,tradeBlocked}=require("./character-slots.cjs");
const {createCharacterNameApi,characterNameKey}=require("./character-names.cjs");
test("offers remain associated with the exact originating save only",()=>{
 assert.equal(validSaveId("character4"),false);
 assert.equal(orderKey("uid","character",0),"uid_0");
 assert.notEqual(orderKey("uid","character2",0),orderKey("uid","character3",0));
 assert.equal(belongsTo({uid:"uid"},"uid","character"),true);
 assert.equal(belongsTo({uid:"uid"},"uid","character2"),false);
 assert.equal(belongsTo({uid:"uid",saveId:"character2"},"uid","character3"),false);
 assert.equal(tradeBlocked({features:{characterMode:{iron:true}}}),true);
 assert.equal(tradeBlocked({features:{hardcoreDeath:{diedAt:1000}}}),true);
});
const character={name:"Willow Star",pronouns:"they/them",skin:"#e991b4",belly:"#ffe0e4",gills:"#c8588a",eyeColor:"#263344",accessoryColor:"#e6b859",eyes:"Round",gillStyle:"Feathery",tail:"Curved",pattern:"Plain",head:"None",face:"None",neck:"None",blush:true};
const mode={iron:false,difficulty:"hardcore",traveler:false,adventurous:false};
test("name callable is case-normalized, revision-bound, and slot-specific",async()=>{
 const source=new Map([["users/u",{role:"member"}],["users/u/rpgSaves/character2",{revision:"a",state:{character:{name:""},features:{characterMode:mode}}}],["users/u/rpgSaves/character3",{revision:"b",state:{character:{name:""},features:{characterMode:mode}}}]]);
 const db={doc:p=>p,runTransaction:cb=>cb({get:async p=>({data:()=>source.get(p)}),create:(p,v)=>{assert(!source.has(p));source.set(p,v);},update:(p,v)=>source.set(p,{...source.get(p),...v})})};
 const call=createCharacterNameApi({db,onCall:(_,cb)=>cb,FieldValue:{serverTimestamp:()=>1},fail:(code,msg)=>{throw Object.assign(Error(msg),{code});}});
 const auth={uid:"u"};
 const first=await call({auth,data:{saveId:"character2",revision:"a",character}});
 assert.equal(first.nameKey,characterNameKey("willow  STAR"));
 await assert.rejects(call({auth,data:{saveId:"character3",revision:"b",character:{...character,name:"WILLOW STAR"}}}),{code:"already-exists"});
 await assert.rejects(call({auth,data:{saveId:"character2",revision:"a",character}}),{code:"aborted"});
 await assert.rejects(call({auth,data:{saveId:"character2",revision:first.revision,character:{...character,name:"New Name"}}}),{code:"failed-precondition"});
});
