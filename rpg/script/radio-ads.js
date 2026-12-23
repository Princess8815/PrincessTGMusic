// Eleven v3 performance scripts included alongside assets for reproducible voice direction.
export const STARLIGHT_EP2_PROMO=Object.freeze({
 path:"/rpg/assets/radio/ad-starlight-ep2.mp3",title:"The Starlight Show: Episode 2",durationSeconds:18.4,ad:true,episodePromo:true,
 text:"[brightly] Hey, Willowfin! It’s Princess T. G. The Starlight Show is back with Episode Two. [playfully] Questions of Questionable Quality. [excited] Catch the New Year’s Day premiere and three more airings, all on Starlight Radio. Check your radio for the four times in your time zone. [warmly] See you there!"
});
export const RADIO_ADS = Object.freeze(([
  {
    "title": "Axkea Assembly",
    "text": "[cheerful] Axkea furniture! Every box includes instructions. [whispers] We never said they went with your box.",
    "name": "ad-axkea.mp3",
    "seconds": 5.68
  },
  {
    "title": "Slime Meadow Fitness",
    "text": "[excited] Try Slime Meadow fitness! [deadpan] No membership fee. Just run. The slimes are your trainers.",
    "name": "ad-slime-fitness.mp3",
    "seconds": 6.48
  },
  {
    "title": "Old Fin Bait Shop",
    "text": "[brightly] Old Fin sells irresistible bait. [playfully] The fish declined to comment.",
    "name": "ad-old-fin-bait.mp3",
    "seconds": 4.96
  },
  {
    "title": "Willowfin Weather",
    "text": "[serious] Willowfin weather: partly cloudy, with a chance of frogs. [whispers] They were not in the forecast.",
    "name": "ad-willowfin-weather.mp3",
    "seconds": 6.56
  }
]).map(({name,title,seconds,text})=>Object.freeze({
 path:new URL("../assets/radio/"+name,import.meta.url).href,title,durationSeconds:seconds,ad:true,text
})));
// Individually rendered in Kirstin’s finalized voice; measured MP3 durations.
export const RADIO_STATION_IDS = Object.freeze({
  "mix": {
    "title": "Mosaic FM 101.7",
    "path": "/rpg/assets/radio/id-kirstin-mix.mp3",
    "text": "You're listening to Mosaic FM, one-oh-one point seven. Every genre, every mood, one great mix.",
    "durationSeconds": 7.44,
    "stationId": true
  },
  "lobster-party": {
    "title": "Lobster Beach 98.3",
    "path": "/rpg/assets/radio/id-kirstin-lobster-party.mp3",
    "text": "You're listening to Lobster Beach, ninety-eight point three. Party pop and beach beats, all sunshine and good times.",
    "durationSeconds": 7.28,
    "stationId": true
  },
  "metal": {
    "title": "Ironwave 105.9",
    "path": "/rpg/assets/radio/id-kirstin-metal.mp3",
    "text": "You're listening to Ironwave, one-oh-five point nine. Heavy metal that hits hard and never backs down.",
    "durationSeconds": 6.64,
    "stationId": true
  },
  "rock": {
    "title": "The Rift 97.3",
    "path": "/rpg/assets/radio/id-kirstin-rock.mp3",
    "text": "You're listening to The Rift, ninety-seven point three. Rock and punk where the riffs never rest.",
    "durationSeconds": 5.84,
    "stationId": true
  },
  "pop": {
    "title": "Glow FM 96.5",
    "path": "/rpg/assets/radio/id-kirstin-pop.mp3",
    "text": "You're listening to Glow FM, ninety-six point five. Pop and dance that keeps your day moving.",
    "durationSeconds": 5.92,
    "stationId": true
  },
  "faith": {
    "title": "Grace FM 91.5",
    "path": "/rpg/assets/radio/id-kirstin-faith.mp3",
    "text": "You're listening to Grace FM, ninety-one point five. Christian music to lift your faith and fill your heart.",
    "durationSeconds": 6.88,
    "stationId": true
  },
  "electronic": {
    "title": "Pulse 102.9",
    "path": "/rpg/assets/radio/id-kirstin-electronic.mp3",
    "text": "You're listening to Pulse, one-oh-two point nine. Electronic and industrial beats that hit right at the heart.",
    "durationSeconds": 6.64,
    "stationId": true
  },
  "holiday": {
    "title": "Winterlight 104.3",
    "path": "/rpg/assets/radio/id-kirstin-holiday.mp3",
    "text": "You're listening to Winterlight, one-oh-four point three. Holiday favorites bringing warmth to every season.",
    "durationSeconds": 6.64,
    "stationId": true
  },
  "genre-extreme-metelcore": {
    "title": "The Furnace 103.7",
    "path": "/rpg/assets/radio/id-kirstin-genre-extreme-metelcore.mp3",
    "text": "You're listening to The Furnace, one-oh-three point seven. Extreme metalcore, where the breakdowns burn.",
    "durationSeconds": 6.72,
    "stationId": true
  },
  "genre-foreign": {
    "title": "Worldwave 89.9",
    "path": "/rpg/assets/radio/id-kirstin-genre-foreign.mp3",
    "text": "You're listening to Worldwave, eighty-nine point nine. International music, one planet, countless voices.",
    "durationSeconds": 7.52,
    "stationId": true
  },
  "custom-ptg-pop-7hj3ud": {
    "title": "Cherry FM 100.3",
    "path": "/rpg/assets/radio/id-kirstin-custom-ptg-pop-7hj3ud.mp3",
    "text": "You're listening to Cherry FM, one hundred point three. Original Princess T G pop, sweet hooks with a little bite.",
    "durationSeconds": 7.36,
    "stationId": true
  },
  "custom-ptg-metal-wcgyg5": {
    "title": "Havoc 106.7",
    "path": "/rpg/assets/radio/id-kirstin-custom-ptg-metal-wcgyg5.mp3",
    "text": "You're listening to Havoc, one-oh-six point seven. Original Princess T G metal. Turn up the power, unleash the heavy.",
    "durationSeconds": 8.16,
    "stationId": true
  },
  "custom-ptg-rock-1xyhkn3": {
    "title": "Voltage 99.5",
    "path": "/rpg/assets/radio/id-kirstin-custom-ptg-rock-1xyhkn3.mp3",
    "text": "You're listening to Voltage, ninety-nine point five. Original Princess T G rock, fully charged and ready to roll.",
    "durationSeconds": 7.52,
    "stationId": true
  },
  "custom-christian-s4kbdk": {
    "title": "Beacon Radio 92.3",
    "path": "/rpg/assets/radio/id-kirstin-custom-christian-s4kbdk.mp3",
    "text": "You're listening to Beacon Radio, ninety-two point three. Original Christian music, shining hope through every song.",
    "durationSeconds": 7.44,
    "stationId": true
  },
  "starlight-radio": {
    "title": "Starlight 107.9",
    "path": "/rpg/assets/radio/id-kirstin-starlight-radio.mp3",
    "text": "You're listening to Starlight, one-oh-seven point nine. Original comedy shows and music, your front row seat to the fun.",
    "durationSeconds": 7.36,
    "stationId": true
  },
  "harbor-drive": {
    "title": "Harbor FM 95.1",
    "path": "/rpg/assets/radio/id-kirstin-harbor-drive.mp3",
    "text": "You're listening to Harbor FM, ninety-five point one. Pop, soul and acoustic favorites for the road ahead.",
    "durationSeconds": 6.88,
    "stationId": true
  },
  "summit-sessions": {
    "title": "Summit 104.9",
    "path": "/rpg/assets/radio/id-kirstin-summit-sessions.mp3",
    "text": "You're listening to Summit, one-oh-four point nine. Rock and metal that takes every mile higher.",
    "durationSeconds": 5.84,
    "stationId": true
  },
  "grandtour-afterhours": {
    "title": "Nightdrive 88.9",
    "path": "/rpg/assets/radio/id-kirstin-grandtour-afterhours.mp3",
    "text": "You're listening to Nightdrive, eighty-eight point nine. Smooth jazz and electronic soundscapes for the miles after dark.",
    "durationSeconds": 7.28,
    "stationId": true
  },
  "folk": {
    "title": "Timber 94.7",
    "path": "/rpg/assets/radio/id-kirstin-folk.mp3",
    "text": "You're listening to Timber, ninety-four point seven. Country, folk and acoustic music with roots that run deep.",
    "durationSeconds": 7.44,
    "stationId": true
  },
  "rhythm": {
    "title": "The Groove 93.7",
    "path": "/rpg/assets/radio/id-kirstin-rhythm.mp3",
    "text": "You're listening to The Groove, ninety-three point seven. Hip-hop, R and B, and soul with a rhythm all its own.",
    "durationSeconds": 7.04,
    "stationId": true
  },
  "cinematic": {
    "title": "Cinema 88.5",
    "path": "/rpg/assets/radio/id-kirstin-cinematic.mp3",
    "text": "You're listening to Cinema, eighty-eight point five. Classical and cinematic music, where every note tells a story.",
    "durationSeconds": 7.52,
    "stationId": true
  },
  "jazz": {
    "title": "Blue Note 90.1",
    "path": "/rpg/assets/radio/id-kirstin-jazz.mp3",
    "text": "You're listening to Blue Note, ninety point one. Jazz and blues, where the music speaks for itself.",
    "durationSeconds": 6.32,
    "stationId": true
  },
  "genre-mathcore": {
    "title": "Mathcore FM",
    "path": "/rpg/assets/radio/id-kirstin-genre-mathcore.mp3",
    "text": "You're listening to Mathcore FM. Mathcore that breaks the rules, one time signature at a time.",
    "durationSeconds": 6.32,
    "stationId": true
  }
});

// PrincessTG finalized voice, with a separate recording for each release phase.
export const YEAR_ALBUM_PROMOS=Object.freeze([{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-coming.mp3","title":"Music From the Year","durationSeconds":11.44,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, lands on streaming January first. Preorders open Christmas Day!"},
{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-order.mp3","title":"Music From the Year","durationSeconds":9.2,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, lands on streaming January first. Preorder it now!"},
{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-out.mp3","title":"Music From the Year","durationSeconds":9.92,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, is out now on streaming. Which month is yours?"}].map(Object.freeze));
