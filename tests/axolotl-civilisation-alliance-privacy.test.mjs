import test from "node:test";
import assert from "node:assert/strict";
import {mountSoloAlliance} from "../script/axolotl-civilisation-solo-diplomacy.mjs";

const node=()=>({
  children:[], dataset:{}, textContent:"", before(){}, setAttribute(){}, toggleAttribute(){}, append(...children){this.children.push(...children);},
  replaceChildren(...children){this.children=children;}, contains(){return false;},
  addEventListener(){},
});
function mount({active=true}={}){
  const body=node(), button=node(), status=node(), dialog={...node(),open:true,
    querySelector(selector){return selector==="[data-solo-alliance-body]"?body:status;},
  };
  const own={id:"own",name:"Blue Pond",owner:"player",embassyLevel:7,members:["npc1"],wars:[]};
  const away={id:"away",name:"Red Pond",owner:"npc",embassyLevel:8,members:["npc2"],prestige:20,wars:[]};
  const ai={alliances:[own,away],playerAlliance:active?"own":null,incoming:[],plans:[],events:[],tasks:[],
    rivals:[{id:"npc1",name:"Green Gill",tier:9},{id:"npc2",name:"Red Gill",tier:4}]};
  mountSoloAlliance({querySelector:()=>dialog,ownerDocument:{createElement:node,querySelector:()=>button}},{
    state:()=>ai, stats:()=>({prestige:888,townHall:5,troops:999,embassyLevel:7}),
    cities:()=>[],action:()=>({ok:true,message:""}),
  }).render();
  const text=n=>[n.textContent,...n.children.map(text)].filter(Boolean).join(" ");
  return text(body);
}
test("alliance overview exposes membership, not private city levels, force totals or exact capacity",()=>{
  const view=mount();
  assert.match(view,/Blue Pond 2 members/);
  assert.match(view,/Green Gill Leave alliance/);
  assert.match(view,/Red Pond 1 member/);
  assert.doesNotMatch(view,/888|999|Embassy|Town Hall|\d\s*\/\s*\d/);
});
test("private alliance requirement guidance and own controls are still available",()=>{
  const view=mount({active:false});
  assert.match(view,/Found Alliance/);
  assert.match(view,/Joining requires your Embassy level 1/);
});
