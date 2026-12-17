import {episode2LocalAirings} from "./radio-program.js?v=starlight-poster-times-1";
// Render-only wall art, never an object, portal, interaction or save record.
export const STARLIGHT_POSTER_BUSINESSES=Object.freeze(["shop","blacksmith","forge","bank","sawmill","ikea"]);
const placements=Object.freeze({
 shop:["east",4],blacksmith:["west",5],forge:["east",5],
 bank:["east",4],sawmill:["east",5],ikea:["west",5]
});
export function isStarlightBusiness(scene){
 return Boolean(scene&&!scene.dungeon&&!scene.devRoom&&(Object.hasOwn(placements,scene.id)||scene.arcade||scene.arcadeBar));
}
export function starlightPosterPose(scene){
 if(!isStarlightBusiness(scene))return null;
 const place=Object.hasOwn(placements,scene?.id)?placements[scene.id]:scene?.arcade?["north",32]:scene?.arcadeBar?["west",5]:null;
 if(!place||!scene.tiles?.length)return null;
 const [side,offset]=place,width=scene.width??scene.tiles[0].length,height=scene.height??scene.tiles.length;
 const [x,z,dx,dz]=side==="north"?[offset,0,0,1]:side==="east"?[width-1,offset,-1,0]:[0,offset,1,0];
 if(scene.tiles[z]?.[x]!=="#"||scene.tiles[z+dz]?.[x+dx]!==".")return null;
 return {x:x+.5+dx*.515,z:z+.5+dz*.515,height:1.39,yaw:Math.atan2(dx,dz),width:.90,boardHeight:.90*H/W};
}
const W=320,H=550;
export function paintStarlightPoster(canvas,logo=null,timeZone){
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext("2d");
 c.fillStyle="#241a2d";c.fillRect(0,0,W,H);
 c.fillStyle="#161f38";c.fillRect(8,8,W-16,H-16);
 const sky=c.createLinearGradient(0,45,0,305);sky.addColorStop(0,"#172740");sky.addColorStop(.72,"#473653");sky.addColorStop(1,"#824c5e");
 c.fillStyle=sky;c.fillRect(17,17,W-34,H-34);
 c.strokeStyle="#dfb480";c.lineWidth=2;c.strokeRect(19,19,W-38,H-38);
 c.fillStyle="#f7ce94";
 for(const [x,y,r] of [[55,147,2],[67,164,1.5],[239,142,2],[258,186,1.5],[52,215,2],[230,212,1.5],[272,232,2],[82,248,1.5],[204,147,2]]){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 const wave=c.createLinearGradient(0,218,W,282);wave.addColorStop(0,"#94628a");wave.addColorStop(.55,"#fdba8f");wave.addColorStop(1,"#954a69");
 c.strokeStyle=wave;c.lineWidth=2;
 for(const [delta,alpha] of [[0,.8],[9,.45],[-8,.45]]){
  c.globalAlpha=alpha;c.beginPath();c.moveTo(39,253+delta);c.bezierCurveTo(105,208+delta,200,292+delta,280,235+delta);c.stroke();
 }
 c.globalAlpha=1;
 c.fillStyle="#f6d099";c.beginPath();c.moveTo(159,157);c.quadraticCurveTo(164,214,184,219);c.quadraticCurveTo(164,225,159,273);c.quadraticCurveTo(153,226,133,219);c.quadraticCurveTo(153,212,159,157);c.fill();
 c.fillStyle="#fff1cb";c.beginPath();c.arc(159,219,9,0,Math.PI*2);c.fill();
 c.textAlign="center";c.textBaseline="middle";
 if(logo)c.drawImage(logo,54,116,500,141,86,25,148,41.74);
 else{c.fillStyle="#f1abc5";c.font="bold 21px system-ui";c.fillText("PrincessTG",160,43,225);}
 c.fillStyle="#dfb480";c.font="600 12px system-ui";c.fillText("STARLIGHT REBELLION",160,74,252);
 c.fillStyle="#fff1d3";c.font="bold 46px Georgia, serif";c.fillText("STARLIGHT",160,99,275);
 c.font="bold 26px Georgia, serif";c.fillText("T H E   S H O W",160,132,224);
 c.fillStyle="#211c31";c.fillRect(25,299,270,119);
 c.fillStyle="#efc98e";c.font="bold 27px system-ui";c.fillText("EPISODE TWO",160,319,245);
 c.strokeStyle="#ad7e64";c.beginPath();c.moveTo(72,362);c.lineTo(248,362);c.stroke();
 c.fillStyle="#fff1d3";c.font="600 17px system-ui";c.fillText("ON STARLIGHT RADIO",160,345,245);
 c.fillStyle="#fff0d2";c.font="bold 15px system-ui";c.fillText("Starring PrincessTG",160,375,245);
 c.fillStyle="#f5d7a9";c.font="600 14px system-ui";
 c.fillText("Cypher · Ian Pace",160,393,250);
 c.fillText("Patricia Underwood · Nepshade",160,409,255);
 c.fillStyle="#182c43";c.fillRect(25,425,270,104);
 c.fillStyle="#f6cd91";c.font="700 14px system-ui";c.fillText("YOUR LOCAL AIRINGS",160,439,245);
 c.fillStyle="#fff5de";c.font="600 16px system-ui";
 episode2LocalAirings(timeZone).forEach(({date,time},i)=>c.fillText(date+" · "+time,160,459+i*19,251));
 return canvas;
}
export function loadStarlightPosterLogo(canvas,onReady=()=>{}){
 const logo=new Image();logo.onload=()=>{paintStarlightPoster(canvas,logo);onReady();};
 logo.src=new URL("../../images/logo-removebg-preview.png",import.meta.url).href;
}
