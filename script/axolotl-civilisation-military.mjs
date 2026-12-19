import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=2";

// Classic Evony Age I figures; roster values are not applied to the village economy.
export const TROOPS = Object.freeze([
  ["Worker","Support",5,10,100,180,10,200,2,1,50],
  ["Warrior","Infantry",50,50,200,200,20,20,3,1,25],
  ["Scout","Support",20,20,100,3000,20,5,5,1,100],
  ["Pikeman","Infantry",150,150,300,300,50,40,6,1,150],
  ["Swordsman","Infantry",100,250,350,275,30,30,7,1,225],
  ["Archer","Ranged",120,50,250,250,1200,25,9,2,350],
  ["Cavalry","Mounted",250,180,500,1000,100,100,18,3,500],
  ["Cataphract","Mounted",350,350,1000,750,80,80,35,6,1500],
  ["Transporter","Support",10,60,700,150,10,5000,10,4,1000],
  ["Ballista","Siege",450,160,320,100,1400,35,50,5,3000],
  ["Battering Ram","Siege",250,160,5000,120,600,45,100,10,4500],
  ["Catapult","Siege",600,200,480,80,1500,75,250,8,6000]
].map(([name,role,attack,defense,hp,speed,range,load,food,population,seconds]) =>
  Object.freeze({name:"Axolotl " + name,role,attack,defense,hp,speed,range,load,food,population,seconds})));

export function mountMilitary(root) {
  const list = root.querySelector?.("[data-troop-list]");
  const details = root.querySelector?.("[data-troop-detail]");
  if (!list || !details) return;
  const doc = root.ownerDocument;
  const el = (tag, text) => {
    const node = doc.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const number = new Intl.NumberFormat("en-US");
  const buttons = TROOPS.map((troop, index) => {
    const button = el("button",troop.name);
    button.type = "button";
    button.addEventListener("click",() => select(index));
    return button;
  });
  function select(index) {
    const unit = TROOPS[index], stats = el("dl");
    for (const [label, value] of [
      ["Attack",unit.attack],["Defense",unit.defense],["HP",unit.hp],["Speed",unit.speed],
      ["Range",unit.range],["Load",unit.load],["Food upkeep",unit.food],["Population",unit.population],
      ["Base train time",durationLabel(unit.seconds)],
    ]) {
      const entry = el("div");
      entry.append(el("dt",label),el("dd", typeof value === "number" ? number.format(value) : value));
      stats.append(entry);
    }
    buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(i === index)));
    details.replaceChildren(el("h3",unit.name),el("p",unit.role),stats);
  }
  list.replaceChildren(...buttons);
  select(0);
}
