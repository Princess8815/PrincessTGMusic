const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {build} = require("../build-site.cjs");

test("Cloudflare publishes the RPG's recorder and its browser modules", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rpg-cloudflare-"));
  try {
    for (const dir of ["albums", "arts", "assets", "audioPlayer", "data", "images", "pages", "rpg/script", "script", "styles"]) {
      fs.mkdirSync(path.join(root, dir), {recursive: true});
    }
    for (const file of ["index.html", "404.html", "ads.txt", "phoenix.html", "break-the-loop.html", "break-the-loop.js"]) {
      fs.writeFileSync(path.join(root, file), "");
    }
    // The combined site build also publishes the mobile app.
    for (const file of ["app.html", "push-admin.html", "site-sw.js", "site.webmanifest", "ptg-app-icon.svg", "ptg-app-icon-192.png", "ptg-app-icon-512.png"]) {
      fs.writeFileSync(path.join(root, file), "");
    }
    const source = path.resolve(__dirname, "..");
    fs.copyFileSync(path.join(source, "rpg/script/game.js"), path.join(root, "rpg/script/game.js"));
    fs.cpSync(path.join(source, "scripts"), path.join(root, "scripts"), {recursive: true});

    for (const file of ["sitemap.xml", "robots.txt"]) {
      fs.copyFileSync(path.join(source, file), path.join(root, file));
    }
    build("cloudflare", root);

    const dist = path.join(root, "dist");
    for (const file of ["sitemap.xml", "robots.txt"]) {
      assert.equal(fs.readFileSync(path.join(dist, file), "utf8"), fs.readFileSync(path.join(root, file), "utf8"), file);
    }
    const game = fs.readFileSync(path.join(dist, "rpg/script/game.js"), "utf8");
    const recorderSource = game.match(/from\s+"([^"]+\/starlight-recorder\.js)"/)?.[1];
    assert.ok(recorderSource, "the RPG entry point imports the recorder");
    const recorder = path.resolve(dist, "rpg/script", recorderSource);
    const code = fs.readFileSync(recorder, "utf8");
    for (const [, dependency] of code.matchAll(/from\s+"(\.\/[^"]+)"/g)) {
      assert.ok(fs.statSync(path.resolve(path.dirname(recorder), dependency)).isFile(), dependency);
    }

    build("legacy", root);
    assert.equal(fs.existsSync(path.join(dist, "scripts")), false);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
