import test from "node:test";
import assert from "node:assert/strict";
import {computerWebAddress} from "../rpg/script/computer-web-browser.js";
test("opens normal websites and treats text as an explicit search",()=>{
 assert.deepEqual(computerWebAddress("en.wikipedia.org/wiki/Axolotl"),{url:"https://en.wikipedia.org/wiki/Axolotl",search:false});
 assert.equal(computerWebAddress("http://www.gutenberg.org/books#list").url,"http://www.gutenberg.org/books#list");
 assert.equal(computerWebAddress("axolotl care + feeding").url,"https://duckduckgo.com/?q=axolotl%20care%20%2B%20feeding");
 assert.equal(computerWebAddress("https://bücher.de/").url,"https://xn--bcher-kva.de/");
});
test("PrincessTG aliases use the live HTTPS hostname and preserve navigation",()=>{
 assert.equal(computerWebAddress("https://www.princesstg-creations.com/").url,"https://princesstg-creations.com/");
 assert.equal(computerWebAddress("http://princesstg-creations.com/rpg/?test=1#home").url,"https://princesstg-creations.com/rpg/?test=1#home");
 assert.equal(computerWebAddress("www.princesstg-creations.com.example.com").url,"https://www.princesstg-creations.com.example.com/");
});

test("does not turn risky addresses into navigations or searches",()=>{
 for(const address of ["JaVaScRiPt:alert(1)","data:text/html,<script>","file:///etc/passwd","https://localhost/","http://localtest.local/","http://2130706433/","http://127.0.0.1/","http://0x7f000001/","https://[::1]/","https://example.org:8080","https://example.org@host.invalid","https://name:pass@example.org","/rpg/","https:///www.example.org","https://example.org\\path","https://www.exa\nmple.org"])assert.equal(computerWebAddress(address),null,address);
});
