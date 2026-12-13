// Stable score panels: fixed cells, never reflow as a score changes.
const node=(tag,text="")=>{const e=document.createElement(tag);e.textContent=text;return e;};
export function cricketMark(n){return ["","╱","✕","⊗"][Math.min(3,Math.max(0,n||0))];}
export function arcadeBoardRows(id,s){const p=s.lounge;
 if(id==="darts"&&p){if(p.mode==="cricket")return [["",...p.names],...[20,19,18,17,16,15,25].map(n=>[n===25?"BULL":String(n),...p.marks.map(m=>cricketMark(m[n]))]),["Score",...p.points],["Round",p.round,""],["Dart",Math.min(3,p.throws+1),""]];
 return [["",...p.names],[["301","501","701"].includes(p.mode)?"Remaining":"Score",...p.points],...(["clock","double"].includes(p.mode)?[["Next target",...p.targets]]:[]),["Round",p.round,""],["Dart",Math.min(3,p.throws+1),""]];}
 if(id==="pool"&&p)return [["",...p.names],[["rotation","straight","bank","one","trick"].includes(p.mode)?"Score":"Potted",...p.points],...(p.mode==="eight"?[["Group",...p.groups.map(v=>v==null?"Open":v?"Stripes":"Solids")],["Remaining",...p.groups.map(v=>v==null?"—":p.balls.filter(b=>b.n&&b.n!==8&&(b.n<8?0:1)===v).length)]]:p.mode==="cut"?[["Remaining",...p.names.map((_,i)=>p.balls.filter(b=>b.n&&Math.floor((b.n-1)/5)===i).length)]]:[]),["Turn",p.names[p.turn]],["Shots",p.shots]];
 if(id==="hockey"||id==="foos")return [["","You","CPU"],["Goals",s.score,s.opponentScore],["Time",Math.max(0,90-Math.floor(s.time))+"s"]];
 if(id==="skee")return [["Score",s.score],["Ball",s.shots+"/9"],["Last roll",s.lastShot??"—"]];
 if(id==="hoops")return [["Score",s.score],["Time",Math.ceil(s.hoopRemaining??60)+"s"],["Shots",s.shots]];
 if(id==="pacolotl")return [["Score",s.score],["Lives",s.lives],["Maze",(s.pacLevel??0)+1],["Power",Math.ceil(s.power??0)+"s"]];
 if(id==="pusher")return [["Coins",s.shots],["Tickets",s.tickets??0],["Plushies",s.plushWon??0]];
 if(id==="wheel")return [["Tickets",s.score],["Wheel",s.wheelSpin?"Spinning":"Ready"]];
 if(id==="lights")return [["Tickets",s.score],["Jackpot",s.jackpot??100]];
 return [["Score",s.score],["Time",id==="whack"?Math.max(0,Math.ceil(30-s.time))+"s":Math.floor(s.time)+"s"],...(id==="breakout"?[["Lives",s.lives],["Coral left",s.blocks.length]]:[])];
}
export function createArcadeBoard(id,host){
 const table=node("table");table.style.cssText="border-collapse:collapse;width:100%;table-layout:fixed;font-variant-numeric:tabular-nums;margin:8px 0;color:#f3f2e9";host.append(table);
 const english=node("div");english.style.cssText="display:none;align-items:center;gap:10px;margin:8px 0";
 const disc=node("div");disc.style.cssText="position:relative;width:68px;height:68px;flex:none;border-radius:50%;background:radial-gradient(circle at 33% 25%,white,#d8e0de 75%);border:2px solid #b0bfc8;box-shadow:0 2px 5px #0008";
 const dot=node("div");dot.style.cssText="position:absolute;width:12px;height:12px;border:2px solid #fff;border-radius:50%;background:#d72e45;transform:translate(-50%,-50%);box-shadow:0 0 0 1px #18202a";disc.append(dot);const label=node("div","English");english.append(disc,label);if(id==="pool")host.append(english);
 let cells=[],shape="";
 return {update(s){if(!s)return;const rows=arcadeBoardRows(id,s),key=rows.map(r=>r.length).join(",");if(key!==shape){shape=key;table.replaceChildren();cells=rows.map((r,i)=>{const tr=node("tr");table.append(tr);return r.map((_,j)=>{const e=node(i===0?"th":"td");e.style.cssText="height:25px;padding:3px 5px;border-bottom:1px solid #446173;text-align:"+(j===0?"left":"center")+";font-size:"+(id==="darts"&&s.lounge?.mode==="cricket"&&i>0&&i<8&&j>0?"21px":"13px")+";white-space:nowrap;overflow:hidden;text-overflow:ellipsis";tr.append(e);return e;});});}
 rows.forEach((r,i)=>r.forEach((v,j)=>{const e=cells[i][j],t=String(v??"");if(e.textContent!==t)e.textContent=t;if(i===0&&j>0&&s.lounge)e.style.color=s.lounge.turn===j-1?"#ffe16b":"#d3dce3";}));
 if(id==="pool"&&s.lounge){const p=s.lounge;english.style.display="flex";dot.style.left=(50+p.englishX*38)+"%";dot.style.top=(50-p.englishY*38)+"%";label.textContent="English · "+(p.englishY>.15?"Topspin":p.englishY<-.15?"Backspin":"Center height")+(Math.abs(p.englishX)>.15?(p.englishX<0?" · Left":" · Right"):"");}
 }};
}
