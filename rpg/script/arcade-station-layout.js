import {HOCKEY_WIDTH,HOCKEY_HEIGHT} from "./air-hockey.js";
// Dimensions in world tiles. The same surface is used for cabinet art, live play and camera.
export function arcadeStationLayout(id){
 if(id==="moonlight-claw")return {table:false,w:1.60,d:1.34,h:1.30,screenW:1.45,screenH:1.44};
 if(id==="lights")return {table:true,w:2.42,d:2.42,h:.66,screenW:2.28,screenH:2.28};
 if(id==="pusher")return {table:false,w:1.48,d:1.85,h:1.12,screenW:1.10,screenH:1.46,faceZ:.55};
 if(id==="wheel")return {table:false,w:1.48,d:1.82,h:1.26,screenW:1.04,screenH:1.85,faceZ:.56};
 if(id==="hockey")return {table:true,w:1.64,d:2.56,h:.56,screenW:1.44,screenH:1.44*HOCKEY_HEIGHT/HOCKEY_WIDTH};
 if(id==="pool")return {table:true,w:2.52,d:1.42,h:.72,screenW:2.2,screenH:1.1};
 if(id==="foos")return {table:true,w:2.50,d:1.65,h:.56,screenW:2.30,screenH:1.45};
 if(id==="darts")return {table:false,w:1.18,d:.95,h:1.35,screenW:.92,screenH:.92};
 if(id==="bowling")return {table:true,w:3.15,d:10.8,h:.06,screenW:3.15,screenH:10.8,offsetZ:-5.65};
 if(id==="skee"||id==="hoops")return {table:true,w:id==="skee"?1.12:1.68,d:3.46,h:.43,screenW:1.46,screenH:3.25};
 return {table:false,w:1.45,d:.95,h:1.35,screenW:1.05,screenH:.64};
}
