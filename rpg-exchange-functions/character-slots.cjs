"use strict";
const validSaveId=id=>["character","character2","character3"].includes(id);
// Preserve legacy keys; new slots start with a slot namespace that cannot be
// confused with a legacy key, which always ends in underscore + offer index.
const orderKey=(uid,saveId,slot)=>saveId==="character"?uid+"_"+slot:saveId+":"+uid+":"+slot;
const belongsTo=(record,uid,saveId)=>record?.uid===uid&&(record.saveId??"character")===saveId;
const tradeBlocked=state=>Boolean(state?.features?.characterMode?.iron===true||state?.features?.hardcoreDeath);
module.exports={validSaveId,orderKey,belongsTo,tradeBlocked};
