"""Kenya exact-eligibility remote feed contract only. Never queue, publish, download a detail or follow an external link."""
import json,re,time,datetime,sys,urllib.request,urllib.error,urllib.robotparser
from urllib.parse import urlsplit
ORIGIN="https://remowork.life"
PATH="/feeds/jobs?country=kenya&exact=1"
AGENT="JoblyFeedReview"
class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def read(path,limit):
    req=urllib.request.Request(ORIGIN+path,headers={"User-Agent":AGENT+"/1.0 (+https://jobly-c0651.vercel.app)", "Accept":"application/rss+xml, application/xml" if path==PATH else "text/plain"})
    with urllib.request.build_opener(Direct).open(req,timeout=12) as res:
        if res.status!=200 or res.url!=ORIGIN+path:raise ValueError("transport")
        if path==PATH and res.headers.get_content_type() not in ('application/rss+xml','application/xml','text/xml'):raise ValueError('type')
        data=res.read(limit+1)
        if len(data)>limit:raise ValueError("size")
        return data.decode("utf-8")
import xml.etree.ElementTree as ET
def key(url):
    x=urlsplit(url)
    if x.scheme!='https' or x.netloc!='remowork.life' or x.fragment:return None
    # Accept a full UUID, a numeric key or an opaque single segment followed
    # by a slash-delimited title. Never split an opaque hyphenated identifier.
    m=re.fullmatch(r"/jobs/([a-zA-Z0-9_-]{1,128})(?:/[a-zA-Z0-9_%-]{1,360})?/?",x.path)
    if not m:return None
    segment=m.group(1)
    uid=re.fullmatch(r"([0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})(?:-[a-zA-Z0-9_-]+)?",segment)
    if uid:return uid[1].lower()
    # No claims about first publication or duplicates across redistributors.
    if re.fullmatch(r"[A-Za-z0-9_]{5,96}",segment) and re.search("[0-9]",segment):return segment
    decimal=re.fullmatch(r"([0-9]+)(?:-[A-Za-z][a-zA-Z0-9_-]*)?",segment)
    return decimal[1] if decimal else None
def probe():
    try:robots=read("/robots.txt",512000)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        robots=""
    rp=urllib.robotparser.RobotFileParser()
    rp.parse(robots.splitlines())
    if "/*?" in robots:return "QUERY_HOLD"
    if not rp.can_fetch(AGENT,ORIGIN+PATH) or '<html' in robots.lower():return 'ROBOTS_HOLD'
    delay=max(2,rp.crawl_delay(AGENT) or 0)
    if delay>15 or rp.request_rate(AGENT):return 'RATE_HOLD'
    time.sleep(delay)
    raw=read(PATH,1500000)
    if "<!DOCTYPE" in raw.upper() or "<!ENTITY" in raw.upper():return "UNEXPECTED_XML"
    xml=ET.fromstring(raw)
    if xml.tag!="rss" or xml.find("channel") is None:return "RSS_HOLD"
    rows=xml.findall("channel/item")
    if len(rows)>100:return "LIMIT_HOLD"
    shapes={}
    for item in rows:
        x=urlsplit(item.findtext("link",""))
        category="EXTERNAL" if (x.scheme,x.netloc)!=("https","remowork.life") else "OTHER_ROUTE" if not x.path.startswith("/jobs/") else "SEGMENT" if "/" not in x.path[6:] else "MULTI_SEGMENT"
        shapes[category]=shapes.get(category,0)+1
    print("JU_KE link_shapes",json.dumps(shapes,sort_keys=True))
    links={key(r.findtext("link","")) for r in rows if r.findtext("title","").strip()}-{None}
    print("JU_KE http=200 rss=%d recognized_keys=%d published=0 kpi=0"%(len(rows),len(links)))
    return "SOURCE_CHECK_ONLY"
if __name__=="__main__":
    assert key(ORIGIN+"/jobs/42-new-title")==key(ORIGIN+"/jobs/42?utm_source=x")=="42"
    assert not key(ORIGIN+"/job/42") and not key("https://example.org/jobs/42") and not key(ORIGIN+"/jobs/unknown")
    assert key(ORIGIN+"/jobs/12345678-1234-1234-aaaa-123456789abc/title")=="12345678-1234-1234-aaaa-123456789abc"
    assert key(ORIGIN+"/jobs/AB001K/title")==key(ORIGIN+"/jobs/AB001K/new-title")=="AB001K"
    if sys.argv[1:]==['--once']:
        try:print("JU_KE",probe())
        except urllib.error.HTTPError as e:print("JU_KE HTTP_HOLD",e.code)
        except (OSError,ET.ParseError,ValueError,TypeError) as e:print("JU_KE HOLD",type(e).__name__,str(e) if str(e) in ("size","type","transport") else "")
