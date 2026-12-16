const colors=["skin","belly","gills","eyeColor","accessoryColor"];
const choices={
 eyes:["Round","Sleepy","Sparkle"],gillStyle:["Feathery","Rounded","Long"],pattern:["Plain","Spots","Freckles","Stripes"],
 head:["None","Bow","Flower","Beanie","Crown"],face:["None","Round glasses","Square glasses"],neck:["None","Scarf","Necklace","Bow tie"]
};
export const portraitFields=Object.freeze([...colors,...Object.keys(choices),"blush"]);
export const portraitDefaults=Object.freeze({skin:"#e991b4",belly:"#ffe0e4",gills:"#c8588a",eyeColor:"#263344",accessoryColor:"#e6b859",eyes:"Round",gillStyle:"Feathery",pattern:"Plain",head:"None",face:"None",neck:"None",blush:true});
export function safeRpgChatPortrait(input){
 if(!input||typeof input!=="object"||!Object.hasOwn(input,"skin")||typeof input.skin!=="string"||!/^#[0-9a-f]{6}$/i.test(input.skin))return null;
 const out={...portraitDefaults};
 for(const k of colors){if(Object.hasOwn(input,k)&&typeof input[k]==="string"&&/^#[0-9a-f]{6}$/i.test(input[k]))out[k]=input[k].toLowerCase();}
 for(const [k,v] of Object.entries(choices)){if(Object.hasOwn(input,k)&&v.includes(input[k]))out[k]=input[k];}
 if(Object.hasOwn(input,"blush")&&typeof input.blush==="boolean")out.blush=input.blush;
 return out;
}
