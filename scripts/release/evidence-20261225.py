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

# Freeze the historical claim at the last revision of that report.
historical = 'c051778dbdcde33b29ec63fad9c04b15a62daf45'
current = (root / 'JOBLY-117-AUDIT-20261225.md').read_text()
android = '879a986181b3f4e7505f65ac2967b73e945eb508'
server = '8a54e6277ab7c4513178912bc5fb59bc04ee2354'
for revision, paths in [(android,['apps/android']), (server, ['app','lib','public','next.config.mjs','vercel.json','package.json','pnpm-lock.yaml','supabase/functions'])]:
    assert revision in report and git('rev-parse','--verify',revision+'^{commit}') == revision
    assert not git('diff','--name-only',revision,historical,'--',*paths), revision
    print('Unchanged runtime sources for',revision,paths)

candidate = '08ec34f5f9b31a66ee9f7c3b720a91d945b82f64'
compiled_server = 'e0ab588dfd0ab7127e177acd2867ce5a13883b16'
# Preserve the comparison at the signed-off source snapshot of the 25th.
snapshot25 = '9d1e818445b39c3f0fedcf938093bf5e50056771'
assert git('merge-base', snapshot25, 'HEAD') == snapshot25
assert candidate in current
for revision, paths in [(candidate,['apps/android']), (compiled_server,['app','lib','public','next.config.mjs','vercel.json','package.json','pnpm-lock.yaml','supabase/functions','supabase/migrations'])]:
    assert git('rev-parse','--verify',revision+'^{commit}') == revision
    assert not git('diff','--name-only',revision,snapshot25,'--',*paths),revision
    print('Verified 25 December runtime sources against',revision,paths)

entries = re.findall(r'^\| J-(\d{3}) \| \x60([^\x60]+)\x60 \|',catalogue,re.M)
assert len(entries)==len(set(p for i,p in entries))==117
assert {int(i) for i,p in entries}==set(range(1,118))
assert {p for i,p in entries}=={r['route'] for r in register['pages']}
old_register = json.loads(git('show',historical+':docs/design/native-route-register-20261210.json'))
register25 = json.loads(git('show',snapshot25+':docs/design/native-route-register-20261210.json'))
for tree,inventory,api_count in [(historical,old_register,224),(snapshot25,register25,226),('HEAD',register,226)]:
    blobs = {path: details.split()[2] for line in git('ls-tree','-r',tree,'--','app').splitlines()
             for details,path in [line.split('\t',1)]}
    for key,total,pattern in [('pages',117,r'app/(?:.*/)?page\.tsx'),('apis',api_count,r'app/api/.+/route\.ts')]:
        index = {row['source']:row['blob'] for row in inventory[key]}
        assert len(index)==len(inventory[key])==total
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

# Match the evidence of the Android pass independently, including the two
# unavailable hosted targets. A failed dependency must never count as success.
pinned = {
    '51786975862': ('3276e0ac97b3e978b838d718fd5628e74f8cc6cd', 'failure', '.github/workflows/jobly-117-hosted-read.yml'),
    '51771727728': ('b7030883dad9de805248d4efa09599808eb194e6', 'success', '.github/workflows/jobly-commercial-wire.yml'),
    '51786748496': ('c9fe875f6eedb15428369d22c8baa7d24ab985a0', 'success', '.github/workflows/jobly-commercial-r06-ingest.yml'),
    '51788433790': ('5453b4a229fa9c18f7a2cda656f0107d1615985d', 'success', '.github/workflows/jobly-117-menus.yml'),
    '51788983472': ('08ec34f5f9b31a66ee9f7c3b720a91d945b82f64', 'success', '.github/workflows/jobly-commercial-firebase.yml'),
    '51786874605': ('80b462fc06645c7e159a833adb65bed45b290902', 'success', '.github/workflows/jobly-access-production.yml'),
    '51786874587': ('80b462fc06645c7e159a833adb65bed45b290902', 'failure', '.github/workflows/jobly-hosted-access-qa.yml'),
    '51788354745': ('e0ab588dfd0ab7127e177acd2867ce5a13883b16', 'success', '.github/workflows/jobly-commercial.yml'),
    '51788354707': ('e0ab588dfd0ab7127e177acd2867ce5a13883b16', 'success', '.github/workflows/jobly-commercial-server-build.yml'),
    '51788625061': ('5ebba17582436e9875c517810c0b48b071338fb7', 'success', '.github/workflows/jobly-117-actions.yml'),
    '51789899573': ('76611bdb68be9274de3e50f9be1787f74313349e', 'success', '.github/workflows/jobly-117-analytics.yml'),
    '51788601758': ('90d55a7a7700616125da9a78e3e51c34efcd6cf4', 'success', '.github/workflows/jobly-117-listing.yml'),
    '51788354672': ('e0ab588dfd0ab7127e177acd2867ce5a13883b16', 'success', '.github/workflows/jobly-commercial-android.yml'),
    '51788983382': ('08ec34f5f9b31a66ee9f7c3b720a91d945b82f64', 'success', '.github/workflows/jobly-commercial-android.yml'),
    '51788354664': ('e0ab588dfd0ab7127e177acd2867ce5a13883b16', 'success', '.github/workflows/jobly-117-map.yml'),
    '51788354734': ('e0ab588dfd0ab7127e177acd2867ce5a13883b16', 'success', '.github/workflows/jobly-commercial-details.yml'),
    '51788211597': ('40a95103f2849a75fc0318177906297e20e55d99', 'success', '.github/workflows/jobly-117-pages.yml'),
    '51788983495': ('08ec34f5f9b31a66ee9f7c3b720a91d945b82f64', 'success', '.github/workflows/jobly-117-roles.yml'),
}
current_links = set(re.findall(re.escape('https://github.com/'+repo+'/actions/runs/')+r'(\d+)',current))
assert set(pinned) == current_links, set(pinned) ^ current_links
assert {k for k,v in pinned.items() if v[1]=='failure'}=={'51786975862','51786874587'}
for rid,(sha,expected,path) in pinned.items():
    item = run_info(rid)
    assert item['repository']['full_name']==repo and item['head_branch']==branch,rid
    assert item['status']=='completed' and item['conclusion']==expected,rid
    assert item['head_sha']==sha and item['path']==path,rid
    print('BLOCKED' if expected=='failure' else 'VERIFIED',rid,sha[:8],path)
print("Source and campaign consistency only. Commercial release remains suspended.")
