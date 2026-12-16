// First meetings are separate from repeatable NPC services and quests.
export const WILLOWFIN_INTROS=Object.freeze({
 glimmer:["Did Coralie show you around? I’m Glimmer. I light the village lamps at dusk.","Do they all need lighting by hand?","Every last one. The one by the bridge sputters unless I tell it goodnight."],
 nebble:["Oh! I’m Nebble. I was trying to see if the river could hold the whole moon.","Can it?","For about three seconds. Then a fish gets an opinion."],
 villager:["Moss Willow. I keep the paths clear, or the paths would spend all summer turning back into forest.","Is there somewhere you’d start exploring?","Take the river path first. You can hear the village long after you stop seeing it."],
 "old-fin":["Old Fin. If you’re looking for a fishing lesson, wait until the water settles.","Is it the ripples that scare the fish?","No. It’s the people who hold a rod for ten seconds and ask if they’re doing it right."],
 "farmer-finn":["I’m Finn. If you hear someone apologizing to a chicken, that’s me.","What did you do to the chicken?","Nothing yet. I like to get ahead of things."],
 "bramble-jobs":["Bramble. I keep track of the little jobs folks never seem to have time for.","What sort of jobs?","Yesterday I needed a fence mended. Today I need to know why the fence is in the river."],
 carpenter:["I’m the carpenter. Give me a good board and I can make just about anything.","Even a chair that doesn’t wobble?","Especially that. The trick is not letting the customer choose the tree."],
 "mayor-maribel":["Maribel. Welcome to Willowfin. I’d offer you a tour, but everyone gives me a job when I stop walking.","Does that happen to mayors everywhere?","Only the ones who make eye contact."],
 "blacksmith-worker":["Ember Flint. Pleased to meet you. Mind the anvil; it’s the only thing in here that doesn’t mind being hit.","I’ll remember that.","Good. Come find me once you’ve met a few more faces."],
 "forge-worker":["Cinder Glow. I keep the smeltery hot.","Does it ever get cold in here?","I’ll let you know if it happens."],
 "bank-worker":["Pearl Pebble. Anything you leave with me stays safe and dry.","Even if it’s a heap of fish?","I said dry. I didn’t say anyone would thank you."],
 "shop-worker":["Pip Petal. If it’s on the shelf, you’re welcome to browse.","What about that shelf behind you?","That’s my lunch. I’ve had to explain the difference before."],
 "miner-0":["Flint Fin. Listen for the change in sound when you strike a rock.","What does that tell you?","Whether you found ore or just offended a wall."],
 "miner-1":["Copper Curl. The copper veins have little green stains. I used to walk right past them.","What made you notice?","I tripped and spent a very educational minute at ground level."],
 "miner-2":["Coal Nib. Everyone says there’s no such thing as a clean miner.","Is there?","There was, until I leaned on that wall."],
 librarian:["Welcome in. The shelves are taller than they look from the door.","Have you read everything here?","Not quite. Every time I get close, someone brings me a box of new books."],
 "light-chase-visitor":["Twinkle! No, not the lights. That’s my name.","Do you always stand next to the flashiest game?","Only when the flashiest game starts without me."],
 "pusher-visitor":["Minty. I’ve been watching that coin teeter for ten minutes.","Think it’ll fall?","Eventually. It’s had plenty of time to think about it."],
 "pusher-visitor-2":["Sunny. Berri says I lean too far into the glass.","Do you?","I prefer to think of it as getting a closer look."],
 "pusher-visitor-3":["Berri. If Sunny asks, the machine does not work better if you glare at it.","Have you tested that?","Extensively."],
 "range-master":["I run the range. Take your time when you’re aiming.","Any special advice for beginners?","Yes. The targets with our faces on them are not a compliment to shoot."]
});
export function introductionLines(npc){
 const name=npc.name||npc.label||"Villager",scene=WILLOWFIN_INTROS[npc.id];
 if(scene)return [{speaker:name,portrait:npc,text:scene[0]},{speaker:"You",text:scene[1]},{speaker:name,portrait:npc,text:scene[2]}];
 return [{speaker:"You",text:"Hi, I just moved into the farmhouse."},{speaker:name,portrait:npc,text:"Welcome! I’m "+name+"."},{speaker:name,portrait:npc,text:npc.text||"If you’re finding your way around, listen for the bridge boards. Once you hear those, you’re not far from the village."}];
}
