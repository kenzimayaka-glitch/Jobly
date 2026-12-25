"""Associate the executed rendering scenarios with distinct routes. No claim of business parity."""
import re, os, pathlib, xml.etree.ElementTree as ET
P=pathlib.Path
cases=[c for f in P("apps/android/app/build/outputs/androidTest-results/connected").rglob("TEST-*.xml") for c in ET.parse(f).iter("testcase")]
assert not any(c.find(k) is not None for c in cases for k in ("failure","error","skipped"))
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
        scope="Conteneur FR clair et EN sombre, transport simulé"
    else:
        control=special[key]
        scope="Contrat d’entrée" if key in (26,28) else "Scénario ciblé, données de test"
    out.append((cols[1],route,control,scope))
assert seen==set(range(1,118)) and len({row[1] for row in out})==117
P("JOBLY-117-coverage.tsv").write_text("ID\tRoute\tTest\tPortée\n"+"".join("\t".join(row)+"\n" for row in sorted(out)))
with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as report:
    report.write("86 destinations de menus rendues par rôle, 31 scénarios hors menu dont 2 contrats de lecture des liens. La couverture fonctionnelle détaillée est suivie dans le registre.\n")
