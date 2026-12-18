export const COMPUTER_SHOP="willowfin-computer-shop";
export const COMPUTER_FURNITURE="willowfin_desktop";
export const COMPUTER_ITEM="furniture_"+COMPUTER_FURNITURE;
export const COMPUTER_SHOP_NAME="Willowfin Byte Shop";
export const COMPUTER_PARTS=Object.freeze([
 {id:"computer_case",iconAsset:"assets/item-icons/pc-case.svg",name:"PC case and power supply",icon:"🖥️",price:25},
 {id:"computer_board",iconAsset:"assets/item-icons/pc-board.svg",name:"Motherboard and processor",icon:"▦",price:45},
 {id:"computer_memory",iconAsset:"assets/item-icons/pc-memory.svg",name:"Memory and storage",icon:"▤",price:30},
 {id:"computer_display_kit",iconAsset:"assets/item-icons/pc-display.svg",name:"Monitor and keyboard",icon:"⌨️",price:40}
].map(Object.freeze));
export const COMPUTER_BUILD=Object.freeze(COMPUTER_PARTS.map(p=>Object.freeze({id:p.id,quantity:1})));
export function registerComputerParts(items){
 for(const p of COMPUTER_PARTS)items[p.id]={name:p.name,icon:p.icon,iconAsset:p.iconAsset,category:"Material",stackLimit:10,sellPrice:Math.floor(p.price/2),description:"Assemble a Willowfin Desktop at the Byte Shop."};
}
export function buyComputerPart(inventory,id){
 const part=COMPUTER_PARTS.find(p=>p.id===id);
 if(!part||inventory?.isBusy?.())return false;
 return inventory?.exchange([{id:"coin",quantity:part.price}],[{id:part.id,quantity:1}])===true;
}
export function assembleComputer(inventory){
 if(inventory?.isBusy?.())return false;
 return inventory?.exchange(COMPUTER_BUILD,[{id:COMPUTER_ITEM,quantity:1}])===true;
}
export function computerStoreSite(w){
 const south=w.regions?.find(r=>r.id==="south");if(!south)return null;
 const spots=[],width=5,height=3;
 const occupied=(x,y)=>[...(w.objects??[]),...(w.portals??[])].some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y)||(w.buildings??[]).some(b=>x>=b.x&&x<b.x+(b.width??1)&&y>=b.y&&y<b.y+(b.height??1));
 for(let y=south.startY+1;y<south.endY-height-1;y++)for(let x=south.startX+1;x<=south.endX-width-1;x++){
  const doorX=x+2,doorY=y+height;
  if(w.tiles[doorY]?.[doorX]!=="P"||occupied(doorX,doorY))continue;
  let clear=true;
  for(let row=y;row<doorY&&clear;row++)for(let col=x;col<x+width;col++)if(!["G","."].includes(w.tiles[row]?.[col])||occupied(col,row)){clear=false;break;}
  if(clear)spots.push({x,y,width,height,doorX,doorY});
 }
 spots.sort((a,b)=>Math.abs(a.x-south.startX-10)+Math.abs(a.y-south.startY-5)-Math.abs(b.x-south.startX-10)-Math.abs(b.y-south.startY-5));
 return spots[0]??null;
}
export function addComputerStore(w,createHouse){
 const site=computerStoreSite(w);if(!site)return false;
 const {x,y,width,height,doorX,doorY}=site;
 for(let row=y;row<y+height;row++)w.tiles[row]=w.tiles[row].slice(0,x)+"F".repeat(width)+w.tiles[row].slice(x+width);
 const door={x:doorX,y:doorY};
 w.buildings.push({id:COMPUTER_SHOP,type:COMPUTER_SHOP,label:COMPUTER_SHOP_NAME,x,y,width,height});
 w.portals.push({id:COMPUTER_SHOP+"-entry",target:COMPUTER_SHOP,...door,label:"Enter "+COMPUTER_SHOP_NAME});
 w.computerShopReturn=door;
 w.interiors[COMPUTER_SHOP]=createHouse({
  id:COMPUTER_SHOP,name:COMPUTER_SHOP_NAME,width:10,height:10,spawn:{x:5,y:8},
  tiles:["##########","#........#","#........#","#.J..JJJ.#","#........#","#........#","#........#","#........#","#........#","#####D####"],
  furniture:[{type:"counter",x:5,y:3,width:3,height:1},{type:"workbench",x:2,y:3,width:1,height:1}],
  objects:[{id:"byte-shop-counter",type:"computer-shop-counter",label:"Buy computer parts",x:6,y:3},{id:"byte-shop-bench",type:"computer-shop-bench",label:"Assemble a computer",x:2,y:3}],
  portals:[{id:COMPUTER_SHOP+"-exit",target:"outside",label:"Leave "+COMPUTER_SHOP_NAME,x:5,y:9}],tileSize:w.tileSize
 },w);
 return true;
}
