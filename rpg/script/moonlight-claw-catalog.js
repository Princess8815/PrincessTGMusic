// Club Claw crossover art by Moonlight Media, used with permission.
// The 60 sprites keep the source p00–p59 order (6 rows × 10 columns).
export const MOONLIGHT_ATLAS=new URL("../assets/moonlight-claw/plush-atlas.webp",import.meta.url).href;
export const MOONLIGHT_SETS=Object.freeze([{"name":"Pond Pals","icon":"🫧","toys":["Bean Frog","Pocket Duck","Mudskipper","Lily Axolotl","Soda Snail","Puddle Turtle","Rainy Raccoon","Cricket Buddy","Marsh Otter","Bubble Newt"]},{"name":"Snack Attack","icon":"🍓","toys":["Berry Bear","Flan Cat","Bunny Roll","Toast Ghost","Jelly Pup","Melon Mouse","Pear Penguin","Sundae Seal","Waffle Wolf","Confetti Cake"]},{"name":"Night Flight","icon":"🌙","toys":["Moon Moth","Star Fox","Comet Whale","Dusk Bat","Orbit Owl","Nova Kitten","Cloud Lamb","Socket Gecko","Midnight Hare","Meteor Bear"]},{"name":"Boardwalk Buddies","icon":"🎡","toys":["Beach Bunny","Surf Seal","Sandy Crab","Gull Pal","Bucket Frog","Taffy Octopus","Dock Dog","Sunscreen Snail","Coral Calico","Pier Penguin"]},{"name":"Deep Sea Disco","icon":"🪩","toys":["Disco Jelly","Glow Squid","Bass Lobster","Rave Ray","Kelp Koala","Sea Star DJ","Disco Dolphin","Beat Shrimp","Echo Eel","Mirrorball Whale"]},{"name":"Parade After Dark","icon":"🎠","toys":["Lantern Lion","Brass Bear","Mascot Mouse","Tin Trumpeter","Carousel Cat","Marching Moth","Firework Fox","Banner Bee","Ribbon Horse","Confetti Dragon"]}]);
export const moonlightFurnitureKind=id=>"moonlight_"+id;
export const moonlightItemId=id=>"furniture_"+moonlightFurnitureKind(id);
export function moonlightArtIcon(prize,size="1.35em"){
 if(!prize)return null;
 const art=document.createElement("span");
 art.className="moonlight-plush-icon";
 art.setAttribute("aria-hidden","true");
 art.style.cssText="display:block;width:"+size+";height:"+size+";max-width:100%;aspect-ratio:1;pointer-events:none;background-image:url("+MOONLIGHT_ATLAS+");background-size:1000% 600%;background-position:"+prize.col/9*100+"% "+prize.row/5*100+"%";
 return art;
}
export function drawMoonlightArt(ctx,prize,x,y,size){
 if(typeof Image==="undefined")return false;
 if(!atlasImage){atlasImage=new Image();atlasImage.src=MOONLIGHT_ATLAS;}
 if(!atlasImage.complete||!atlasImage.naturalWidth)return false;
 ctx.drawImage(atlasImage,prize.col*96,prize.row*96,96,96,x,y,size,size);return true;
}
let atlasImage=null;
const rarity=["Common","Common","Rare","Common","Uncommon","Uncommon","Common","Uncommon","Uncommon","Rare"];
export const MOONLIGHT_PRIZES=Object.freeze(MOONLIGHT_SETS.flatMap((set,row)=>set.toys.map((name,col)=>Object.freeze({id:"p"+String(row*10+col).padStart(2,"0"),row,col,name,collection:set.name,rarity:rarity[col]}))));
