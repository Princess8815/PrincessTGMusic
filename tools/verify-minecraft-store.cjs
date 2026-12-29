// Run with Node and Playwright. Browser requests are intercepted before any
// network access. No real Firebase, wallet, store or Minecraft server is used.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const site = "http://127.0.0.1:5501";
const items = [
  {key: "minecraft:diamond", name: "Diamond"},
  {key: "princesstg:bronze_dagger", name: "Bronze dagger"},
  {key: "minecraft:barrier", name: "Barrier", warning: "Administrative or unobtainable item"},
  ...Array.from({length: 2400}, (_, i) => ({key: "test:item_" + i, name: "Test " + i}))
];
let links = [], listings = [], failNext = true;
const saves = [], purchases = [], errors = [];

(async () => {
  const browser = await chromium.launch(fs.existsSync(chrome) ? {executablePath: chrome} : {});
  try {
    const page = await browser.newPage({serviceWorkers: "block"});
    page.setDefaultTimeout(5000);
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const request = route.request(), url = new URL(request.url());
      const js = body => route.fulfill({contentType: "text/javascript", body});
      if (url.hostname === "princesstg-cd-store-live.transgirl1991.workers.dev") {
        const reply = (json, status=200) => route.fulfill({json, status, headers: {"Access-Control-Allow-Origin": site}});
        if (request.method() === "OPTIONS") return reply({});
        const body = request.postDataJSON();
        if (body.action === "status") return reply({links, available:{java:true, bedrock:false}});
        if (body.action === "buy") {
          purchases.push(body);
          if (failNext) {
            failNext = false;
            return route.abort();
          }
          if (body.key === "minecraft:barrier") return reply({error:"The price changed. Refresh the store."}, 409);
          return reply({key: body.key, name: "Bronze dagger", alreadyPurchased: true, balance: 100});
        }
        if (body.action === "save") {
          saves.push(body);
          listings = listings.filter(item => item.key !== body.key);
          listings.push({...items.find(item => item.key === body.key), price: body.price, active: body.active});
        }
        return reply({items, listings, syncedAt: Date.now()});
      }
      if (url.pathname.endsWith("/firebase-auth.js")) return js(`
        const listeners = [];
        export function onAuthStateChanged(auth, callback) {
          listeners.push(callback);
          callback(auth.currentUser);
          window.changeUser = user => listeners.forEach(fn => fn(auth.currentUser = user));
        }
      `);
      if (url.origin !== site) return route.abort();
      if (url.pathname === "/script/firebase.js") return js("export const usingLocalFirebaseEmulators=false,auth={currentUser:{uid:'test',emailVerified:true,getIdToken:async()=>'fixture'}};");
      if (url.pathname === "/script/staff-auth.js") return js(`
        const listeners = [];
        export function watchStaffRole(callback) {
          const content = document.getElementById("admin-content");
          if (content) content.hidden = false;
          listeners.push(callback);
          window.role = value => listeners.forEach(fn => fn(value));
          callback(true);
        }
      `);
      if (url.pathname === "/script/controller-launcher.js") return js("export const installControllerLauncher=()=>{}");
      if (request.resourceType() === "script" && !/\/(admin-tabs|minecraft-survival|admin-minecraft-store|minecraft-store|starlight-model|site-shell|site-errors|membership-nav)\.m?js$/.test(url.pathname)) return js("");
      if (url.pathname === "/rpg/script/admin-tabs.js") return js("");
      if (!/^\/(pages|script|styles|rpg\/styles)\/[\w.-]+\.(m?js|html|css)$/.test(url.pathname)) return route.abort();
      const file = path.join(root, url.pathname);
      const source = fs.existsSync(file) ? file : path.join(process.env.SITE_BASE || root, url.pathname);
      if (!fs.existsSync(source)) return route.abort();
      return route.fulfill({path: source});
    });

    const withinViewport = async selector => {
      for (const width of [1280, 390, 320]) {
        await page.setViewportSize({width, height: 860});
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "page fits " + width);
        assert.ok(await page.locator(selector).evaluate(el => el.scrollWidth <= el.clientWidth + 1), selector + " fits " + width);
      }
    };
    const $ = selector => page.locator(selector);
    await page.goto(site + "/pages/admin.html#admin-store-minecraft");
    await $("#mc-editor").waitFor();
    assert.equal(await $("#mc-item option").count(), items.length + 1);
    await withinViewport("#admin-panel-minecraft");
    await $("#mc-search").fill("DIAMOND");
    assert.equal(await $("#mc-item").inputValue(), "minecraft:diamond");
    await $("#mc-search").fill("princesstg:bronze");
    assert.equal(await $("#mc-item").inputValue(), "princesstg:bronze_dagger");
    for (const invalid of ["0","-1","1.2","100000001"]) {
      await $("#mc-price").fill(invalid);
      assert.ok(await $("#mc-save").isDisabled());
    }
    await $("#mc-price").fill("35");
    await $("#mc-active").check();
    await $("#mc-save").click();
    await $("#mc-listings button").waitFor();
    assert.deepEqual(saves[0], {action:"save", idToken:"fixture", key:"princesstg:bronze_dagger",price:35,active:true});
    await $("#mc-search").fill("nonexistent");
    assert.ok(await $("#mc-item").isDisabled());
    await $("#mc-listings button").click();
    assert.equal(await $("#mc-price").inputValue(), "35");
    await $("#mc-active").uncheck();
    await $("#mc-save").click();
    await $("#mc-listings").getByText("Hidden").waitFor();
    assert.equal(saves[1].active, false);
    await $("#mc-search").fill("barrier");
    await $("#mc-warning").waitFor();
    await $("#mc-price").fill("8");
    await $("#mc-active").check();
    page.once("dialog", dialog => dialog.dismiss());
    await $("#mc-save").click();
    assert.equal(saves.length, 2);
    page.once("dialog", dialog => dialog.accept());
    await $("#mc-save").click();
    await $("#mc-listings").getByText("Listed").waitFor();
    await page.evaluate(() => window.role(false));
    assert.ok(await $("#mc-editor").isHidden());
    assert.equal(await $("#mc-item option").count(), 0);

    listings.push({...items[0], active: false, price: 1});
    listings[0].active = true;
    await page.goto(site + "/pages/starlight-store.html");
    await $("#mc-aisles").getByText("Minecraft Survival").click();
    await $("#mc-link").waitFor();
    await $("#mc-products button").first().waitFor();
    assert.equal(await $("#mc-products button").count(), 2);
    assert.ok(await $("#mc-products button").first().isDisabled());
    links = [{name:"Example", edition:"java", minecraftId:"player-id"}];
    await $("#mc-refresh").click();
    await $("#mc-player").waitFor();
    await withinViewport("#mc-shop");
    await $("#mc-query").fill("dagger");
    assert.equal(await $("#mc-products button").count(), 1);
    let question;
    page.once("dialog", dialog => { question=dialog.message(); return dialog.accept(); });
    await $("#mc-products button").click();
    assert.match(question, /35 Star Coins.*Example/s);
    await $("#mc-retry").waitFor();
    await page.reload();
    await $("#mc-retry").waitFor();
    page.once("dialog", dialog => dialog.accept());
    await $("#mc-retry").click();
    await page.getByText("Purchase already recorded.", {exact:false}).waitFor();
    assert.deepEqual(purchases[0], purchases[1]);
    assert.equal(purchases[0].minecraftId, "player-id");
    assert.equal(purchases[0].expectedPrice, 35);
    assert.match(await $("#mc-receipt").textContent(), /\/claim/);
    page.once("dialog", dialog => dialog.accept());
    await $("#mc-products button").first().click();
    await page.getByText("The price changed.", {exact:false}).waitFor();
    assert.ok(await $("#mc-retry").isHidden());
    await page.evaluate(() => window.changeUser(null));
    await $("#mc-login").waitFor();
    assert.ok(await $("#mc-player").isHidden());
    assert.equal(await $("#mc-receipt").textContent(), "");
    assert.deepEqual(errors, []);
    console.log("PASS Minecraft store UI: responsive layouts, catalog, restricted items, staff, price checks, listings, linked purchase, retry and sign-out.");
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error, errors); process.exitCode = 1;});
