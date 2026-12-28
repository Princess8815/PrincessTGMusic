const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const crypto=require("node:crypto");
const {build}=require("../build-site.cjs");
const src=path.resolve(__dirname,"../downloads/minecraft/controller");
const files={
 "PrincessTG-Java-Controller-Pack-26.4.1-r2.mrpack":"5fc5ff544caa090ebd671ba65486cd6258091295b714d06fc94cae7d430a123d",
 "PrincessTG-Java-Controller-Pack-26.4.1-r2-Windows.zip":"c7ee89323b952555daa049ccf39c7d8ce64e93bd0384874efa8ffd7fe6e332f4"
};
const original={
 "PrincessTG-Java-Controller-Pack-26.4.1.mrpack":"9441f2fb2e69a35d63dfd2fe7926075e0532413bde3cfcef447aaef27da3e820",
 "PrincessTG-Java-Controller-Pack-26.4.1-Windows.zip":"c33b3a30ec572532feacd4876022bddfa8ed7013df960ba4fbe6a8a6a1dcbff3"
};
const hash=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
test("reviewed controller downloads publish unchanged only to production static build",()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"ptg-controller-release-"));
 try{
  for(const dir of ["albums","arts","assets","audioPlayer","data","images","pages","rpg","script","scripts","styles"])fs.mkdirSync(path.join(root,dir),{recursive:true});
  for(const f of ["index.html","404.html","ads.txt","phoenix.html","break-the-loop.html","break-the-loop.js","app.html","push-admin.html","site-sw.js","site.webmanifest","ptg-app-icon.svg","ptg-app-icon-192.png","ptg-app-icon-512.png"])fs.writeFileSync(path.join(root,f),"");
  const rel="downloads/minecraft/controller";
  const d=path.join(root,rel);fs.mkdirSync(d,{recursive:true});fs.cpSync(src,d,{recursive:true});
  fs.writeFileSync(path.join(d,"not-for-release.dat"),"private fixture");
  const beta=path.join(root,"downloads/ptg-write/beta");fs.mkdirSync(beta,{recursive:true});fs.writeFileSync(path.join(beta,"index.html"),"previous release");
  fs.copyFileSync(path.resolve(__dirname,"../_headers"),path.join(root,"_headers"));
  build("cloudflare",root);
  const dist=path.join(root,"dist",rel);
  assert.deepEqual(fs.readdirSync(dist).sort(),["SHA256SUMS.txt","index.html",...Object.keys(files),...Object.keys(original)].sort());
  assert.equal(fs.readFileSync(path.join(dist,"index.html"),"utf8"),fs.readFileSync(path.join(src,"index.html"),"utf8"));
  const html=fs.readFileSync(path.join(dist,"index.html"),"utf8"),headers=fs.readFileSync(path.join(root,"dist","_headers"),"utf8"),sum=fs.readFileSync(path.join(dist,"SHA256SUMS.txt"),"utf8");
  for(const [name,h] of Object.entries(original)){assert.equal(hash(path.join(dist,name)),h);assert.ok(!html.includes('href="./'+name+'"'));}
  for(const [name,h] of Object.entries(files)){
   assert.equal(hash(path.join(dist,name)),h);
   assert.ok(html.includes('href="./'+name+'"')&&html.includes(h));
   assert.ok(sum.includes(h+"  "+name));
   assert.ok(headers.includes('/'+rel+'/'+name+'\n  Cache-Control: public, max-age=31536000, immutable\n  Content-Type: application/zip\n  Content-Disposition: attachment; filename="'+name+'"')||headers.includes('/'+rel+'/'+name+'\r\n  Cache-Control: public, max-age=31536000, immutable\r\n  Content-Type: application/zip\r\n  Content-Disposition: attachment; filename="'+name+'"'));
  }
  assert.equal(fs.readFileSync(path.join(root,"dist/downloads/ptg-write/beta/index.html"),"utf8"),"previous release");
  assert.ok(!html.includes("controller-launcher.js")&&!html.includes("app-audio-priority.js")&&!html.includes("127.0.0.1"));
  build("legacy",root);
  assert.equal(fs.existsSync(path.join(root,"dist",rel)),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
