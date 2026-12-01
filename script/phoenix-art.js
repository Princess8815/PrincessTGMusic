// Responsive miniature of the original root break-the-loop.js scene.
// Keep the original lyric program untouched; use native emoji rather than SVG text.
export function phoenixArtwork({transparent=false,animated=false}={}){
 const scene=document.createElement("span");scene.className="ptg-phoenix-art";scene.setAttribute("role","img");scene.setAttribute("aria-label","Phoenix rising inside a glowing orange ring");
 const style=scene.style;style.cssText="position:relative;display:grid;place-items:center;isolation:isolate;overflow:hidden;width:100%;height:100%;min-width:0;aspect-ratio:1;background:radial-gradient(circle,#371044,#05000d);container-type:inline-size";
 const ring=document.createElement("span");ring.style.cssText="position:absolute;width:64%;aspect-ratio:1;box-sizing:border-box;border:1.6cqw solid orange;border-radius:50%;box-shadow:0 0 16cqw orangered,inset 0 0 14cqw gold";
 if(transparent)style.background="transparent";
 scene.append(ring);
 const sparks=[];
 for(let i=0;i<60;i++){const spark=document.createElement("span");const angle=i*6,radius=(170+Math.sin(i)*90)/5; spark.textContent="✦";spark.style.cssText="position:absolute;left:"+(50+Math.cos(angle)*radius)+"%;top:"+(50+Math.sin(angle)*radius)+"%;transform:translate(-50%,-50%);color:gold;font-size:3.2cqw;line-height:1;text-shadow:0 0 3cqw orange;pointer-events:none";scene.append(spark);sparks.push(spark);}
 const fire=document.createElement("span");fire.textContent="🐦‍🔥";fire.style.cssText="position:relative;z-index:2;font-family:'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif;font-size:36cqw;line-height:1.2;filter:drop-shadow(0 0 9cqw orange);pointer-events:none";scene.append(fire);
 if(animated){let frame=0;const reduced=matchMedia("(prefers-reduced-motion: reduce)");const animate=time=>{if(!scene.isConnected)return;if(!reduced.matches){fire.style.transform="translateY("+Math.sin(time/700)*9+"cqw) scale("+(1+Math.sin(time/300)*.08)+")";ring.style.transform="rotate("+time/20+"deg) scale("+(1+Math.sin(time/500)*.1)+")";sparks.forEach((spark,i)=>{const angle=i*6+time/900,radius=(170+Math.sin(time/400+i)*90)/5;spark.style.left=(50+Math.cos(angle)*radius)+"%";spark.style.top=(50+Math.sin(angle)*radius)+"%";});}frame=requestAnimationFrame(animate);};frame=requestAnimationFrame(animate);}
 return scene;
}
