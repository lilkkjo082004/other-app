"""PNG passes -> WebP sprites + manifests:  python3 pack.py PNGROOT OUTROOT
PNGROOT/<theme>/ holds a theme's renders. Also writes OUTROOT/themes.json.

The approved visual master (OUTROOT/celestial-retreat) is locked: this script
never writes there. Additions to it, and later facts about its pieces, go to
celestial-retreat-extras, which the app merges on top."""
import sys, os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); src, out = sys.argv[1], sys.argv[2]
META = json.load(open(f'{HERE}/collection.json')); THEMES = json.load(open(f'{HERE}/themes.json')); OK = json.load(open(f'{HERE}/approved.json'))
LICENSE = 'Original work modelled and rendered for Other (Extratac LLC) from scripts/space-assets; no third-party art'
# The owner approved these on 2026-12-24 (the visual master), then the pieces in
# approved.json. Everything else stays 'in-review' until the owner has seen it.
MASTER = {'shell', 'sofa', 'coffee-table', 'bookshelf', 'plant-large', 'garden-table', 'lamp-floor', 'lamp-side', 'rug-star', 'cushion-round', 'cushion-square', 'nest', 'telescope', 'prop-book', 'prop-can'}
GENERIC = {'sofa': 'sofa', 'coffee-table': 'coffee table', 'bookshelf': 'bookshelf', 'plant-large': 'leafy plant', 'garden-table': 'potting table', 'lamp-floor': 'floor lamp', 'lamp-side': 'table lamp', 'rug-star': 'rug', 'cushion-round': 'round cushion', 'cushion-square': 'square cushion', 'nest': 'sleeping nest', 'telescope': 'telescope'}
def sprite(d, o, name, f, whole):
    im = np.asarray(Image.open(f'{d}/{name}.png').convert('RGBA')).astype(np.float32); al = im[..., 3] / 255
    if not whole:   # fade the shadow catcher's faint veil; solid pixels are untouched
        h, w = al.shape; yy, xx = np.mgrid[0:h, 0:w]; edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]) / 26.0
        al = np.where(im[..., :3].max(-1) < 40, np.clip((al - .07) / .93, 0, 1) * np.clip(edge, 0, 1), al)
    im[..., 3] = al * 255; full = Image.fromarray(im.astype(np.uint8)); box = (0, 0, *full.size) if whole else full.getbbox(); files = {}
    full.crop(box).save(f'{o}/{name}.webp', 'WEBP', quality=88, method=6, alpha_quality=90); files['base'] = f'{name}.webp'
    if os.path.exists(f'{d}/{name}.glow.png'):
        g = np.asarray(Image.open(f'{d}/{name}.glow.png').convert('RGBA')).astype(np.float32); a = g[..., 3:] / 255
        Image.fromarray((g[..., :3] * a).astype(np.uint8)).crop(box).save(f'{o}/{name}.glow.webp', 'WEBP', quality=78, method=6); files['glow'] = f'{name}.glow.webp'
    if os.path.exists(f'{d}/{name}.mask.png'):
        m = np.asarray(Image.open(f'{d}/{name}.mask.png').convert('RGBA')).astype(np.float32); v = np.clip((m[..., 0] - 90) / 120, 0, 1) * m[..., 3]
        Image.fromarray(np.dstack([np.full_like(v, 255)] * 3 + [v]).astype(np.uint8)).save(f'{o}/{name}.mask.webp', 'WEBP', quality=60, method=6, alpha_quality=80); files['mask'] = f'{name}.mask.webp'
    return dict(files=files, width=box[2] - box[0], height=box[3] - box[1], anchor=[f['ax'] - box[0], f['ay'] - box[1]])
EXTRAS = 'celestial-retreat-extras'
state = lambda theme, k: 'approved' if k in OK.get(theme, []) else 'in-review'
index = []
for theme, T in THEMES.items():
    d, o = f'{src}/{theme}', f'{out}/{theme}'; master = theme == 'celestial-retreat'; patches = []
    if master: o = f'{out}/{EXTRAS}'
    if not os.path.exists(f'{d}/frames.json'): print('skip', theme); continue
    os.makedirs(o, exist_ok=True); F = json.load(open(f'{d}/frames.json')); items = []
    for k, f in F.items():
        if k.endswith('.90'): continue
        whole = k in ('shell', 'floor'); m = dict(META.get(k, {}))
        if k == 'shell': m.update(T.get('shell', {})); m['name'] = T['name']
        elif T['word'] and k in GENERIC: m['name'] = f"{T['word']} {GENERIC[k]}"
        elif not k.startswith('prop') and k not in MASTER and k != 'floor': m['name'] = f"{T['word'] or 'Starlight'} {m['name']}"
        if master and k in MASTER:   # facts only; the approved image is not touched
            p = dict(id=k, status='approved', **{n: v for n, v in m.items() if n != 'name'})
            if f'{k}.90' in F: p['turned'] = dict(sprite(d, o, f'{k}.90', F[f'{k}.90'], False), dir=EXTRAS, status=state(theme, f'{k}.90'))
            patches.append(p); continue
        it = dict(id=k, **sprite(d, o, k, f, whole), displayScale=1, orientation='front', theme=theme, license=LICENSE, status=state(theme, k), **m)
        if master: it['dir'] = EXTRAS
        if f'{k}.90' in F: it['turned'] = dict(sprite(d, o, f'{k}.90', F[f'{k}.90'], False), status=state(theme, f'{k}.90'), **({'dir': EXTRAS} if master else {}))
        items.append(it)
    json.dump(dict(version=2, tile=dict(width=160, height=80, zUnit=97.98), theme=theme, assets=items, **({'patches': patches} if master else {})), open(f'{o}/manifest.json', 'w'), indent=1, ensure_ascii=False)
    kb = sum(os.path.getsize(f'{o}/{n}') for n in os.listdir(o)) // 1024; index.append(dict(id=theme, name=T['name'], mood=T['mood'], swatch=T['swatch'])); print(theme, len(items), 'assets', kb, 'KB')
json.dump(index, open(f'{out}/themes.json', 'w'), indent=1, ensure_ascii=False)
