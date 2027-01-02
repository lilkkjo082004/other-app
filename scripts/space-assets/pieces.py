"""Pieces added after the master was approved. Modelled in the master's language:
the same rounded edges, chunky proportions, fabrics, woods and scale."""
import math, random
from kit import *
import celestial as C
from celestial import PLUM, LAV, LAV2, CREAM, CREAM2, PINK, PINK2, GOLD, OAK, OAK2, WAL, WAL2, MID, SAGE, SAGE2, pot

def heart_pts(r, n=48):
    return [(r * .062 * 16 * math.sin(t)**3 * .9, r * .062 * (13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t))) for t in [2*math.pi*i/n for i in range(n)]]
def puffy(cx, cy, z, pts, depth, m, axis='y'):
    """Cushion-like solid from an outline: layers shrink toward front and back."""
    n = len(pts); L = 11; vs = []; fs = []
    for k in range(L):
        u = -1 + 2*k/(L-1); q = (1 - abs(u)**2.6)**.5 * .24 + .76 if abs(u) < 1 else .70
        for a, b in pts: vs.append((cx + a*q, cy + u*depth/2, z + b*q) if axis == 'y' else (cx + a*q, cy + b*q, z + u*depth/2))
    for k in range(L-1):
        for i in range(n): a = k*n+i; b = k*n+(i+1)%n; fs.append((a, b, b+n, a+n))
    fs += [tuple(range(n)), tuple(range((L-1)*n, L*n))]; return mesh(vs, fs, m)
def bow(cx, cy, z, s, m, m2=None):
    for k in (-1, 1):
        pillow(cx + k*.52*s, cy, z + .03*s, .86*s, .30*s, .62*s, m, e1=.8, e2=.8, rot=(0, k*.30, 0)); pillow(cx + k*.26*s, cy + .02, z - .52*s, .26*s, .10*s, .86*s, m2 or m, e1=.4, e2=.4, rot=(0, -k*.30, 0))
    pillow(cx, cy + .05*s, z, .30*s, .34*s, .36*s, m2 or m, e1=.7, e2=.7)
def blossom(p, r, petal, eye, n=6, tilt=0):
    for q in range(n):
        b = 2*math.pi*q/n; pillow(p[0] + r*.62*math.cos(b), p[1] + r*.62*math.sin(b), p[2], r*.95, r*.95, r*.45, petal, e1=1, e2=1, wob=0, n=14)
    ball(p[0], p[1], p[2] + r*.12, r*.36, eye, n=12)

# ---------- shared by every theme ----------
def armchair():
    f = mat(LAV, 'fabric', LAV2); f2 = mat('#ad9cdc', 'fabric', '#a08ed2')
    pillow(0, 0, .29, 1.14, 1.04, .38, f, e1=.28, e2=.24, wob=.004)
    pillow(0, -.36, .80, 1.04, .36, 1.02, f, e1=.62, e2=.5, wob=.008)
    for x in (-.25, 0, .25): ball(x, -.185 if x == 0 else -.19, .98, .024, mat(GOLD, 'metal'), n=12)
    for s in (-1, 1):
        pillow(s*.49, .06, .50, .29, .90, .52, f, e1=.6, e2=.4, wob=.006); ball(s*.49, .515, .58, .045, mat(GOLD, 'metal'), n=14)
        for q in (-1, 1): cyl(s*.40, q*.36, 0, .05, .14, mat(WAL, 'wood', WAL2))
    pillow(0, .08, .52, .72, .78, .24, f2, e1=.42, e2=.28, sag=.02)
    pillow(.10, -.08, .80, .44, .18, .42, mat(CREAM, 'knit', CREAM2), e1=.6, e2=.5, rot=(-.42, .08, .1))

def desk():
    t = mat(OAK, 'wood', OAK2); w, d = 1.62, .76
    box(0, 0, .60, w, d, .075, t, r=.035)
    box(.50, 0, .20, .50, d - .12, .41, t, r=.03)
    for i in range(2): box(.50, d/2 - .055, .235 + i*.185, .42, .03, .155, mat('#cfa27c', 'wood', '#c29069'), r=.02); ball(.50, d/2 - .025, .315 + i*.185, .024, mat(GOLD, 'metal'), n=14)
    for x in (.30, .70):
        for y in (-.26, .26): cyl(x, y, 0, .032, .21, mat(WAL, 'wood', WAL2))
    for y in (-.28, .28): tube([(-.70, y, .60), (-.74, y*1.06, 0)], .042, t, taper=lambda t: 1 - .3*t)
    z = .675
    br = mat(GOLD, 'metal'); cyl(-.58, -.16, z, .11, .035, br); tube([(-.58, -.16, z), (-.60, -.18, z + .28), (-.50, -.10, z + .48), (-.38, -.02, z + .47)], .014, br)
    lathe(-.36, 0, z + .30, [(.135, 0), (.145, .02), (.10, .13), (.03, .17), (.001, .17)], mat('#f3cfd6', 'glow', '#ffb98a', emit=2.6)); lamp_light(-.34, .06, z + .22, 5)
    for s in (-1, 1): o = box(0, 0, 0, .19, .25, .022, mat('#fbf3e4'), r=.008); o.location = G(-.02 + s*.097, .13, z + .016); o.rotation_euler[1] = 0
    box(-.02, .13, z, .41, .27, .010, mat(MID), r=.006); tube([(.20, .05, z + .02), (.27, .24, z + .02)], .010, mat(PINK), n=8)
    lathe(.62, -.18, z, [(.055, 0), (.065, .02), (.062, .13), (.052, .13), (.05, .03), (.001, .03)], mat(PINK, 'ceramic', PINK2))
    for i, c in enumerate((GOLD, MID, SAGE, CREAM)): a = i*1.7; tube([(.62 + .02*math.cos(a), -.18 + .02*math.sin(a), z + .04), (.62 + .05*math.cos(a), -.18 + .05*math.sin(a), z + .22)], .009, mat(c), n=8)
    for i, c in enumerate((PLUM, CREAM, PINK)): box(.36, -.18, z + i*.052, .26 - i*.02, .20, .05, mat(c), r=.012)

def easel():
    t = mat(OAK, 'wood', OAK2)
    for s in (-1, 1): tube([(s*.06, -.04, 1.50), (s*.33, .24, 0)], .028, t)
    tube([(0, -.06, 1.42), (0, -.36, 0)], .026, t); box(0, .115, .52, .70, .11, .05, t, r=.02); tube([(-.20, .11, .74), (.20, .11, .74)], .018, t)
    lean = .20
    def on(x, z, dy=0): return (x, .115 - lean*(z - .57) + dy, z)
    def quad(x0, x1, z0, z1, dy, m, th=.03):
        ob = mesh([on(x0, z0, dy), on(x1, z0, dy), on(x1, z1, dy), on(x0, z1, dy), on(x0, z0, dy - th), on(x1, z0, dy - th), on(x1, z1, dy - th), on(x0, z1, dy - th)], [(0,1,2,3), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], m, smooth=False); b = ob.modifiers.new('b', 'BEVEL'); b.width = .006; b.segments = 2; return ob
    quad(-.33, .33, .57, 1.27, .03, mat(CREAM, 'matte')); quad(-.30, .30, .60, 1.24, .034, mat('#8a7cb4', 'wall', '#a08ed2'), .006)
    def blob(cx, cz, r, dy, m, sq=1.0): n = 40; mesh([on(cx + r*math.cos(2*math.pi*i/n), min(1.235, max(.605, cz + r*sq*math.sin(2*math.pi*i/n))), dy) for i in range(n)], [tuple(range(n))], m, smooth=False)
    blob(.10, 1.05, .085, .040, mat(CREAM)); blob(-.13, .68, .165, .041, mat(MID), .9); blob(.13, .67, .165, .042, mat(PLUM), .75); blob(-.18, 1.12, .014, .042, mat(CREAM)); blob(-.06, .98, .011, .042, mat(CREAM)); blob(.23, .92, .012, .042, mat(CREAM))
    lathe(.42, .18, .0, [(.13, 0), (.14, .03), (.12, .30), (.15, .34), (.001, .34)], mat(WAL, 'wood', WAL2)); 
    pillow(.42, .18, .36, .27, .22, .03, mat(CREAM, 'ceramic', CREAM2), e1=.4, e2=1, wob=0)
    for i, c in enumerate((PINK, GOLD, MID, SAGE)): a = i*1.3 + .4; pillow(.42 + .08*math.cos(a), .18 + .065*math.sin(a), .378, .05, .045, .02, mat(c), e1=1, e2=1, wob=0, n=14)

def brush():
    tube([(-.17, 0, .02), (.10, 0, .10)], .013, mat(OAK, 'wood', OAK2)); tube([(.10, 0, .10), (.14, 0, .112)], .017, mat(GOLD, 'metal')); tube([(.14, 0, .112), (.22, 0, .135)], .020, mat(PINK, 'fabric', PINK2), taper=lambda t: 1.1 - .8*t)
def mug():
    c = mat(CREAM, 'ceramic', CREAM2); lathe(0, 0, 0, [(.075, 0), (.105, .02), (.11, .17), (.093, .17), (.088, .04), (.001, .04)], c); lathe(0, 0, .13, [(.001, 0), (.094, 0)], mat('#8a5a3c'), closed=False, smooth_iter=0)
    tube([(.105 + .055*math.sin(a), 0, .09 + .055*math.cos(a)) for a in [math.pi*i/12 for i in range(13)]], .015, c); tube([(.112*math.cos(a), .112*math.sin(a), .10) for a in [i*math.pi/16 for i in range(32)]], .008, mat(PINK), closed=True)

# ---------- theme signatures ----------
def fireplace():
    st = mat(CREAM, 'ceramic', CREAM2); st2 = mat('#eaddca', 'wall', '#e6d8cc'); w, d = 1.72, .54
    box(0, .06, 0, w + .10, d + .10, .09, mat('#8073a9', 'ceramic', '#8b7eb3'), r=.03)
    for s in (-1, 1): box(s*.62, 0, .08, .44, d, 1.02, st2, r=.04); box(s*.62, d/2 - .01, .20, .28, .05, .74, st, r=.02)
    for x in (-1, 1): box(x*.63, 0, 1.06, .46, d + .03, .32, st2, r=.03)
    box(0, 0, 1.04, .86, d + .01, .34, st2, r=0)
    n = 22; vs, fs = [], []                              # spandrels: from the arch up to the lintel
    for i in range(n + 1):
        a = math.pi*i/n; x = -math.cos(a)*.415; z = .70 + math.sin(a)*.34
        for y in (-d/2 + .02, d/2 - .012): vs += [(x, y, z), (x, y, 1.05)]
    for i in range(n):
        k = 4*i; fs += [(k+2, k+3, k+7, k+6), (k, k+1, k+5, k+4), (k, k+2, k+6, k+4)]
    mesh(vs, fs, st2, smooth=False)
    box(0, -d/2 + .05, .08, .90, .08, 1.0, mat('#4b3b55', 'wall', '#3c3046'), r=0); box(0, .03, .09, .82, .44, .03, mat('#4b3b55'), r=0)
    box(0, .03, 1.36, w + .20, d + .16, .10, mat(OAK, 'wood', OAK2), r=.04)
    for i, (x, y, a) in enumerate(((-.16, .06, .25), (.15, .06, -.2), (0, .10, .05))):
        z = .17 + (.11 if i == 2 else 0); tube([(x - .23*math.cos(a), y - .06*math.sin(a), z), (x + .23*math.cos(a), y + .06*math.sin(a), z + .02)], .058, mat(WAL, 'wood', WAL2), n=14)
    random.seed(3)
    for i in range(9):
        x = -.24 + .06*i; h = .20 + .20*math.sin(math.pi*(i+.5)/9) + .05*random.random(); fl = mat('#ffd9a0', 'glow', '#ff9a3c' if i % 2 else '#ffc05a', emit=8)
        lathe(x, .08 + .05*(i % 2), .24, [(.001, 0), (.048, .04), (.040, .12*h/.3), (.014, h*.8), (.001, h)], fl, n=16)
    lamp_light(0, .34, .42, 13, (1, .58, .26), .12)
    z = 1.46
    lathe(-.62, .02, z, [(.06, 0), (.10, .05), (.09, .16), (.045, .22), (.055, .25), (.001, .22)], mat(PINK, 'ceramic', PINK2))
    for i in range(9): a = i*2.4; r = .05 + .06*(i % 3)/2; tube([(-.62, .02, z + .2), (-.62 + r*math.cos(a), .02 + r*math.sin(a), z + .36 + .05*(i % 3))], .006, mat(SAGE2, 'leaf'), n=6); ball(-.62 + r*math.cos(a), .02 + r*math.sin(a), z + .37 + .05*(i % 3), .034, mat(CREAM if i % 2 else PINK), n=12)
    for i, c in enumerate((MID, GOLD, PLUM, PINK)): box(.42 + i*.075, .0, z, .066, .20, .24 + .03*(i % 2), mat(c), r=.01)
    lathe(.02, 0, z, [(.09, 0), (.10, .02), (.03, .05), (.001, .05)], mat(GOLD, 'metal')); ball(.02, 0, z + .16, .115, mat('#8a7cb4', 'ceramic', '#8072ab'), n=28)

def tallshelf():
    w, d, h = 1.56, .50, 2.98; wd = mat(OAK, 'wood', OAK2)
    box(0, -d/2 + .03, 0, w - .04, .05, h - .06, mat('#7b6c9f', 'wall', '#756698'), r=.01)
    for s in (-1, 1): box(s*(w/2 - .035), 0, 0, .07, d, h, wd, r=.02)
    box(0, 0, 0, w, d, .10, wd, r=.025); box(0, .02, h - .10, w + .12, d + .08, .12, wd, r=.04)
    zs = [.10, .66, 1.20, 1.72, 2.22]
    for z in zs[1:]: box(0, 0, z - .05, w - .10, d - .02, .05, wd, r=.015)
    random.seed(17); cols = [MID, PLUM, PINK, CREAM, '#b98a94', GOLD, '#7c6cb4', '#8fa58c', '#c9b6dd', '#5c6a9c', '#a86f63']
    for k, z in enumerate(zs):
        x = -w/2 + .09; stop = w/2 - .09; gap = [(9, 9), (-.12, .26), (9, 9), (.22, .62), (-.55, -.18)][k]
        while x < stop - .05:
            if gap[0] <= x + .04 <= gap[1]: x = gap[1]; continue
            bw = random.uniform(.055, .10); bh = random.uniform(.68, .96)*.44; dd = random.uniform(.27, .34); 
            if x + bw > stop: break
            box(x + bw/2, .02 + (.34 - dd)/2, z, bw - .006, dd, bh, mat(random.choice(cols)), r=.010, seg=2)
            if random.random() < .45: box(x + bw/2, .02 + (.34 - dd)/2 + .002, z + bh*.72, bw - .003, dd + .002, .018, mat(GOLD, 'metal'), r=0)
            x += bw
    ball(.07, .05, .66 + .17, .14, mat('#e9dfee', 'glow', '#ffdca0', emit=2.2)); cyl(.07, .05, .66, .08, .04, mat(GOLD, 'metal')); lamp_light(.07, .26, .88, 1.6)
    lathe(.42, .06, 1.72, [(.08, 0), (.12, .06), (.10, .20), (.05, .26), (.001, .26)], mat(PINK, 'ceramic', PINK2)); lathe(-.36, .06, 2.22, [(.10, 0), (.13, .05), (.12, .14), (.001, .14)], mat(CREAM, 'ceramic', CREAM2))
    for i in range(16): a = i*2.4; leaf((-.36, .06, 2.35), (math.cos(a), math.sin(a), .7), .16, .07, mat(SAGE, 'leaf', SAGE2), curl=.8, n=6)
    lx = .50                                            # rolling ladder
    for s in (-1, 1): tube([(lx + s*.17, .62, 0), (lx + s*.17, .29, 2.30)], .026, mat(WAL, 'wood', WAL2))
    for i in range(7): t = (i + .7)/7.6; tube([(lx - .17, .62 - .33*t, 2.30*t), (lx + .17, .62 - .33*t, 2.30*t)], .020, mat(WAL, 'wood', WAL2))
    tube([(-w/2 + .03, .285, 2.18), (w/2 - .03, .285, 2.18)], .016, mat(GOLD, 'metal'))

def terrarium():
    wd = mat(WAL, 'wood', WAL2); lathe(0, 0, .42, [(.001, 0), (.33, 0), (.36, .03), (.34, .07), (.001, .07)], wd)
    for i in range(3): a = 2*math.pi*i/3 + .5; tube([(math.cos(a)*.20, math.sin(a)*.20, .44), (math.cos(a)*.30, math.sin(a)*.30, 0)], .036, wd, taper=lambda t: 1 - .3*t)
    z = .49; lathe(0, 0, z, [(.001, 0), (.24, 0), (.27, .05), (.27, .12), (.001, .12)], mat('#b98a94', 'ceramic', '#a86f63')); lathe(0, 0, z + .10, [(.001, .03), (.12, .06), (.255, .01)], mat(SAGE2, 'leaf', '#8db389'), closed=False)
    random.seed(9)
    for i in range(30): a = i*2.4; r = .16*math.sqrt(random.random()); leaf((r*math.cos(a), r*math.sin(a), z + .14), (math.cos(a)*.5, math.sin(a)*.5, 1), .13 + .15*random.random(), .06, mat(random.choice(['#8db389', SAGE, '#9cc0ae']), 'leaf', SAGE2), curl=.4, n=6)
    for x, y, h in ((.10, .10, .10), (.15, .04, .07)): tube([(x, y, z + .13), (x, y, z + .13 + h)], .014, mat(CREAM)); pillow(x, y, z + .14 + h, .10, .10, .07, mat(PINK, 'ceramic', PINK2), e1=1, e2=1, wob=0, n=18)
    ob = lathe(0, 0, z + .10, [(.262, 0), (.272, .12), (.26, .30), (.17, .44), (.05, .50), (.001, .505)], mat('#dfeef0', 'glass'), closed=False)
    for i in range(8): a = math.pi*i/4; tube([(math.cos(a)*r, math.sin(a)*r, z + .10 + h) for r, h in ((.266, 0), (.276, .12), (.264, .30), (.172, .44), (.02, .505))], .007, mat(GOLD, 'metal'), n=6)
    ball(0, 0, z + .63, .035, mat(GOLD, 'metal'), n=14)

def fernstand():
    wd = mat(OAK, 'wood', OAK2)
    for i in range(3): a = 2*math.pi*i/3 + .3; tube([(math.cos(a)*.17, math.sin(a)*.17, .80), (math.cos(a)*.24, math.sin(a)*.24, 0)], .024, wd)
    lathe(0, 0, .76, [(.001, 0), (.20, 0), (.22, .025), (.20, .05), (.001, .05)], wd); lathe(0, 0, .28, [(.001, 0), (.18, 0), (.19, .02), (.18, .04), (.001, .04)], wd)
    pot(0, 0, .81, .19, .26, PINK, PINK2); pot(0, 0, .32, .12, .17, CREAM, CREAM2); random.seed(12)
    for i in range(34):
        a = i*2.4; el = .35 + .9*(i/34); L = .50 + .14*random.random(); d = Vector((math.cos(a), math.sin(a), el)).normalized(); P = [Vector((0, 0, 1.04)) + d*(L*t) - Vector((0, 0, 1))*(.62*L*t*t) for t in [j/7 for j in range(8)]]
        tube([tuple(p) for p in P], .006, mat(SAGE2, 'leaf'), n=5); s = d.cross(Vector((0, 0, 1))).normalized()
        for j in range(1, 8):
            for q in (-1, 1): leaf(tuple(P[j]), tuple(s*q + d*.45), .115*(1 - .09*j), .038, mat('#8db389' if i % 3 else SAGE, 'leaf', SAGE2), curl=.35, n=4)
    for i in range(10): a = i*2.4; leaf((0, 0, .48), (math.cos(a), math.sin(a), .5), .16, .06, mat('#9cc0ae', 'leaf', SAGE), curl=.3, n=6)

def plush():
    f = mat(CREAM, 'knit', CREAM2); g = mat(PINK, 'fabric', PINK2)
    pillow(0, 0, .30, .56, .48, .58, f, e1=.85, e2=.9); pillow(0, .17, .29, .34, .22, .36, g, e1=.9, e2=.9); pillow(0, .02, .70, .50, .44, .44, f, e1=.9, e2=.9)
    for s in (-1, 1):
        pillow(s*.20, -.01, .90, .18, .11, .18, f, e1=1, e2=1); pillow(s*.20, .04, .90, .10, .07, .10, g, e1=1, e2=1); pillow(s*.29, .12, .37, .17, .20, .34, f, e1=.9, e2=.9, rot=(.5, s*.45, 0)); pillow(s*.20, .27, .10, .21, .34, .20, f, e1=.9, e2=.9); pillow(s*.20, .435, .11, .13, .04, .12, g, e1=1, e2=1); ball(s*.10, .222, .73, .024, mat('#453a78'), n=14)
    pillow(0, .22, .65, .18, .11, .13, mat('#fbf3e4', 'fabric'), e1=1, e2=1); pillow(0, .275, .68, .055, .03, .04, mat('#453a78'), e1=1, e2=1, wob=0, n=16); bow(0, .20, .50, .16, mat(LAV, 'fabric', LAV2))

def cushion_heart():
    pts = [(a, -b) for a, b in heart_pts(.46)]; puffy(0, .02, .15, pts, .28, mat(PINK, 'fabric', PINK2), axis='z'); ball(0, -.02, .285, .035, mat(CREAM, 'fabric'), squash=.6)

def flowerchurn():
    b = mat('#a8bfe0', 'ceramic', '#9ab2d8'); lathe(0, 0, 0, [(.001, 0), (.21, 0), (.23, .04), (.23, .40), (.15, .54), (.14, .62), (.18, .66), (.165, .67), (.12, .62), (.001, .55)], b)
    for s in (-1, 1): tube([(s*(.20 + .07*math.sin(a)), 0, .44 + .08*math.cos(a)) for a in [math.pi*i/10 for i in range(11)]], .014, mat(GOLD, 'metal'))
    tube([(.236*math.cos(a), .236*math.sin(a), .22) for a in [i*math.pi/16 for i in range(32)]], .012, mat(CREAM), closed=True); random.seed(2)
    for i in range(26):
        a = i*2.4; r = .06 + .24*(i/26)**.7; h = 1.18 - .75*r + .08*random.random(); p = (math.cos(a)*r*1.05, math.sin(a)*r*1.05, h)
        tube([(math.cos(a)*.05, math.sin(a)*.05, .60), (math.cos(a)*r*.6, math.sin(a)*r*.6, (h + .6)/2 + .05), p], .007, mat(SAGE2, 'leaf'), n=5)
        if i % 4 == 3:
            for q in range(6): leaf((p[0]*(.7 + .06*q), p[1]*(.7 + .06*q), p[2] - .20 + .05*q), (math.cos(a + (1 if q % 2 else -1)), math.sin(a + (1 if q % 2 else -1)), .5), .12, .05, mat('#8db389', 'leaf', SAGE), curl=.3, n=5)
        else: blossom(p, .068 + .02*random.random(), mat([PINK, CREAM, '#f0c4d0'][i % 3]), mat(GOLD))
    for i in range(12): a = i*2.4; leaf((math.cos(a)*.10, math.sin(a)*.10, .62), (math.cos(a), math.sin(a), .5), .30, .10, mat(SAGE, 'leaf', SAGE2), curl=.6)

def orrery():
    br = mat(GOLD, 'metal'); lathe(0, 0, 0, [(.001, 0), (.30, 0), (.32, .04), (.24, .08), (.08, .12), (.05, .30), (.05, .62), (.09, .68), (.001, .70)], mat(WAL, 'wood', WAL2)); tube([(0, 0, .66), (0, 0, 1.02)], .020, br)
    ball(0, 0, 1.08, .125, mat('#fff0d6', 'glow', '#ffcf8a', emit=3.2), n=36); lamp_light(.1, .22, 1.06, 5)
    for i, (r, a, pr, c, c2, tilt) in enumerate(((.24, .7, .042, PINK, PINK2, .05), (.34, 2.5, .060, '#a8bfe0', '#9ab2d8', -.10), (.45, 4.6, .052, '#dcb468', '#d2a656', .08), (.55, 5.9, .078, LAV, LAV2, -.05))):
        ring = [(r*math.cos(t), r*math.sin(t), 1.02 + tilt*math.cos(t + i)) for t in [2*math.pi*j/56 for j in range(56)]]; tube(ring, .008, br, n=6, closed=True); p = (r*math.cos(a), r*math.sin(a), 1.02 + tilt*math.cos(a + i)); ball(*p, pr, mat(c, 'ceramic', c2), n=24)
        if i == 3: tube([(p[0] + .125*math.cos(t), p[1] + .125*math.sin(t), p[2] + .03*math.cos(t)) for t in [2*math.pi*j/32 for j in range(32)]], .010, mat(CREAM), closed=True, n=8)

def starglobe():
    br = mat(GOLD, 'metal'); lathe(0, 0, 0, [(.001, 0), (.20, 0), (.22, .03), (.10, .07), (.06, .14), (.001, .14)], br); ball(0, 0, .42, .27, mat('#5c6a9c', 'ceramic', '#453a78'), n=44)
    tube([(.30*math.cos(t), .06*math.cos(t), .42 + .30*math.sin(t)) for t in [2*math.pi*j/48 for j in range(48)]], .013, br, closed=True); random.seed(6); g = mat('#fff3d0', 'glow', '#ffe3a0', emit=7); P = []
    for i in range(46):
        u = random.random()*2 - 1; t = random.random()*2*math.pi; q = math.sqrt(1 - u*u); P.append((.271*q*math.cos(t), .271*q*math.sin(t), .42 + .271*u)); ball(*P[-1], random.choice([.007, .010, .015]), g, n=10)
    vis = sorted([p for p in P if p[0] + p[1] > .1], key=lambda p: p[0] - p[1])[:9]; tube([tuple(Vector(p)*1) for p in vis], .0035, g, n=5); lamp_light(.25, .30, .55, 3)

# ---------- rugs ----------
def ring(r0, r1, z, m, rx=1, ry=1, n=96, k=2.0):
    def pt(r, a): c, s = math.cos(a), math.sin(a); return (math.copysign(abs(c)**(2/k), c)*r*rx, math.copysign(abs(s)**(2/k), s)*r*ry)
    vs, fs = [], []
    for r, h in ((r0, z), (r1 - .02, z), (r1, z - .012), (r1, 0)):
        for j in range(n): x, y = pt(r, 2*math.pi*j/n); vs.append((x, y, h))
    for i in range(3):
        for j in range(n): fs.append((i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j))
    return mesh(vs, fs, m)
K1 = ('#efe3d6', 'knit', '#e6d8cc'); K2 = ('#5f5290', 'knit', '#564a86'); K3 = ('#8a7cb4', 'knit', '#8072ab'); K4 = ('#ecd6a4', 'knit', '#e2c98f')
def fringe(rx=1, ry=1, k=2.0, n=110):
    for i in range(n):
        a = 2*math.pi*i/n; c, s = math.cos(a), math.sin(a); x, y = math.copysign(abs(c)**(2/k), c)*rx, math.copysign(abs(s)**(2/k), s)*ry; tube([(1.94*x, 1.94*y, .016), (2.05*x, 2.05*y, .010)], .012, mat(*K1), n=5)
def flatleaf(x, y, a, L, W, m, z=.036):
    pts = [(t*L, W*math.sin(math.pi*t)**.8*(1 - .3*t)) for t in [i/12 for i in range(13)]] ; pts += [(p, -q) for p, q in pts[-2:0:-1]]; ca, sa = math.cos(a), math.sin(a)
    plate(x, y, z, [(p*ca - q*sa, p*sa + q*ca) for p, q in pts], m, 'floor', .006)
def rug_leaf():
    ring(.001, 1.95, .030, mat(*K1)); ring(1.66, 1.80, .034, mat(*K2)); ring(.001, 1.50, .034, mat(*K3))
    for i in range(16): a = 2*math.pi*i/16; flatleaf(.52*math.cos(a), .52*math.sin(a), a, .80 if i % 2 == 0 else .58, .13, mat(*(K1 if i % 2 == 0 else K4)))
    ring(.001, .30, .040, mat(*K2)); ring(.001, .13, .044, mat(*K4)); fringe()
def rug_heart():
    P = [(a, -b + .1) for a, b in heart_pts(2.12, 96)]
    for s, z, k in ((1, 0, K1), (.90, .006, ('#dba3b4', 'knit', '#cf94a7')), (.78, .012, K1), (.70, .018, K3)): plate(0, 0, z, [(a*s, b*s) for a, b in P], mat(*k), 'floor', .024)
    random.seed(5)
    for i in range(9): a = i*2.4; r = .20 + .70*math.sqrt(i/9); plate(r*math.cos(a), r*math.sin(a)*.8 + .05, .040, [(p, -q) for p, q in heart_pts(.13, 28)], mat(*K1), 'floor', .008)
def rug_persian():
    k = 9.0
    for r, z, c in ((1.95, .030, K1), (1.84, .033, K2), (1.60, .036, ('#dba3b4', 'knit', '#cf94a7')), (1.50, .039, K3), (1.12, .042, K2), (1.04, .045, K3)): ring(.001, r, z, mat(*c), k=k)
    g = mat(*K4); star(0, 0, .046, .72, g, 'floor', .006, points=8, inner=.62); star(0, 0, .050, .46, mat(*K2), 'floor', .006, points=8, inner=.6); star(0, 0, .054, .24, g, 'floor', .005, points=8, inner=.5)
    for sx in (-1, 1):
        for sy in (-1, 1): star(sx*.80, sy*.80, .046, .20, g, 'floor', .005, points=6, inner=.5)
    for i in range(9):
        t = -1.36 + .34*i
        for (x, y) in ((t, 1.72), (t, -1.72), (1.72, t), (-1.72, t)): star(x, y, .035, .085, g, 'floor', .005, points=4, inner=.5)
    for i in range(46):
        t = -1.84 + 3.68*i/45
        for s in (-1, 1): tube([(s*1.93, t, .016), (s*2.05, t, .010)], .012, mat(*K1), n=5)
def rug_braid():
    cols = [K1, ('#dba3b4', 'knit', '#cf94a7'), K1, ('#8fa58c', 'knit', '#7fa07e'), K1, K4, K3]; r = 1.95; i = 0
    while r > .12:
        w = .135; tube([((r - w/2)*math.cos(a), (r - w/2)*math.sin(a)*1.0, .022 + .006*math.sin(a*42 + i)) for a in [2*math.pi*j/168 for j in range(168)]], .070, mat(*cols[(i//1) % 7]), n=8, closed=True); r -= w; i += 1
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH': o.scale[2] = .42
    ring(.001, 1.90, .012, mat(*K1))
def rug_orbit():
    ring(.001, 1.95, .030, mat(*K2)); ring(1.80, 1.86, .034, mat(*K4))
    for r in (1.42, 1.02, .62): ring(r - .025, r, .034, mat(*K3))
    ring(.001, .28, .036, mat(*K4))
    for r, a, q, c in ((1.42, .6, .15, K3), (1.02, 2.6, .12, ('#dba3b4', 'knit', '#cf94a7')), (.62, 4.6, .085, K1), (1.42, 3.7, .10, K1)): o = ring(.001, q, .040, mat(*c), n=40); o.location = G(r*math.cos(a), r*math.sin(a), 0)
    random.seed(8)
    for i in range(34): a = random.random()*6.28; r = .4 + 1.3*random.random(); star(r*math.cos(a), r*math.sin(a), .032, random.choice([.03, .045, .06]), mat(*K1), 'floor', .005, points=4, inner=.36)
