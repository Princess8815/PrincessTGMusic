// Preserve the material tier while showing the actual water level in a cutaway.
const metals=["#818f84","#bfcbd1","#b86f48","#b18a4d","#87919a","#a5b6c4","#b4bcc5","#d2b04c","#c3c5af","#d7e1e5","#e8ebf5","#8798b2","#7ebdc9","#83ab65","#689ad3","#d2a2e2"];
export function waterFraction(capacity,remaining){return Number.isFinite(capacity)&&capacity>0&&Number.isFinite(remaining)?Math.max(0,Math.min(1,remaining/capacity)):0;}
export function wateringCanSource(tool,remaining){
 const ratio=waterFraction(tool?.capacity,remaining),tier=Math.max(1,Math.min(16,Math.floor(tool?.tier)||1)),metal=metals[tier-1];
 // Quantize the artwork (not the numeric gauge) to bound canvas image cache size.
 const fill=ratio===0?0:Math.max(1,Math.round(ratio*20))/20,level=51-fill*27;
 const water=fill?'<g clip-path="url(#tank)"><path fill="#4ba9d6" d="M16 '+level+' Q23 '+(level-2)+' 30 '+level+' T44 '+level+' L44 54 H16Z"/><path d="M18 '+level+' Q24 '+(level-2)+' 30 '+level+' T42 '+level+'" fill="none" stroke="#c3efff" stroke-width="1.7"/></g>':"";
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="tank"><rect x="19" y="24" width="24" height="27" rx="4"/></clipPath></defs><g stroke="#35434a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M17 26Q5 18 5 34Q5 45 19 43" fill="none" stroke="'+metal+'" stroke-width="6"/><path d="M23 20Q20 5 33 5Q47 5 44 23" fill="none" stroke="'+metal+'" stroke-width="5"/><path d="M43 35 54 17 60 20 48 44Z" fill="'+metal+'"/><path d="m52 15 9 5" stroke="'+metal+'" stroke-width="5"/><rect x="15" y="20" width="32" height="35" rx="7" fill="'+metal+'"/><ellipse cx="31" cy="21" rx="12" ry="4" fill="#42545b"/><rect x="19" y="24" width="24" height="27" rx="4" fill="#263f49"/>'+water+'<rect x="19" y="24" width="24" height="27" rx="4" fill="none" stroke="'+metal+'" stroke-width="1.5"/><path d="M22 27v19" stroke="#fff" stroke-opacity=".3" fill="none"/></g></svg>';
 return "data:image/svg+xml,"+encodeURIComponent(svg);
}
