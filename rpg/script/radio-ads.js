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
export const RADIO_STATION_IDS = Object.freeze({...{
  "genre-extreme-metelcore": {
    "text": "[brightly] You are listening to Abyssal Core.",
    "durationSeconds": 2.0,
    "stationId": true,
    "path": "/rpg/assets/radio/id-genre-extreme-metelcore.mp3",
    "title": "Abyssal Core"
  },
  "genre-foreign": {
    "text": "[brightly] You are listening to Fairest Tides International.",
    "durationSeconds": 2.72,
    "stationId": true,
    "path": "/rpg/assets/radio/id-genre-foreign.mp3",
    "title": "Fairest Tides International"
  },
  "genre-mathcore": {
    "text": "[brightly] You are listening to Odd Gills F. M..",
    "durationSeconds": 2.32,
    "stationId": true,
    "path": "/rpg/assets/radio/id-genre-mathcore.mp3",
    "title": "Odd Gills FM"
  }
},
  "mix": {
    "title": "PrincessTG Radio",
    "path": "/rpg/assets/radio/id-mix.mp3",
    "text": "[brightly] You are listening to Princess T. G. Radio.",
    "durationSeconds": 2.48,
    "stationId": true
  },
  "metal": {
    "title": "Reef Riffs",
    "path": "/rpg/assets/radio/id-metal.mp3",
    "text": "[brightly] You are listening to Reef Riffs.",
    "durationSeconds": 2.08,
    "stationId": true
  },
  "rock": {
    "title": "Willowfin Rocks",
    "path": "/rpg/assets/radio/id-rock.mp3",
    "text": "[brightly] You are listening to Willowfin Rocks.",
    "durationSeconds": 2.4,
    "stationId": true
  },
  "pop": {
    "title": "Glowpop FM",
    "path": "/rpg/assets/radio/id-pop.mp3",
    "text": "[brightly] You are listening to Glowpop F. M..",
    "durationSeconds": 2.56,
    "stationId": true
  },
  "faith": {"stationId":true,"text":"[brightly] You are listening to P. T. G. Christian Radio.","durationSeconds":2.72,"title":"PTG Christian Radio","path":"/rpg/assets/radio/id-faith.mp3"},
  "electronic": {
    "title": "Neon Gills",
    "path": "/rpg/assets/radio/id-electronic.mp3",
    "text": "[brightly] You are listening to Neon Gills.",
    "durationSeconds": 2.08,
    "stationId": true
  },
  "cinematic": {
    "title": "Willowfin Cinema",
    "path": "/rpg/assets/radio/id-cinematic.mp3",
    "text": "[brightly] You are listening to Willowfin Cinema.",
    "durationSeconds": 2.88,
    "stationId": true
  },
  "starlight-radio": {
    "title": "Starlight Radio",
    "path": "/rpg/assets/radio/id-starlight-radio.mp3",
    "text": "[brightly] You are listening to Starlight Radio.",
    "durationSeconds": 2.0,
    "stationId": true
  }
});

// PrincessTG finalized voice, with a separate recording for each release phase.
export const YEAR_ALBUM_PROMOS=Object.freeze([{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-coming.mp3","title":"Music From the Year","durationSeconds":11.44,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, lands on streaming January first. Preorders open Christmas Day!"},
{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-order.mp3","title":"Music From the Year","durationSeconds":9.2,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, lands on streaming January first. Preorder it now!"},
{"path":"/rpg/assets/radio/ad-music-from-the-year-princess-out.mp3","title":"Music From the Year","durationSeconds":9.92,"ad":true,"text":"Twelve songs. One trip around the calendar. Music From the Year, by Princess T G, is out now on streaming. Which month is yours?"}].map(Object.freeze));
