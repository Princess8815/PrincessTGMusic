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
 if(["rpg/index.html","rpg/console.html","phoenix.html","break-the-loop.html"].includes(relative)||/\b(?:site-shell|auth|controller-launcher)\.js\b/.test(html))return html;
 const src=path.posix.relative(path.posix.dirname(relative),"script/controller-launcher.js");
 const tag='<script type="module" src="'+escaped(src)+'"></script>';
 return /<\/head>/i.test(html)?html.replace(/<\/head>/i,tag+"\n</head>"):html+tag;
}
function standaloneRpg(html){
  return html.replace("<html lang=\"en\">","<html lang=\"en\" data-rpg-console=\"true\">")
    .replace("</head>",'<link rel="manifest" href="./console.webmanifest"><meta name="theme-color" content="#152c33"><link rel="stylesheet" href="styles/console.css"></head>')
    .replace(/<title>Axolotl RPG<\/title>/,"<title>Axolotl RPG · Standalone Playtest</title>");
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
  const consoleManifest=path.join(root,"rpg/console.webmanifest");
  if(mode==="cloudflare"&&fs.existsSync(consoleManifest)){
    fs.writeFileSync(path.join(output,"rpg/console.html"),standaloneRpg(fs.readFileSync(path.join(root,"rpg/index.html"),"utf8")));
  }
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
      const html=fs.readFileSync(file,"utf8");
      fs.writeFileSync(file,mode==="legacy"?legacyPage(html,relative):addControllerLauncher(updateMetadata(html),relative));
      count++;
    }
  }
  walk(output);return count;
}
module.exports={legacyTarget,updateMetadata,addControllerLauncher,standaloneRpg,legacyPage,build,DEST,OLD};
if(require.main===module) console.log("Published "+build(process.argv[2])+" HTML pages in "+process.argv[2]+" mode.");
