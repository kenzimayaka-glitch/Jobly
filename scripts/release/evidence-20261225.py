"""Link and source consistency for this dated report. This never approves a release."""
from pathlib import Path
import json
import os
import re
import subprocess
import time
import urllib.request
import urllib.error

repo = 'kenzimayaka-glitch/Jobly'
branch = 'qa/jobly-commercial-20261225'
assert os.environ['GITHUB_REPOSITORY'] == repo and os.environ['GITHUB_REF_NAME'] == branch
root = Path('docs/design')
report = (root / 'JOBLY-CLOTURE-20261225.md').read_text()
catalogue = (root / 'JOBLY-117-QA-20261224.md').read_text()
register = json.loads((root / 'native-route-register-20261210.json').read_text())

def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()

def run_info(run):
    req = urllib.request.Request('https://api.github.com/repos/'+repo+'/actions/runs/'+run,
        headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'], 'Accept':'application/vnd.github+json'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=15) as result:
                return json.load(result)
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2:
                raise
            time.sleep(3*(attempt+1))

android = '879a986181b3f4e7505f65ac2967b73e945eb508'
server = '14e5500368bccbf27df7a14c3103df142cc53d20'
for revision, paths in [(android,['apps/android']), (server, ['app','lib','public','next.config.mjs','vercel.json','package.json','pnpm-lock.yaml','supabase/functions'])]:
    assert revision in report and git('rev-parse','--verify',revision+'^{commit}') == revision
    assert not git('diff','--name-only',revision,'HEAD','--',*paths), revision
    print('Unchanged runtime sources for',revision,paths)

entries = re.findall(r'^\| J-(\d{3}) \| \x60([^\x60]+)\x60 \|',catalogue,re.M)
assert len(entries)==len(set(p for i,p in entries))==117
assert {int(i) for i,p in entries}==set(range(1,118))
assert {p for i,p in entries}=={r['route'] for r in register['pages']}
blobs = {path: details.split()[2] for line in git('ls-tree','-r','HEAD','--','app').splitlines()
         for details,path in [line.split('\t',1)]}
for key,total,pattern in [('pages',117,r'app/(?:.*/)?page\.tsx'),('apis',224,r'app/api/.+/route\.ts')]:
    index = {row['source']:row['blob'] for row in register[key]}
    assert len(index)==len(register[key])==total
    actual = {path:digest for path,digest in blobs.items() if re.fullmatch(pattern,path)}
    assert actual==index, key
    print('Source inventory matches the Git tree',key,total)

links = sorted(set(re.findall(re.escape('https://github.com/'+repo+'/actions/runs/')+r'(\d+)',report)))
required = {'51770789468':android, '51770789803':android,'51770789458':android,'51770789429':android,
            '51771218422':server, '51771218400':server}
assert set(required).issubset(links)
for rid in links:
    r = run_info(rid)
    assert r['repository']['full_name']==repo and r['head_branch']==branch
    assert r['status']=='completed' and r['conclusion']=='success',rid
    if rid in required:
        assert r['head_sha']==required[rid],rid
    print(rid, r['head_sha'][:8], r['conclusion'])
print('Verified', len(links), 'successful linked campaigns. Scope and open items are described in the report.')
