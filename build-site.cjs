// Dependency-free publishing for the two hosts; source files are never edited.
const fs = require("node:fs");
const path = require("node:path");
const OLD = "https://princess8815.github.io/PrincessTGMusic";
const DEST = "https://princesstg-creations.com";
const PUBLIC = ["index.html","404.html","ads.txt","phoenix.html","break-the-loop.html","break-the-loop.js","albums","arts","assets","audioPlayer","data","images","pages","rpg","script","styles"];
function legacyTarget(location) {
  if (location.origin !== "https://princess8815.github.io") return null;
  const base = "/PrincessTGMusic";
  if (location.pathname !== base && !location.pathname.startsWith(base + "/")) return null;
  // Assign pathname on a fixed origin rather than interpreting arbitrary input as a URL.
  const target = new URL("https://princesstg-creations.com/");
  target.pathname = location.pathname.slice(base.length) || "/";
  target.search = location.search;
  target.hash = location.hash;
  return target.href;
}
function escaped(value) {
  return String(value).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function publicUrl(relative) {
  return DEST + "/" + relative.split("/").map(encodeURIComponent).join("/");
}
function updateMetadata(html) {
  // Only rewrite metadata/canonical tags, not lyrics, descriptions or arbitrary user links.
  return html.replace(/<(?:meta|link)\b[^>]*>/gi, tag => {
    if (!/\b(?:property|name)\s*=\s*["'](?:og:(?:url|image(?::secure_url)?)|twitter:(?:url|image(?::src)?))["']/i.test(tag) &&
        !/\brel\s*=\s*["']canonical["']/i.test(tag)) return tag;
    return tag.replace(/\b(content|href)(\s*=\s*["'])(https:\/\/(?:princess8815\.github\.io\/PrincessTGMusic|princesstgcreations\.pages\.dev))(?=\/|["'?#])/gi,
      (_,attr,separator)=>attr+separator+DEST);
  });
}
function addControllerLauncher(html,relative){
 // These standalone game pages own their input; keep the site-wide launcher out.
 if(["rpg/index.html","phoenix.html","break-the-loop.html"].includes(relative)||/\b(?:site-shell|auth|controller-launcher)\.js\b/.test(html))return html;
 const src=path.posix.relative(path.posix.dirname(relative),"script/controller-launcher.js");
 const tag='<script type="module" src="'+escaped(src)+'"></script>';
 return /<\/head>/i.test(html)?html.replace(/<\/head>/i,tag+"\n</head>"):html+tag;
}
function addAppAudioPriority(html,relative){
  if(relative==="app.html")return html;
  const src=path.posix.relative(path.posix.dirname(relative),"script/app-audio-priority.js");
  return html.replace(/<head(?:\s[^>]*)?>/i,head=>head+'\n<script src="'+escaped(src)+'"></script>');
}
function appPlaylistPage(profileHtml){
  const start=profileHtml.indexOf('<section class="profile-card profile-panel profile-playlists"');
  const end=profileHtml.indexOf("<!-- MEMBER-TO-MEMBER PRIVATE SITE MAIL -->",start);
  if(start<0||end<0)throw Error("Missing shared playlist panel");
  const panel=profileHtml.slice(start,end)
    .replace(/\srole="tabpanel" aria-labelledby="profile-tab-playlists" data-profile-panel="playlists" hidden/,'')
    .replace('id="profile-playlist-send"','id="profile-playlist-send" hidden');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>My Playlists | PrincessTG Creations</title>
<link rel="stylesheet" href="./profile.page-1.css"><link rel="stylesheet" href="./profile.page-2.css">
<link rel="stylesheet" href="../styles/auth.css"><link rel="stylesheet" href="../styles/profile-dashboard.css?v=app-view-1">
<script type="module" src="../script/auth.js"></script>
<script type="module" src="../script/app-playlists-ui.js"></script>
</head><body class="ptg-app-playlist-view"><div id="auth-container"></div><main>${panel}</main></body></html>`;
}
function legacyPage(html,relative) {
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
  const metadata = (head.match(/<title\b[^>]*>[\s\S]*?<\/title>|<meta\b[^>]*>|<link\b[^>]*>/gi) || [])
    .filter(tag => /^<title\b/i.test(tag) || /^<meta\b/i.test(tag) &&
      !/\bhttp-equiv\s*=/i.test(tag) || /^<link\b/i.test(tag) && /\brel\s*=\s*["']canonical["']/i.test(tag));
  const fallback = relative === "404.html" ? DEST+"/" : publicUrl(relative);
  const preserved = updateMetadata(metadata.join("\n"));
  // Keep metadata visible to crawlers; no unconditional meta refresh or HTTP redirect.
  // The browser redirect runs before any application code, including Firebase or checkout.
  return '<!doctype html>\n<html lang="en"><head>\n'+
    '<meta charset="utf-8"><meta name="referrer" content="no-referrer">\n'+preserved+
    '\n<script>(()=>{const target=('+legacyTarget.toString()+')(location);if(target)location.replace(target);})();</script>'+
    '\n<style>body{font:1.1rem system-ui;max-width:44rem;margin:12vh auto;padding:1.5rem;background:#111827;color:#f3f4f6}a{color:#c4b5fd}</style>'+
    '\n</head><body><main><h1>PrincessTG Creations has moved</h1><p>Opening the same page at our new home.</p>'+
    '<p><a href="'+escaped(fallback)+'">Continue to PrincessTG Creations</a></p>'+
    '<noscript><p>Automatic navigation requires JavaScript. Use the link above; query parameters and anchors may need to be copied manually.</p></noscript></main></body></html>\n';
}
function build(mode,root=__dirname,output=path.join(root,"dist")) {
  if (!["cloudflare","legacy"].includes(mode)) throw Error("Use cloudflare or legacy mode");
  // Only the designated output directory can be replaced.
  if (path.resolve(output)!==path.resolve(root,"dist")) throw Error("Unexpected output directory");
  fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
  // The RPG entry point imports the browser recorder from scripts/ (plural).
  const appPages=["app.html","push-admin.html"];
  const appAssets=["site-sw.js","site.webmanifest","ptg-app-icon.svg","ptg-app-icon-192.png","ptg-app-icon-512.png"];
  const entries = mode === "cloudflare" ? [...PUBLIC, "scripts", ...appPages, ...appAssets] : [...PUBLIC,...appPages];
  for(const entry of entries){
    fs.cpSync(path.join(root,entry),path.join(output,entry),{
      recursive:true,filter: source=>{
        const name=path.basename(source);
        return !name.startsWith(".")&&!/\.bak$/i.test(name)&&!fs.lstatSync(source).isSymbolicLink();
      }
    });
  }
  // Publish only standalone Android beta page, signed manifest and versioned packages.
  const betaPath="downloads/ptg-write/beta", betaRoot=path.join(root,betaPath);
  if(mode==="cloudflare"&&fs.existsSync(betaRoot)){
    for(const item of fs.readdirSync(betaRoot,{withFileTypes:true})){
      if(!item.isFile()||!(/^(?:index\.html|latest\.json|PTG-Write-Android-\d+\.\d+\.\d+-beta\.(?:apk|ptgupdate))$/.test(item.name)))continue;
      const source=path.join(betaRoot,item.name);
      if(fs.statSync(source).size>25*1024*1024)throw Error("Android beta asset exceeds Cloudflare Pages limit: "+item.name);
      const dest=path.join(output,betaPath,item.name);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.copyFileSync(source,dest);
    }
  }
  // Publish exactly the reviewed client pack release. Never copy unrelated
  // downloads, local game profiles, account files or private server data.
  const controllerPath="downloads/minecraft/controller";
  const controllerRoot=path.join(root,controllerPath);
  if(mode==="cloudflare"&&fs.existsSync(controllerRoot)){
    const allowed=["index.html","SHA256SUMS.txt","PrincessTG-Java-Controller-Pack-26.4.1.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r2.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r2-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r3.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r3-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r4.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r4-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r5.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r5-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r6.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r6-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r7.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r7-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r8.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r8-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r9.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r9-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r10.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r10-Windows.zip","PrincessTG-Java-Controller-Pack-26.4.1-r11.mrpack","PrincessTG-Java-Controller-Pack-26.4.1-r11-Windows.zip"];
    for(const name of allowed){
      const source=path.join(controllerRoot,name);
      const stat=fs.lstatSync(source);
      if(!stat.isFile()||stat.isSymbolicLink()||stat.size>25*1024*1024)throw Error("Invalid controller release file: "+name);
      const dest=path.join(output,controllerPath,name);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.copyFileSync(source,dest);
    }
  }
  // Publish only the reviewed Minecraft wiki static guide files, never game/account data.
  const wikiPath="minecraft/wiki",wikiRoot=path.join(root,wikiPath);
  if(mode==="cloudflare"&&fs.existsSync(wikiRoot)){
    const allowed=["index.html","getting-started.html","tutorial.html","controls.html","skills.html","gathering.html","crafting.html","combat.html","magic.html","adventure.html","inventory.html","economy.html","social.html","updates.html","wiki.css","wiki.js","search-index.js"];
    for(const name of allowed){const source=path.join(wikiRoot,name);const stat=fs.lstatSync(source);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>1024*1024)throw Error("Invalid wiki release file: "+name);const dest=path.join(output,wikiPath,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(source,dest);}
  }
  const profilePath=path.join(root,"pages/profile.html"),playlistsSource=path.join(root,"script/profile-playlists.js");
  if(mode==="cloudflare"&&fs.existsSync(profilePath)&&fs.existsSync(playlistsSource)){
    const profile=fs.readFileSync(profilePath,"utf8");
    fs.writeFileSync(path.join(output,"pages/app-playlists.html"),appPlaylistPage(profile));
    // Keep one playlist implementation. A fresh entry and dependency URLs
    // prevent older cached profile modules from being mixed into this view.
    const source=fs.readFileSync(playlistsSource,"utf8");
    const ui=source.replace(/"(\.\/(?:mobile-core\.mjs|music-playlists\.js))"/g,'"$1?v=app-view-1"');
    fs.writeFileSync(path.join(output,"script/app-playlists-ui.js"),ui);
  }
  // Crawl discovery files are public static assets on the production host.
  if(mode==="cloudflare")for(const name of ["sitemap.xml","robots.txt"]){
    const source=path.join(root,name);
    if(fs.existsSync(source))fs.copyFileSync(source,path.join(output,name));
  }
  const headers=path.join(root,"_headers");
  if(mode==="cloudflare"&&fs.existsSync(headers))fs.copyFileSync(headers,path.join(output,"_headers"));
  const redirectFile=path.join(root,"_redirects");
  if(fs.existsSync(redirectFile)){
    if(mode==="cloudflare")fs.copyFileSync(redirectFile,path.join(output,"_redirects"));
    else for(const line of fs.readFileSync(redirectFile,"utf8").split(/\r?\n/)){
      const [from,to,status]=line.trim().split(/\s+/);if(status!=="301"||!from?.startsWith("/")||!to?.startsWith("/"))continue;
      const file=path.join(output,from.slice(1));fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,`<!doctype html>\n<html lang="en">\n<head>\n<title>Page moved</title>\n</head>\n<body>\n<a href="${escaped(DEST+to)}">Open updated page</a>\n</body>\n</html>\n`);
    }
  }
  let count=0;
  function walk(folder){
    for(const item of fs.readdirSync(folder,{withFileTypes:true})){
      const file=path.join(folder,item.name);
      if(item.isDirectory()){walk(file);continue;}
      if(!item.isFile()||!/\.html$/i.test(item.name))continue;
      const relative=path.relative(output,file).split(path.sep).join("/");
      if(relative==="downloads/ptg-write/beta/index.html"||relative==="downloads/minecraft/controller/index.html"){count++;continue;}
      const html=fs.readFileSync(file,"utf8");
      fs.writeFileSync(file,mode==="legacy"?legacyPage(html,relative):addAppAudioPriority(addControllerLauncher(updateMetadata(html),relative),relative));
      count++;
    }
  }
  walk(output);return count;
}
module.exports={legacyTarget,updateMetadata,addControllerLauncher,legacyPage,appPlaylistPage,build,DEST,OLD};
if(require.main===module) console.log("Published "+build(process.argv[2])+" HTML pages in "+process.argv[2]+" mode.");
