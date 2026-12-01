// Stable collectible-derived card IDs, including previously earned collectibles.
export const DRAGON_CARDS={"break-the-loop-phoenix":"201","fire-dragon":"195","ice-dragon":"196","water-dragon":"197","earth-dragon":"198","wind-dragon":"199","spirit-dragon":"200"};
export function collectibleCard(group,id,data={}){
 if(group==="starlightCollectibles"&&DRAGON_CARDS[id])return {id:DRAGON_CARDS[id]};
 const name=String(data.name||data.displayName||id.replace(/[-_]/g," ")).slice(0,80);
 return {id:"collectible:"+group+":"+id,name,type:"unit",rarity:"Rare",food:4,upkeep:1,hp:5,attack:3,defense:1,range:1,traits:[],workerBonus:0,requires:null,exclusive:true,image:typeof data.image==="string"?data.image:null};
}
export const REALM_PACKS=[{id:"realm-kingdom",name:"Kingdom Booster",price:250,type:null},{id:"realm-resource",name:"Resource Booster",price:250,type:"resource"},{id:"realm-builder",name:"Builder Booster",price:350,type:"building"},{id:"realm-army",name:"Army Booster",price:350,type:"unit"}];
