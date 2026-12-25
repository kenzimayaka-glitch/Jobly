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
server = '8a54e6277ab7c4513178912bc5fb59bc04ee2354'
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
            '51776185446':server, '51776185457':server, '51776185573':server, '51776185456':server}
required.update({"51775960761":"0f1f54432ceb56e5785bbace618e2b688a8400b1","51774685861":"d297e351e0d294d934613381968b192c1d4bf707","51774738847":"cdc6a6db7f36f34410a45b6b6d6edac6aaa1932b","51774925789":"cca12044afba197c19ef36220e5a26a93295a46c","51775502860":"19923e8d093c0dd3c5a5bc6f45b53fc0b4c46381","51775779558":"06063791c8fd72fdb6b8fd881829932bfdda7d5e","51775940825":"1b2f5b51dd4c3adaa7586ff2f29a3b6495e11072","51776097182":"1a319033be7608613b0a6c09920e1c3cfbe56a4e","51777055759":"8be54b18dd4efb86144e7650e55fffb33708a0ea","51777164937":"ea6d972fa526fb7ace461c655eaff69ebb146c9c","51776554309":"6eb45252f6c264fca79113009e65f37f0bb5a153","51777487579":"50ff99149e957e057b98b26b1271c9f62f0c9146","51777553766":"0133f1aa3dce9ae94576500575e15fe0e0d18eae","51777852442":"9c50ed5e31906ae888eaef1cdadbf29ec5c9f51e","51778407009":"2127397b3906843aaf43bd8ea5fa2f0a33fb82e1","51779404612":"d76b3837303e23c38fd55d41e9aaf332a82e0035","51781925890":"69befd70d85ce3179f8dcbb5988864b5167b99c1"})
assert set(required).issubset(links)
# Keep the failed hosted admission visible and separate from successful tests.
blocked='51775034225'
assert blocked in links and blocked not in required and 'BLOQUÉ' in report
rejected=run_info(blocked)
assert rejected['repository']['full_name']==repo and rejected['head_branch']==branch
assert rejected['head_sha']=='d5f32b2078c45da4d2e22bd810f2d4031118f035'
assert rejected['path']=='.github/workflows/jobly-hosted-access-qa.yml'
assert rejected['status']=='completed' and rejected['conclusion']=='failure'
print('BLOCKED hosted preview. This recorded failure is not a pass or release approval.',blocked)
links.remove(blocked)
for rid in links:
    r = run_info(rid)
    assert r['repository']['full_name']==repo and r['head_branch']==branch
    assert r['status']=='completed' and r['conclusion']=='success',rid
    if rid in required:
        assert r['head_sha']==required[rid],rid
    print(rid, r['head_sha'][:8], r['conclusion'])
print('Verified', len(links), 'successful linked campaigns. Scope and open items are described in the report.')
