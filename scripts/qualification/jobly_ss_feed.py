"""South Sudan feed contract only. Never queue, publish, download a detail or follow an external link."""
import json,re,time,datetime,sys,urllib.request,urllib.error,urllib.robotparser
from urllib.parse import urlsplit
ORIGIN="https://jubajobs.com"
PATH="/feed/jobs?format=json"
AGENT="JoblyFeedReview"
class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def read(path,limit):
    req=urllib.request.Request(ORIGIN+path,headers={"User-Agent":AGENT+"/1.0 (+https://jobly-c0651.vercel.app)", "Accept":"application/json" if path==PATH else "text/plain"})
    with urllib.request.build_opener(Direct).open(req,timeout=12) as res:
        if res.status!=200 or res.url!=ORIGIN+path:raise ValueError("transport")
        if path==PATH and res.headers.get_content_type()!='application/json':raise ValueError('type')
        data=res.read(limit+1)
        if len(data)>limit:raise ValueError("size")
        return data.decode("utf-8")
def candidate(row,day):
    if not isinstance(row,dict) or type(row.get("id"))!=int or row["id"]<=0:return False
    if not all(isinstance(row.get(k),str) and 0<len(row[k].strip())<=250 for k in ('url','title','organization','deadline','posted_at','location')):return False
    if not re.fullmatch(r"https://jubajobs\.com/listings/"+str(row['id'])+r"(?:[-/][A-Za-z0-9-]+)?",row["url"]):return False
    if not re.fullmatch(r"(?:Juba,\s*)?(?:SS|South Sudan)",row['location'].strip(),re.I):return False
    if any(re.search(r"@|https?://|\d{7,}|\b(?:tender|scholarship|volunteer|unpaid|internship|roster|expression of interest)\b",row[k],re.I) for k in ('title','organization')):return False
    try:
        exp=datetime.date.fromisoformat(row['deadline'])
        stamp=datetime.datetime.fromisoformat(row['posted_at'].replace("Z","+00:00"))
        if stamp.tzinfo is None:return False
        posted=stamp.astimezone(datetime.timezone.utc).date()
        return day<exp and day-datetime.timedelta(days=30)<posted<day
    except ValueError:return False
def check():
    j=dict(id=4,title="Planner",organization="Example",location="Juba, SS",url=ORIGIN+"/listings/4",posted_at="2026-12-20T08:00:00Z",deadline="2027-01-03")
    day=datetime.date(2026,12,28)
    assert candidate(j,day)
    for diff in [dict(id=6),dict(location="Remote"),dict(location="Sudan"),dict(deadline="2026-12-28"),dict(title="Unpaid internship"),dict(posted_at="2026-12-29T09:00:00Z"),dict(posted_at="invalid"),dict(organization=""),dict(url="https://example.org/listings/4")]:
        assert not candidate(j|diff,day)
    print("JU_SS contract=10/10 synthetic")
def probe():
    try:robots=read("/robots.txt",512000)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        robots=""
    rp=urllib.robotparser.RobotFileParser()
    rp.parse(robots.splitlines())
    if not rp.can_fetch(AGENT,ORIGIN+PATH) or '<html' in robots.lower():return 'ROBOTS_HOLD'
    delay=max(2,rp.crawl_delay(AGENT) or 0)
    if delay>15 or rp.request_rate(AGENT):return 'RATE_HOLD'
    time.sleep(delay)
    payload=json.loads(read(PATH,1500000))
    rows=payload.get("items")
    if not isinstance(rows,list) or not payload.get("attribution"):return 'SCHEMA_HOLD'
    day=datetime.datetime.now(datetime.timezone.utc).date()
    eligible={r["id"] for r in rows if candidate(r,day)}
    print("JU_SS http=200 items=%d date_location_link_candidates=%d publication=0 kpi=0"%(len(rows),len(eligible)))
    return "DISPLAY_RIGHTS_REVIEW"
if __name__=="__main__":
    check()
    if sys.argv[1:]==['--once']:
        try:print("JU_SS",probe())
        except urllib.error.HTTPError as e:print("JU_SS HTTP_HOLD",e.code)
        except (OSError,ValueError,AttributeError,TypeError) as e:print("JU_SS HOLD",type(e).__name__)
