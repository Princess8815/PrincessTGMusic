// Sawmill: paid, atomic inventory exchanges. Prices in village coins.
export function plankPrice(log){return log==="wood"?1:log==="oak_log"?2:log==="willow_log"?3:4;}
export function addSawmill(w,createHouse){
 const village=w.regions.find(r=>r.id==="village"),x=village.startX+22,y=village.startY+2,width=6,height=3;
 const rows=w.tiles.map(r=>r.split(""));
 for(let dy=0;dy<height;dy++)for(let dx=0;dx<width;dx++)rows[y+dy][x+dx]="F";
 // Connect the south-facing entrance to the village's north-south road.
 for(let xx=x+2;xx<=village.startX+28;xx++)rows[y+height][xx]="P";
 w.tiles=rows.map(r=>r.join(""));
 w.buildings.push({id:"sawmill",type:"sawmill",label:"Sawmill",x,y,width,height});
 w.sawmillReturn={x:x+2.5,y:y+height};
 w.portals.push({id:"sawmill-door",target:"sawmill",...w.sawmillReturn,label:"Enter Sawmill"});
 w.services["build-bench"]={name:"Build bench",heading:"Plan farm buildings and house expansions",empty:""};
 w.interiors.sawmill=createHouse({id:"sawmill",name:"Willowfin Sawmill",width:10,height:10,tileSize:w.tileSize,
 tiles:["##########","#........#","#........#","#...JJJ..#","#........#","#........#","#.J......#","#........#","#........#","#####D####"],spawn:{x:5,y:8},
 furniture:[{id:"construction-bench",type:"counter",x:2,y:6,width:1,height:1},{id:"sawmill-counter",type:"counter",x:4,y:3,width:3,height:1}],
 objects:[{id:"build-bench",type:"service",service:"build-bench",label:"Use construction bench",x:2,y:5},{id:"sawmill-service",type:"service",service:"sawmill",label:"Use sawmill",x:5,y:3},{id:"sawmill-worker",type:"npc",name:"Sawyer",role:"Sawmill operator",text:"Bring me logs and a few village coins. I can cut them into planks or sell you packs of ten iron nails.",x:2,y:2}],
 portals:[{id:"sawmill-exit",x:5,y:9,target:"outside",label:"Leave Sawmill"}]},w);
}
export function renderSawmill(g,content){
 const status=document.createElement("p");status.setAttribute("role","status");
 const amount=document.createElement("select");for(const n of [1,5,10,"all"]){const o=document.createElement("option");o.value=n;o.textContent=n==="all"?"All available":"×"+n;amount.append(o);}
 const controls=document.createElement("label");controls.textContent="Quantity ";controls.append(amount);
 const list=document.createElement("div"),wallet=document.createElement("p");content.append(wallet,controls,list,status);
 const day=()=>Math.floor((g.clock.minutes-360)/1440);
 const stock=()=>Math.max(0,300-(g.shopPurchases?.day===day()?Math.max(0,Number(g.shopPurchases.iron_nails)||0):0));
 const quantity=max=>Math.min(max,amount.value==="all"?max:Number(amount.value));
 function row(name,detail,action,click,disabled){const el=document.createElement("div"),h=document.createElement("strong"),p=document.createElement("p"),b=document.createElement("button");el.className="production-row";h.textContent=name;p.textContent=detail;b.type="button";b.textContent=action;b.disabled=disabled;b.onclick=click;el.append(h,p,b);list.append(el);}
 function finish(msg){status.textContent=msg;g.notify(msg);draw();}
 function draw(){
  list.replaceChildren();wallet.textContent="Village coins: "+g.inventory.count("coin")+" · Planks take one inventory slot each.";
  for(const [id,item] of Object.entries(g.world.items)){
   if(id!=="wood"&&!id.endsWith("_log"))continue;
   const output=id==="wood"?"plank":id.replace(/_log$/,"_plank");if(!g.world.items[output])continue;
   const price=plankPrice(id),held=g.inventory.count(id),n=quantity(Math.min(held,Math.floor(g.inventory.count("coin")/price)));
   row(g.world.items[output].name,item.name+" ×"+held+" · "+price+" coins per plank","Cut "+(n||1),()=>{
    if(!n||!g.inventory.exchange([{id,quantity:n},{id:"coin",quantity:n*price}],[{id:output,quantity:n}])){finish("Not enough logs, coins or inventory space.");return;}finish("Cut "+n+" "+g.world.items[output].name+".");
   },!n);
  }
  const packs=Math.floor(stock()/10),n=quantity(Math.min(packs,Math.floor(g.inventory.count("coin")/10)));
  row("Iron Nails ×10",packs+" packs ("+stock()+" nails) remaining today · 10 coins per pack · Restocks at 6 AM","Buy "+(n||1)+" pack"+(n===1?"":"s"),()=>{
   if(!n||n*10>stock()||!g.inventory.exchange([{id:"coin",quantity:n*10}],[{id:"iron_nails",quantity:n*10}])){finish("Not enough stock, coins or inventory space.");return;}
   if(g.shopPurchases?.day!==day())g.shopPurchases={day:day()};g.shopPurchases.iron_nails=(g.shopPurchases.iron_nails??0)+n*10;finish("Bought "+n*10+" iron nails.");
  },!n);
 }
 amount.onchange=draw;draw();
}
