"""Theme A: Celestial Retreat. Original models for The Space's starter room."""
import math, random
from kit import *

# palette
PLUM='#584a78'; LAV='#a494cb'; LAV2='#9686bf'; LILAC='#c9bce8'; CREAM='#f3e7d6'; CREAM2='#eaddca'
PINK='#dba3b4'; PINK2='#cf94a7'; GOLD='#e6bb66'; OAK='#c08a5c'; OAK2='#a97247'; WAL='#8d5b41'; WAL2='#774a35'
MID='#453a78'; SAGE='#7fa07e'; SAGE2='#557a5c'; DEEP='#3f6650'
ROOM=7; WALL_H=3.35
WIN=dict(cy=3.55, w=2.75, z0=.72, spring=1.75)   # arched window in the left wall

def arch(cy, w, z0, spring, rise=.92, n=30, grow=0.0):
    r = w / 2 + grow; pts = [(cy - r, z0 - grow), (cy + r, z0 - grow)]
    for i in range(n + 1):
        a = math.pi * i / n; pts.append((cy + math.cos(a) * r, spring + math.sin(a) * r * rise))
    return pts

def floorboards():
    # floor slab and planks
    box(ROOM/2 - .09, ROOM/2 - .09, -.36, ROOM + .18 + .06, ROOM + .18 + .06, .30, mat('#5d4a63', 'wood', '#4b3b55'), r=.10)
    random.seed(4); n = 14
    tones = [('#c99a72','#bd8a60'),('#c4936a','#b7835a'),('#cfa27c','#c29069'),('#c09067','#b27f57')]
    for i in range(n):
        y = (i + .5) * ROOM / n; x = 0; off = random.uniform(1.2, 3.2)
        cuts = [0, off, off + random.uniform(1.9, 2.6), ROOM]
        for a, b in zip(cuts, cuts[1:]):
            if b - a < .1: continue
            c = random.choice(tones); ob = box((a+b)/2, y, -.07, b - a - .012, ROOM/n - .012, .07, mat(c[0], 'wood', c[1], seed=random.randint(0, 9)), r=.012, seg=2)
            ob.name = 'floorboard'

def shell(win=WIN, curtains=True, garland=True, stars=True, lights=True, picture=True, panels=True):
    WIN = win; rise = win.get('rise', .92)
    floorboards()
    t = .18
    W, W2 = '#c6bad6', '#bcafd0'
    # right wall (gy=0)
    box(ROOM/2 - t/2, -t/2, -.06, ROOM + t, t, WALL_H + .06, mat(W, 'wall', W2), r=.05)
    # left wall (gx=0) with an arched opening, extruded from a 2D outline
    pts = arch(**WIN); m = len(pts); vs = []; fs = []
    y0, y1, z0, z1 = 0, ROOM, -.06, WALL_H
    # ring: map each arch point outward to the wall rectangle, so faces stay simple
    out = []
    cyc, czc = WIN['cy'], 1.7
    for (y, z) in pts:
        dy, dz = y - cyc, z - czc; k = min([((y1 if dy > 0 else y0) - cyc) / dy if abs(dy) > 1e-6 else 1e9, ((z1 if dz > 0 else z0) - czc) / dz if abs(dz) > 1e-6 else 1e9]); out.append((cyc + dy * k, czc + dz * k))
    def quad(a, b, c, d):
        k = len(vs); vs.extend([a, b, c, d]); fs.append((k, k+1, k+2, k+3))
    def tri(a, b, c):
        k = len(vs); vs.extend([a, b, c]); fs.append((k, k+1, k+2))
    corners = [(y0, z0), (y1, z0), (y1, z1), (y0, z1)]
    for x in (0, -t):
        for i in range(m):
            j = (i + 1) % m; a, b, c, d = pts[i], pts[j], out[j], out[i]
            quad((x, *a), (x, *b), (x, *c), (x, *d))
            for q in corners:   # fill the corner a segment jumps across
                on = lambda p, e: abs(p) < 1e-4 if e == 0 else False
                if (abs(d[0]-q[0]) < 1e-4) != (abs(c[0]-q[0]) < 1e-4) and (abs(d[1]-q[1]) < 1e-4) != (abs(c[1]-q[1]) < 1e-4):
                    tri((x, *d), (x, *c), (x, *q))
    for i in range(m):
        a, b = pts[i], pts[(i+1) % m]; quad((0, *a), (0, *b), (-t, *b), (-t, *a))
    mesh(vs, fs, mat(W, 'wall', W2), smooth=False)
    box(-t/2, ROOM/2, WALL_H - .02, t + .07, ROOM + .02, .10, mat(CREAM, 'matte'), r=.04)
    box(ROOM/2 - .03, -t/2, WALL_H - .02, ROOM + t + .07, t + .07, .10, mat(CREAM, 'matte'), r=.04)
    box(-t/2, ROOM - .0, -.06, t + .05, .07, WALL_H + .1, mat(CREAM, 'matte'), r=.03)
    box(ROOM - .0, -t/2, -.06, .07, t + .05, WALL_H + .1, mat(CREAM, 'matte'), r=.03)
    # wainscot + rails
    wn = mat('#9a8cbb', 'wall', '#9284b4'); rail = mat(CREAM, 'matte')
    box(ROOM/2, .02, 0, ROOM, .05, .62, wn, r=.01); box(ROOM/2, .035, .60, ROOM, .10, .06, rail, r=.025); box(ROOM/2, .03, 0, ROOM, .09, .13, rail, r=.025)
    box(.02, ROOM/2, 0, .05, ROOM, .62, wn, r=.01); box(.035, ROOM/2, .60, .10, ROOM, .06, rail, r=.025); box(.03, ROOM/2, 0, .09, ROOM, .13, rail, r=.025)
    for i in range(14 if panels else 0):
        g = .25 + i * .5
        for q in (box(g, .05, .19, .38, .02, .35, mat('#a597c4', 'wall', '#9e90be'), r=.012), box(.05, g, .19, .02, .38, .35, mat('#a597c4', 'wall', '#9e90be'), r=.012)): pass
    # window frame, sill, muntins
    fr = mat(CREAM, 'matte'); A = arch(**WIN, grow=.05, n=36)
    tube([(.03, y, z) for y, z in A], .075, fr, closed=True, n=12)
    cy, w = WIN['cy'], WIN['w']; top = WIN['spring'] + w/2*rise
    for dy in (-w/6, w/6):
        zt = WIN['spring'] + rise * math.sqrt((w/2)**2 - dy**2); box(-.05, cy + dy, WIN['z0'], .05, .05, zt - WIN['z0'], fr, r=.015)
    box(-.05, cy, WIN['spring'] - .03, .05, w, .055, fr, r=.015)
    box(.10, cy, WIN['z0'] - .13, .34, w + .42, .10, fr, r=.04)
    gold = mat(GOLD, 'metal')
    # curtains
    if curtains:
        rod = mat(GOLD, 'metal'); zr = WALL_H - .15
        tube([(.17, cy - w/2 - .55, zr), (.17, cy + w/2 + .55, zr)], .022, rod)
        for s in (-1, 1): ball(.17, cy + s * (w/2 + .57), zr, .05, rod)
        for s in (-1, 1):
            nx, nz = 60, 26; vs = []; fs = []; edge = cy + s * (w/2 + .50); wd = .66
            for k in range(nz + 1):
                v = k / nz; z = zr - .02 - v * (zr - .06)
                g = 1 - .42 * math.exp(-((v - .60) / .16) ** 2) + .10 * max(0, v - .7)
                for i in range(nx + 1):
                    u = i / nx; y = edge - s * u * wd * g; x = .15 + .055 * math.sin(u * math.pi * 11 + .6 * math.sin(v * 3)) * (.75 + .25 * g)
                    vs.append((x, y, z))
            for k in range(nz):
                for i in range(nx):
                    a = k*(nx+1)+i; fs.append((a, a+1, a+nx+2, a+nx+1))
            ob = mesh(vs, fs, mat('#efe2ee', 'fabric', '#e6d6e8')); so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .015
            zt = zr - .02 - .60 * (zr - .06); tube([(.15 + .10*math.cos(a), edge - s*.19 + .22*math.sin(a), zt) for a in [i*math.pi/8 for i in range(16)]], .03, mat(GOLD, 'metal'), closed=True)
    # wallpaper: tiny gold stars, sparse
    if stars:
        random.seed(11); gold = mat(GOLD, 'metal')
        for i in range(34):
            x = .3 + random.random() * 6.4; z = .95 + random.random() * 2.2
            if (2.2 < x < 5.6 and 1.55 < z < 2.95) or x < 2.6 and z < 2.6: continue
            star(x, .004, z, random.choice([.03, .04, .055]), gold, 'gx', .008, points=random.choice([4, 4, 5]), inner=.38)
        for i in range(30):
            y = .2 + random.random() * 6.6; z = .95 + random.random() * 2.2
            if abs(y - cy) < w/2 + .75: continue
            star(.004, y, z, random.choice([.03, .04, .055]), gold, 'gy', .008, points=random.choice([4, 4, 5]), inner=.38)
    # moon-phase garland above the sofa
    if garland:
        pts = [(2.35 + 3.1*t, .05, 2.72 - .34 * (1 - (2*t-1)**2)) for t in [i/30 for i in range(31)]]
        tube(pts, .010, gold)
        for i, ph in enumerate((-2, -1, 0, 1, 2)):
            t = .1 + i * .2; x = 2.35 + 3.1*t; z = 2.72 - .34*(1-(2*t-1)**2) - .27; r = .135 if ph else .205
            tube([(x, .05, z + r), (x, .05, z + .27)], .007, gold)
            if ph == 0:
                o = lathe(0, 0, 0, [(0.001, 0), (r, 0), (r, .04), (.001, .04)], mat(CREAM, 'ceramic', CREAM2), n=48, smooth_iter=1)
                from mathutils import Matrix
                o.data.transform(Matrix.Translation(G(x, .03, z)) @ Matrix.Rotation(math.radians(90), 4, 'Y'))
            elif abs(ph) == 1:
                n = 26; p = [(math.cos(-math.pi/2 + math.pi*i/n) * r * -ph/abs(ph) * -1, math.sin(-math.pi/2 + math.pi*i/n) * r) for i in range(n+1)]
                p += [(-math.copysign(1, ph) * .055 * math.cos(-math.pi/2 + math.pi*i/n), -math.sin(-math.pi/2 + math.pi*i/n) * r * 1) for i in range(1, n)]
                plate(x, .03, z, p, mat(CREAM, 'ceramic', CREAM2), 'gx', .03)
            else: crescent(x + (.06 if ph > 0 else -.06) * -1, .03, z, r, mat(CREAM, 'ceramic', CREAM2), 'gx', .03, bite=.62, flip=-1 if ph > 0 else 1)
    # fairy lights along both walls
    if lights:
        wire = mat('#6d5a4a'); bulb = mat('#ffe6b8', 'glow', '#ffc873', emit=9)
        def swag(f, spans):
            for a, b in spans:
                P = [f(a + (b-a)*t, WALL_H - .10 - .26*(1-(2*t-1)**2)) for t in [i/20 for i in range(21)]]
                tube(P, .008, wire, n=6)
                for i in range(1, 20, 3):
                    x, y, z = P[i]; ball(x, y, z - .035, .030, bulb, squash=1.35, n=14); 
                    if i in (4, 10, 16): lamp_light(x + .07, y + .07, z - .06, 1.5, (1, .72, .42), .03)
        swag(lambda s, z: (s, .06, z), [(.1, 1.75), (1.75, 3.5), (3.5, 5.25), (5.25, 6.95)])
        swag(lambda s, z: (.26, s, z), [(.1, 1.6)]); swag(lambda s, z: (.08, s, z), [(5.6, 6.95)])
    # small framed constellation print by the lamp corner
    if picture:
        box(6.22, .035, 1.42, .72, .05, .92, mat(OAK, 'wood', OAK2), r=.02); box(6.22, .062, 1.49, .58, .02, .78, mat('#4a4080', 'wall', '#54498f'), r=.004)
        P = [(5.98+.12, 2.05), (6.16, 1.93), (6.33, 2.02), (6.42, 1.80), (6.24, 1.70), (6.10, 1.62)]
        tube([(x, .076, z) for x, z in P], .005, gold, n=6)
        for x, z in P: ball(x, .078, z, .020, gold, n=12)

def sofa():
    f = mat(LAV, 'fabric', LAV2); f2 = mat('#ad9cdc', 'fabric', '#a08ed2')
    w, d = 2.9, 1.16
    pillow(0, 0, .30, w - .04, d - .04, .40, f, e1=.28, e2=.22, wob=.004)               # base
    # back: three soft scallops
    for i, x in enumerate((-.86, 0, .86)):
        pillow(x, -.40, .74 + (.06 if i == 1 else 0), .98, .36, .92 + (.12 if i == 1 else 0), f, e1=.55, e2=.45, wob=.008)
    for s in (-1, 1):                                                                  # rolled arms
        pillow(s * 1.29, .06, .50, .36, 1.02, .58, f, e1=.6, e2=.40, wob=.006)
        ball(s * 1.29, .572, .60, .055, mat(GOLD, 'metal'), squash=1)
    for x in (-.55, .55): pillow(x, .10, .53, 1.10, .84, .26, f2, e1=.42, e2=.26, sag=.02, wob=.006)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl(sx * 1.2, sy * .42, 0, .055, .14, mat(WAL, 'wood', WAL2))
    pillow(-.92, -.06, .86, .52, .20, .50, mat(CREAM, 'knit', CREAM2), e1=.6, e2=.5, rot=(-.42, .1, .22))
    pillow(.94, -.08, .86, .50, .20, .50, mat(PINK, 'fabric', PINK2), e1=.6, e2=.5, rot=(-.42, -.12, -.2))
    pillow(.62, .06, .78, .36, .16, .34, mat(GOLD, 'fabric', '#cc9b43'), e1=.75, e2=.8, rot=(-.5, 0, -.1))
    # knitted throw over the left arm
    vs, fs = [], []; n = 26; k = 12
    path = [(.02, .10), (-.03, .36), (-.02, .60)]
    for i in range(n + 1):
        a = -math.pi * .02 + math.pi * 1.04 * i / n
        for j in range(k + 1):
            y = .02 + .50 * j / k; rx, rz = .205, .30
            x = 1.29 * -1 + math.cos(a) * rx * (1.03 + .02 * math.sin(j * 2)); z = .52 + math.sin(a) * rz * 1.03 if math.sin(a) > 0 else .52
            if a < .15: z = .52 - .02
            if a > math.pi * .97: z = .30; x = -1.29 - rx * 1.07
            vs.append((x, y, z))
    for i in range(n):
        for j in range(k): a = i*(k+1)+j; fs.append((a, a+1, a+k+2, a+k+1))
    ob = mesh(vs, fs, mat(CREAM, 'knit', '#e5d3c4')); so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .035; so.offset = 1

def coffee():
    top = mat(OAK, 'wood', OAK2)
    lathe(0, 0, .34, [(.001, 0), (.58, 0), (.64, .035), (.64, .07), (.60, .10), (.001, .10)], top, n=64)
    for i in range(3):
        a = 2*math.pi*i/3 + .5; tube([(math.cos(a)*.30, math.sin(a)*.30, .36), (math.cos(a)*.42, math.sin(a)*.42, 0)], .055, top, taper=lambda t: 1 - .35*t)
    z = .44
    for i, (c, r) in enumerate(((MID, .2), (PINK, -.1))):
        o = box(0, 0, 0, .34, .26, .06, mat(c, 'matte'), r=.012); o.location = G(-.24, .06, z + .03 + .062*i); o.rotation_euler[2] = r
    lathe(.22, .22, z, [(.06, 0), (.085, .02), (.09, .14), (.075, .14), (.07, .04), (.001, .04)], mat(CREAM, 'ceramic', CREAM2))
    lathe(.22, .22, z + .10, [(.001, 0), (.076, 0)], mat('#8a5a3c'), closed=False, smooth_iter=0)
    tube([(.22 + .085 + .045*math.sin(a), .22 , z + .075 + .045*math.cos(a)) for a in [math.pi*i/10 for i in range(11)]], .012, mat(CREAM, 'ceramic', CREAM2))
    lathe(.12, -.26, z, [(.10, 0), (.12, .02), (.12, .03), (.001, .03)], mat(GOLD, 'metal'))
    cyl(.12, -.26, z + .02, .065, .13, mat('#e9d9ee', 'ceramic', '#dccbe6'))
    ball(.12, -.26, z + .19, .022, mat('#ffe9c0', 'glow', '#ffb54d', emit=14), squash=1.9, n=16); lamp_light(.12, -.26, z + .30, 2.2)

def bookshelf():
    w, d, h = 1.72, .50, 2.35; wd = mat(OAK, 'wood', OAK2); bk = mat('#7b6c9f', 'wall', '#756698')
    # arched back and sides
    n = 24; P = [(-w/2, 0), (w/2, 0)] + [(math.cos(math.pi*i/n)*w/2, h - .46 + math.sin(math.pi*i/n)*.46) for i in range(n+1)]
    plate(0, -d/2, 0, P, bk, 'gx', .05)
    arc = [(-w/2 + .03, 0)] + [(-w/2 + .03, z) for z in (.5, 1.0, 1.5)] + [(-math.cos(math.pi*i/n)*(w/2 - .03), h - .46 + math.sin(math.pi*i/n)*.46) for i in range(n+1)] + [(w/2 - .03, z) for z in (1.5, 1.0, .5, 0)]
    vs, fs = [], []; t = .06
    for (a, b) in arc:
        L = math.hypot(a, max(0, b - (h - .46))) or 1
        nx, nz = (math.copysign(1, a), 0) if b <= h - .46 else (a / L, (b - (h - .46)) / L)
        for (q, y) in ((0, -d/2), (0, d/2), (t, d/2), (t, -d/2)): vs.append((a + nx*q - nx*t*.5, y, b + nz*q - nz*t*.5))
    for i in range(len(arc) - 1):
        for j in range(4): fs.append((i*4+j, i*4+(j+1)%4, (i+1)*4+(j+1)%4, (i+1)*4+j))
    ob = mesh(vs, fs, wd, smooth=False); bv = ob.modifiers.new('b', 'BEVEL'); bv.width = .018; bv.segments = 3; bv.limit_method = 'ANGLE'
    zs = [.06, .62, 1.16, 1.68]
    for z in zs: box(0, 0, z, w - .08, d - .02, .055, wd, r=.018)
    box(0, 0, 0, w - .06, d - .04, .08, wd, r=.02)
    random.seed(8); cols = [MID, PLUM, PINK, CREAM, '#b98a94', GOLD, '#7c6cb4', '#8fa58c', '#c9b6dd', '#5c6a9c', '#a86f63']
    def books(x0, x1, z, hmax):
        x = x0
        while x < x1 - .05:
            bw = random.uniform(.055, .10); bh = random.uniform(.68, .96) * hmax; dd = random.uniform(.27, .34); c = random.choice(cols)
            o = box(x + bw/2, .02 + (.34 - dd)/2, z, bw - .006, dd, bh, mat(c, 'matte'), r=.010, seg=2)
            if random.random() < .45: box(x + bw/2, .02 + (.34 - dd)/2 + .002, z + bh*.72, bw - .003, dd + .002, .018, mat(GOLD, 'metal'), r=0)
            x += bw
        return x
    books(-.78, .30, .115, .44); books(-.10, .78, .675, .42); books(-.78, -.02, 1.215, .40); books(-.02 + .32, .55, 1.735, .30)
    lathe(.56, .05, .115, [(.10, 0), (.16, .08), (.15, .22), (.07, .30), (.08, .34), (.001, .34)], mat('#cdbbe6', 'ceramic', LAV))
    ball(-.50, .05, .675 + .17, .15, mat('#e9dfee', 'glow', '#ffdca0', emit=2.2)); cyl(-.50, .05, .675, .09, .04, mat(GOLD, 'metal')); lamp_light(-.50, .26, .90, 1.6)
    for i, c in enumerate((GOLD, MID, PINK)): box(.42, .03, 1.215 + i*.066, .40 - i*.04, .30, .062, mat(c, 'matte'), r=.012)
    crescent(.44, .05, 1.215 + .33, .115, mat(GOLD, 'metal'), 'gx', .04, bite=.6)
    # trailing plant on the top shelf
    lathe(-.40, .06, 1.735, [(.09, 0), (.13, .05), (.14, .17), (.12, .17), (.001, .13)], mat(PINK, 'ceramic', PINK2))
    for i in range(26):
        a = random.uniform(-.4, math.pi + .4); r = random.uniform(.05, .13); leaf((-.40 + .06*math.cos(a), .06 + .06*math.sin(a), 1.88), (math.cos(a), math.sin(a), random.uniform(.3, 1.3)), random.uniform(.14, .22), .085, mat(SAGE, 'leaf', SAGE2), curl=.9)
    for s in range(4):
        x = -.50 + .075*s; L = random.uniform(.30, .62)
        P = [(x, .22 + .06*min(1, t*4), 1.88 - L*t*t) for t in [i/12 for i in range(13)]]; tube(P, .006, mat(SAGE2, 'leaf'), n=6)
        for i in range(3, 13, 2):
            p = P[i]; q = 1 if i % 4 == 1 else -1; leaf(p, (q, .7, -.3), .095, .062, mat(SAGE, 'leaf', SAGE2), curl=.5, n=6)

def pot(cx, cy, z, r, h, c, c2, soil=True):
    lathe(cx, cy, z, [(r*.62, 0), (r*.80, h*.08), (r, h*.78), (r*1.04, h*.9), (r*1.0, h), (r*.88, h), (r*.86, h*.84), (.001, h*.84)], mat(c, 'ceramic', c2))
    if soil: lathe(cx, cy, z + h*.86, [(.001, 0), (r*.88, 0)], mat('#5a4038'), closed=False, smooth_iter=0)

def bigplant():
    random.seed(21); pot(0, 0, 0, .32, .50, CREAM, CREAM2)
    tube([(.317*math.cos(a), .317*math.sin(a), .30) for a in [i*math.pi/16 for i in range(32)]], .012, mat(GOLD, 'metal'), closed=True)
    for i in range(17):
        a = i * 2.399 + .3; k = i / 16; H = .72 + 1.05 * (1 - k); lean = .12 + .40 * k
        P = [(math.cos(a)*lean*t**1.4, math.sin(a)*lean*t**1.4, .40 + (H - .40)*t) for t in [j/8 for j in range(9)]]
        tube(P, .014, mat('#6e9068', 'leaf'), n=6, taper=lambda t: 1 - .4*t)
        leaf(P[-1], (math.cos(a), math.sin(a), .75 - .5*k), .52 + .1*random.random(), .34, mat(random.choice(['#6f9a75', '#5f8c69', '#82a882']), 'leaf', '#4f7a5c'), curl=.42, fold=.12, n=12, split=True)

def garden():
    wd = mat(OAK, 'wood', OAK2); w, d = .74, 1.5
    box(0, 0, .54, w, d, .07, wd, r=.03); box(0, 0, .16, w - .10, d - .12, .045, wd, r=.02)
    for sx in (-1, 1):
        for sy in (-1, 1): box(sx*(w/2 - .07), sy*(d/2 - .08), 0, .075, .075, .56, wd, r=.02)
    random.seed(5); z = .61
    pot(.02, -.52, z, .15, .22, PINK, PINK2)
    for i in range(22):
        a = i*2.4; leaf((.02, -.52, z + .20), (math.cos(a), math.sin(a), .5 + .9*random.random()), .30, .07, mat('#8db389', 'leaf', SAGE), curl=.55)
    pot(.04, 0, z, .17, .24, '#8f80c4', '#8171b8')
    for i in range(9):
        a = i*2.4; h = .20 + .20*random.random(); r = .04 + .11*random.random(); p = (.04 + math.cos(a)*r, math.sin(a)*r, z + .22 + h)
        tube([(.04 + math.cos(a)*.03, math.sin(a)*.03, z + .18), p], .008, mat(SAGE2, 'leaf'), n=6)
        for q in range(6):
            b = q*math.pi/3 + i; pillow(p[0] + .038*math.cos(b), p[1] + .038*math.sin(b), p[2], .058, .058, .030, mat(random.choice([LILAC, '#f0c4d0', CREAM]), 'matte'), e1=1, e2=1, wob=0, n=14)
        ball(*p, .024, mat(GOLD, 'matte'), n=12)
    for i in range(12):
        a = i*2.4; leaf((.04, 0, z + .20), (math.cos(a), math.sin(a), .5), .20, .08, mat(SAGE, 'leaf', SAGE2), curl=.5)
    pot(0, .50, z, .13, .18, CREAM, CREAM2)
    for i in range(20):                         # succulent
        a = i*2.399; k = i/20; leaf((0, .50, z + .17), (math.cos(a), math.sin(a), .25 + 1.5*k), .19 - .07*k, .09, mat('#9cc0ae', 'leaf', '#86a9c0'), curl=-.15, fold=.3, n=6)
    pot(0, -.36, .205, .13, .19, '#c98d76', '#bd8069'); pot(.02, 0, .205, .11, .16, CREAM, CREAM2, soil=False)
    lathe(0, .40, .205, [(.12, 0), (.13, .03), (.12, .17), (.05, .21), (.001, .21)], mat(GOLD, 'metal'))

def floorlamp():
    br = mat(GOLD, 'metal'); lathe(0, 0, 0, [(.001, 0), (.20, 0), (.21, .03), (.17, .06), (.03, .08), (.001, .08)], br)
    P = [(0, 0, .05), (0, 0, 1.0), (0, 0, 1.55)] + [(0, .30 - .30*math.cos(a), 1.55 + .34*math.sin(a)) for a in [math.pi*i/14*.78 for i in range(1, 15)]]
    tube(P, .022, br); e = P[-1]
    ball(e[0], e[1], e[2] - .20, .205, mat('#fff0d6', 'glow', '#ffcf8a', emit=3.4), n=40); lathe(e[0], e[1], e[2] - .03, [(.09, 0), (.05, .05), (.001, .06)], br)
    lamp_light(e[0] + .05, e[1] + .32, e[2] - .42, 16)

def sidetable():
    wd = mat(WAL, 'wood', WAL2); lathe(0, 0, .46, [(.001, 0), (.28, 0), (.31, .03), (.29, .07), (.001, .07)], wd)
    lathe(0, 0, 0, [(.20, 0), (.21, .03), (.07, .08), (.05, .25), (.09, .44), (.12, .48), (.001, .48)], wd)
    z = .53; lathe(-.02, -.02, z, [(.09, 0), (.10, .02), (.05, .07), (.045, .20), (.001, .20)], mat(CREAM, 'ceramic', CREAM2))
    lathe(-.02, -.02, z + .16, [(.17, 0), (.215, .015), (.20, .10), (.13, .20), (.05, .245), (.001, .25)], mat('#f3cfd6', 'glow', '#ffb98a', emit=2.6))
    lamp_light(-.02, .30, z + .05, 6)
    box(.14, .15, z, .15, .11, .035, mat(MID, 'matte'), r=.01)

def rug():
    n = 96
    def disc(r0, r1, z, m, wob=.0):
        vs, fs = [], []
        for (r, h) in ((r0, z), (r1 - .02, z), (r1, z - .012), (r1, 0)):
            for j in range(n): a = 2*math.pi*j/n; vs.append((math.cos(a)*r, math.sin(a)*r, h))
        for i in range(3):
            for j in range(n): fs.append((i*n+j, i*n+(j+1)%n, (i+1)*n+(j+1)%n, (i+1)*n+j))
        if r0 < .01: fs = fs
        mesh(vs, fs, m)
    disc(.001, 1.95, .030, mat('#efe3d6', 'knit', '#e6d8cc')); disc(1.52, 1.80, .034, mat('#5f5290', 'knit', '#564a86')); disc(.001, 1.36, .034, mat('#8a7cb4', 'knit', '#8072ab'))
    g = mat('#ecd6a4', 'knit', '#e2c98f')
    star(0, 0, .034, .74, g, 'floor', .006, points=8, inner=.42); disc(.001, .24, .044, mat('#5f5290', 'knit', '#564a86'))
    for i in range(16): a = 2*math.pi*i/16; star(1.66*math.cos(a), 1.66*math.sin(a), .034, .075 if i % 2 else .05, g, 'floor', .005, points=4, inner=.4)
    for i in range(8): a = 2*math.pi*(i+.5)/8 + math.pi/2; star(1.05*math.cos(a), 1.05*math.sin(a), .034, .07, g, 'floor', .005, points=4, inner=.4)
    for i in range(110):
        a = 2*math.pi*i/110; tube([(1.94*math.cos(a), 1.94*math.sin(a), .016), (2.05*math.cos(a+.01), 2.05*math.sin(a+.01), .010)], .012, mat('#efe3d6', 'knit', '#e6d8cc'), n=5)

def cushion_pink():
    pillow(0, 0, .14, .92, .92, .28, mat(PINK, 'fabric', PINK2), e1=.55, e2=1, sag=.05, n=64); ball(0, 0, .235, .035, mat(GOLD, 'metal'), squash=.6)
    tube([(.445*math.cos(a), .445*math.sin(a), .14) for a in [i*math.pi/24 for i in range(48)]], .014, mat(CREAM, 'fabric'), closed=True)
def cushion_gold():
    pillow(0, 0, .14, .86, .86, .28, mat('#dcb468', 'fabric', '#d2a656'), e1=.55, e2=.42, sag=.05, n=64, rot=(0, 0, .12)); ball(0, 0, .235, .035, mat(CREAM, 'fabric'), squash=.6)

def nest():
    a = [i*math.pi/32 for i in range(64)]
    tube([(.56*math.cos(t), .56*math.sin(t), .19) for t in a], .185, mat('#8b7eb3', 'knit', '#8073a9'), closed=True, n=20)
    pillow(0, 0, .13, 1.06, 1.06, .20, mat(CREAM, 'fabric', CREAM2), e1=.5, e2=1, sag=.03, n=56)
    # blanket folded over the front rim
    vs, fs = [], []; n, k = 22, 26
    for i in range(n+1):
        t = i/n; r = .16 + t*.64
        prof = .245 if r < .36 else .19 + math.sqrt(max(0, .205**2 - (r-.56)**2)) if r < .735 else .19 - (r-.735)*1.3
        for j in range(k+1):
            q = .55 + 1.25*j/k; z = max(prof, .245 if r < .56 else 0) + .012*math.sin(j*1.3 + t*4); vs.append((math.cos(q)*r, math.sin(q)*r, max(.02, z)))
    for i in range(n):
        for j in range(k): c = i*(k+1)+j; fs.append((c, c+1, c+k+2, c+k+1))
    ob = mesh(vs, fs, mat(PINK, 'knit', PINK2)); so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .03; so.offset = 1
    star(.60, .05, .40, .001, mat(GOLD, 'metal'), 'floor')

def telescope():
    wd = mat(WAL, 'wood', WAL2); br = mat(GOLD, 'metal'); H = .92
    for i in range(3):
        a = 2*math.pi*i/3 + .4; tube([(0, 0, H), (.30*math.cos(a), .30*math.sin(a), 0)], .026, wd, taper=lambda t: 1.15 - .3*t)
    ball(0, 0, H + .02, .06, br); d = Vector((-.80, 0, .52)).normalized(); c = Vector((0, 0, H + .12))
    def seg(a, b, r, m, r2=None): tube([tuple(c + d*(a + (b-a)*i/4)) for i in range(5)], r, m, n=24, taper=(lambda t: 1 + (r2/r - 1)*t) if r2 else None)
    seg(-.30, .22, .062, mat(MID, 'ceramic', PLUM)); seg(.18, .52, .080, mat(MID, 'ceramic', PLUM)); seg(.49, .56, .092, br); seg(.15, .20, .086, br); seg(-.40, -.28, .040, br); seg(-.32, -.28, .068, br)
    ball(*tuple(c + d*.535), .078, mat('#aebcf0', 'ceramic'), squash=.6)

def book():
    cv = mat(MID, 'matte'); pg = mat('#fbf3e4', 'matte')
    for s in (-1, 1):
        for (m, z, w, t) in ((cv, 0, .245, .016), (pg, .012, .225, .03)):
            vs, fs = [], []; n = 10
            for i in range(n+1):
                u = i/n; zz = z + .05*u + (.035*math.sin(math.pi*min(1, u*1.3)) if m is pg else 0)
                for y in (-.15, .15): vs.append((s*(u*w + .003), y*(1 if m is cv else .93), zz))
            for i in range(n): a = 2*i; fs.append((a, a+1, a+3, a+2))
            ob = mesh(vs, fs, m); so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = t; so.offset = 0
    for s in (-1, 1):
        for i in range(5): box(s*.12, -.09 + .042*i, .078, .13, .010, .004, mat('#b7a79c'), r=0)

def can():
    b = mat('#a8bfe0', 'ceramic', '#9ab2d8'); lathe(0, 0, 0, [(.10, 0), (.115, .02), (.105, .17), (.08, .20), (.07, .20), (.001, .15)], b)
    tube([(-.09, 0, .07), (-.17, 0, .13), (-.25, 0, .22)], .020, b, taper=lambda t: 1.1 - .35*t); ball(-.255, 0, .228, .032, mat(GOLD, 'metal'), n=16)
    tube([(.09 + .075*math.sin(a), 0, .11 + .08*math.cos(a)) for a in [math.pi*i/12 for i in range(13)]], .013, mat(GOLD, 'metal'))

# id -> (builder, footprint w along gx, d along gy, height, category, extras)
ASSETS = {
  'sofa': (sofa, 2.9, 1.16, 1.2, 'seating'), 'coffee-table': (coffee, 1.28, 1.28, .62, 'tables'),
  'bookshelf': (bookshelf, 1.72, .5, 2.35, 'storage'), 'plant-large': (bigplant, .7, .7, 2.0, 'plants'),
  'garden-table': (garden, .74, 1.5, 1.2, 'plants'), 'lamp-floor': (floorlamp, .5, .6, 1.95, 'lighting'),
  'lamp-side': (sidetable, .62, .62, .98, 'lighting'), 'rug-star': (rug, 4.1, 4.1, .04, 'rugs'),
  'cushion-round': (cushion_pink, .92, .92, .28, 'seating'), 'cushion-square': (cushion_gold, .9, .9, .28, 'seating'),
  'nest': (nest, 1.5, 1.5, .38, 'bedroom'), 'telescope': (telescope, .7, .7, 1.45, 'decor'),
  'prop-book': (book, .5, .3, .1, 'props'), 'prop-can': (can, .4, .24, .24, 'props'),
}
GLOWS = {'bookshelf', 'coffee-table', 'lamp-floor', 'lamp-side'}
