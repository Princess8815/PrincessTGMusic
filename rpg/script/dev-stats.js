// Count registered item IDs once. Fish species and recipe counts are separate
// views, not extra items added to the total.
export function catalogStats(world){
 const entries=Object.entries(world?.items??{}),items=world?.items??{},fish=Object.values(world?.life?.fish??{}),raw=new Set(fish.map(f=>f.raw).filter(id=>Object.hasOwn(items,id))),cooked=new Set(fish.map(f=>f.cooked).filter(id=>Object.hasOwn(items,id))),categories={},weapons={},bowKinds={Shortbow:0,Longbow:0,Legacy:0,Other:0},methods={},woodTypes=new Set();let legacy=0,partial=0,unstrung=0,legacyUnstrung=0;
 const title=s=>s.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
 for(const [id,item] of entries){
  const retired=item.status==="Legacy equipment",weapon=item.equipmentSlot==="sword"||item.toolType==="sword"||item.category==="Weapon";
  if(retired)legacy++;if(/_bites_\d+$/.test(id))partial++;
  let category=raw.has(id)?"Raw fish":cooked.has(id)?"Cooked fish":weapon?"Weapons":item.category==="Plant"?"Crops":item.category==="Food"?"Other food":item.category??"Other";
  if(/_bow_u$/.test(id)){category="Unstrung bows";unstrung++;if(retired)legacyUnstrung++;}
  categories[category]=(categories[category]??0)+1;
  if(weapon){const kind=item.weaponClass==="bow"||/_bow$/.test(id)?"Bows":item.weaponClass?title(item.weaponClass):"Original swords";weapons[kind]=(weapons[kind]??0)+1;
   if(kind==="Bows"){const key=retired?"Legacy":item.bowKind==="short"?"Shortbow":item.bowKind==="long"?"Longbow":"Other";bowKinds[key]++;if(item.woodType&&!retired)woodTypes.add(item.woodType);}
  }
 }
 for(const f of fish){const method=title(f.method??"rod");methods[method]=(methods[method]??0)+1;}
 const recipeCounts={};for(const r of Object.values(world?.recipes??{}))if(r)recipeCounts[r.skill]=(recipeCounts[r.skill]??0)+1;
 const distinctFish=new Set(fish.filter(f=>Object.hasOwn(items,f.raw)).map(f=>f.raw)).size;
 return {total:entries.length,legacy,partial,active:entries.filter(([id,i])=>i.status!=="Legacy equipment"&&!/_bites_\d+$/.test(id)).length,categories,weapons,bowKinds,unstrung,legacyUnstrung,woodTypes:woodTypes.size,fishSpecies:distinctFish,fishRecords:fish.length,rawFish:raw.size,cookedFish:cooked.size,methods,recipeCounts,monsters:Object.keys(world?.monsters??{}).length};
}
export function renderDevStats(root,world){
 const s=catalogStats(world),doc=root.ownerDocument,number=n=>n.toLocaleString();
 function make(tag,txt){const e=doc.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;}
 const summary=make("div");summary.className="dev-stats-summary";
 for(const [label,value] of [["Unique item IDs",s.total],["Non-legacy, excluding partial meals",s.active],["Fish species",s.fishSpecies],["Weapons",s.categories.Weapons??0],["Active bow wood types",s.woodTypes],["Monster definitions",s.monsters]]){const box=make("div");box.append(make("strong",number(value)),make("span",label));summary.append(box);}
 function section(label,rows){const panel=make("section");panel.className="dev-stats-section";panel.append(make("h3",label));const list=make("dl");for(const [key,value] of rows){list.append(make("dt",key),make("dd",number(value)));}panel.append(list);return panel;}
 const grid=make("div");grid.className="dev-stats-grid";
 grid.append(section("Item breakdown (exclusive)",Object.entries(s.categories).sort((a,b)=>b[1]-a[1])),section("Weapon breakdown",Object.entries(s.weapons).sort((a,b)=>b[1]-a[1])),section("Bow breakdown",[...Object.entries(s.bowKinds),["Unstrung bows",s.unstrung],["Legacy unstrung bows (included)",s.legacyUnstrung]]),section("Fish breakdown",[["Unique species",s.fishSpecies],["Raw fish items",s.rawFish],["Cooked fish items",s.cookedFish],...Object.entries(s.methods).map(([k,v])=>[k+" species records",v])]),section("Catalog details",[["Legacy items (included)",s.legacy],["Partial meal variants (included)",s.partial],...Object.entries(s.recipeCounts).map(([k,v])=>[k+" recipes",v])]));
 root.replaceChildren(summary,grid,make("p","Counts reflect the currently loaded game catalog. Legacy and not-yet-obtainable items are included in the total; fish and weapon detail tables are subsets, not additional items."));
}
