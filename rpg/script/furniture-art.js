import {drawMoonlightArt} from "./moonlight-claw-catalog.js";
// Hand-drawn canvas furniture, shared by the shop, editor and actual game.
export function drawFurniture(c,d,x,y,t,rotation=0){
 const w=d.w*t,h=d.h*t,odd=rotation%2===1;
 c.save();c.translate(x+(odd?h:w)/2,y+(odd?w:h)/2);c.rotate(rotation*Math.PI/2);c.translate(-w/2,-h/2);c.scale(w/100,h/100);
 if(d.moonlightPlush&&drawMoonlightArt(c,d.moonlightPlush,7,3,86)){c.restore();return;}
 const n=d.name.toLowerCase(),wood=n.includes("pine")?"#d4ae77":"#a66e42",dark="#62432f",light="#e4b985";
 const box=(x,y,w,h,r,fill,stroke=null)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.8;c.stroke();}};
 const oval=(x,y,rx,ry,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();};
 const line=(x,y,X,Y,color,width=2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 if(n.includes("rug")){const blue=n.includes("blue"),base=blue?"#477fa5":"#a94e62",rim=blue?"#b7d9e4":"#f4c291";box(4,7,92,86,4,base);box(9,12,82,76,3,rim);box(13,16,74,68,3,base);for(let j=0;j<3;j++)for(let i=0;i<3;i++){c.save();c.translate(28+i*22,28+j*22);c.rotate(Math.PI/4);box(-5,-5,10,10,1,rim);c.restore();}for(let i=10;i<95;i+=7){line(i,2,i,7,rim);line(i,93,i,98,rim);}c.restore();return;}
 oval(50,83,42,12,"#32281d35");
 if(n==="willowfin desktop"){
  box(8,59,84,25,6,"#826856",dark);box(14,18,52,45,6,"#e0dfc8",dark);box(19,22,42,33,4,"#246b73");
  line(25,31,50,31,"#87d8c2",3);line(25,39,40,39,"#87d8c2",2);
  box(70,23,17,42,4,"#324850",dark);line(74,32,82,32,"#8beec4",2);
  box(20,63,40,10,3,"#c9d0bd",dark);oval(67,70,5,5,"#d9dbc7");c.restore();return;
 }
 if(n.endsWith(" radio")){
  const retro=n.startsWith("tabletop"),console=n.includes("console"),body=retro?"#b17341":console?"#73503d":"#348d87",front=retro?"#f0c682":console?"#d39c5c":"#8edaad",y=console?21:37,h=console?57:41;
  if(console){for(const i of [18,72])box(i,68,10,20,2,dark);box(5,15,90,9,3,light);}
  if(retro)line(72,39,88,13,"#a9b6bc",4);
  if(!retro&&!console){box(31,22,38,23,5,dark);box(36,27,28,12,3,"#8edaad");}
  box(8,y,84,h,8,body,dark);box(13,y+6,74,h-12,5,front);
  for(const x of retro?[29]:[27,73]){oval(x,y+h/2,12,14,"#25323a");oval(x,y+h/2,8,10,"#56636b");oval(x,y+h/2,3.5,4.5,"#263138");}
  box(retro?53:41,y+11,retro?27:18,8,2,"#203438");box(retro?55:43,y+13,retro?23:14,4,1,"#9df1d0");
  for(const x of retro?[57,74]:[46,54])oval(x,y+h-12,3,3,dark);
  c.restore();return;
 }
 if(n==="dragon statue"){box(9,74,82,15,3,"#465b6c");box(15,65,70,12,3,"#a4b3bd");for(const s of [-1,1]){c.beginPath();c.moveTo(50,49);c.lineTo(50+s*35,13);c.lineTo(50+s*25,52);c.lineTo(50+s*12,62);c.closePath();c.fillStyle="#708794";c.fill();c.strokeStyle="#415566";c.stroke();}oval(50,53,19,25,"#718a97");oval(50,29,15,13,"#a4b3bd");oval(50,36,13,7,"#829ba8");for(const s of [-1,1]){line(50+s*8,20,50+s*13,9,"#a4b3bd",4);oval(50+s*7,28,2,2,"#233442");oval(50+s*15,68,11,7,"#718a97");}c.restore();return;}
 if(n==="spinning wheel"){box(12,67,76,16,4,dark);for(const i of [23,77])box(i-4,25,8,46,2,wood);oval(50,39,29,29,dark);oval(50,39,24,24,light);for(let i=0;i<8;i++){const a=i*Math.PI/4;line(50,39,50+24*Math.cos(a),39+24*Math.sin(a),wood,3);}oval(50,39,6,6,dark);c.restore();return;}
 if(n==="tannery"){box(5,25,90,53,4,dark);box(10,30,80,42,3,wood);box(15,33,70,35,2,"#c19562");for(let i=0;i<5;i++)line(19+i*13,37,22+i*13,64,light,2);c.restore();return;}
 if(/sofa|armchair/.test(n)){const color=n.includes("blue")?"#628fc0":n.includes("rose")?"#c98098":"#6d9c7a";box(7,17,86,69,13,"#51463f");box(7,10,86,64,12,color,dark);box(17,17,66,21,6,color);box(16,40,68,33,7,"#e8dcd155");line(50,40,50,70,"#51463f55");box(5,35,13,42,6,color,dark);box(82,35,13,42,6,color,dark);}
 else if(/chair|bench|seat/.test(n)){box(15,22,70,62,5,dark);box(20,15,60,53,5,n.includes("stone")?"#a5aba8":wood,dark);box(12,10,76,16,4,light,dark);for(let i=29;i<65;i+=12)line(22,i,78,i,"#805838",1.4);box(15,72,10,17,2,dark);box(75,72,10,17,2,dark);}
 else if(/table|desk|counter|sideboard|nightstand|vanity|trolley/.test(n)){box(12,29,76,60,4,dark);box(7,13,86,58,6,wood,dark);box(11,17,78,48,4,light);for(let i=27;i<65;i+=12)line(14,i,86,i,"#a8794e",1.5);if(/desk|vanity|nightstand|sideboard|counter/.test(n)){box(17,67,66,17,2,wood,dark);box(44,71,12,4,2,"#ead19a");}}
 else if(/bookcase|cabinet|cupboard|refrigerator|chest|crate/.test(n)){const metal=n.includes("refrigerator");box(12,8,76,83,5,metal?"#718e9d":dark);box(17,12,66,75,3,metal?"#dce7eb":wood);if(n.includes("bookcase")||n.includes("display")){for(let j=0;j<3;j++){box(22,17+j*23,56,18,1,"#4b392b");for(let i=0;i<6;i++)box(24+i*9,19+j*23,7,14,1,["#9cb3a0","#c66b66","#e6c17a","#7797bb"][ (i+j)%4]);}}else{line(17,43,83,43,dark);box(68,29,5,11,2,"#f0d7a0");box(68,54,5,11,2,"#f0d7a0");}}
 else if(/fern|palm|flower|hedge|planter/.test(n)){box(25,55,50,34,6,"#a8654b",dark);oval(50,55,26,9,"#60412e");for(let i=0;i<7;i++){const a=i*Math.PI*2/7;oval(50+Math.cos(a)*22,40+Math.sin(a)*19,13,18,i%2?"#599a59":"#83b96c");if(n.includes("flower"))oval(50+Math.cos(a)*25,36+Math.sin(a)*19,6,6,["#f2b1c5","#f6d66e","#e88b9c"][i%3]);}oval(50,37,9,14,"#a3cb79");}
 else if(/lamp|lantern/.test(n)){oval(50,83,24,8,"#7c6548");box(46,32,8,50,3,"#b18a52");c.beginPath();c.moveTo(30,13);c.lineTo(70,13);c.lineTo(83,48);c.lineTo(17,48);c.closePath();c.fillStyle="#ffe2a2";c.fill();c.strokeStyle="#987449";c.stroke();oval(50,48,32,5,"#d5a45d");}
 else if(/sink|stove/.test(n)){box(10,15,80,72,6,"#788b91",dark);box(15,19,70,61,4,"#d4dedc");if(n.includes("sink")){oval(50,49,25,20,"#819da6");oval(50,49,18,13,"#a9c4cc");line(50,18,50,34,"#57727b",6);}else for(const X of [31,69])for(const Y of [36,62]){oval(X,Y,13,10,"#36454a");oval(X,Y,7,5,"#a6a8a4");}}
 else if(/fountain|birdbath/.test(n)){oval(50,58,42,31,"#727f80");oval(50,53,36,24,"#b0c2c0");oval(50,53,29,18,"#65a9c2");oval(50,52,9,13,"#d0d7ce");for(let i=0;i<4;i++)line(50,32,23+i*18,52,"#e7f8ff",2);}
 else if(n.includes("umbrella")){box(47,28,6,57,2,dark);for(let i=0;i<8;i++){c.beginPath();c.moveTo(50,35);c.arc(50,35,43,i*Math.PI/4,(i+1)*Math.PI/4);c.closePath();c.fillStyle=i%2?"#f0d59d":"#cf777e";c.fill();}oval(50,35,4,4,"#fff1cf");}
 else if(/painting|mirror|clock/.test(n)){box(15,10,70,78,6,wood,dark);box(21,16,58,66,3,n.includes("mirror")?"#b4d9e2":"#f3e5bf");if(n.includes("clock")){oval(50,49,25,25,"#fff2d2");line(50,49,50,30,dark,3);line(50,49,64,57,dark,3);}else if(n.includes("painting")){oval(65,30,9,9,"#efd17f");c.beginPath();c.moveTo(22,74);c.lineTo(43,35);c.lineTo(58,60);c.lineTo(72,42);c.lineTo(78,74);c.closePath();c.fillStyle="#789a83";c.fill();}else line(30,59,61,24,"#e9ffff",4);}
 else {box(15,18,70,64,10,"#b89367",dark);c.font="48px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(d.icon,50,49,66);}
 c.restore();
}
