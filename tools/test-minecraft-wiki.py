from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1];dist=root/'dist';wiki=dist/'minecraft/wiki'
class P(HTMLParser):
 def __init__(self):super().__init__();self.ids=set();self.links=[];self.scripts=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if 'id'in d:assert d['id'] not in self.ids,d['id'];self.ids.add(d['id'])
  if 'href'in d and t=='a':self.links.append(d['href'])
  if 'src'in d and t in ('img','script'):self.scripts.append(d['src'])
def parse(f):q=P();q.feed(f.read_text(encoding='utf-8-sig'));return q
files={f.resolve():parse(f) for f in wiki.glob('*.html')};assert len(files)==14
checks=0
for file,parsed in files.items():
 for h in parsed.links+parsed.scripts:
  u=urlsplit(h)
  if u.scheme or u.netloc:continue
  target=(dist/unquote(u.path.lstrip('/')) if u.path.startswith('/') else file.parent/unquote(u.path)) if u.path else file
  if target.is_dir():target/= 'index.html'
  if not target.exists() and target.suffix=='':target=target.with_suffix('.html')
  assert target.exists(),(file,h,target)
  if u.fragment and target.resolve() in files:assert u.fragment in files[target.resolve()].ids,(file,h)
  checks+=1
s=(wiki/'search-index.js').read_text(encoding='utf-8');index=json.loads(s.removeprefix('window.PTG_WIKI_INDEX=').strip().removesuffix(';'));assert len(index)==459
for row in index:
 u=urlsplit(row['url']);f=(wiki/u.path).resolve();assert f in files and (not u.fragment or u.fragment in files[f].ids),row;checks+=1
assert len([x for x in index if x['group']=='Fish catalog'])==66
assert len([x for x in index if x['url'].startswith('./magic.html#spell-') and x['url']!='./magic.html#spell-catalog'])==282
assert len([x for x in index if x['title'].startswith('Tutorial ')])>=21
print('Wiki static/link/index PASS',checks,'checks; public files',len(list(wiki.iterdir())))

