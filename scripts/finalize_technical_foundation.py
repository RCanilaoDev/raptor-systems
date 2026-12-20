from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
import html, json, re, xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]; BASE="https://raptorconsultinggroup.com"
ORG_LOGO=BASE+"/assets/raptor-consulting-logo-img-header.webp"
DEFAULT_SHARE_IMAGE=BASE+"/assets/raptor-consulting-group-og-earth-v1.jpg"
DEFAULT_SHARE_ALT="Blue and silver Raptor Consulting Group logo above Earth at night."
CONSENT_HEAD="""<link rel="stylesheet" href="/assets/consent.css?v=1"/>
<script defer src="/assets/consent.js?v=1"></script>"""
FAVICONS='''<link href="/favicon.ico?v=16.01" rel="icon" sizes="any"/><link href="/assets/raptor-consulting-favicon-32.png?v=16.01" rel="icon" sizes="32x32" type="image/png"/><link href="/assets/raptor-consulting-favicon-16.png?v=16.01" rel="icon" sizes="16x16" type="image/png"/><link href="/assets/raptor-consulting-apple-touch-icon.png?v=16.01" rel="apple-touch-icon" sizes="180x180"/>'''

class SocialTags(HTMLParser):
    """Read existing head metadata so custom previews take precedence."""
    def __init__(self):
        super().__init__()
        self.values = {}

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            attrs = dict(attrs)
            key = attrs.get("property") or attrs.get("name") or ""
            self.values.setdefault(key.lower(), attrs.get("content", ""))


def fill_social_defaults(text, canonical, title, description):
    head, end, body = text.partition("</head>")
    if not end:
        raise ValueError(f"Missing closing head tag on {canonical}")
    parser = SocialTags()
    parser.feed(head)
    existing = parser.values
    image = existing.get("og:image") or existing.get("og:image:url") or DEFAULT_SHARE_IMAGE
    defaults = {
        "robots": "index,follow,max-image-preview:large",
        "og:type": "website", "og:title": title,
        "og:description": description, "og:url": canonical,
        "og:site_name": "Raptor Consulting Group",
    }
    if not existing.get("og:image:url"):
        defaults["og:image"] = image
    alt = existing.get("og:image:alt")
    if image == DEFAULT_SHARE_IMAGE:
        alt = alt or DEFAULT_SHARE_ALT
        defaults.update({"og:image:type": "image/jpeg", "og:image:width": "1200",
                         "og:image:height": "630", "og:image:alt": alt})
    defaults.update({"twitter:card": "summary_large_image", "twitter:title": title,
                     "twitter:description": description, "twitter:image": image})
    if alt and existing.get("twitter:image", image) == image:
        defaults["twitter:image:alt"] = alt

    missing = []
    for key, value in defaults.items():
        if key in existing:
            continue
        attr = "property" if key.startswith("og:") else "name"
        missing.append(f'<meta content="{html.escape(value)}" {attr}="{key}"/>')
    if not missing:
        return text
    tags = "\n".join(missing) + "\n"
    marker = '<meta content="#1A75C7" name="theme-color"/>'
    if marker in head:
        head = head.replace(marker, marker + "\n" + tags, 1)
    else:
        head += "\n" + tags
    return head + end + body

root=ET.parse(ROOT/"sitemap.xml").getroot(); ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
urls=[n.text for n in root.findall("s:url/s:loc",ns)]
for canonical in urls:
    path=urlparse(canonical).path; file=ROOT/("index.html" if path=="/" else path.strip("/")+"/index.html")
    text=file.read_text(encoding="utf-8")
    title=html.unescape(re.search(r"<title>(.*?)</title>",text,re.S).group(1)).strip()
    description=html.unescape(re.search(r'<meta content="([^"]*)" name="description"',text).group(1)).strip()
    text=fill_social_defaults(text, canonical, title, description)
    text=re.sub(r'(?:<link href="/?favicon\.ico[^>]*>|<link href="/?assets/raptor-consulting-(?:favicon-(?:32|16)|apple-touch-icon)[^>]*>)+',FAVICONS,text)
    if 'googletagmanager.com/' in text: raise ValueError(f"Remove direct GTM markup from {file}")
    if '/assets/consent.js?' not in text: text=text.replace('<head>','<head>\n'+CONSENT_HEAD,1)
    match=re.search(r'<script(?: data-raptor-schema="v1")? type="application/ld\+json">(.*?)</script>',text,re.S)
    if match:
      data=json.loads(match.group(1)); graph=data.setdefault('@graph',[])
      org=next((x for x in graph if x.get('@id')==BASE+'/#organization'),None)
      if org is None: org={"@type":"Organization","@id":BASE+"/#organization"}; graph.insert(0,org)
      org.update({"@type":"Organization","@id":BASE+"/#organization","name":"Raptor Consulting Group","url":BASE+"/","email":"raptorsystems.ai@gmail.com","founder":{"@id":BASE+"/about/ricardo-canilao/#person"},"areaServed":{"@type":"AdministrativeArea","name":"Orange County, California"},"logo":{"@type":"ImageObject","@id":BASE+"/#logo","url":ORG_LOGO,"contentUrl":ORG_LOGO}})
      website=next((x for x in graph if x.get('@id')==BASE+'/#website'),None)
      if website is None: graph.insert(1,{"@type":"WebSite","@id":BASE+"/#website","url":BASE+"/","name":"Raptor Consulting Group","publisher":{"@id":BASE+"/#organization"},"inLanguage":"en-US"})
      for node in graph:
        if node.get('@id')==canonical+'#webpage': node.update({"url":canonical,"isPartOf":{"@id":BASE+"/#website"},"inLanguage":"en-US"})
      replacement='<script data-raptor-schema="v2" type="application/ld+json">'+json.dumps(data,separators=(',',':'))+'</script>'
      text=text[:match.start()]+replacement+text[match.end():]
    file.write_text(text,encoding="utf-8")

not_found=ROOT/"404.html"
not_found.write_text('''<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta content="width=device-width,initial-scale=1" name="viewport"/><title>Page Not Found | Raptor Consulting Group</title><meta content="noindex,follow" name="robots"/><link href="/styles.css" rel="stylesheet"/><link href="/favicon.ico?v=16.01" rel="icon"/></head><body><main class="section shell"><div class="eyebrow">SYSTEM // 404</div><h1>That page is outside the current system.</h1><p class="hero-lede">The address may have changed during Raptor's architecture realignment.</p><div class="hero-actions"><a class="button button-primary" href="/">Return Home</a><a class="button button-secondary" href="/services/">Explore Services</a></div></main></body></html>''',encoding="utf-8")
print(f"Finalized {len(urls)} canonical pages and 404.html")
