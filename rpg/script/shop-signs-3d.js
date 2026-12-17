import {buildingKind,ARCADE_FACADE} from "./building-style-3d.js";
// Signs are visual only, derived from the same authored labels used by the maps.
const names={shop:"General Store",blacksmith:"Blacksmith",forge:"Smeltery",bank:"Bank",ikea:"AxKEA",sawmill:"Sawmill","clover-farmhouse":"Clover Farmhouse","clover-barn":"Cow Barn","clover-coop":"Chicken Coop"};
export function buildingSign(b){if(b.id==="player-house"||b.label==="Your House"||["house","farmhouse","cottage","legacy-cottage","residential"].includes(b.type))return null;const label=b.label??names[b.id]??names[b.type];return typeof label==="string"&&label.trim()?label.trim():null;}
export function merchantSign(o){if(o.collected)return null;if(o.type==="collectible-shop")return o.name??o.label??"Collectibles";if(o.type==="exchange-counter")return o.name??o.label??"Grand Exchange";if(o.type==="city-bank")return o.name??o.label??"Bank";return null;}
export function facadeSignPose(b){
 const w=b.width??1,d=b.height??1,floors=Math.max(1,b.estateExterior?.floors??1);
 if(buildingKind(b)==="arcade")return {x:b.x+w/2,z:b.y+d+ARCADE_FACADE.signDepth,y:ARCADE_FACADE.signY,width:Math.min(4.35,w*.77),height:ARCADE_FACADE.signHeight};
 const width=Math.min(3.8,w*.78),height=Math.min(.46,width*.27);
 return {x:b.x+w/2,z:b.y+d*.99+.10,y:1.55+(floors-1)*1.12,width,height};
}
export function signPalette(label){if(/starlight village arcade/i.test(label))return ["#202e48","#ffedbb","#72c7cc"];if(/axkea/i.test(label))return ["#234b83","#ffe080","#bd9b4e"];if(/bank|exchange/i.test(label))return ["#234b43","#f6dfac","#b99a58"];if(/smith|smelter/i.test(label))return ["#42484a","#f7e6cb","#bd9471"];return ["#523720","#fff0c8","#c49b61"];}
export function paintSign(canvas,label){canvas.width=768;canvas.height=160;const c=canvas.getContext("2d"),[bg,ink,trim]=signPalette(label);c.fillStyle=bg;c.fillRect(0,0,768,160);c.strokeStyle=trim;c.lineWidth=9;c.strokeRect(10,10,748,140);c.lineWidth=2;c.strokeRect(21,21,726,118);c.fillStyle=ink;c.textAlign="center";c.textBaseline="middle";let size=84;c.font="bold "+size+"px Georgia, serif";while(size>24&&c.measureText(label).width>682){size-=2;c.font="bold "+size+"px Georgia, serif";}c.fillText(label,384,82,682);for(const x of [32,736]){c.fillStyle=trim;c.beginPath();c.arc(x,80,5,0,Math.PI*2);c.fill();}return canvas;}

export function paintWorldSign(canvas,label){
 canvas.width=768;canvas.height=448;const c=canvas.getContext("2d");
 c.fillStyle="#513820";c.fillRect(0,0,768,448);c.fillStyle="#ddbc82";c.fillRect(12,12,744,424);
 c.strokeStyle="#775335";c.lineWidth=5;c.strokeRect(24,24,720,400);
 c.fillStyle="#34291d";c.textAlign="center";c.textBaseline="middle";
 const text=String(label??"Sign").slice(0,240),linesFor=size=>{
  c.font="bold "+size+"px system-ui";const lines=[];
  for(const paragraph of text.split("\n")){let line="";for(const word of paragraph.split(/\s+/)){if(!word)continue;const next=line?line+" "+word:word;if(c.measureText(next).width<=670){line=next;continue;}if(line)lines.push(line);line="";for(const char of word){if(line&&c.measureText(line+char).width>670){lines.push(line);line="";}line+=char;}}lines.push(line);}
  return lines;
 };
 let size=74,lines=linesFor(size);while(size>22&&lines.length*size*1.24>365){size-=2;lines=linesFor(size);}
 const step=size*1.24,visible=lines.slice(0,Math.floor(365/step));if(visible.length<lines.length)visible[visible.length-1]+="…";
 visible.forEach((line,i)=>c.fillText(line,384,224+(i-(visible.length-1)/2)*step,670));return canvas;
}
