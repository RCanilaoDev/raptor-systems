"""Check the phase-one contract without an external service or browser."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json
import re
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
URL='https://raptorconsultinggroup.com/ai-training/'
PAGE=ROOT/'ai-training/index.html'
SRC=PAGE.read_text(encoding='utf-8')
errors=[]
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=[];self.links=[];self.h1=0;self.faqs=0;self.canonical=[];self.nav=False;self.nav_links=[];self.img_no_alt=0
 def handle_starttag(self,t,a):
  d=dict(a)
  if 'id' in d:self.ids.append(d['id'])
  if t=='h1':self.h1+=1
  if t=='details' and self.nav is False:self.faqs+=1
  if t=='img' and 'alt' not in d:self.img_no_alt+=1
  if t=='nav' and d.get('id')=='primary-nav':self.nav=True
  if t=='a' and 'href' in d:
   self.links.append(d['href'])
   if self.nav:self.nav_links.append(d['href'])
  if t=='link' and d.get('rel')=='canonical':self.canonical.append(d.get('href'))
 def handle_endtag(self,t):
  if t=='nav' and self.nav:self.nav=False
def check(ok,msg):
 if not ok:errors.append(msg)
def read(f):
 p=Page();p.feed(f.read_text(encoding='utf-8'));return p
p=read(PAGE)
check(p.h1==1,'expected one H1')
check(p.canonical==[URL],'canonical mismatch')
check(not any(n>1 for n in Counter(p.ids).values()),'duplicate IDs')
check(p.img_no_alt==0,'missing image alt')
check(p.faqs==8,'expected eight FAQ disclosures')
check(all(h in p.ids for h in ['businesses','individuals','programs','framework','consultation','ai-essentials','business-operations','marketing-ecommerce','search-digital-growth','integration-advisory']),'missing anchor')
check(not re.search(r'googletagmanager\.com/|clarity\.ms/tag/',SRC),'direct tracking tag')
check(SRC.count('/assets/consent.js?')==1 and 'data-cookie-settings' in SRC,'consent component')
check('data-contact-action="email"' in SRC and 'data-contact-action="call"' in SRC,'contact CTA')
check(not any(x.startswith(('mailto:','tel:','sms:')) for x in p.links),'unexpected contact URI')
xml=ET.parse(ROOT/'sitemap.xml');urls=[x.text for x in xml.findall('.//{*}loc')]
check(urls.count(URL)==1,'sitemap entry')
m=re.search(r'<script data-raptor-schema="v7" type="application/ld\+json">(.*?)</script>',SRC,re.S)
check(bool(m),'v7 JSON-LD')
if m:
 graph=json.loads(m[1])['@graph'];g={x['@id']:x for x in graph}
 check(g[URL+'#webpage']['mainEntity']=={'@id':URL+'#service'},'page mainEntity')
 services=[x for x in graph if x['@type']=='Service']
 check(len(services)==6,'overall service and five programs')
 check(all(x['provider']=={'@id':'https://raptorconsultinggroup.com/#organization'} for x in services),'service provider')
 check(all(x['@id'].split('#')[1] in p.ids for x in services if x['@id']!=URL+'#service'),'service anchor')
count=0
for f in ROOT.rglob('index.html'):
 if not f.is_file() or '.parts' in f.parts:continue
 if f.relative_to(ROOT).as_posix() in ('website-optimization/index.html','website-optimization/services/index.html','contact/index.html'):continue
 q=read(f)
 if not q.nav_links:continue
 count+=1
 check(q.nav_links.count('/ai-training/')==1,f'{f.relative_to(ROOT)} primary nav')
 for h in q.links:
  u=urlparse(h)
  if u.path=='/ai-training/' and u.fragment:check(u.fragment in p.ids,f'{f.relative_to(ROOT)} unknown AI anchor: {h}')
for href in p.links:
 u=urlparse(href)
 if not u.scheme and (u.path.startswith('/') or not u.path):
  dest=(ROOT/('index.html' if u.path=='/' else u.path.strip('/')+'/index.html')) if u.path else PAGE
  check(dest.is_file(),f'new page target missing: {href}')
  if u.fragment and dest.is_file():check(u.fragment in read(dest).ids,f'new page fragment missing: {href}')
print(f'Navigation pages: {count}; FAQs: {p.faqs}; errors: {len(errors)}')
for e in errors:print(e)
raise SystemExit(bool(errors))
