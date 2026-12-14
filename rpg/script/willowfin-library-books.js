export const LIBRARY_BOOKS=Object.freeze([
 Object.freeze({title:"The Lantern Under the Lily Pad",author:"Tansy Reedwhisker",motif:"✿",pages:Object.freeze([
  "On the first foggy night of spring, a little axolotl named Nettle found a lantern glowing under a lily pad. She lifted the pad. The lantern sank. She put the pad back. Up it bobbed, as if the pond were playing peekaboo.",
  "Nettle followed it all the way to the reeds, where something sneezed three times. It was a young glow-snail with a torn foot. The lantern wasn’t a lantern at all, but its shell. Every time it pulled itself forward, the light flickered.",
  "Healy, the green axolotl who lived by the stepping stones, rinsed the snail’s foot and wrapped it in a ribbon of soft pondweed. “There,” she said. “Now the difficult part.” Nettle leaned close. “What’s that?” “Convincing a snail to go slower.”",
  "Nettle carried the snail home on the lily pad. When they reached the reeds, three more lights flickered on. The snail’s family had been looking for it. Nettle paddled home in the dark, then laughed: she knew every bend of the pond by how the frogs sounded."
 ])}),
 Object.freeze({title:"A Hat for Every Gill",author:"Pippin Pebbletoe",motif:"❧",pages:Object.freeze([
  "I opened a hat shop on Tuesday. On Wednesday my first customer explained that axolotls have gills on both sides of their heads. I knew this, of course. I had spent Tuesday wearing a hat with six holes and pretending the whistling was intentional.",
  "My second design had flaps. My third had drawstrings. My fourth had a tiny hinged door for every gill. The mayor tried that one on and spent the entire fitting saying, “Come in,” because each door had its own knocker. I had perhaps gone too far.",
  "Then it rained. Everyone crowded under my awning, except a small axolotl who picked up my largest hat and held it overhead by the brim. Her gills were quite dry. “What do you call this?” she asked. “An umbrella,” I said, with all the confidence of someone inventing Thursdays.",
  "I now run a thriving umbrella shop. The mayor still visits to try on the hat with doors. I leave a tiny parcel behind one of them each week. Last time he opened the wrong door first and wished his left gill a happy birthday."
 ])}),
 Object.freeze({title:"The Last Stone in the Ford",author:"Luma Siltfoot",motif:"❖",pages:Object.freeze([
  "Every summer, my sister and I crossed the ford without touching water. There were seven stones, and I counted them aloud so she could follow with her eyes closed. She always opened them at six. At seven, there was nothing left to be brave about.",
  "By the summer she moved away, there were only six. The farthest stone had gone under in a flood. I waded out to look for it and found a line of tiny silver fish slipping into the hollow it had left. I went back for my lunch.",
  "I wrote to her that the ford was ruined. A month later she wrote back: “Did you get your feet wet?” I said yes. “Did you mind?” she asked. I sat with that letter until evening, when I realized I hadn’t minded at all.",
  "When she came home, we crossed on six stones and one splash. At the splash, she shut her eyes. I counted seven anyway. On the way back, she took my hand and counted for me. I opened my eyes at six. Some habits are worth keeping."
 ])})
]);

const aisleColumns=[2,5,11,14];
const directions={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
export const libraryCase=(x,z)=>aisleColumns.includes(x)&&z>=3&&z<=7||z===1&&x>=3&&x<=13;
export function libraryShelfNear(scene,player,facing=player?.facing){
 if(scene?.id!=="willowfin-library"||!player)return null;
 const t=scene.tileSize,px=player.x/t,pz=player.y/t,ix=Math.floor(px),iz=Math.floor(pz),dir=directions[facing];
 let best=null;
 for(let z=iz-1;z<=iz+1;z++)for(let x=ix-1;x<=ix+1;x++){
  if(!libraryCase(x,z)||scene.tiles[z]?.[x]!=="J")continue;
  const dx=x+.5-px,dz=z+.5-pz,d=Math.hypot(dx,dz);
  if(d>1.24||d<.15||dir&&(dx*dir[0]+dz*dir[1])/d<.45)continue;
  if(!best||d<best.distance)best={x,z,distance:d,book:LIBRARY_BOOKS[z===1?2:x<8?0:1]};
 }
 return best;
}

export function openLibraryBook(game,book){
 if(!book?.pages?.length||document.querySelector("dialog[open]"))return false;
 game.clearKeys?.();game.mobile?.setMenu?.(false);game.desktopMouse?.release?.();
 const element=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
 const d=element("dialog",null,"game-dialog library-reader");
 const article=element("article",null,"library-paper");
 const title=element("h2",book.title),byline=element("p","By "+book.author,"library-byline");
 const ornament=element("div",book.motif,"library-ornament");ornament.setAttribute("aria-hidden","true");
 title.id="library-book-title";d.setAttribute("aria-labelledby",title.id);
 const view=element("div",null,"library-page");view.setAttribute("aria-live","polite");view.setAttribute("aria-atomic","true");
 const body=element("p"),counter=element("p",null,"library-page-number");view.append(counter,body);
 const controls=element("footer",null,"library-book-controls");
 const button=label=>{const b=element("button",label,"menu-button");b.type="button";return b;};
 const previous=button("← Previous"),next=button("Next →"),close=button("Close book");
 close.setAttribute("aria-label","Close book");
 controls.append(previous,next,close);
 const input=game.mobile?.inputKind,controller=input==="xbox"||input==="playstation";
 const cue=element("p",controller?(input==="xbox"?"LB / RB: turn pages · B: close":"L1 / R1: turn pages · Circle: close"):input==="touch"?"Tap Previous or Next to turn pages":"← / →: turn pages · Esc: close","library-book-cue");
 article.append(ornament,title,byline,view);d.append(article,controls,cue);
 let page=0;
 const paint=()=>{
  body.textContent=book.pages[page];counter.textContent="Page "+(page+1)+" of "+book.pages.length;
  previous.disabled=page===0;next.disabled=page===book.pages.length-1;
  if(document.activeElement===next&&next.disabled||document.activeElement===previous&&previous.disabled)article.focus({preventScroll:true});
 };
 article.tabIndex=-1;
 const seek=delta=>{const dest=page+delta;if(dest<0||dest>=book.pages.length)return;page=dest;paint();};
 const finish=()=>d.close();
 previous.onclick=()=>seek(-1);next.onclick=()=>seek(1);close.onclick=finish;
 d.libraryBookInput={previous:()=>seek(-1),next:()=>seek(1),close:finish};
 d.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();seek(e.key==="ArrowLeft"?-1:1);}});
 d.addEventListener("close",()=>{d.remove();game.clearKeys?.();game.canvas?.focus?.();},{once:true});
 document.body.append(d);d.showModal();paint();article.focus({preventScroll:true});return true;
}
