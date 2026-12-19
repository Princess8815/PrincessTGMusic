import {sitcomBlocking} from "./tv-comedy-blocking.js";
import {ACTING_SETS} from "./tv-comedy-stage.js";
// Director's shot list keyed to the original mix, in seconds. No changes to audio timing.
const cuts={"permit":[[0,"yard","wide"],[31,"map","insert"],[63,"water","right"],[113,"permit","left"],[165,"cart","insert"],[198,"sign","insert"],[234,"sign","wide"],[290,"bridge","insert"],[459,"cart","wide"],[565,"cart","insert"],[596,"bridge","wide"],[689,"bakery","left"],[749,"water","insert"],[978,"bridge","insert"],[998,"pots","wide"],[1096,"sign","insert"],[1180,"bun","left"],[1298,"door","right"],[1459,"cart","insert"],[1576,"pots","wide"],[1680,"sign","insert"],[1755,"bridge","wide"]],"keyboard":[[0,"door","right"],[31,"keyboard","wide"],[86,"bun","insert"],[95,"keyboard","insert"],[198,"printer","insert"],[294,"lost","wide"],[397,"terminal","insert"],[495,"lost","right"],[525,"terminal","insert"],[598,"bell","insert"],[697,"phone","right"],[796,"terminal","insert"],[877,"run","wide"],[909,"water","insert"],[997,"lost","insert"],[1097,"keyboard","wide"],[1247,"tickets","insert"],[1282,"door","right"],[1296,"footprint","insert"],[1398,"keyboard","left"],[1441,"run","wide"],[1533,"terminal","insert"],[1598,"footprint","insert"],[1764,"printer","insert"]],"hotel":[[0,"bucket","wide"],[37,"bucket","insert"],[95,"frog","right"],[120,"water","insert"],[195,"bucket","wide"],[297,"blanket","left"],[304,"train","wide"],[484,"crowd","wide"],[520,"desk","right"],[680,"desk","insert"],[797,"blanket","left"],[851,"rain","wide"],[896,"gutter","wide"],[1003,"bucket","insert"],[1099,"blanket","right"],[1173,"clock","insert"],[1198,"bun","left"],[1235,"crowd","wide"],[1263,"door","right"],[1316,"kettle","insert"],[1349,"cart","wide"],[1398,"buffet","insert"],[1497,"buffet","wide"],[1564,"toast","insert"],[1597,"crowd","wide"],[1664,"train","wide"],[1696,"guestbook","insert"],[1725,"train","wide"],[1760,"guestbook","left"]]};

export function sitcomShotAt(set,seconds){
 const list=cuts[set]??cuts.permit;
 let lo=0,hi=list.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(list[mid][0]<=seconds)lo=mid+1;else hi=mid;}
 const [start,action,shot]=list[Math.max(0,lo-1)];
 return {start,action,shot};
}
const S="http://www.w3.org/2000/svg";
function add(root,type,attrs={}){const n=document.createElementNS(S,type);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);root.append(n);return n;}
const title={
 yard:"THE FRONT YARD",map:"THE COUNCIL'S MAP",water:"IN THE PUDDLE",permit:"THE PERMIT",cart:"THE BAKERY CART",sign:"WILLOWFIN DRY ROUTE",bridge:"THE BRIDGE",bakery:"MISS RIPPLE'S BAKERY",pots:"A LITTLE BEND",bun:"THE BERRY BUNS",door:"A KNOCK AT THE DOOR",
 keyboard:"BYTE SHOP",printer:"THE PRINTER",lost:"LOST & FOUND",terminal:"PRESS ANY GILL",bell:"THE LOST BELL",phone:"THE URGENT CALL",run:"THE RUNNER",tickets:"TWO SEATS",footprint:"A HUMAN FOOTPRINT?",
 bucket:"GRAND BUCKET HOTEL",frog:"GARY CHECKS IN",blanket:"SOMEWHERE WARM",train:"WILLOWFIN STATION",crowd:"THE NEW ARRIVALS",desk:"RECEPTION",rain:"THE STORM",gutter:"THE LEAK",clock:"THE STATION CLOCK",kettle:"PUT THE KETTLE ON",buffet:"THE MORNING ASSORTMENT",toast:"NO GRADES FOR TOAST",guestbook:"THE GUESTBOOK"
};
const palettes={permit:['#17465d','#afe2d0','#24564c','#88a66b','#62464b','#f5d5a1'],keyboard:['#15243d','#597c8d','#233747','#53556b','#713d47','#ffcfa5'],hotel:['#262c53','#d6a0a3','#42516a','#7f9a9e','#713f57','#f4c29e']};
export function buildSitcomBackdrop(art,set){
 const [top,light,hill,green,trim,plaster]=palettes[set]??palettes.permit;
 const defs=add(art,"defs"),uid="gg-"+set;
 const g=(id,a,b)=>{const gradient=add(defs,"linearGradient",{id:uid+id,x2:0,y2:1,gradientUnits:"objectBoundingBox"});add(gradient,"stop",{offset:0,"stop-color":a});add(gradient,"stop",{offset:1,"stop-color":b});};
 g("sky",top,light);g("grass",green,hill);g("wall",plaster,trim);g("water","#60c7c9",top);
 const url=id=>"url(#"+uid+id+")";
 const back=add(art,"g");
 back.innerHTML=`<rect width="700" height="420" fill="${url("sky")}"/><circle cx="578" cy="91" r="66" fill="#ffe0b1" opacity=".13"/><circle cx="578" cy="91" r="51" fill="#ffdcab" opacity=".22"/><circle cx="578" cy="91" r="37" fill="#fff1cb"/>
 <path d="M0 153Q94 76 198 154T400 142Q504 90 700 145V420H0Z" fill="${hill}" opacity=".45"/><path d="M0 189Q82 120 211 181T414 173Q552 133 700 177V420H0Z" fill="${hill}"/><rect y="233" width="700" height="187" fill="${url("grass")}"/>`;
 for(let i=0;i<25;i++){const x=(i*139+23)%701,y=224-i%7*7;add(back,"path",{d:`M${x} ${y}q-2-15 -6-22m6 22q4-18 9-26m-9 26q9-12 13-13`,stroke:i%2?green:hill,fill:"none","stroke-width":2,opacity:.65});}
 if(set==="keyboard"){
  back.insertAdjacentHTML("beforeend",`<rect x="23" y="39" width="654" height="271" rx="11" fill="${url("wall")}" stroke="#231d32" stroke-width="9"/><path d="M28 90H672M28 186H672M28 270H672" stroke="${trim}" stroke-width="4" opacity=".58"/><rect x="52" y="111" width="140" height="112" rx="10" fill="#1e354f" stroke="#513749" stroke-width="8"/><path d="M58 119L154 119L60 184Z" fill="#71d6db" opacity=".22"/><path d="M123 112V223M51 166H192" stroke="#b68771" stroke-width="7"/><rect x="497" y="103" width="140" height="126" rx="7" fill="#322b42"/><path d="M499 143H636M499 184H636" stroke="#a57e80" stroke-width="5"/><g fill="#79d3c0"><rect x="513" y="113" width="37" height="25" rx="4"/><rect x="575" y="152" width="48" height="27" rx="4"/><rect x="531" y="196" width="40" height="25" rx="4"/></g><path d="M195 40H495L470 94H218Z" fill="#232946" stroke="#f8be91" stroke-width="3"/><text x="345" y="76" text-anchor="middle" fill="#aef5e1" font-size="27" font-weight="900" letter-spacing="6">BYTE SHOP</text><path d="M5 312H695L671 355H24Z" fill="#894f50" stroke="#513144" stroke-width="6"/>`);
 }else if(set==="hotel"){
  back.insertAdjacentHTML("beforeend",`<path d="M0 273H700V420H0Z" fill="#6e6579"/><path d="M0 321H700M0 359H700M0 401H700M100 274l-30 146m132-146-18 146m133-146v146m119-146 19 146m102-146 37 146" fill="none" stroke="#b0989d" stroke-width="2" opacity=".45"/>
  <rect x="54" y="97" width="592" height="194" rx="6" fill="${url("wall")}" stroke="#59374e" stroke-width="8"/><path d="M39 107L89 59H603L663 107Z" fill="#85546e" stroke="#472e4f" stroke-width="8"/><path d="M73 93H625M89 76H607" stroke="#b47c8a" stroke-width="4"/>
  <g fill="#e4a78e" stroke="#704759" stroke-width="6"><path d="M106 269V169Q144 137 182 169v100Z"/><path d="M516 269V169Q554 137 592 169v100Z"/></g>
  <g stroke="#fee0aa" stroke-width="6" fill="none"><path d="M113 184h62m-31-29v105M523 184h62m-31-29v105"/></g>
  <path d="M246 289v-91Q246 154 285 143h130q39 11 39 55v91" fill="#37364e" stroke="#edc393" stroke-width="8"/>
  <path d="M261 208H439M270 216v56m162-56v56" stroke="#996c73" stroke-width="4"/><ellipse cx="350" cy="296" rx="173" ry="25" fill="#492d4a" opacity=".32"/>
  <path d="M226 110h248l-13 39H239Z" fill="#3d3a58" stroke="#f0be90" stroke-width="4"/>
  <text x="350" y="137" text-anchor="middle" font-size="17" letter-spacing="3" font-weight="900" fill="#ffdeac">GRAND BUCKET HOTEL</text>
  <path d="M258 291H443L467 330H233Z" fill="#bc8184" stroke="#59374e" stroke-width="4"/><path d="M240 316H461" stroke="#efb9a0" stroke-width="3"/>
  <g fill="#ffc885"><circle cx="217" cy="212" r="9"/><circle cx="483" cy="212" r="9"/></g>`);
 }else{
  back.insertAdjacentHTML("beforeend",`<path d="M-15 329Q119 237 241 278T476 291L730 343V440H-15Z" fill="#d9bb91"/><path d="M-15 343Q119 249 241 293T476 303L730 360" fill="none" stroke="#e9cfab" stroke-width="3" opacity=".7"/><path d="M52 318Q151 274 261 314Q354 364 240 374Q82 400 43 351Q28 332 52 318Z" fill="${url("water")}" stroke="#96d9c7" stroke-width="5"/><path d="M65 345Q120 328 156 337m37 24q66 -8 85 -28" stroke="#e5f7db" fill="none" opacity=".6" stroke-width="3"/><path d="M442 228V129L543 67L647 127V227Z" fill="${url("wall")}" stroke="#542f48" stroke-width="5"/><path d="M420 139L541 64L666 135L651 148L541 86L435 150Z" fill="${trim}" stroke="#48263c" stroke-width="5"/><rect x="516" y="162" width="49" height="74" rx="8" fill="#5d3e50"/><rect x="464" y="155" width="33" height="33" rx="4" fill="#ffdfa0"/><rect x="588" y="155" width="33" height="33" rx="4" fill="#ffdfa0"/>`);
  for(let i=0;i<13;i++){let x=(i*113+21)%697,y=275+(i*23)%128;add(back,"circle",{cx:x,cy:y,r:2+i%4,fill:i%2?"#ffcb95":"#f5a8a7",opacity:.66});}
 }
 const atmosphere=add(art,"g",{"pointer-events":"none",opacity:.48});
 for(let i=0;i<15;i++)add(atmosphere,"circle",{cx:(i*83+25)%700,cy:(i*37+13)%279,r:1+i%3,fill:"#fff0c0",opacity:.23+i%4*.12});
 return atmosphere;
}

const icons={
 map:'<path d="M-91-53L-33-69 28-47 88-66V64L27 79-33 63-91 77Z" fill="#efcea1"/><path d="M-74 15Q-16-35 65 22M-59 36Q2-11 69 43" fill="none" stroke="#ad714f" stroke-width="7"/><path d="M-37-8Q-7-36 27-5T25 28Q-23 37-37-8Z" fill="#62b9bd"/><path d="M-33-65V62M28-48V76" stroke="#b48666" opacity=".5"/>',
 sign:'<path d="M-16-12h14v95h-14z" fill="#825653"/><path d="M-108-64H65L109-15L65 27H-108Z" fill="#488f87"/><path d="M-96-54H60L94-15L60 16H-96Z" fill="none" stroke="#e2d9a4" stroke-width="3"/><text x="-83" y="-12" font-size="25" fill="#fff0bd" stroke="none" font-weight="900">DRY ROUTE</text>',
 permit:'<rect x="-64" y="-82" width="128" height="161" rx="7" fill="#f4d7a7"/><path d="M-38-40H41M-38-16H30M-38 9H47M-38 29H20" stroke="#ab795d" fill="none" stroke-width="4"/><circle cx="38" cy="50" r="18" fill="#c95e71"/><path d="M30 50l6 5 9-10" fill="none" stroke="#ffe7c0" stroke-width="3"/>',
 cart:'<path d="M-113-44H58L45 21H-89Z" fill="#b87657"/><path d="M-98-29H54M-92-12H49M55-37h35l19-17" fill="none" stroke="#efd198" stroke-width="5"/><circle cx="-57" cy="30" r="29" fill="#5b4148"/><circle cx="28" cy="30" r="29" fill="#5b4148"/><g stroke="#d39970" stroke-width="4"><path d="M-81 30h48m-24-24v48M4 30h48M28 6v48"/></g>',
 bridge:'<path d="M-130 36Q-9-27 130 36V72H-130Z" fill="#6ac8c4"/><path d="M-109 40Q1-67 108 40" fill="none" stroke="#af775a" stroke-width="18"/><path d="M-111 8Q0-98 111 8M-91-9v28m44-58v34m47-49v33m48-19v34m42-1v26" fill="none" stroke="#dda883" stroke-width="8"/>',
 terminal:'<rect x="-112" y="-80" width="224" height="131" rx="13" fill="#24364f"/><rect x="-95" y="-64" width="190" height="95" rx="8" fill="#2b666b"/><path d="M-75-42h17m-17 17h80m-80 18h113m-113 18h59" fill="none" stroke="#a3f3db" stroke-width="5"/><path d="M-19 52v19h38V52m-70 23h102" fill="none" stroke="#778a97" stroke-width="11"/>',
 keyboard:'<path d="M-104-27H96l21 59h-234Z" fill="#b3a5b7"/><path d="M-84-11h170M-86 2h180M-89 15h188" stroke="#4d4560" stroke-dasharray="11 8" stroke-width="8"/>',
 printer:'<rect x="-109" y="-39" width="218" height="76" rx="11" fill="#596780"/><path d="M-71-24v-50h139v50" fill="#f6e2bd"/><path d="M-79 19H79v48H-79Z" fill="#25364a"/><circle cx="79" cy="-16" r="6" fill="#9fe1b1"/>',
 lost:'<path d="M-107-31H107l-18 97H-89Z" fill="#aa7459"/><g fill="#efba7e"><path d="M-72-29v-45h40v45M26-29v-43h39v43"/></g><text x="0" y="28" text-anchor="middle" font-size="23" fill="#fff1c5" stroke="none" font-weight="900">LOST + FOUND</text>',
 phone:'<rect x="-71" y="-25" width="142" height="71" rx="13" fill="#c86d78"/><circle r="23" cy="9" fill="#f5cfaa"/><path d="M-88-32Q-46-103 39-70Q80-54 88-31L55-13L31-37Q-5-54-38-36L-56-13Z" fill="#d68d8a"/>',
 footprint:'<path d="M-66 76L-77-58 54-78 72 63Z" fill="#f1cea3"/><path d="M-16 47Q-47 36-19 8Q-5-1-12-19Q-34-59 3-57Q38-59 35-31Q31-12 15 3Q10 20 9 40Q3 55-16 47Z" fill="#ad775c"/><circle cx="22" cy="-64" r="9" fill="#ad775c"/>',
 bucket:'<path d="M-100-39Q-80-114 0-118Q80-113 100-39" fill="none" stroke="#a7b9b7" stroke-width="9"/><path d="M-102-37H102L68 70Q0 99-68 70Z" fill="#87aeb2"/><ellipse cy="-36" rx="102" ry="20" fill="#d7dcdc"/><ellipse cy="-31" rx="81" ry="13" fill="#77c6c7"/><path d="M-58-11L-41 63M48-7L38 68" stroke="#b3c9c9" stroke-width="11"/>',
 train:'<path d="M-152 47h304m-306 14h310" stroke="#bb9a91" stroke-width="5"/><path d="M-132 13v-69h172l27 18h54v51Z" fill="#597787"/><path d="M-142-59H37V-74H-142Zm181 17h23v-30H39z" fill="#c87574"/><path d="M-110-43h37v26h-37zm63 0h34v26h-34z" fill="#ffe2a5"/><circle cx="-94" cy="24" r="17" fill="#344758"/><circle cx="83" cy="24" r="17" fill="#344758"/>',
 kettle:'<path d="M-57-39q40-46 78-4m15 23q78-14 50 44q-8 11-35 9M-42 1l-50-23 31 45" fill="none" stroke="#be7794" stroke-width="11"/><path d="M-61 18Q-60-35 0-35Q55-35 62 18Q58 65 0 65Q-57 65-61 18Z" fill="#cb839a"/><ellipse cy="-35" rx="26" ry="9" fill="#ebb0ad"/>',
 buffet:'<path d="M-141-8H141V55H-141Z" fill="#b65872"/><path d="M-141-8H141M-121 63V81m242-18v18" stroke="#f6bd9b" stroke-width="8"/><ellipse cx="-88" cy="-18" rx="27" ry="10" fill="#f2cea4"/><ellipse cx="-88" cy="-24" rx="23" ry="9" fill="#cb9158"/><ellipse cx="-16" cy="-22" rx="25" ry="17" fill="#fff0bd"/><path d="M23-11l22-37 31 39Z" fill="#f5c76f"/><path d="M96-12q-20-9-9-28q6-14 22 1q22-5 17 10q-10 18-30 17Z" fill="#a6ba74"/>',
 bun:'<ellipse cy="28" rx="98" ry="26" fill="#e3cbad"/><path d="M-73 22Q-79-27-25-42Q29-56 65-17Q82 21 26 39Q-41 47-73 22Z" fill="#d59862"/><path d="M-50 0Q-46-23-19-25M-9 4Q6-19 25-14M26 14Q37-3 51 0" fill="none" stroke="#ffdd9e" stroke-width="7"/><g fill="#a44373"><circle cx="-35" cy="12" r="9"/><circle cx="11" cy="-11" r="8"/><circle cx="47" cy="14" r="9"/></g>',
 door:'<path d="M-76 83V-74Q-75-92-52-92H50Q75-91 76-74V83Z" fill="#d9b095"/><path d="M-57 83V-66H58V83Z" fill="#a05b61"/><circle cx="39" cy="7" r="8" fill="#fbcb87"/>',
 guestbook:'<path d="M-113-63Q-50-77 0-47Q49-77 113-63v118Q51 43 0 69Q-55 43-113 55Z" fill="#f4d6b1"/><path d="M0-47V69M-91-35q39-5 72 12m-72 10q39-5 72 12m-72 10q39-5 72 12m38-44q36-13 72-12M19 0q36-13 72-12m-72 35q36-13 72-12" fill="none" stroke="#b87f6d" stroke-width="3"/>',
};
const shapes={yard:"map",water:"bucket",pots:"permit",bakery:"bun",bell:"kettle",run:"lost",tickets:"permit",frog:"bucket",blanket:"guestbook",desk:"terminal",crowd:"buffet",rain:"bucket",gutter:"bucket",clock:"phone",toast:"bun"};
const special={
 water:'<path d="M-72 31Q-32-9-20-58Q-8-2 0 0Q25-78 36-69Q29-21 69 11Q91 29 57 49Q-37 70-72 31Z" fill="#70ddd4"/><path d="M-53 35Q1 62 52 31" fill="none" stroke="#e8ffff" stroke-width="4"/>',
 pots:'<path d="M-89 0H-21l-11 59h-45ZM22 0H90L77 59H32Z" fill="#c98b70"/><path d="M-54 0v-63m-1 46q-30-46-37-24m37 19q26-44 41-32M55 0v-65m0 48q-25-45-38-26m38 24q24-41 36-28" fill="none" stroke="#769b77" stroke-width="8"/><g fill="#ffc6b8"><circle cx="-54" cy="-65" r="14"/><circle cx="55" cy="-66" r="14"/></g>',
 bell:'<path d="M-80 53Q-46 15-47-21Q-41-76 0-79Q44-75 47-20Q47 21 80 53Z" fill="#d9a85d"/><ellipse cy="52" rx="81" ry="13" fill="#f3c987"/><circle cy="64" r="13" fill="#b77854"/>',
 tickets:'<g transform="rotate(-10)"><path d="M-106-42H106v27q-22 0-22 18t22 18v27H-106V21q21 0 21-18t-21-18Z" fill="#f3d69e"/><path d="M54-39v85" stroke="#b97b70" stroke-dasharray="4 4"/><text x="-60" y="14" stroke="none" fill="#79546c" font-weight="900" font-size="27">ADMIT TWO</text></g>',
 clock:'<circle r="71" fill="#edc598"/><circle r="57" fill="#fdf0c9"/><path d="M0-45v8M0 38v9M-45 0h8m75 0h9m-45 0v-25m0 25l28 13" fill="none" stroke="#805b69" stroke-width="5"/>',
 frog:'<ellipse cy="61" rx="88" ry="16" fill="#7cbeb6"/><ellipse cy="18" rx="59" ry="47" fill="#88b87c"/><circle cx="-36" cy="-20" r="25" fill="#94c485"/><circle cx="36" cy="-20" r="25" fill="#94c485"/><circle cx="-36" cy="-22" r="7" fill="#384554"/><circle cx="36" cy="-22" r="7" fill="#384554"/><path d="M-24 25Q0 44 24 25" fill="none" stroke="#46694f" stroke-width="5"/>',
 blanket:'<path d="M-105-49Q-44-78 23-37Q61-12 103 10L64 72Q16 59-25 18Q-65-8-118 9Z" fill="#bd6884"/><path d="M-101-29Q-40-48 19-13L81 36m-185-44Q-46-27-10 3l71 56" fill="none" stroke="#edb09e" stroke-width="7"/>',
 crowd:'<g fill="#a8c29c"><circle cx="-86" cy="-13" r="24"/><circle cx="-30" cy="-34" r="27"/><circle cx="31" cy="-34" r="25"/><circle cx="87" cy="-11" r="24"/></g><g fill="#c7899d"><rect x="-111" y="12" width="50" height="44" rx="18"/><rect x="-55" y="-5" width="51" height="60" rx="18"/><rect x="7" y="-7" width="47" height="62" rx="18"/><rect x="63" y="12" width="49" height="45" rx="18"/></g>',
 rain:'<path d="M-121-6L-89-63-51-6M-1-6l30-57 35 57m38 0 30-54" stroke="#b9e8ed" fill="none" stroke-width="7"/><path d="M-118 28Q0 57 118 28V70H-118Z" fill="#72a9b4"/>',
 gutter:'<path d="M-113-70h202l-16 33h-186Z" fill="#ab737c"/><path d="M60-50V14H23v47" stroke="#8ca9b1" stroke-width="15" fill="none"/><path d="M23 57l8 27H14Z" fill="#8cddd4"/>',
 toast:'<path d="M-109 28Q-85-3 40-9L88 10 58 54H-103Z" fill="#65536c"/><path d="M69 23l60-27" stroke="#d99c83" stroke-width="12"/><path d="M-50 27l-19-35q-5-22 28-26q32-7 37 16l4 44Zm62-4-9-35q0-23 36-20q32 0 29 20l-5 34Z" fill="#dba36a"/>',
};

export function buildSitcomDirector(art,set,sprites,atmosphere){
 const reducedMotion=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
 const layer=add(art,"g",{"data-sitcom-action":""});
 // Place environment behind the actors and handled props between the camera and cast.
 art.insertBefore(layer,atmosphere);
 const scenery=add(layer,"g",{"data-location":""});
 const station='<rect width="700" height="420" fill="#394d64"/><circle cx="580" cy="86" r="51" fill="#ffd19f" opacity=".82"/><path d="M0 170Q94 94 202 154T402 158Q524 129 700 160V420H0Z" fill="#4b6270"/><path d="M18 196H683L668 236H4Z" fill="#e9af8a"/><path d="M0 234H700V420H0Z" fill="#5a5970"/><path d="M0 277H700M0 306H700" stroke="#ad9d9f" stroke-width="5"/><path d="M0 338H700" stroke="#f9cb90" stroke-width="7"/><g fill="#42425b" stroke="#dcac9a" stroke-width="4"><rect x="74" y="118" width="230" height="52" rx="5"/><path d="M98 169v64m181-64v64"/></g><text x="189" y="150" text-anchor="middle" fill="#ffe2ae" font-family="system-ui" font-weight="900" font-size="17" letter-spacing="2">WILLOWFIN STATION</text>';
 const foreground=add(art,"g",{"aria-hidden":"true"});
 const shadow=add(layer,"ellipse",{cx:350,cy:300,rx:72,ry:12,fill:"#111f35",opacity:.23});
 const props=add(foreground,"g",{stroke:"#463445","stroke-width":4,"stroke-linejoin":"round","stroke-linecap":"round"});
 const physical=add(foreground,"g");
 const passenger=sprites.Marina.plush?.cloneNode(true);if(passenger)physical.append(passenger);
 const paper=add(physical,"g",{display:"none"});paper.innerHTML='<path d="M0 0h49v53L38 59H0Z" fill="#ffe4b1" stroke="#714f65" stroke-width="2"/><path d="M8 13h32M8 21h29M8 30h24M8 38h32" stroke="#ab796d" stroke-width="2"/>';
 const splash=add(physical,"g",{fill:"#a0edee",opacity:0});for(let i=0;i<7;i++)add(splash,"circle",{r:2+i%3});
 const steam=add(physical,"g",{fill:"none",stroke:"#fff1c9","stroke-linecap":"round","stroke-width":3});
 const traces=Array.from({length:3},()=>add(steam,"path"));
 const rain=add(physical,"g",{stroke:"#bde5ea","stroke-width":2,"stroke-linecap":"round"});
 const drops=Array.from({length:13},()=>add(rain,"path"));
 let rendered,location,lastCamera,frame=0;
 function attr(node,key,value){const v=String(value);if(node.getAttribute(key)!==v)node.setAttribute(key,v);}
 const show=(node,value)=>attr(node,"display",value?"inline":"none");
 return (time,cue)=>{
  const beat=sitcomShotAt(set,time), reduced=!!reducedMotion?.matches;
  const b=sitcomBlocking(set,beat,time,cue,reduced),{verb,action,place,prop,seconds,clock,strike,controlIn}=b;
  const effect=cue&&!cue.name?cue.text?.toLowerCase():"";
  const journey=verb==="board", zoom=!journey&&beat.shot==="insert"&&verb!=="push"&&verb!=="lift";
  // Keep the moving cast in shot, including when props are being handled.
  const camera=zoom?"25 23 650 379":"0 0 700 420";
  if(lastCamera!==camera){lastCamera=camera;attr(art,"viewBox",camera);}
  if(location!==place){location=place;scenery.innerHTML=place==="station"?station:ACTING_SETS[place]??"";attr(scenery,"data-location",place);}
  const key=beat.action;
  if(key!==rendered){
   rendered=key;
   props.innerHTML=key==="yard"||key==="run"?"":special[key]??icons[key]??icons[shapes[key]]??icons.permit;
  }
  attr(layer,"data-sitcom-action",action);attr(layer,"data-blocking",verb);
  const lead=b.poses[b.lead],spinning=verb==="push"&&seconds<9&&!reduced;
  const scale=journey?1.42:key==="door"?.86:key==="crowd"?.67:verb==="lift"?.56:.57;
  const doorSwing=verb==="knock"?1-controlIn*.45:1;
  attr(props,"transform","translate("+prop.x.toFixed(2)+" "+prop.y.toFixed(2)+") rotate("+prop.angle.toFixed(2)+") scale("+(scale*doorSwing).toFixed(3)+" "+scale+")");
  if(spinning&&frame++%2===0)for(const wheel of props.querySelectorAll("circle")){const cx=wheel.getAttribute("cx"),cy=wheel.getAttribute("cy");attr(wheel,"stroke-dasharray","11 5");attr(wheel,"transform","rotate("+Math.round(seconds*220)+" "+cx+" "+cy+")");}
  show(shadow,key!=="yard"&&key!=="door"&&!journey);attr(shadow,"cx",prop.x);attr(shadow,"cy",Math.min(342,prop.y+49));
  const loading=!!passenger&&verb==="load";
  if(passenger){show(passenger,loading);if(loading)attr(passenger,"transform","translate("+mixPos(lead.x+60,prop.x-5,controlIn)+" "+mixPos(lead.y-45,prop.y-42,controlIn)+") rotate(10) scale(.67)");}
  const printing=verb==="print";show(paper,printing);
  if(printing){
   const feed=reduced?1:effect.includes("printer")?Math.min(1,Math.max(0,(time-cue.start)*1.5)):controlIn;
   attr(paper,"transform","translate("+mixPos(prop.x-24,lead.right[0]-9,feed*.8)+" "+mixPos(prop.y+8,lead.right[1]-39,feed)+") rotate("+(-9*feed)+") scale("+(.18+.52*feed)+")");
  }
  const wet=verb==="wade"||effect.includes("splash")||effect.includes("squelch")||(verb==="catch"&&strike>.05);
  const wave=reduced?.35:Math.max(strike,verb==="wade"?.23+Math.abs(lead.step)*.65:0);
  attr(splash,"opacity",wet?wave:0);
  if(wet)for(const [i,dot] of [...splash.children].entries()){attr(dot,"cx",lead.x+(i-3)*(10+wave*13));attr(dot,"cy",lead.y-3-Math.sin(i*Math.PI/6)*(12+wave*31));}
  show(rain,key==="rain"||key==="gutter");
  if(key==="rain"||key==="gutter")for(const [i,drop] of drops.entries()){const x=(i*157+37)%710,y=(i*43+clock*240)%420;attr(drop,"d","M"+x+" "+y+"l-13 31");}
  show(steam,verb==="pour"||key==="toast");
  if(verb==="pour"||key==="toast")for(const [i,trace] of traces.entries()){
   const h=8+((clock*17+i*15)%37),x=prop.x-40+i*14,y=prop.y-9-h;
   attr(trace,"d","M"+x+" "+y+"q-9 -9 1 -19t2 -16");attr(trace,"opacity",1-h/51);
  }
  attr(atmosphere,"transform","translate("+Math.sin(clock*.19)*11+" "+Math.sin(clock*.34)*3+")");
  for(const pose of b.poses){
   const sprite=sprites[pose.name],originY=pose.y-103;
   attr(sprite.wrap,"transform","translate("+pose.x.toFixed(2)+" "+originY.toFixed(2)+")");
   if(sprite.plush)show(sprite.plush,!loading);
   attr(sprite.tail,"transform","rotate("+(pose.step*11+Math.sin(clock*2)*6).toFixed(1)+" 24 95)");
   for(const [i,foot] of sprite.feet.entries()){
    const stride=pose.step*(i?1:-1);attr(foot,"transform","translate("+(stride*15).toFixed(2)+" "+Math.min(0,stride*13).toFixed(2)+")");
   }
   for(const pupil of sprite.pupils)attr(pupil,"transform",pose.blink?"translate(0 5.35) scale(1 .13)":"");
   for(const limb of sprite.arms){
    const [gx,gy]=limb.side<0?pose.left:pose.right;
    const x=gx-pose.x,y=gy-originY,shoulder=limb.side*40;
    const dx=x-shoulder,dy=y-47,d=Math.max(1,Math.hypot(dx,dy)),fraction=Math.min(1,96/d);
    const hx=shoulder+dx*fraction,hy=47+dy*fraction;
    const ex=(shoulder+hx)*.5+limb.side*9,ey=(47+hy)*.5+pose.lean+12;
    const path="M"+shoulder+" 47 Q"+ex.toFixed(1)+" "+ey.toFixed(1)+" "+hx.toFixed(1)+" "+hy.toFixed(1);
    attr(limb.arm,"d",path);attr(limb.outline,"d",path);attr(limb.hand,"cx",hx.toFixed(1));attr(limb.hand,"cy",hy.toFixed(1));
   }
  }
 };
}
const mixPos=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
