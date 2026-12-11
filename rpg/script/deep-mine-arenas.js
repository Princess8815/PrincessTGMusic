// Boss chambers are themed individually. The middle lane remains clear for
// entering the arena, dodging attacks, and reaching the exit stairs.
const arenas=[
 ["roost",0x51404d,0x9d6680,"stalactite",2,1],["warrens",0x715741,0xb48c61,"burrow",1,3],["copper foundry",0x634438,0xc87f45,"forge",3,0],["webbed nest",0x4c3648,0xd7a2be,"web",2,2],["iron forge",0x434b55,0xb0bac4,"forge",0,3],["crystal grotto",0x344e69,0x77d6e8,"crystal",3,1],["mirror sanctum",0x505b6e,0xc4e1f0,"mirror",1,2],["obsidian dueling hall",0x35303c,0xad805c,"banner",0,0],["nickel tunnels",0x546049,0x9cbd80,"burrow",3,3],["seal chamber",0x585045,0xe0b76e,"rune",1,0],["platinum engine",0x586878,0xbfe9f0,"forge",2,3],["frozen cavern",0x41667f,0xacebff,"ice",3,2],["titanium crucible",0x454e61,0x8ba9cf,"forge",1,1],["echo nest",0x493962,0xb38ade,"web",0,2],["archmage observatory",0x30535a,0x8cf4dd,"rune",2,0],["colossus vault",0x3b5947,0xa1c382,"crystal",3,0],["hollow choir",0x4d3b62,0xddbcf7,"pillar",1,3],["runite bastion",0x463a6c,0xa48ce8,"banner",0,1],["dragon lair",0x50385f,0xffa46c,"crystal",2,2],["abyssal throne",0x33263d,0xe6a3fb,"throne",0,0]
];
export function arenaFor(f){const a=arenas[f/5-1];return a?{name:a[0],base:a[1],accent:a[2],style:a[3],shape:a[4],inset:a[5]}:null;}
export function carveArena(grid,a,cx,gateY){if(!a)return;const w=grid[0].length;for(let y=1;y<gateY;y++)for(let x=1;x<w-1;x++){if(Math.abs(x-cx)<=3)continue;if(Math.abs(x-cx)>9){grid[y][x]="#";continue;}const edge=Math.min(x,w-1-x);if((a.shape===1&&edge<=Math.max(0,3-y))||(a.shape===2&&edge<=Math.abs(y-4)-1)||(a.shape===3&&edge===1&&(y===1||y===gateY-1)))grid[y][x]="#";}
 // Side alcove columns, never in the central combat lane or blocking the stairs.
 for(const x of [5,w-6])for(const y of [3+(a.inset%2),6])if(Math.abs(x-cx)>3&&grid[y]?.[x]===":")grid[y][x]="#";
}
export function drawArenaTile(add,w,x,z,y,t){const a=w.deepArena;if(!a||z<(a.y0??1)||z>=(a.y1??w.deepGateY)||x<(a.x0??1)||x>=(a.x1??w.width-1)||t!==":")return;const xx=x+.5,zz=z+.5,edge=x<=(a.x0??3)+1||x>=(a.x1??w.width-4)-2;
 const cx=(a.centerX??12)+.5,cz=(a.centerY??6)+.5,dist=Math.hypot(xx-cx,zz-cz);
 if(dist<3.5)add("box",dist>2.8?a.accent:a.base,xx,y+.013,zz,.995,.018,.995);
 if(dist>=3.5&&dist<4.6){add("box",a.base,xx,y+.013,zz,.995,.020,.995);if((x+z)%3===0)add("box",a.accent,xx,y+.026,zz,.22,.012,.22,Math.PI/4);}
 else if((x+z)%4===0)add("box",a.base,xx,y+.009,zz,.82,.012,.82,Math.PI/4);
 if(!edge||z%2!==0)return;
 const c=a.accent,b=a.base;
 if(a.style==="stalactite"){add("cone",b,xx,y+2.5,zz,.45,1.4,.48,0,Math.PI);add("rock",c,xx,y+.22,zz,.42,.44,.38);}
 else if(a.style==="burrow"){add("rock",b,xx,y+.22,zz,.83,.42,.76);add("box",0x241f21,xx,y+.02,zz,.48,.015,.50);}
 else if(a.style==="forge"){add("box",b,xx,y+.23,zz,.70,.46,.66);add("box",c,xx,y+.48,zz,.48,.08,.40);add("glow-ball",c,xx,y+.63,zz,.20,.20,.20);}
 else if(a.style==="web"){for(let i=0;i<5;i++)add("box",c,xx,y+1.4,zz,.025,1.3,.025,0,(i-2)*.42);}
 else if(a.style==="crystal"||a.style==="ice"){for(let i=0;i<3;i++)add("rock-"+(i+1),c,xx+(i-1)*.19,y+.28+i*.15,zz,.22,.56+i*.30,.25,0,(i-1)*.28);}
 else if(a.style==="mirror"){add("box",b,xx,y+.72,zz,.68,1.44,.18);add("box",c,xx,y+.75,zz+.11,.49,1.12,.03);}
 else if(a.style==="banner"){add("box",b,xx,y+.75,zz,.12,1.5,.12);add("box",c,xx,y+1.18,zz,.64,.72,.07);}
 else if(a.style==="rune"){add("box",b,xx,y+.24,zz,.61,.48,.61);add("glow-ball",c,xx,y+.72,zz,.22,.30,.22);}
 else if(a.style==="pillar"){add("cylinder",b,xx,y+.95,zz,.36,1.9,.36);add("glow-ball",c,xx,y+2.0,zz,.29,.29,.29);}
 else if(a.style==="throne"){add("box",b,xx,y+.38,zz,.78,.76,.77);add("box",c,xx,y+1.04,zz-.28,.67,1.25,.18);}
}
