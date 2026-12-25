"""Read-only review of the dbaa4d4d emulator captures, not a TalkBack certification."""
from pathlib import Path
from hashlib import sha256
from PIL import Image, ImageStat
from collections import defaultdict
from os import environ
from statistics import median

seen = set()
pairs = defaultdict(dict)
routes = set()
with open("review.tsv", "w") as report:
    print("role", "route", "locale", "scale", "mode", "sha256", "median_luma", "stddev_luma", sep="\t", file=report)
    for locale in ["fr", "en"]:
        manifests = list(Path("captures/jobly-content-"+locale).rglob("manifest.tsv"))
        assert len(manifests) == 1
        for line in manifests[0].read_text().splitlines():
            name, route, digest = line.split("\t")
            assert name == Path(name).name and name.endswith(".jpg") and name not in seen
            seen.add(name)
            role = name.split("_")[0]
            assert role in ("admin","partner","recruiter","talent")
            lang, index = name[:-4].split("_")[-2:]
            assert lang == locale and index in ("0","1")
            dark = (lang=="en") == (index=="0")
            path = manifests[0].parent/name
            assert sha256(path.read_bytes()).hexdigest() == digest
            with Image.open(path) as image:
                assert image.format == "JPEG" and image.width == 540 and image.height > image.width
                stats = ImageStat.Stat(image.convert("L"))
                mid, deviation = stats.median[0], stats.stddev[0]
                assert deviation >= 3, ("Near blank viewport", name)
                print(role,route,lang,"1.0" if index=="0" else "1.5","dark" if dark else "light",digest,mid,round(deviation,1),sep="\t",file=report)
            routes.add(route)
            pairs[role,route][lang,index] = digest,mid
assert len(seen)==408 and len(routes)==86 and len(pairs)==102
assert all(len(configs)==4 for configs in pairs.values())
assert all(configs[lang,"0"][0] != configs[lang,"1"][0] for configs in pairs.values() for lang in ["fr","en"])
for lang, dark, light in (("en","0","1"),("fr","1","0")):
    dark_mid = median(c[lang,dark][1] for c in pairs.values())
    light_mid = median(c[lang,light][1] for c in pairs.values())
    print(lang, "dark and light median luminance",dark_mid,light_mid)
    assert dark_mid < light_mid
with open(environ["GITHUB_STEP_SUMMARY"], "a") as out:
    print("408 JPEG relus et vérifiés · 102 couples rôle et écran · 86 routes du menu · 4 présentations par couple.",file=out)
    print("Sources dbaa4d4d. Les captures précèdent la nouvelle option recruteur. Les états intégrés, la fluidité et TalkBack restent à contrôler.",file=out)
print("408 nonblank verified captures, 102 role/route pairs, 86 unique routes. Source dbaa4d4d.")
