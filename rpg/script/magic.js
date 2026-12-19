import {ARCANE_RUNES,LAW_RUNE} from "./arcane-catalog.js";

export const MAGIC_SKILL="magic";
const elements=["air","water","earth","fire"];
const rankRows=[
 // Each rank lists the four unlock levels, base hits, range and elemental runes per cast.
 ["Dust",[1,5,7,10],[4,6,8,10],6,1],
 ["Spark",[13,17,21,25],[12,14,16,18],6,2],
 ["Bolt",[29,33,37,41],[20,22,24,26],7,2],
 ["Blast",[45,49,53,57],[28,30,32,34],7,3],
 ["Wave",[61,65,69,73],[36,38,40,42],8,3],
 ["Surge",[77,82,87,92],[44,46,48,50],8,4],
 ["Cataclysm",[98,105,112,120],[54,58,62,66],9,5,["tornado","tsunami","landslide","infernal_space"],["Tornado","Tsunami","Landslide","Infernal Space"]],
];
const rankCooldown=[1450,1900,2500,3200,4000,5000,6500];
const runeByType={...ARCANE_RUNES,law:LAW_RUNE};
const runeByItem=Object.fromEntries(Object.values(runeByType).map(r=>[r.rune,r]));
function defineSpell(id,name,level,base,range,element,costs,effects={}){
 const runes=Object.freeze(costs.map(([type,quantity])=>Object.freeze({id:runeByType[type].rune,quantity})));
 return Object.freeze({id,name,level,base,range,element,color:runeByType[element].color,
  kind:"damage",school:"elemental",rune:runes[0].id,cost:runes[0].quantity,runes,
  memberOnly:costs.some(([type])=>runeByType[type].memberOnly),...effects});
}
const elemental=rankRows.flatMap(([rank,levels,bases,range,cost,ids,names],rankIndex)=>elements.map((el,i)=>defineSpell(
 ids?.[i]??el+"_"+rank.toLowerCase(),names?.[i]??runeByType[el].name+" "+rank,levels[i],bases[i],range,el,
 [[el,cost]],{rank:rankIndex+1,cooldownMs:rankCooldown[rankIndex],description:"Deals "+el+" magic damage."}
)));
const utilities=[
 defineSpell("bind","Bind",18,0,7,"earth",[["earth",2],["body",1]],{kind:"bind",school:"control",cooldownMs:9000,bindMs:3000,description:"Roots a target for up to 3 seconds without dealing damage."}),
 defineSpell("farm_teleport","Farm Teleport",23,0,0,"earth",[["law",1],["earth",3]],{kind:"teleport",school:"utility",cooldownMs:12000,destination:"farm",description:"Returns you to your farm. Craft Law Runes at the Earth Altar."}),
 defineSpell("ward","Ward",34,0,0,"cosmic",[["cosmic",1],["air",2]],{kind:"ward",school:"utility",cooldownMs:16000,wardMs:8000,wardReduction:.2,description:"Reduces ordinary enemy damage by 20% for 8 seconds."}),
 defineSpell("restore","Restore",46,0,0,"body",[["body",2],["flesh",1]],{kind:"restore",school:"utility",cooldownMs:11000,restoreHealth:6,description:"Restores up to 6 health."}),
 defineSpell("vampirism","Vampirism",73,35,7,"blood",[["blood",2],["death",1]],{kind:"vampirism",school:"damage",cooldownMs:5300,healFraction:.25,description:"Deals blood magic damage and heals you for 25% of the damage dealt."}),
];
export const MAGIC_SPELLS=Object.freeze(Object.fromEntries([...elemental,...utilities].sort((a,b)=>a.level-b.level).map(s=>[s.id,s])));
const aliases=Object.freeze({air:"air_dust",dust:"air_dust",water:"water_dust",earth:"earth_dust",fire:"fire_dust"});
export const magicSpell=id=>Object.hasOwn(MAGIC_SPELLS,id)?MAGIC_SPELLS[id]:Object.hasOwn(aliases,id)?MAGIC_SPELLS[aliases[id]]:null;
export const magicRuneName=id=>runeByItem[id]?.name??"unknown";
export function spellRestriction(spell,level,inventory,player){
 if(!spell)return "";
 if(spell.memberOnly&&player?.paidMembership!==true)return "Paid membership required for "+spell.name+".";
 if((level??1)<spell.level)return "Magic level "+spell.level+" required for "+spell.name+".";
 const free=player?.equipment?.item?.("sword")?.freeRune;
 for(const rune of spell.runes){if(rune.id===free)continue;const n=rune.quantity;if(inventory.count(rune.id)<n)return "Not enough "+magicRuneName(rune.id).toLowerCase()+" runes for "+spell.name+" (need "+n+").";}
 return "";
}
export function spendSpellRunes(spell,level,inventory,player){
 const reason=spellRestriction(spell,level,inventory,player);
 if(reason||!spell)return reason;
 const free=player?.equipment?.item?.("sword")?.freeRune,costs=spell.runes.filter(rune=>rune.id!==free);
 return !costs.length||inventory.exchange(costs,[])? "":"Not enough runes.";
}
