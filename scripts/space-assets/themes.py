"""Themes B to F. Each keeps the master's models, camera, light, scale and
materials, and changes colour, wall treatment, window and signature pieces."""
import colorsys, math, random
import kit, celestial as C, pieces as P
from kit import *
from celestial import CREAM, CREAM2, PINK, PINK2, GOLD, OAK, OAK2, WAL, WAL2, MID, SAGE, SAGE2, LAV, LAV2, ROOM, WALL_H, pot

def hls(h): h = h.lstrip('#'); return colorsys.rgb_to_hls(*[int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
def hexof(h, l, s): return '#%02x%02x%02x' % tuple(round(255*v) for v in colorsys.hls_to_rgb(h % 1, max(0, min(1, l)), max(0, min(1, s))))
SETS = dict(curtain='efe2ee e6d6e8', deep='453a78 584a78 5f5290 564a86', wall='c6bad6 bcafd0', wains='9a8cbb 9284b4 a597c4 9e90be', floor='c99a72 bd8a60 c4936a b7835a cfa27c c29069 c09067 b27f57', slab='5d4a63 4b3b55 3c3046', keep='a8bfe0 9ab2d8 fbf3e4 b7a79c 8a5a3c 5a4038 dfeef0 aebcf0')
REF = dict(curtain='efe2ee', wall='c6bad6', wains='9a8cbb', floor='c4936a', slab='5d4a63', main='a494cb', deep='453a78', accent='dba3b4', wood='c08a5c', dark='8d5b41', cream='f3e7d6', gold='e6bb66')
def role(c):
    k = c.lstrip('#').lower()
    for r, v in SETS.items():
        if k in v.split(): return r
    h, l, s = hls(k); d = h*360
    if 225 <= d <= 300 and s > .08: return 'deep' if l < .42 else 'main'
    if l > .80 and s < .75 and (d < 70 or d > 320): return 'cream'
    if (d > 325 or d < 8) and l > .45: return 'accent'
    if 34 <= d <= 50 and s > .5: return 'gold'
    if 8 <= d < 36: return 'dark' if l < .43 else 'wood'
    return 'keep'
def recolor(pal):
    def f(c):
        r = role(c); t = pal.get(r)
        if not t: return c
        h, l, s = hls(c); h0, l0, s0 = hls(REF[r]); H, L, S = hls(t)
        return hexof(H + (h - h0)*.6, L + (l - l0)*.8, S*(s/max(.05, s0))**.5)
    return f

def sill_and_print(x, z, w, h, draw):
    box(x, .035, z, w, .05, h, mat(OAK, 'wood', OAK2), r=.02); box(x, .062, z + .06, w - .12, .02, h - .12, mat(CREAM, 'wall', CREAM2), r=.004); draw(x, z + h/2)
def sprig(kind):
    def d(x, z):
        g = mat(SAGE2); tube([(x, .078, z - .22), (x + .02, .078, z), (x, .078, z + .20)], .006, g, n=6)
        for i in range(7):
            t = -.16 + .055*i; q = 1 if i % 2 else -1; pts = [(q*u*.15, u*.07 + (.045*math.sin(math.pi*u) if k else -.045*math.sin(math.pi*u))) for k, us in ((1, [j/8 for j in range(9)]), (0, [1 - j/8 for j in range(1, 8)])) for u in us]
            plate(x + .008, .074, z + t, pts, mat([SAGE, '#8db389', '#9cc0ae'][(i + kind) % 3]), 'gx', .006)
        if kind == 1:
            for a in range(6): ball(x + .05*math.cos(a), .080, z + .21 + .05*math.sin(a), .030, mat(PINK), n=10)
    return d
def hanging(x, y, top, z, c, c2, on='right'):
    pot(x, y, z, .15, .19, c, c2)
    for a in (.3, 2.4, 4.5): tube([(x + .15*math.cos(a), y + .15*math.sin(a), z + .18), (x, y, z + .62), (x, y, top)], .006, mat(CREAM2), n=5)
    tube([(x, 0 if on == 'right' else y, top), (x, y, top)] if on == 'right' else [(0, y, top), (x, y, top)], .016, mat(GOLD, 'metal')); random.seed(int(x*70 + y*10))
    for i in range(20): a = i*2.4; leaf((x + .06*math.cos(a), y + .06*math.sin(a), z + .17), (math.cos(a), math.sin(a), .9*random.random()), .20 + .08*random.random(), .085, mat([SAGE, '#8db389'][i % 2], 'leaf', SAGE2), curl=1.0, n=6)
    for s in range(6):
        a = s*1.05 + .2; L = .35 + .35*random.random(); Q = [(x + math.cos(a)*(.13 + .05*min(1, t*3)), y + abs(math.sin(a))*(.13 + .05*min(1, t*3)), z + .17 - L*t*t) for t in [i/10 for i in range(11)]]; tube(Q, .005, mat(SAGE2, 'leaf'), n=5)
        for i in range(2, 11): q = 1 if i % 2 else -1; leaf(Q[i], (q, .7, -.3), .085, .055, mat(SAGE, 'leaf', '#8db389'), curl=.5, n=5)

W_BOT = dict(cy=3.55, w=3.7, z0=.72, spring=1.45, rise=.76)
def shell_botanical():
    C.shell(win=W_BOT, curtains=False, garland=False, stars=False, lights=False, picture=False)
    cy, w = W_BOT['cy'], W_BOT['w']; fr = mat(CREAM)                          # glazing bars of a greenhouse
    for dy in (-w/3, 0, w/3): zt = W_BOT['spring'] + .76*math.sqrt(max(0, (w/2)**2 - dy**2)); box(-.05, cy + dy, .72, .045, .045, zt - .72, fr, r=.012)
    box(-.05, cy, 1.06, .045, w, .045, fr, r=.012); box(-.05, cy, 2.05, .045, w*.90, .045, fr, r=.012)
    for i, x in enumerate((2.75, 3.65, 4.55)): sill_and_print(x, 1.62, .66, .88, sprig(i % 2))
    hanging(5.65, .30, 2.98, 1.92, PINK, PINK2); hanging(2.05 + 4.3, .30, 3.05, 2.35, CREAM, CREAM2); hanging(.30, .85, 3.0, 2.05, CREAM, CREAM2, 'left'); hanging(.30, 6.2, 3.0, 2.15, PINK, PINK2, 'left')
    random.seed(31); g = [SAGE, '#8db389', SAGE2]                              # ivy along the cornice
    Q = [(.2 + 6.6*t, .07, 3.20 - .07*math.sin(t*23) - .05*math.sin(t*51)) for t in [i/80 for i in range(81)]]; tube(Q, .010, mat(SAGE2, 'leaf'), n=6)
    for i in range(1, 80):
        for q in range(2): leaf(Q[i], (random.uniform(-1, 1), .5, random.uniform(-1.2, .4)), random.uniform(.10, .16), .085, mat(random.choice(g), 'leaf', SAGE), curl=.4, n=5)

def shell_kawaii():
    C.shell(garland=False, stars=False, picture=False); random.seed(4); pk = mat(PINK, 'matte'); cr = mat(CREAM)
    for i in range(9):                                                        # polka hearts
        for j in range(5):
            x = .5 + i*.75 + (.37 if j % 2 else 0); z = .95 + j*.47
            if not (2.6 < x < 5.5 and 1.7 < z < 2.8) and x < 6.8: plate(x, .004, z, P.heart_pts(.055, 24), mat('#f0c4d0'), 'gx', .008)
            y = x
            if abs(y - 3.55) > 2.15: plate(.004, y, z, P.heart_pts(.055, 24), mat('#f0c4d0'), 'gy', .008)
    pts = [(2.45 + 3.0*t, .05, 2.74 - .30*(1 - (2*t-1)**2)) for t in [i/30 for i in range(31)]]; tube(pts, .010, mat(CREAM2))
    for i in range(7): t = .06 + i*.147; x = 2.45 + 3.0*t; z = 2.74 - .30*(1 - (2*t-1)**2); P.puffy(x, .09, z - .16, P.heart_pts(.15 if i % 2 else .115, 36), .09, mat([PINK, LAV, CREAM][i % 3], 'fabric')); 
    P.bow(6.15, .13, 2.02, .30, mat(PINK, 'fabric', PINK2)); fr = [(6.15 + .33*math.cos(a), .06, 1.62 + .33*math.sin(a)) for a in [2*math.pi*i/40 for i in range(40)]]; tube(fr, .045, mat(GOLD, 'matte'), closed=True); o = lathe(0, 0, 0, [(.001, 0), (.32, 0), (.32, .02), (.001, .02)], mat('#aebcf0', 'ceramic'), smooth_iter=0)
    from mathutils import Matrix
    o.data.transform(Matrix.Translation(G(6.15, .035, 1.62)) @ Matrix.Rotation(math.radians(90), 4, 'Y'))
    from mathutils import Matrix as M2
    before = set(bpy.context.scene.objects); P.bow(0, 0, 0, .34, mat(PINK, 'fabric', PINK2)); bpy.context.view_layer.update()     # a bow over the window
    for ob in set(bpy.context.scene.objects) - before: ob.matrix_world = M2.Translation(G(.16, 3.55, 3.12)) @ M2.Rotation(math.radians(90), 4, 'Z') @ ob.matrix_world

W_LIB = dict(cy=3.55, w=2.3, z0=.80, spring=1.72, rise=1.06)
def shell_library():
    C.shell(win=W_LIB, garland=False, stars=False, lights=False, picture=False); wd = mat(WAL, 'wood', WAL2); g = mat(GOLD, 'metal'); random.seed(3)
    for i in range(8): x = .02 + i*.997; box(min(6.96, x + .02), .03, .66, .075, .06, WALL_H - .75, wd, r=.015)      # panelling
    for i in range(8):
        y = .02 + i*.997
        if abs(y - 3.55) > 1.75: box(.03, min(6.96, y + .02), .66, .06, .075, WALL_H - .75, wd, r=.015)
    box(3.5, .03, WALL_H - .20, ROOM, .10, .10, wd, r=.03); box(.03, 3.5, WALL_H - .20, .10, ROOM, .10, wd, r=.03)
    def frame(x, z, w, h, f): box(x, .075, z, w, .05, h, g, r=.03); box(x, .10, z + .055, w - .11, .02, h - .11, mat(CREAM, 'wall', CREAM2), r=.004); f(x, z + h/2)
    def moonmap(x, z):
        for r in (.27, .19, .11): tube([(x + r*math.cos(a), .116, z + r*math.sin(a)) for a in [2*math.pi*i/40 for i in range(40)]], .006, wd, closed=True, n=6)
        for a, r in ((.6, .27), (2.4, .19), (4.4, .11), (3.6, .27)): ball(x + r*math.cos(a), .118, z + r*math.sin(a), .028, g, n=12)
    def owlbook(x, z): sprig(0)(x, z)
    frame(3.95, 1.68, 1.05, .92, moonmap); frame(2.98, 1.80, .58, .72, sprig(0)); frame(4.92, 1.80, .58, .72, sprig(1))
    for x in (2.45, 5.48):                                                    # brass wall lamps
        box(x, .07, 1.92, .10, .05, .20, g, r=.02); tube([(x, .08, 2.0), (x, .20, 1.96), (x, .24, 2.06)], .014, g); lathe(x, .24, 2.06, [(.085, 0), (.095, .02), (.055, .17), (.001, .17)], mat('#f3e2bd', 'glow', '#ffb860', emit=2.6)); lamp_light(x, .42, 2.05, 4, (1, .66, .34))
    y = 6.15; box(.07, y, 1.92, .05, .10, .20, g, r=.02); tube([(.08, y, 2.0), (.20, y, 1.96), (.24, y, 2.06)], .014, g); lathe(.24, y, 2.06, [(.085, 0), (.095, .02), (.055, .17), (.001, .17)], mat('#f3e2bd', 'glow', '#ffb860', emit=2.6)); lamp_light(.42, y, 2.05, 4, (1, .66, .34))

W_COT = dict(cy=3.55, w=2.7, z0=.92, spring=2.18, rise=.30)
def shell_cottage():
    C.shell(win=W_COT, garland=False, stars=False, lights=False, picture=False); bm = mat(WAL, 'wood', WAL2); g = mat(GOLD, 'metal')
    box(-.05, 3.55, 1.52, .05, 2.7, .05, mat(CREAM), r=.015)
    for x in (.10, 2.32, 4.60, 6.86): box(x, .06, .66, .17, .11, WALL_H - .74, bm, r=.035)          # timbers
    for y in (.10, 1.42, 5.68, 6.86): box(.06, y, .66, .11, .17, WALL_H - .74, bm, r=.035)
    box(3.5, .07, WALL_H - .27, ROOM - .02, .15, .18, bm, r=.04); box(.07, 3.5, WALL_H - .27, .15, ROOM - .02, .18, bm, r=.04)
    from mathutils import Matrix
    for x, z, r, c, c2 in ((3.02, 2.18, .21, '#a8bfe0', '#9ab2d8'), (3.50, 2.36, .16, PINK, PINK2), (3.90, 2.10, .19, '#8fa58c', '#7fa07e')):   # plates
        for k, (rr, y, a, b) in enumerate(((r, .05, c, c2), (r*.66, .075, CREAM, CREAM2))):
            o = lathe(0, 0, 0, [(.001, 0), (rr, 0), (rr, .025), (.001, .03)], mat(a, 'ceramic', b), n=48, smooth_iter=1); o.data.transform(Matrix.Translation(G(x, y, z)) @ Matrix.Rotation(math.radians(90), 4, 'Y'))
        P.blossom((x, .115, z), .001, mat(PINK), mat(GOLD))
        for q in range(5): a = 2*math.pi*q/5; ball(x + r*.26*math.cos(a), .108, z + r*.26*math.sin(a), r*.15, mat(PINK), n=12, squash=1)
        ball(x, .115, z, r*.12, mat(GOLD), n=12)
    tube([(4.80, .16, 2.78), (6.66, .16, 2.78)], .022, bm); random.seed(14)                         # drying flowers
    for i, x in enumerate((5.02, 5.42, 5.82, 6.22, 6.50)):
        c = [PINK, '#c9b6dd', CREAM, PINK, '#dcb468'][i]; tube([(x, .16, 2.80), (x, .16, 2.62)], .010, mat(CREAM2), n=6)
        for k in range(13): a = k*2.4; s = .10*math.sqrt(k/13); p = (x + s*math.cos(a)*1.2, .17 + abs(s*math.sin(a)), 2.26 - .06*random.random()); tube([(x, .16, 2.64), p], .006, mat('#8fa58c'), n=5); ball(*p, .040, mat(c), n=10, squash=1.2)
        ball(x, .16, 2.60, .030, mat(CREAM2), n=12)
    for x, y in ((2.32, .30), ):
        tube([(x, .12, 2.42), (x, y, 2.46)], .014, g); tube([(x, y, 2.46), (x, y, 2.32)], .006, g, n=6); box(x, y, 2.00, .17, .17, .28, mat('#ffe6b8', 'glow', '#ffc068', emit=2.2), r=.03); box(x, y, 2.27, .21, .21, .05, g, r=.02); box(x, y, 1.97, .20, .20, .04, g, r=.015); lamp_light(x + .1, y + .22, 2.1, 6, (1, .68, .36))

W_OBS = dict(cy=3.55, w=4.9, z0=.62, spring=1.42, rise=.58)
def shell_observatory():
    C.shell(win=W_OBS, curtains=False, garland=False, stars=False, lights=False, picture=False, panels=False); random.seed(19); sv = mat(GOLD, 'metal'); gl = mat('#d9f4ff', 'glow', '#8fdcff', emit=5); st = mat('#fff3e0', 'glow', '#ffe9c8', emit=6)
    for x0, z in ((0, .635),): tube([(.12, .075, z), (6.94, .075, z)], .014, gl, n=8); tube([(.075, .12, z), (.075, 6.94, z)], .014, gl, n=8)
    for i in range(5): lamp_light(.9 + i*1.35, .30, .72, 1.6, (.62, .84, 1.0), .05); lamp_light(.30, .9 + i*1.35, .72, 1.6, (.62, .84, 1.0), .05)
    r = 1.06; cx, cz = 3.95, 2.12                                             # star chart inlaid above the sofa
    for q, w in ((r, .022), (r*.74, .010), (r*.44, .010)): tube([(cx + q*math.cos(a), .03, cz + q*math.sin(a)) for a in [2*math.pi*i/90 for i in range(90)]], w, sv, closed=True, n=8)
    for i in range(24): a = 2*math.pi*i/24; tube([(cx + r*.93*math.cos(a), .03, cz + r*.93*math.sin(a)), (cx + r*math.cos(a), .03, cz + r*math.sin(a))], .007, sv, n=5)
    for line in ([(-.62, .30), (-.34, .52), (-.05, .38), (.16, .62), (.44, .42)], [(-.50, -.36), (-.18, -.20), (.10, -.40), (.36, -.16), (.62, -.30)], [(-.05, .38), (-.02, .02), (-.18, -.20)]):
        Q = [(cx + a, .035, cz + b) for a, b in line]; tube(Q, .006, sv, n=5)
        for p in Q: ball(*p, .028, st, n=12)
    for i in range(44):
        x = .3 + 6.4*random.random(); z = .95 + 2.2*random.random()
        if math.hypot(x - cx, z - cz) > r + .1: ball(x, .012, z, random.choice([.009, .013, .018]), st, n=8)
        y = .2 + 6.6*random.random()
        if abs(y - 3.55) > 2.65 or z > 2.95: ball(.012, y, z, random.choice([.009, .013, .018]), st, n=8)
    for x in (1.95, 6.05): tube([(x, .06, .70), (x, .06, 3.24)], .020, sv)

PIECES = {   # added to every theme's shared set: builder, w, d, tall, category
  'armchair': (P.armchair, 1.2, 1.1, 1.3, 'seating'), 'desk': (P.desk, 1.62, .76, 1.18, 'tables'), 'easel': (P.easel, .95, .72, 1.5, 'hobby'),
}
THEMES = {
 'celestial-retreat': dict(extra={}, new_only=True),
 'botanical-sanctuary': dict(shell=shell_botanical, window=W_BOT, rug=P.rug_leaf, extra={'terrarium': (P.terrarium, .74, .74, 1.15, 'plants'), 'fern-stand': (P.fernstand, .62, .62, 1.6, 'plants')},
   pal=dict(main='#a3b89c', wall='#dde2cf', wains='#a8bca3', deep='#567560', accent='#cf957a', wood='#c89d6c', floor='#cfab80', slab='#6d6a50', cream='#f6eddd', gold='#cfa766', dark='#93663f')),
 'kawaii-dreamland': dict(shell=shell_kawaii, window=C.WIN, rug=P.rug_heart, extra={'plush': (P.plush, .72, .72, 1.0, 'decor'), 'cushion-heart': (P.cushion_heart, .9, .86, .3, 'seating')},
   pal=dict(main='#c4b3ea', wall='#eed9e2', wains='#d9cdec', deep='#a792d6', accent='#f3a9c1', wood='#efd5c2', floor='#f0dccb', slab='#c9a9cf', cream='#fff7f0', gold='#f3d59a', dark='#dcb7ab')),
 'midnight-library': dict(shell=shell_library, window=W_LIB, rug=P.rug_persian, extra={'fireplace': (P.fireplace, 1.92, .70, 1.8, 'decor'), 'tall-shelf': (P.tallshelf, 1.68, 1.0, 3.05, 'storage')},
   pal=dict(main='#4d6d59', wall='#6c4d66', wains='#7c5139', deep='#4a2c44', accent='#b5713c', wood='#8b5836', floor='#946241', slab='#4a2f2a', cream='#e8d6b2', gold='#cfa14c', dark='#6a4028', curtain='#9a5a4a')),
 'cottage-hideaway': dict(shell=shell_cottage, window=W_COT, rug=P.rug_braid, extra={'fireplace': (P.fireplace, 1.92, .70, 1.8, 'decor'), 'flower-churn': (P.flowerchurn, .66, .66, 1.3, 'plants')},
   pal=dict(main='#d6a5a3', wall='#f2e6d2', wains='#dfc9a6', deep='#8f5f49', accent='#cd8767', wood='#bd8648', floor='#c4945d', slab='#7a5238', cream='#faf0de', gold='#cda45c', dark='#8c5c37', curtain='#ecd3c4')),
 'cosmic-observatory': dict(shell=shell_observatory, window=W_OBS, rug=P.rug_orbit, extra={'orrery': (P.orrery, 1.1, 1.1, 1.3, 'decor'), 'star-globe': (P.starglobe, .6, .6, .75, 'lighting')},
   pal=dict(main='#9aa3da', wall='#4a5290', wains='#5a63a3', deep='#2c3163', accent='#93d4e0', wood='#b4bbd6', floor='#7c83b2', slab='#2e335f', cream='#e8ecf8', gold='#c8d0e4', dark='#7d86b4')),
}
TURNED = {'sofa', 'bookshelf', 'garden-table', 'lamp-floor', 'armchair', 'desk', 'easel', 'telescope', 'fireplace', 'tall-shelf', 'plush'}
WALLBOUND = {'bookshelf': .375, 'tall-shelf': .375, 'fireplace': .42}
GLOWS = C.GLOWS | {'desk', 'fireplace', 'tall-shelf', 'orrery', 'star-globe'}
SKIP = {'prop-book', 'prop-can'}      # props are shared by every theme
