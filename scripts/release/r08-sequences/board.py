"""Select four actual decoded frames per journey and preserve the limited scope of each comparison."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageStat
import hashlib
import json
import os
import re
import subprocess as sp

RAW = Path('motion-evidence')
OUT = Path('motion-silent')
OUT.mkdir(exist_ok=True)
SCENES = {
    'profiles': ('Profils et recherche', [2,19], 'Filtrage textuel du vivier, détail autorisé et retour au filtre.'),
    'otp': ('Code à usage unique', [3], 'Composant OTP avec réponse simulée, rejet puis confirmation. Aucune boîte de messagerie.'),
    'workspace': ('Désactivation', [2,5], 'Annulation puis confirmation de désactivation sur espace fictif en mémoire. Aucune suppression réelle.'),
    'referral': ('Parrainage', [10,15,18,22], 'Carte native, copie et partage interceptés, rappel de retour vers le détail. Scanner indisponible.'),
    'activation': ('Première connexion', [10], 'Vérification simulée du code temporaire avant configuration. Aucun compte activé.'),
    'portrait': ('Portrait et profondeur', [14], 'Révélation et défilement sur silhouette géométrique. Aucune photographie.'),
    'mobility': ('Suivi de mobilité', [15], 'Pass épuisé et statut de la demande, sans caméra ni lecture optique.'),
    'career': ('Projet de carrière', [20], 'Étape de formation et ouverture des objectifs et des missions. Aucun cours validé.'),
}
register = Path('docs/design/JOBLY-BULKS-20261224.md').read_text()
refs = {int(n): {'titre':name.strip(),'prefixe':short} for n,name,short in
        re.findall(r'^\| (\d\d) ([^|]+?) \| `([0-9a-f]{12})` \|',register,re.M)}
assert set(refs) == set(range(1,25)), 'Missing reference in register'
assert {p.stem for p in RAW.glob('*.mp4')} <= set(SCENES)
board = Image.new('RGB',(960, 2202),'#081b33')
draw = ImageDraw.Draw(board)
def font(size,bold=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf', size)
draw.text((24,18),'JOBLY    /    Android 15',font=font(26,True),fill='#ffda16')
draw.text((24,58),'Huit parcours simulés   •   Images extraites des vidéos   •   '+os.environ['GITHUB_SHA'][:8],
          font=font(17),fill='white')
manifest = {'commit':os.environ['GITHUB_SHA'],'run':os.environ['GITHUB_RUN_ID'],
    'limites':'Extraits du client Android sur émulateur avec données synthétiques. Les références indiquent les motifs abordés, sans mesure de conformité visuelle ni de fluidité sur téléphone.',
    'sequences':{},'references':refs}
for name in SCENES:
    p = RAW / (name+'.mp4')
    if not p.is_file():
        continue
    assert 4000 < p.stat().st_size < 8500000, name
    def probe(path):
        return json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams']
    # Android screenrecord can add timed metadata tracks. Strip all metadata
    # before exposing the file, then require a single silent video stream.
    kinds = [s['codec_type'] for s in probe(p)]
    print(name,'recorded tracks:',kinds,flush=True)
    assert kinds.count('video') == 1 and 'audio' not in kinds, (name,kinds)
    clean = RAW / (name+'.clean.mp4')
    sp.run(['ffmpeg','-v','error','-xerror','-y','-i',str(p),'-map','0:v:0','-map_metadata','-1',
            '-an','-sn','-dn','-c:v','copy','-movflags','+faststart',str(clean)],check=True)
    streams = probe(clean)
    assert len(streams)==1 and streams[0]['codec_type']=='video', (name,[s['codec_type'] for s in streams])
    clean.replace(OUT / p.name)
assert {p.stem for p in OUT.glob('*.mp4')} == set(SCENES)
for i,(name,(title,ids,scope)) in enumerate(SCENES.items()):
    p = OUT / (name+'.mp4')
    stream = probe(p)[0]
    duration = float(stream['duration'])
    assert 1.5 <= duration <= 31 and int(stream['nb_frames']) >= 4, (name, duration,stream.get('nb_frames'))
    raw = sp.check_output(['ffmpeg','-v','error','-xerror','-i',str(p),'-vf','fps=4,scale=180:400',
        '-pix_fmt','rgb24','-f','rawvideo','-'])
    stride = 180*400*3
    frames = [Image.frombytes('RGB',(180,400),raw[j:j+stride]) for j in range(0,len(raw),stride)]
    assert len(frames)>=6
    body = [im.crop((0,22,180,372)).convert('L').resize((54,105)) for im in frames]
    def distance(a,b):
        return ImageStat.Stat(ImageChops.difference(body[a],body[b])).mean[0]
    good = [j for j,im in enumerate(body) if ImageStat.Stat(im).stddev[0] > 3.5]
    assert len(good)>=4, (name,'empty screens')
    picks = [good[0],good[-1]]
    while len(picks)<4:
        picks.append(max((j for j in good if j not in picks), key=lambda j:
            min(distance(j,k) for k in picks)+min(abs(j-k) for k in picks)*0.08))
    picks.sort()
    difference = max(distance(a,b) for a in picks for b in picks)
    # Measure the strongest local change as well as global variation.
    local = max(ImageStat.Stat(ImageChops.difference(body[a],body[b]).crop(
        (x,y,x+18,y+21))).mean[0] for a in picks for b in picks if a<b
        for x in range(0,54,18) for y in range(0,105,21))
    print(name, 'whole frame and local changes:', round(difference,2),round(local,2),flush=True)
    assert difference > 2, (name, 'no material change',difference)
    y = 100 + i*261
    draw.rounded_rectangle((16,y,943,y+246),14,fill='#142f50')
    draw.text((30,y+26),title,font=font(16,True),fill='white')
    draw.text((30,y+65),f'{duration:.1f} s',font=font(15),fill='#b9d6ff')
    draw.text((30,y+97),'Réf. '+', '.join(f'{v:02d}' for v in ids),font=font(14),fill='#ffda16')
    for k,j in enumerate(picks):
        board.paste(frames[j].resize((100,222),Image.Resampling.LANCZOS),(244+180*k,y+11))
        draw.text((350+180*k,y+110),f'{j/4:.2f} s',font=font(12),fill='#cee3ff')
    manifest['sequences'][name]={'titre':title,'references':ids,'portee':scope,
        'variation_globale':round(difference,2), 'variation_locale':round(local,2),
        'secondes':duration,'images':int(stream['nb_frames']),'instants':[j/4 for j in picks],
        'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
    print(name,duration,'s',stream['nb_frames'],'frames', 'reference themes',ids)
for n,ref in refs.items():
    ref['sequences'] = [key for key,(_,ids,_) in SCENES.items() if n in ids]
    ref['etat'] = 'motif partiel' if ref['sequences'] else 'hors de cette série'
assert {int(k) for k,v in refs.items() if v['sequences']} == {2,3,5,10,14,15,18,19,20,22}
board.save(OUT/'Jobly-R08-complement.jpg',quality=93,subsampling=0)
(OUT/'index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
