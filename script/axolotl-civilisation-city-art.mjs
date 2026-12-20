const NS="http://www.w3.org/2000/svg";
export const cityTier=level=>Math.max(1,Math.min(5,Math.ceil((Number(level)||1)/2)));
const land='<path d="m4 48 43-23 45 23-44 22z" fill="#182c29"/><path d="m4 45 44-21 44 21-44 21z" fill="#638074"/><path d="m10 48 37-18 39 17-38 17z" fill="#49675d"/><path d="m45 52 8-2 5 5-8 4z" fill="#9eb79e"/>';
function building(x,y,w,h,roof,face,side){
  return '<g transform="translate('+x+' '+y+')"><path d="M0 0h'+w+'v'+h+'H0z" fill="'+face+'"/><path d="m'+w+' 0 6-3v'+h+'l-6 3z" fill="'+side+'"/><path d="m-3 2 '+(w/2+3)+' -'+(h*.7)+' '+(w/2+3)+' '+(h*.7)+'z" fill="'+roof+'"/><path d="M'+w*.48+' '+h*.48+'h2v'+h*.52+'h-2z" fill="#222c39"/><path d="M2 3h2v2H2z" fill="#ffdea0" opacity=".8"/></g>';
}
function tower(x,y,h,stone,side,roof,tier){
  return '<g transform="translate('+x+' '+y+')"><path d="M0 0h10v'+h+'H0z" fill="'+stone+'"/><path d="m10 0 5-3v'+h+'l-5 3z" fill="'+side+'"/><path d="M1 5h8M1 10h8M2 15h7" stroke="#40505b" opacity=".45"/><path d="M4 4h2v4H4z" fill="#f8d993"/>'+
    (tier>=4?'<path d="m-2 0 7-10 9 10z" fill="'+roof+'"/><path d="M5-10V-16l10 2-10 3" fill="'+roof+'"/>' :
     '<path d="M-1 1v-5h3v2h2v-2h3v2h2v-2h3v5z" fill="'+stone+'"/>')+'</g>';
}
function walls(tier,stone,side){
  if(tier===1)return '';
  if(tier===2)return '<path d="m16 40 32 17 31-14v6L48 64 16 47z" fill="#856245"/><path d="M19 43v5m4-3v6m4-4v6m5-4v6m5-4v6m5-4v6m13-5v5m5-8v5m5-7v5m5-7v5m5-8v5" stroke="#c39b66" stroke-width="1.7"/>';
  return '<path d="m13 38 35 16 34-16v10L48 65 13 49z" fill="'+stone+'"/><path d="m48 54 34-16v10L48 65z" fill="'+side+'"/><path d="m15 43 33 16 31-15m-54-2v5m9-1v5m9-1v5m11-5v5m10-10v5m9-10v5" fill="none" stroke="#32424e" opacity=".55"/><path d="m41 62 0-6q6-8 12-1v7l-5 3z" fill="#252e39"/><path d="m13 37 4 2v-3l4 2v3l4 2v-3l4 2v3l4 2v-3l4 2v3l4 2v-3l4 2v3l3 1 4-2v-3l3-1v3l4-2v-3l4-2v3l4-2v-3l3-1v3l4-2v-3l4-2v3l4-2" fill="none" stroke="'+stone+'" stroke-width="2"/>';
}
export function citySpriteMarkup(level,hostile=false){
  const tier=cityTier(level), roof=hostile?"#b85850":"#647fc6", face=hostile?"#dbaba0":"#c8ccdb", side=hostile?"#77525a":"#66798e", stone=hostile?"#b88075":"#a8b7c7";
  const tiers=land+building(24,34,16,10,roof,face,side)+building(55,35,13,10,roof,face,side)+
    building(39,tier===1?28:24,17,tier===1?13:18,roof,face,side)+
    (tier>=2?building(29,45,11,8,roof,face,side):"")+
    (tier>=4?tower(34,19,17,stone,side,roof,tier)+tower(56,20,15,stone,side,roof,tier):"")+
    walls(tier,stone,side)+
    (tier>=3?tower(12,35,14,stone,side,roof,tier)+tower(73,35,14,stone,side,roof,tier):"")+
    (tier>=5?tower(43,16,29,stone,side,roof,tier)+'<path d="m29 52 19 10 20-10" fill="none" stroke="#efd087" stroke-width="1.5"/>':"");
  return tiers;
}
export function createCitySprite(doc,level,hostile=false){
  const svg=doc.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 96 72");
  svg.setAttribute("aria-hidden","true");svg.classList.add("civ-city-art");
  svg.innerHTML=citySpriteMarkup(level,hostile);
  return svg;
}
