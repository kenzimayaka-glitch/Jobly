"""One-off read-only feed qualification. Never publish or print the source content."""
import jobly_ke_remote as client
import datetime,email.utils,hashlib,urllib.error,urllib.robotparser,sys,json,time,re
from collections import Counter
from xml.etree import ElementTree as ET
markets={'CM':'cameroon','DZ':'algeria','BF':'burkina-faso','MA':'morocco','UG':'uganda','ET':'ethiopia'}
def measure(code,country,rs,seen):
    client.PATH="/feeds/jobs?country="+country+"&exact=1"
    if not rs.can_fetch(client.AGENT,client.ORIGIN+client.PATH):return {'hold':'robots'}
    xml=client.read(client.PATH,1500000)
    if re.search(r"<!DOCTYPE|<!ENTITY",xml,re.I):return {'hold':'xml'}
    root=ET.fromstring(xml)
    rows=root.findall("channel/item")
    if root.tag!="rss" or root.find("channel") is None or len(rows)>100:return {'hold':'format'}
    totals=Counter();tags=Counter();local=set()
    for x in rows:
        for child in x:
            tag=child.tag.split('}')[-1]
            if re.fullmatch(r'[a-zA-Z]{1,32}',tag):tags[tag]+=1
        link=x.findtext("link","").strip()
        uid=client.key(link)
        if not uid or uid in local:continue
        local.add(uid)
        if uid not in seen:totals["new_key_in_batch"]+=1
        seen.add(uid)
        title=x.findtext("title","")
        desc=x.findtext("description","")
        if re.search(r"\b"+re.escape(country.replace('-',' '))+r"\b",desc+' '+title,re.I):totals["country_in_text"]+=1
        if re.search(" at | @ | – | — ",title):totals["employer_separator"]+=1
        if re.search(r"\b(internship|intern|survey|participant|freelance|study|task|volunteer|contractor|project|contributor|rater|tester|annotator|training)\b",title,re.I):
            totals['type_review']+=1
            continue
        try:
            published=email.utils.parsedate_to_datetime(x.findtext('pubDate',''))
            age=datetime.datetime.now(datetime.timezone.utc)-published
        except (TypeError,ValueError,OverflowError):continue
        if 0<=age.total_seconds()<=30*86400:
            totals['rss_date_30d_after_title_filter']+=1
    return dict(rows=len(rows),distinct=len(local),observed=dict(totals),fields=dict(tags),published=0)
def run():
    try:rules=client.read("/robots.txt",512000)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        rules=""
    if "/*?" in rules:print("JOBLY_HOLD QUERY_RULE");return
    rs=urllib.robotparser.RobotFileParser()
    rs.parse(rules.splitlines())
    delay=max(3,rs.crawl_delay(client.AGENT) or 0)
    if '<html' in rules.lower() or delay>15 or rs.request_rate(client.AGENT):raise ValueError("rules")
    seen=set()
    for code,country in markets.items():
        time.sleep(delay)
        try:print("JOBLY_FEED",code,json.dumps(measure(code,country,rs,seen),sort_keys=True))
        except urllib.error.HTTPError as e:
            print("JOBLY_FEED",code,"http",e.code)
            if e.code!=404:break
    print("JOBLY_UNION",len(seen))
if __name__=="__main__" and sys.argv[1:]==["--once"]:
    try:run()
    except Exception as exc:print("JOBLY_HOLD",type(exc).__name__);sys.exit(1)
