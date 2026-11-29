(function(){
      // One randomized axolotl design per page load. No external images or
      // network calls, so the 404 also works when broken asset URLs are involved.
      const friends=[
        {name:"Marina",description:"pink with a bow",
          body:"#ffa9c3",belly:"#ffe7ef",gill:"#fa76a2",fin:"#ef94b7",spark:"#fff6fa",
          freckle:"#e47c9d",decor:"bow"},
        {name:"Luna",description:"lavender with a star",
          body:"#c3b0ff",belly:"#f3eaff",gill:"#9879e8",fin:"#aa9cf0",spark:"#faf3ff",
          freckle:"#9a81cd",decor:"star"},
        {name:"Sprout",description:"mint green with a leaf",
          body:"#89dfb7",belly:"#e2fff0",gill:"#55bb9b",fin:"#79d0bf",spark:"#f2fff7",
          freckle:"#60b898",decor:"leaf"},
        {name:"Sunny",description:"golden with a tiny crown",
          body:"#ffc77c",belly:"#fff0cf",gill:"#f39583",fin:"#f6af67",spark:"#fff9e6",
          freckle:"#e99a78",decor:"crown"},
        {name:"Pearl",description:"sky blue with a seashell",
          body:"#93cfff",belly:"#e8f6ff",gill:"#74a7e7",fin:"#7cbae9",spark:"#f4fbff",
          freckle:"#86a1d5",decor:"shell"}
      ];
      const picked=friends[Math.floor(Math.random()*friends.length)];
      const art=document.getElementById("axolotl");
      for(const property of ["body","belly","gill","fin","spark"])
        art.style.setProperty("--"+property,picked[property]);
      art.querySelectorAll(".freckle").forEach(node=>node.style.fill=picked.freckle);
      art.querySelectorAll("[data-decor]").forEach(node=>{
        node.style.display=node.dataset.decor===picked.decor?"block":"none";
      });
      document.getElementById("axolotl-title").textContent=
        "A cute "+picked.description+" axolotl";
      document.getElementById("axolotl-caption").textContent=
        picked.name+" the axolotl is here to guide you back.";
      // GitHub Pages project sites are hosted under the repository path;
      // Live Server and future custom domains normally use their own root.
      const base=location.hostname.endsWith(".github.io")
        ?"/PrincessTGMusic/":"/";
      document.getElementById("redirect-now").href=base;
      document.getElementById("browse-songs").href=base+"audioPlayer/index.html";
      for(const mode of ["login","register"])document.getElementById("reef-"+mode).href=base+"pages/profile.html?reefSignIn="+mode+"#tab-collections";
      const id=picked.name.toLowerCase();
      // Save immediately, even if the network/module is unavailable on a 404.
      try{localStorage.setItem("ptg-reef-pending-v1:"+id,"1");}catch{}
      import(base+"script/reef-collection.js").then(async reef=>{
        reef.discoverAxolotl(id);
        const {auth}=await import(base+"script/firebase.js");
        await auth.authStateReady();
        if(auth.currentUser){
          document.getElementById("reef-discovery-note").textContent="You found "+picked.name+"! Check your collection in your profile.";
          document.getElementById("reef-login").textContent="My collection";
          document.getElementById("reef-login").href=base+"pages/profile.html#tab-collections";
          document.getElementById("reef-register").hidden=true;
          document.getElementById("reef-register").style.display="none";
        }
      }).catch(()=>{});
    })();
