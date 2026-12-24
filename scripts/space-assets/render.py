"""Render a theme:  python3 render.py OUTDIR THEME [ids...] [--draft]
`--turned` renders only the quarter-turned versions, `--new` only pieces added
after the master was approved. The approved Celestial Retreat images are never
re-rendered unless an id is named. pack.py turns the PNGs into WebP + manifest."""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, celestial as C, themes as T
from kit import *
flags = {a for a in sys.argv if a.startswith('--')}; out, theme, *ids = [a for a in sys.argv[1:] if not a.startswith('--')]
draft = '--draft' in flags; t = T.THEMES[theme]; out = os.path.join(os.path.abspath(out), theme); os.makedirs(out, exist_ok=True); fj = os.path.join(out, 'frames.json')
frames = json.load(open(fj)) if os.path.exists(fj) else {}
builders = {k: v[0] for k, v in {**C.ASSETS, **T.PIECES, **t['extra']}.items()}
if t.get('rug'): builders['rug-star'] = t['rug']
kit.RECOLOR = T.recolor(t['pal']) if t.get('pal') else None
if not ids: ids = list(T.PIECES) if t.get('new_only') else ['shell', *[k for k in builders if k not in T.SKIP]]
builders.update({'prop-brush': T.P.brush, 'prop-mug': T.P.mug})
jobs = [(k, 0) for k in ids if '--turned' not in flags] + [(k, 90) for k in (ids if not t.get('new_only') else builders) if k in T.TURNED]
s = .5 if draft else 1
for k, turn in jobs:
    t0 = time.time(); kit._m.clear(); reset(24 if draft else (160 if k == 'shell' else 128)); name = k if not turn else f'{k}.90'
    if os.path.exists(f'{out}/{name}.png') and name in frames and '--force' not in flags: continue
    if k == 'shell':
        t['shell'](); f = shoot(f'{out}/shell.png', pad=(6, 6, 6, 6), scale=s, frame=(-584, -355, 589, 598)); shoot(f'{out}/shell.glow.png', scale=s, glow=True, frame=f['frame'])
    elif k == 'floor':
        # The floor alone, and a mask of where it shows in the full shell. Together
        # they let the app put any floor under any walls and keep the shading.
        C.floorboards(); f = shoot(f'{out}/floor.png', scale=s, frame=(-584, -355, 589, 598)); kit._m.clear(); sc = reset(16)
        t.get('shell', C.shell)(); on, off = mat('#ffffff', 'glow', '#ffffff', emit=1), mat('#000000', 'glow', '#000000', emit=1)
        for o in sc.objects:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(on if o.name.startswith('floorboard') else off)
            elif o.type == 'LIGHT': o.hide_render = True; o.name = 'x' + o.name
        shoot(f'{out}/floor.mask.png', scale=s, glow=True, frame=f['frame'])
    else:
        builders[k](); catcher(back=T.WALLBOUND.get(k))
        if turn: quarter_turn()
        f = shoot(f'{out}/{name}.png', scale=s)
        if k in T.GLOWS: shoot(f'{out}/{name}.glow.png', scale=s, glow=True, frame=f['frame'])
    frames[name] = f; json.dump(frames, open(fj, 'w'), indent=1); print('DONE', theme, name, round(time.time() - t0, 1), 's', flush=True)
