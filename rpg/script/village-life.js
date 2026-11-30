export function addVillageLife(w){
 const south=w.regions.find(r=>r.id==="south"),x=south.startX+12,y=south.startY+17;
 // Farmyard beside the southern market, preserving its main road.
 for(let j=y;j<Math.min(y+4,south.endY-1);j++)for(let i=x;i<x+7;i++){const row=w.tiles[j];if(["G","T","O","b","y","m","L"].includes(row[i]))w.tiles[j]=row.slice(0,i)+"G"+row.slice(i+1);}
 w.objects.push({id:"chicken-farm-sign",type:"sign",x:x-1,y:y,text:"Clover Farm · Chickens"});
 for(let i=0;i<6;i++)w.enemySpawns.push({id:"farm-chicken-"+i,monster:"chicken",x:x+1+i%3*2,y:y+Math.floor(i/3)*2});
 {const row=w.tiles[south.startY+10],i=south.startX+13;w.tiles[south.startY+10]=row.slice(0,i)+"G"+row.slice(i+1);}
 w.objects.push({id:"carpenter",type:"npc",name:"Cedar",role:"Carpenter",x:south.startX+13,y:south.startY+10,skin:"#c8ab88",gills:"#966d4b",facing:"down"});
 const tx=south.startX+12,ty=south.startY+11;
 for(let j=ty;j<ty+2;j++)for(let i=tx;i<tx+4;i++){const row=w.tiles[j];w.tiles[j]=row.slice(0,i)+"F"+row.slice(i+1);}
 w.buildings.push({id:"carpenter-workshop",type:"carpenter",label:"Carpenter",x:tx,y:ty,width:4,height:2});
}
export function openCarpenter(g){
 const h=g.servicesHUD;if(!h.open({name:"Cedar the Carpenter",heading:"Convert logs to planks",empty:""},"carpenter"))return;
 const list=document.createElement("div");
 for(const [id,item] of Object.entries(g.world.items)){
  const output=id==="wood"?"plank":id.endsWith("_log")?id.replace(/_log$/,"_plank"):null;
  if(!output||!g.world.items[output])continue;
  const row=document.createElement("div");row.className="cellar-mode";const title=document.createElement("span");title.textContent=item.name+" → "+g.world.items[output].name+" · 2 Village Coins each";
  const n=document.createElement("input");n.type="number";n.min=1;n.max=100;n.value=1;n.setAttribute("aria-label","Quantity");
  const b=document.createElement("button");b.type="button";b.textContent="Convert";
  b.onclick=()=>{const qty=Number(n.value);if(!Number.isInteger(qty)||qty<1||qty>100)return; if(!g.inventory.exchange([{id,quantity:qty},{id:"coin",quantity:qty*2}],[{id:output,quantity:qty}])){g.notify("Not enough logs, coins or inventory space.");return;}g.audio.playEffect("chop");g.notify("Converted "+qty+" logs into planks.");};
  row.append(title,n,b);list.append(row);
 }
 h.content.replaceChildren(list);
}
