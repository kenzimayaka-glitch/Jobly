"""General publisher feed only, no country query or individual job browsing."""
from urllib.request import Request,urlopen
import re,json
from collections import Counter
from xml.etree import ElementTree as ET
origin="https://remowork.life"
def read(path):
    with urlopen(Request(origin+path,headers={"User-Agent":"JoblyFeedReview/1.0 (+https://jobly-c0651.vercel.app)"}),timeout=12) as r:
        assert r.url==origin+path
        raw=r.read(1500001);assert len(raw)<=1500000
        return raw.decode()
rules=read("/robots.txt")
part=rules.split('User-agent: *',1)[1].split('User-agent:',1)[0]
for line in part.splitlines():
    if line.lower().startswith('disallow:'):
        v=line.split(':',1)[1].strip()
        if v:assert not re.match(re.escape(v).replace('\\*','.*'),"/feeds/jobs")
xml=read("/feeds/jobs")
assert '<!DOCTYPE' not in xml and '<!ENTITY' not in xml
rows=ET.fromstring(xml).findall("channel/item")
assert len(rows)<=100
print("FEED_MARKUP",len(rows))
for k in ["title","description","link"]:
    docs=[x.findtext(k,"") for x in rows]
    print("SHAPE",k,Counter(re.sub(r'\w+',"_",v[:115])[:58] for v in docs).most_common(4))
    print("FIELDS",k,{s:sum(s in v for v in docs) for s in [" at "," — "," | ","Location:","Open to:","Worldwide","Remote:","Cameroon"," · ","<p>","<b>","<br","<strong>","Where:"]})
