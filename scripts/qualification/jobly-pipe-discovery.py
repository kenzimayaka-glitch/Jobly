"""Single official free preview. No account, keys, applicant, contact or persistence."""
import json,urllib.request,urllib.error,datetime
from urllib.parse import urlsplit
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**kw):return None
def rpc(method,params):
    query=json.dumps(dict(jsonrpc="2.0",id=1,method=method,params=params)).encode()
    r=urllib.request.Request("https://jobspipe.dev/mcp",query,{"User-Agent":"JoblyFeedReview/1.0 (+https://jobly-c0651.vercel.app)","Accept":"application/json, text/event-stream","Content-Type":"application/json"})
    with urllib.request.build_opener(NoRedirect).open(r,timeout=15) as res:
        data=res.read(512001).decode()
        if len(data)>512000:raise ValueError()
        if "data: " in data[:150]:data=next(x[6:] for x in data.splitlines() if x.startswith("data: {"))
        value=json.loads(data)
        if "error" in value:raise ValueError()
        return value["result"]
def run():
    tools=rpc("tools/list",{})
    s=next(t["inputSchema"] for t in tools["tools"] if t["name"]=="search_jobs")
    props=s["properties"]
    print("PIPE_FIELDS",",".join(k for k in props if k.replace("_","").isalnum())[:480])
    args={}
    for k in ["job_country_code_or","country_code","country","location"]:
        if k in props:
            geo="CM" if "code" in k else "Cameroon"
            args[k]=[geo] if props[k].get("type")=="array" else geo
            break
    if not args:return
    if "limit" in props:args["limit"]=3


    response=rpc("tools/call",dict(name="search_jobs",arguments=args))
    if response.get("isError"):print("PIPE_HOLD unsupported market",sorted(set(s.get("required",[]))-set(args))[:12]);return
    data=response.get("structuredContent")
    if not data:data=json.loads(response["content"][0]["text"])
    rows=data.get("rows",[])
    print("PIPE_SCHEMA",sorted(rows[0].keys())[:28] if rows and isinstance(rows[0],dict) else ["None"],"dropped",bool(data.get("filters_dropped")),"more",data.get("has_more") is True)
    print("PIPE_CHECK",sum(x.get("remote")==False for x in rows),sum(bool(x.get("location")) for x in rows),sum(bool(x.get("date_posted")) for x in rows),[urlsplit(x.get("url","")).hostname for x in rows if urlsplit(x.get("url","")).hostname in {"jobs.lever.co","jobs.ashbyhq.com","jobs.smartrecruiters.com","jobs.unicef.org","boards.greenhouse.io","job-boards.greenhouse.io","careers.un.org","www.impactpool.org"}])
    print("PIPE_RESPONSE",",".join(k for k in data if k.replace("_","").isalnum())[:200])
    if not isinstance(rows,list) or len(rows)>3:raise ValueError()
    print("PIPE_CM",len(rows),"explicit",sum(x.get("country_code")=="CM" for x in rows),
          "https",sum(urlsplit(x.get("url","")).scheme=="https" for x in rows))
try:run()
except urllib.error.HTTPError as e:print("PIPE_HOLD HTTP",e.code)
except Exception as e:print("PIPE_HOLD",type(e).__name__)
