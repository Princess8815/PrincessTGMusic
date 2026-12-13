import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {configureDocsReturn,docsReturnRoute} from "../script/docs-return-nav.mjs";

test("Docs returns to Novel Crafter and keeps a separate website exit",()=>{
 const known=docsReturnRoute("?from=novel-crafter&open=1");
 assert.equal(known.backHref,"./novel-crafter.html");
 assert.equal(known.backLabel,"Back to Novel Crafter");
 assert.equal(known.otherHref,"../index.html");
});
test("unknown or external Docs return parameters cannot redirect away from the site",()=>{
 const regular=docsReturnRoute("");
 assert.equal(regular.backHref,"../index.html");
 for(const search of ["?from=https://other.example","?from=%2f%2fother.example","?from=javascript:alert(1)","?return=https://other.example","?from=novel-crafter%2f%2e%2e"])
  assert.deepEqual(docsReturnRoute(search),regular);
 assert.equal(docsReturnRoute("?from=novel-crafter&return=//other.example").backHref,"./novel-crafter.html");
});
test("top Docs links work before editor startup and update together for the Novel route",()=>{
 const html=readFileSync(new URL("../pages/docs.html",import.meta.url),"utf8");
 assert.match(html,/<nav class="docs-return-nav"[\s\S]*id="doc-back-link" href="\.\.\/index.html"[\s\S]*<\/nav>\s*<main class="docs-app"/);
 const els=Object.fromEntries(["doc-back-link","doc-back-label","doc-other-tool"].map(id=>[id,{setAttribute(k,v){this[k]=v;}}]));
 configureDocsReturn({getElementById:id=>els[id]},"?from=novel-crafter");
 assert.equal(els["doc-back-link"].href,"./novel-crafter.html");
 assert.equal(els["doc-back-label"].textContent,"Back to Novel Crafter");
 assert.equal(els["doc-other-tool"].href,"../index.html");
});
