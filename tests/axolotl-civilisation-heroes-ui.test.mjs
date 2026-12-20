import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {heroLoyaltyRewardQuote} from "../script/axolotl-civilisation-hero-loyalty.mjs";
import {HERO_IDS,hireHero,innRecruitChoices} from "../script/axolotl-civilisation-heroes.mjs";
import {mountTavern} from "../script/axolotl-civilisation-heroes-ui.mjs";

class Element {
  children=[]; dataset={}; style={}; attrs={}; listeners={};
  constructor(tag){this.tag=tag;}
  append(...children){this.children.push(...children);}
  setAttribute(k,v){this.attrs[k]=v;}
  getAttribute(k){return this.attrs[k];}
  addEventListener(k,fn){this.listeners[k]=fn;}
  querySelectorAll(tag){return this.children.filter(child=>child.tag===tag);}
}

test("Feasting Hall reveals hero controls on demand while the gift timer updates and the Inn stays a three-card list",()=>{
  let now=600_000;
  const state=restoreCivilisation({economyVersion:17,buildings:{tavern:1},city:{base:{townHall:1,tavern:1},levels:{feastingHall:3}},resources:{gold:5000}},now);
  const scope="test-city", hired=innRecruitChoices(state,now,scope)[0];
  assert.ok(hireHero(state,hired,scope,{rotating:true}));
  state.resources.gold=5000;
  const roster=new Element("section"), intro=new Element("p"), title=new Element("h2");
  const root={ownerDocument:{createElement:tag=>new Element(tag)},querySelector:selector=>({"[data-civ-heroes]":roster,"[data-tavern-intro]":intro,"[data-hero-dialog-title]":title})[selector]};
  const records={[hired]:{rewardedAt:now,loyalty:75}};
  const ui=mountTavern(root,{recruitChoices:at=>innRecruitChoices(state,at,scope),loyalty:id=>heroLoyaltyRewardQuote(state,records,id,now)});
  ui.setMode("hall");ui.render(state,false,now);
  assert.equal(roster.dataset.mode,"hall");
  assert.equal(roster.children.filter(card=>!card.hidden).length,1);
  const [,toggle,details]=roster.children[HERO_IDS.indexOf(hired)].children;
  const [,gift]=toggle.children;
  assert.equal(toggle.getAttribute("aria-expanded"),"false");
  assert.equal(details.hidden,true);
  assert.equal(gift.textContent,"Gift in 15:00");
  now+=1000;ui.render(state,false,now);
  assert.equal(gift.textContent,"Gift in 14:59");
  toggle.listeners.click();
  assert.equal(toggle.getAttribute("aria-expanded"),"true");
  assert.equal(details.hidden,false);
  assert.match(details.children[0].textContent,/Politics/);
  assert.match(details.children[1].textContent,/XP/);
  assert.equal(details.children[3].disabled,true);
  now+=899_000;ui.render(state,false,now);
  assert.equal(details.hidden,false);
  assert.equal(gift.hidden,true);
  assert.equal(details.children[3].disabled,false);
  ui.setMode("inn");ui.render(state,false,now);
  const offered=roster.children.filter(card=>!card.hidden);
  assert.equal(offered.length,3);
  assert.ok(offered.every(({children:[name,toggle,details]})=>!name.hidden&&toggle.hidden&&!details.hidden&&!details.children[4].hidden));
});
