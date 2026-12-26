from pathlib import Path
import json,base64,re,hashlib,zipfile
from html import escape as h
import os
root=Path("private")
docs=Path("docs/design")
def rows(name,selector):
    return [[v.strip() for v in l.split('|')[1:-1]] for l in (docs/name).read_text().splitlines() if re.match(selector,l)]
pages=rows("JOBLY-117-AUDIT-20261225.md",r"^\| J-\d{3} \|")
pages=[[a.replace(chr(96),"") for a in row] for row in pages]
assert {row[0] for row in pages}=={f"J-{i:03}" for i in range(1,118)}
refs=json.loads((Path(__file__).parent/'runs.json').read_text())
audit_rows=rows("JOBLY-117-COMPLEMENT-20261226.md",r"^\| J-")
audit_items=[]
for keys,delta,todo,proof in audit_rows:
    ids=re.findall(r'/actions/runs/(\d+)',proof)
    assert ids
    proof_keys=[next(k for k,ref in refs.items() if ref[0]==int(number)) for number in ids]
    audit_items.append((' '.join(re.findall(r'J-(\d{3})',keys)),delta,todo,','.join(proof_keys)))
data={'pages':pages,'r':rows("JOBLY-REPRISE-20261226.md",r"^\| .+ R\d\d · "),
      'refs':refs,'tag':os.environ["GITHUB_SHA"],'final':True,
      'audit':audit_items,'captures':os.environ['CAPTURES_SHA']}
assert len(data['r'])==11 and re.fullmatch(r'[a-f0-9]{40}',data['tag'])
rbase="https://github.com/kenzimayaka-glitch/Jobly/"
def link(url,text):
    assert url.startswith('https://github.com/kenzimayaka-glitch/Jobly/')
    return '<a target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(text)+'</a>'
def md(s):
    result=''; i=0
    for m in re.finditer(r'\[([^\]]+)\]\((https://github.com/kenzimayaka-glitch/Jobly/[^)]+)\)',s):
        result+=h(s[i:m.start()])+link(m[2],m[1]);i=m.end()
    return result+h(s[i:])
def run(k):
    i,name=data['refs'][k]
    return link(rbase+'actions/runs/'+str(i),name)
def git(ref,name):
    return link(rbase+"commit/"+ref,name)
def metric(k,n,caption):
    return '<div class="metric"><strong>'+n+'</strong>'+run(k)+'<small>'+caption+'</small></div>'
audit={}
for keys,summary,todo,ref in data['audit']:
    for k in keys.split():
        assert k not in audit
        audit[k]=(summary,todo,ref)
assert len(audit)==68 and len(data['pages'])==117
part=[]
def append(s):part.append(s)
append("""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Jobly · Recette Android du 26 décembre 2026</title>
<style>
:root{--ink:#0c2541;--muted:#4a6176;--blue:#0050b7;--gold:#ffd522;--line:#d8e1ea;--bg:#f4f7fb}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:30px}body{font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);margin:0;background:var(--bg)}main,.wrap{width:min(1130px,92%);margin:auto}header{background:#081b33;color:#fff;padding:26px 0 35px;border-bottom:4px solid var(--gold)}
header a{color:white}nav, .meta,.filters,.lead,.top, .phead{display:flex;align-items:center;flex-wrap:wrap;gap:14px}nav{font-size:15px;gap:24px}nav a{text-underline-offset:5px}.top,.lead,.phead{justify-content:space-between}.brand{font-size:22px;font-weight:900;letter-spacing:.08em;color:var(--gold)}.top{padding-bottom:22px;border-bottom:1px solid #28435f}.eyebrow{font-size:13px;text-transform:uppercase;letter-spacing:.13em;font-weight:700;color:#accced;margin:24px 0 8px}h1{font-size:clamp(30px,4.4vw,48px);line-height:1.13;letter-spacing:-.035em;margin:0}.pill{color:#ffe9a7;background:#403724;border:1px solid #917037;border-radius:30px;padding:8px 15px;font-weight:700;font-size:15px}.sub{color:#d9e7f8;font-size:17px;max-width:890px;margin:16px 0 20px}.meta{font-size:14px;color:#c9dbf0;gap:6px 18px}.meta a{color:#fff}.summary{background:white;border:1px solid var(--line);border-radius:14px;display:grid;grid-template-columns:repeat(4,1fr);padding:23px 0;margin:26px 0 12px}.metric{padding:0 24px;display:flex;flex-direction:column;gap:2px;align-items:flex-start}.metric+.metric{border-left:1px solid var(--line)}.metric strong{letter-spacing:-.04em;font-size:34px;line-height:1.25}.metric a{font-weight:650}.metric small,.note{font-size:14px;color:var(--muted)}a{color:var(--blue);text-underline-offset:3px}a:hover{text-decoration-thickness:2px}h2{margin:0;font-size:clamp(23px,3vw,30px);letter-spacing:-.025em;line-height:1.3}section{margin:38px 0}.note{margin:8px 0 20px;max-width:960px}.rows{border-radius:12px;overflow:hidden;background:white;border:1px solid var(--line)}details+details{border-top:1px solid var(--line)}summary{cursor:pointer;list-style:none;display:grid;grid-template-columns:112px 65px 1fr 17px;gap:12px;align-items:center;padding:16px 20px;min-height:65px;font-weight:600}summary::-webkit-details-marker{display:none}summary:hover{background:#f5faff}summary:after{content:"+";font-size:20px;line-height:1;color:var(--blue);justify-self:center}details[open]>summary:after{content:"−"}details[open]>summary{background:#f4f9ff}.tag{font-size:13px;text-align:center;font-weight:700;border-radius:5px;background:#e4ecf5;color:#27405c;padding:4px 5px}.ok{color:#106443;background:#dcf5e9}.stop{color:#9c213c;background:#ffe7ec}.mid{color:#88520a;background:#fff1ce}.new{color:#124995;background:#e3efff}code{font:600 14px/1.5 ui-monospace,Consolas,monospace;color:#345375;overflow-wrap:anywhere}.info{display:grid;grid-template-columns:1.25fr 1fr;gap:20px 34px;padding:20px;font-size:15px}.info p{margin:0}.info b,.source{display:block;text-transform:uppercase;letter-spacing:.09em;font-size:12px;color:var(--muted);margin-bottom:7px}.info a{font-size:14px;font-weight:600}.gallery{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:20px 14px}.shot{padding:0;color:var(--ink);font:inherit;text-align:left;border:0;background:none;cursor:zoom-in;display:block;align-self:start}.shot img{width:100%;display:block;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:10px;aspect-ratio:9/20}.shot span{display:block;line-height:1.3;font-size:14px;font-weight:600;margin:8px 1px 0}.shot[hidden],details[hidden]{display:none}.shot:hover img{border-color:var(--blue)}dialog{border:0;border-radius:10px;padding:12px;max-width:97vw;color:var(--ink)}dialog::backdrop{background:#041127d6}dialog img{max-width:88vw;max-height:78vh;display:block;margin:0 auto 10px}dialog form{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:4px 0 10px}dialog b{max-width:275px}button,input,select{font:inherit}input,select,.btn{min-height:44px;border:1px solid #a7bdd2;border-radius:8px;background:white;padding:8px 12px;color:var(--ink)}.btn{cursor:pointer;font-weight:650;color:var(--blue);font-size:14px}.filters{margin:18px 0;gap:10px}.filters input{flex:1;min-width:min(100%,240px)}.filters label{font-size:14px}.filters select{max-width:100%}.route small{display:block;font-weight:400;font-size:13px;color:var(--muted);overflow-wrap:anywhere}.route{overflow-wrap:anywhere}.source{letter-spacing:0;margin-top:12px;font-size:13px;text-transform:none;overflow-wrap:anywhere}footer{padding:20px 0 40px;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}.key{overflow-wrap:anywhere}a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #358aff;outline-offset:-2px}
@media(max-width:850px){.summary{grid-template-columns:repeat(2,1fr);gap:22px 0}.metric:nth-child(3){border:0}.gallery{grid-template-columns:repeat(3,minmax(0,1fr))}.info{grid-template-columns:1fr}.lead{gap:16px}}
@media(max-width:560px){.gallery{grid-template-columns:repeat(2,minmax(0,1fr))}.metric{padding:0 11px}.metric strong{font-size:28px}.metric a{font-size:14px}nav{gap:16px;font-size:14px}summary{grid-template-columns:92px 1fr 17px;padding:12px 14px;gap:6px 12px}summary .label{grid-row:2;grid-column:1/3}summary:after{grid-column:3;grid-row:1/3}.info{padding:14px}.filters select{width:100%}.eyebrow{font-size:12px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}@media print{header{background:#fff;color:#000}.meta,.meta a,.eyebrow,.sub,.brand,.pill{color:#111}nav,.filters,.btn,dialog{display:none}.rows{overflow:visible}details,.shot{break-inside:avoid}.gallery{grid-template-columns:repeat(4,1fr)}}
</style></head><body><header><div class="wrap"><div class="top"><div class="brand">JOBLY</div><nav aria-label="Rapport"><a href="#reserves">Réserves</a><a href="#ecrans">Écrans</a><a href="#registre">117 destinations</a></nav></div>
<div class="eyebrow">Recette Android &nbsp; / &nbsp; 26 décembre 2026</div>
<div class="lead"><h1>Décision de commercialisation</h1><span class="pill">Diffusion suspendue</span></div>
<p class="sub">Le candidat 0.1.2 (3) a démarré sur émulateur. Les deux migrations, le serveur et la fonction J’IA sont en production. La signature éditeur et les essais avec les services externes restent à compléter.</p>
<div class="meta">""")
append(git('a5dc69d0a20c679d6f28866c727af518f0a5f78e','Android · a5dc69d0'))
append(git('544656324539d2704cf551545c3c89735922f152','Vercel · 54465632'))
append(run('live') + run('deno'))
append('</div></div></header><main><div class="summary">')
for a in [('full','275 / 275','Tests instrumentés distincts'),('contracts','318 / 318','Quatre suites de contrôle'),('res','38 / 38','Scénarios ciblés sur Android'),('api','60 / 60','Tests d’API sur données de recette')]: append(metric(*a))
append("""</div><p class="note">Les séries ont des scénarios en commun. Leurs résultats ne s’additionnent pas. Les liens ouvrent les preuves GitHub Actions.</p>
<section style="margin:18px 0;background:white;border:1px solid var(--line);border-radius:16px;padding:20px 22px"><h2>Vérifications en production</h2><p style="line-height:1.6">Les inscriptions aux événements, les missions, les candidatures et l’activation d’un abonnement simulé ont été vérifiées avec des données temporaires. Chaque transaction a été annulée. Les 37 contrôles de résidus ont réussi. Aucun paiement réel. Une notification de test a été reçue puis retirée sur un émulateur isolé. La route temporaire est fermée.</p><p class="note">L’ouverture au public exige aussi un hébergement compatible avec l’usage commercial et la validation des mentions de l’éditeur. Le plan Vercel actuel est Hobby. GitHub demande une confirmation à deux facteurs pour supprimer l’entrée du secret d’essai désactivé.</p></section>
<section id="reserves"><div class="phead"><h2>Réserves de lancement</h2><button class="btn" id="all">Tout déplier</button></div>
<p class="note">Deux réserves validées dans leur périmètre, sept partielles et une bloquée. Le test sur téléphone reste distinct. Ouvrez une ligne pour lire la preuve et la condition de clôture.</p>
<div class="rows">""")
for name,proof,todo in data['r']:
    status,num,title=re.match(r'^(\S+) (R\d\d) · (.+)$',name).groups()
    style,word={'🟢':('ok','Validé'),'🔴':('stop','Bloqué'),'🟡':('mid','Partiel'),'⚪':('','Propriétaire')}[status]
    append(f'<details><summary><span class="tag {style}">{word}</span><code>{num}</code><span class="label">{h(title)}</span></summary><div class="info"><p><b>Résultat</b>{md(proof)}</p><p><b>Avant diffusion</b>{md(todo)}</p></div></details>')
append("""</div></section><section id="ecrans"><h2>Parcours sur Android 15</h2>
<p class="note">Les vues 1 à 22 proviennent du premier candidat 0.1.2. Les vues 23 à 27 proviennent de la version retenue. Elles montrent le clavier et les résultats de la recherche et du suivi de paiement. Les données sont fictives. Cliquez pour agrandir.</p>
<div class="gallery">""")
titles=['Accord pour le PDF','Reçu de candidature','Envoi confirmé','Entretien','Proposition d’embauche','Décision du recruteur','Consultation du CV','Avertissement avant export','Partage retiré','Variante de CV pour les logiciels de tri','Variante en thème sombre','CV optimisé','Pass actif','Pass épuisé','Pièces à fournir','Consentement partiel','Dossier transmis','Échéance dépassée','Réponse bloquée','Paiement en attente','Logo à la vérification','Accueil sans portrait']
if data['final']:
    z=zipfile.ZipFile(root/'screens.zip')
    manifest=json.loads(z.read("manifest.json"))
    assert manifest["passed"] and manifest["synthetic"] and len(manifest["files"])==len(titles) and manifest['commit']==data['captures']
    for idx,entry in enumerate(manifest["files"]):
        blob=z.read(entry["name"])
        assert entry['name'].startswith(f'{idx+1:02}-') and hashlib.sha256(blob).hexdigest()==entry["sha256"]
        append(f'<button class="shot"><img loading="lazy" alt="{h(titles[idx])}" src="data:image/png;base64,{base64.b64encode(blob).decode()}"><span>{idx+1:02} · {h(titles[idx])}</span></button>')
    imetitles=["Recherche et clavier","Liste après recherche","Référence de paiement","État de la commande","Titre du CV"]
    iz=zipfile.ZipFile(root/'ime.zip')
    im=json.loads(iz.read('manifest.json'))
    assert im['commit']=="f2c1a2f62bf85201db6aff06247307547070bda2" and im['passed'] and im['synthetic'] and len(im['files'])==len(imetitles)
    assert sum(1 for f in im["files"] if f["imeBottom"]>0)==3
    for idx, file in enumerate(im["files"]):
        blob=iz.read(file["file"])
        assert file["nodeBottom"]<=file["height"]-max(file["imeBottom"],file["barBottom"])+2
        assert hashlib.sha256(blob).hexdigest()==file["sha256"]
        append(f'<button class="shot"><img loading="lazy" alt="{h(imetitles[idx])}" src="data:image/png;base64,{base64.b64encode(blob).decode()}"><span>{idx+23:02} · {h(imetitles[idx])}</span></button>')
append('</div><p>'+run('extra')+' · '+run('ime')+' · '+run('video')+' · '+run('tb')+'</p></section>')
append("""<section id="registre"><div class="phead"><h2>Registre des destinations</h2><span aria-live="polite" id="count">117 sur 117</span></div>
<p class="note">Les contrôles complémentaires portent sur 68 destinations. Les 49 autres gardent leur constat du 25 décembre. Une nouvelle preuve peut couvrir une seule action d’un parcours.</p>
<div class="filters"><input type="search" placeholder="Rechercher un écran, une route ou un identifiant" aria-label="Rechercher une destination" id="q"><select id="group" aria-label="Périmètre des contrôles"><option value="">Toutes les destinations</option><option value="recent">Contrôle complémentaire · 68</option><option value="old">Constat antérieur · 49</option></select><button type="button" id="reset" class="btn">Réinitialiser</button></div><div class="rows">""")
for num,route,component,feature,oldtest,prev,limit in data['pages']:
    recent = num[2:] in audit
    if recent:
        summary,todo,tests=audit[num[2:]]
        meta=' · '.join(dict.fromkeys(run(k) for k in tests.split(',')))
    else:
        summary,todo,meta=prev,limit,h(oldtest)
    badge='<span class="tag new">26 déc.</span>' if recent else '<span class="tag">25 déc.</span>'
    group='recent' if recent else 'old'
    append(f'<details data-group="{group}"><summary>{badge}<code>{num}</code><span class="label route">{h(route)}<small>{h(feature)}</small></span></summary><div class="info"><p><b>Contrôle documenté</b>{h(summary)}<span class="source">{meta}</span></p><p><b>Limite ou suite</b>{h(todo)}<span class="source">{h(component)}</span></p></div></details>')
append('</div><p class="note" id="nothing" hidden>Aucun résultat. Essayez un autre mot ou modifiez le filtre.</p></section><footer>')
append(link(rbase+"blob/"+data['tag']+"/docs/design/JOBLY-REPRISE-20261226.md","Continuité et conditions de mise en service"))
append(' · '+run("local")+' · '+run('types')+' · '+run('register'))
append(r"""<p class="key">Empreinte SHA-256 de l’APK avant signature<br><code>7de61179e55e153716949f7a0f6a695788a733949262020a10b80b0b4fa37569</code></p>
Le kit de signature locale est réservé à la qualification. L’archive ne contient aucune clé privée. Aucun certificat de remplacement n’a été créé pour la distribution.</footer></main>
<dialog id="view"><form method="dialog"><b></b><button class="btn" aria-label="Fermer la capture">Fermer</button></form><img alt=""></dialog>
<script>
const id=x=>document.getElementById(x), q=id('q'), group=id('group'),view=id('view')
const screens=[...document.querySelectorAll('#registre details')],rows=[...document.querySelectorAll('#reserves details')]
const simple=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function refresh(){
let count=0
const terms=simple(q.value.trim()).split(/\s+/)
for(const el of screens){const key=simple(el.textContent)
el.hidden=!!(group.value&&el.dataset.group!==group.value)||!terms.every(t=>key.includes(t))
if(!el.hidden)count++}
id('count').textContent=count+' sur 117';id('nothing').hidden=count!==0
}
q.oninput=refresh;group.onchange=refresh;id('reset').onclick=()=>{q.value='';group.value='';refresh()}
id('all').onclick=()=>{const state=rows.some(r=>!r.open);rows.forEach(r=>r.open=state)}
rows.forEach(r=>r.ontoggle=()=>id('all').textContent=rows.every(o=>o.open)?'Tout replier':'Tout déplier')
for(const b of document.querySelectorAll('.shot'))b.onclick=()=>{
const enlarged=view.querySelector('img')
enlarged.src=b.querySelector('img').src;enlarged.alt=b.innerText
view.querySelector('b').textContent=b.innerText;view.showModal()}
</script></body></html>""")
dst=root/'Jobly-Bilan-Final-20261226.html'
dst.write_text(''.join(part))
print(dst,dst.stat().st_size)
