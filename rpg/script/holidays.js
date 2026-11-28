// Gregorian UTC dates, independent of browser locale or DST.
const FIXED_OR_WEEKDAY=[["new_year","New Year's Day",1,1],["mlk","Martin Luther King Jr. Day",1,3,1],["groundhog","Groundhog Day",2,2],["valentines","Valentine's Day",2,14],["presidents","Presidents' Day",2,3,1],["st_patrick","St. Patrick's Day",3,17],["april_fools","April Fools' Day",4,1],["earth","Earth Day",4,22],["cinco","Cinco de Mayo",5,5],["mothers","Mother's Day",5,2,0],["memorial","Memorial Day",5,-1,1],["flag","Flag Day",6,14],["fathers","Father's Day",6,3,0],["juneteenth","Juneteenth",6,19],["independence","Independence Day",7,4],["labor","Labor Day",9,1,1],["patriot","Patriot Day",9,11],["columbus","Columbus / Indigenous Peoples' Day",10,2,1],["halloween","Halloween",10,31],["veterans","Veterans Day",11,11],["thanksgiving","Thanksgiving",11,4,4],["christmas_eve","Christmas Eve",12,24],["christmas","Christmas Day",12,25],["new_year_eve","New Year's Eve",12,31]];
const EASTER_RELATIVE=[["mardi_gras","Mardi Gras",-47],["ash_wednesday","Ash Wednesday",-46],["palm_sunday","Palm Sunday",-7],["good_friday","Good Friday",-2],["easter","Easter Sunday",0],["easter_monday","Easter Monday",1],["ascension","Ascension Day",39],["pentecost","Pentecost",49]];
export const HOLIDAYS=[...FIXED_OR_WEEKDAY,...EASTER_RELATIVE,...[["black_friday","Black Friday"],["election","Election Day"]]].map(([id,name])=>({id,name}));
export const WEEKDAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const utc=(y,m,d)=>new Date(Date.UTC(y,m-1,d));
function nth(y,m,n,w){if(n===-1){const last=utc(y,m+1,0);return utc(y,m,last.getUTCDate()-(last.getUTCDay()-w+7)%7);}const first=utc(y,m,1);return utc(y,m,1+(w-first.getUTCDay()+7)%7+(n-1)*7);}
function shift(d,n){return new Date(d.getTime()+n*86400000);}
export function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;return utc(y,Math.floor(q/31),q%31+1);}
const FEDERAL=new Set(["new_year","mlk","presidents","memorial","juneteenth","independence","labor","columbus","veterans","thanksgiving","christmas"]);
export function holidayDates(y){const list=FIXED_OR_WEEKDAY.map(([id,name,month,day,weekday])=>({id,name,date:weekday===undefined?utc(y,month,day):nth(y,month,day,weekday)}));const e=easter(y);
 for(const [id,name,offset] of EASTER_RELATIVE)list.push({id,name,date:shift(e,offset)});
 list.push({id:"black_friday",name:"Black Friday",date:shift(nth(y,11,4,4),1)},{id:"election",name:"Election Day",date:shift(nth(y,11,1,1),1)});
 return list;
}
const cache=new Map();
export function holidaysAt(date,observed=false){const y=date.getUTCFullYear(),key=y+":"+observed;if(!cache.has(key)){const map=new Map();for(const year of [y-1,y,y+1])for(const h of holidayDates(year)){const add=(d,name)=>{const k=d.toISOString().slice(0,10);if(!map.has(k))map.set(k,[]);map.get(k).push({id:h.id,name});};add(h.date,h.name);if(observed&&FEDERAL.has(h.id)&&(h.id!=="juneteenth"||year>=2021)){const w=h.date.getUTCDay();if(w===0||w===6)add(shift(h.date,w===0?1:-1),h.name+" (observed)");}}cache.set(key,map);}return cache.get(key).get(date.toISOString().slice(0,10))??[];}
export function validCustomDate(s){if(typeof s!=="string"||!/^\d{2}-\d{2}$/.test(s))return false;const [m,d]=s.split("-").map(Number),x=utc(2000,m,d);return x.getUTCMonth()+1===m&&x.getUTCDate()===d;}
