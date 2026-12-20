// Old public launch links opened the simplified test. Keep verified saves
// available through an explicit link without sending regular players there.
if (["princesstg-creations.com","www.princesstg-creations.com","princesstgcreations.pages.dev"].includes(location.hostname) &&
    new URLSearchParams(location.search).get("mode") !== "verified") {
  location.replace("axolotl-civilisation.html?solo=1");
}
