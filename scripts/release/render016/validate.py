"""Associate the executed rendering scenarios with distinct routes. No claim of business parity."""
import re, os, pathlib, xml.etree.ElementTree as ET
P=pathlib.Path
instrumentation=P('evidence016/instrumentation.txt').read_text()
cases=[]
status={}
for line in instrumentation.splitlines():
    if line.startswith('INSTRUMENTATION_STATUS: '):
        name,sep,value=line.split(': ',1)[1].partition('=')
        if sep:status[name]=value.strip()
    if line.startswith('INSTRUMENTATION_STATUS_CODE:'):
        code=int(line.split(': ')[1])
        assert code in [0,1],status
        if code==0: cases.append(dict(classname=status["class"],name=status["test"]))
        status={}
assert len(cases)==len(set((c['classname'],c['name']) for c in cases))==51,len(cases)
assert 'INSTRUMENTATION_CODE: -1' in instrumentation
imgs={p.name[:5] for p in P('evidence016/files/screens016').glob("J-*.jpg") if p.stat().st_size>3500}
assert imgs=={f'J-{i:03}' for i in range(1,118)},len(imgs)
desk={c.get("name") for c in cases if c.get("classname","").endswith(".DeskRenderTest")}
assert {"admin","partner","recruiter","talent"} <= desk, desk
special={int(c.get("name")[1:4]):c.get("name") for c in cases if re.match(r"j[0-9]{3}",c.get("name",""))}
assert len(special)==31, special
code=P("apps/android/app/src/main/java/com/jobly/android/Desk.kt").read_text()
routes=dict(re.findall(r'^    (\w+)\("(/[^"]+)"',code,re.M))
roles={}
for role,fields in re.findall(r'"(talent|admin|partner|recruiter)"\s*->\s*listOf\(([^)]+)\)',code):
    for field in fields.split(","):
        if field.strip() in routes:roles.setdefault(routes[field.strip()],set()).add(role)
assert len(roles)==86,len(roles)
out=[]
seen=set()
for line in P("docs/design/JOBLY-117-QA-20261224.md").read_text().splitlines():
    if not line.startswith("| J-"):continue
    cols=[x.strip() for x in line.split("|")]
    key=int(cols[1][2:])
    route=cols[2].strip(chr(96))
    assert (route in roles) != (key in special),route
    assert key not in seen
    seen.add(key)
    if route in roles:
        control="DeskRenderTest " + ", ".join(sorted(roles[route]))
        for role in sorted(roles[route]):
            for language in ("fr", "en"):
                for theme in ("light", "dark"):
                    name = f"{cols[1]}-{role}-{language}-{theme}.jpg"
                    image = P("evidence016/files/screens016") / name
                    if not image.is_file() or image.stat().st_size <= 3500:
                        raise ValueError(f"Capture de menu manquante ou incomplète: {name}")
                    data = image.read_bytes()
                    if not (data.startswith(bytes.fromhex("ffd8")) and data.endswith(bytes.fromhex("ffd9"))):
                        raise ValueError(f"JPEG de menu tronqué: {name}")
        scope="Conteneur FR et EN, chacun en clair et sombre, transport simulé"
    else:
        control=special[key]
        scope="Contrat d’entrée" if key in (26,28) else "Scénario ciblé, données de test"
    out.append((cols[1],route,control,scope))
assert seen==set(range(1,118)) and len({row[1] for row in out})==117
P("JOBLY-117-coverage.tsv").write_text("ID\tRoute\tTest\tPortée\n"+"".join("\t".join(row)+"\n" for row in sorted(out)))
with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as report:
    report.write("86 destinations de menus rendues par rôle en français et anglais, en clair et sombre, 31 scénarios hors menu dont 2 contrats de lecture des liens. La couverture fonctionnelle détaillée est suivie dans le registre.\n")
