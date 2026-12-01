// Deploy to the existing usda-food-api Worker. Secret: USDA_API_KEY.
const project="music-and-poetry";
const origins=new Set(["https://princesstg-creations.com","https://www.princesstg-creations.com","https://princesstgcreations.com","https://www.princesstgcreations.com","https://princess8815.github.io"]);
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url),origin=request.headers.get("Origin")||"";
  const allowed=origins.has(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const headers={"Vary":"Origin","Cache-Control":"no-store",...(allowed?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization","Access-Control-Allow-Methods":"GET, OPTIONS"}:{})};
  const json=(data,status=200)=>Response.json(data,{status,headers});
  if(request.method==="OPTIONS")return new Response(null,{status:allowed?204:403,headers});
  if(request.method!=="GET")return json({error:"Method not allowed"},405);
  if(url.pathname==="/")return json({service:"PrincessTG USDA Food API",configured:Boolean(env.USDA_API_KEY)});
  if(url.pathname!=="/search")return json({error:"Not found"},404);
  if(!allowed)return json({error:"Origin not allowed"},403);
  if(!env.USDA_API_KEY||!env.FOOD_RATE_LIMIT)return json({error:"Worker configuration incomplete"},503);
  const token=request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token||token.length>8192)return json({error:"Sign in required"},401);
  try{
   const ip=request.headers.get("CF-Connecting-IP")||"unknown";
   if(!(await env.FOOD_RATE_LIMIT.limit({key:"ip:"+ip})).success)return json({error:"Too many requests"},429);
   // Firebase verifies the token server-side. This is the public web API key, not a secret.
   const check=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyCwvrTr8JBvk1YC9uTNeXjGLZmH9G1zKig",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:token})});
   if(!check.ok)return json({error:"Invalid session"},401);
   const user=(await check.json()).users?.[0];
   if(!user?.localId||user.disabled)return json({error:"Invalid session"},401);
   if(!(await env.FOOD_RATE_LIMIT.limit({key:"uid:"+user.localId})).success)return json({error:"Too many requests"},429);
   const q=(url.searchParams.get("q")||"").trim().replace(/\s+/g," ").toLowerCase();
   if(q.length<2||q.length>100)return json({error:"Enter 2–100 characters"},400);
   const cacheUrl=new URL("/cached-food-search",url.origin);cacheUrl.searchParams.set("q",q);
   const key=new Request(cacheUrl),cached=await caches.default.match(key);
   if(cached)return json(await cached.json());
   const api=new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
   api.searchParams.set("api_key",env.USDA_API_KEY);api.searchParams.set("query",q);api.searchParams.set("pageSize","20");
   const upstream=await fetch(api);
   if(!upstream.ok)return json({error:"USDA temporarily unavailable"},502);
   const data=await upstream.json();
   const foods=(data.foods||[]).map(f=>{
    const nutrient=(id,unit)=>{const n=(f.foodNutrients||[]).find(n=>Number(n.nutrientId)===id&&String(n.unitName).toLowerCase()===unit);return typeof n?.value==="number"&&Number.isFinite(n.value)&&n.value>=0?n.value:null;};
    return {id:f.fdcId,name:f.description,brand:f.brandOwner||f.brandName||"",type:f.dataType,kcal:nutrient(1008,"kcal")??nutrient(2047,"kcal")??nutrient(2048,"kcal"),protein:nutrient(1003,"g"),carbs:nutrient(1005,"g"),fat:nutrient(1004,"g"),fiber:nutrient(1079,"g"),sugar:nutrient(2000,"g"),servingGrams:String(f.servingSizeUnit).toLowerCase()==="g"&&Number(f.servingSize)>0?Number(f.servingSize):null};
   });
   const result={foods};
   ctx.waitUntil(caches.default.put(key,Response.json(result,{headers:{"Cache-Control":"public, max-age=86400"}})));
   return json(result);
  }catch{return json({error:"Food search temporarily unavailable"},503);}
 }
};
