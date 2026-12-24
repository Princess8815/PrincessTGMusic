const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 const ctx=await browser.newContext({viewport:{width:1200,height:800}});
 const rows=["website","rpg","minecraft","discord"].map((source,i)=>({id:"m"+i,actor:String(i).repeat(40),name:"Test "+source,body:"Public "+source,source,created:Date.now()-1000+i,own:false}));
 let accepted=false;
 await ctx.route("http://127.0.0.1:8787/**",async route=>{
  const request=route.request(),u=new URL(request.url());
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Authorization,Content-Type","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Content-Type":"application/json"};
  if(request.method()==="OPTIONS")return route.fulfill({status:204,headers});
  if(u.pathname==="/session")return route.fulfill({headers,json:{token:"fake"}});
  if(u.pathname.endsWith("/events"))return route.fulfill({status:404,headers,json:{}});
  if(u.pathname.endsWith("/rules")){accepted=true;return route.fulfill({headers,json:{ok:true}});}
  if(u.pathname!=="/chat"&&u.pathname!=="/rpg-chat")return route.fulfill({status:404,headers,json:{}});
  const sources=u.searchParams.get("sources").split(",");
  return route.fulfill({headers,json:{universal:true,messages:accepted?rows.filter(r=>sources.includes(r.source)):[],profanity:true,profanityLocked:true,name:"Test",mentionCode:"AAAAAAA",blocks:[],staff:false,screening:true,rules:{version:"universal-v1",accepted},mute:null}});
 });
 await ctx.route("http://127.0.0.1:5505/**",async route=>{
  const u=new URL(route.request().url());
  if(u.pathname.endsWith(".html"))return route.fulfill({contentType:"text/html",body:'<!doctype html><html><head></head><body><main id="game-screen"></main><script type="module" src="/script/site-global-chat.mjs"></script></body></html>'});
  const local=path.join(__dirname,"..",u.pathname);
  if(fs.existsSync(local))return route.fulfill({contentType:local.endsWith(".css")?"text/css":"application/javascript",body:fs.readFileSync(local,"utf8")});
  return route.fulfill({status:404,body:"not found"});
 });
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:5505/index.html?chatDemo=1");
 await page.locator(".gc-toggle").click();
 await page.getByRole("button",{name:"Accept Chat Rules",exact:true}).click();
 await page.locator(".gc-chat-view .gc-source-tag").first().waitFor();
 assert.equal(await page.locator(".gc-source-tag").count(),4);
 await page.getByRole("button",{name:"Chat settings"}).click();
 await page.locator(".gc-channels").getByLabel("Minecraft",{exact:true}).uncheck();
 await page.getByRole("button",{name:"Back to chat",exact:true}).click();
 await page.locator('.gc-source-tag[data-source="discord"]').waitFor();
 assert.equal(await page.locator('.gc-source-tag[data-source="minecraft"]').count(),0);
 assert.equal(await page.locator(".gc-source-tag").count(),3);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("ptg-chat-channels-v1:ptg-local-aqualily")));
 assert.deepEqual(saved,["website","rpg","discord"]);
 await page.reload();
 await page.locator(".gc-toggle").click();
 await page.locator('.gc-source-tag[data-source="discord"]').waitFor();
 assert.equal(await page.locator('.gc-source-tag[data-source="minecraft"]').count(),0);
 // same origin and account shares the preference in the RPG entry point.
 const rpg=await ctx.newPage();rpg.on("pageerror",e=>errors.push(e.message));
 await rpg.goto("http://127.0.0.1:5505/rpg/index.html?chatDemo=1");
 await rpg.locator('.gc-source-tag[data-source="discord"]').waitFor({timeout:12000});
 assert.equal(await rpg.locator('.gc-source-tag[data-source="minecraft"]').count(),0);
 assert.equal(await rpg.locator(".gc-source-tag").count(),3);
 assert.deepEqual(errors,[]);
 await browser.close();
 console.log("Browser smoke passed: rule consent, 4 source badges, checkbox filtering, reload persistence, RPG sharing, no page errors.");
})().catch(e=>{console.error(e);process.exit(1)});
