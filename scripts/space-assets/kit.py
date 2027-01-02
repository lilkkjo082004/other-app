"""Shared modelling + rendering kit for The Space.

Every asset is rendered by the same camera, light and scale, which is what keeps
the collection consistent. Model in GRID coordinates:
    gx = right-and-down on screen, gy = left-and-down on screen, z = up.
One unit is one floor tile. An object's local origin is the centre of its
footprint on the floor. Fronts face +gy unless the object is made for the left wall.
"""
import bpy, bmesh, math, random
from mathutils import Vector, noise

TILE = 160                      # native pixel width of one tile (2:1 -> 80 tall)
S = TILE / math.sqrt(2)         # pixels per unit across the screen
ZPX = S * math.cos(math.radians(30))  # pixels per unit of height

def G(gx, gy, z=0.0):
    return Vector((gy, gx, z))

def screen(gx, gy, z=0.0):
    return ((gx - gy) * TILE / 2, (gx + gy) * TILE / 4 - z * ZPX)

# ---------- scene ----------
def reset(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 12
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.threads_mode = 'AUTO'
    w = bpy.data.worlds.new('w'); sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (0.93, 0.91, 1.0, 1); bg.inputs[1].default_value = 0.62
    sun = bpy.data.lights.new('key', 'SUN'); sun.energy = 2.5; sun.angle = math.radians(38)
    sun.color = (1.0, 0.955, 0.89)
    so = bpy.data.objects.new('key', sun); sc.collection.objects.link(so)
    d = G(0.34, 0.62, 0.80)     # toward the light: front-left, high
    so.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return sc

def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob

# ---------- materials ----------
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

_m = {}
RECOLOR = None      # a theme's colour map (themes.py); None leaves the master as approved
def mat(color, kind='matte', color2=None, scale=1.0, emit=0.0, seed=0):
    if RECOLOR and kind != 'glow': color = RECOLOR(color); color2 = RECOLOR(color2) if color2 else None
    key = (color, kind, color2, scale, emit, seed)
    if key in _m:
        try:
            _m[key].name; return _m[key]
        except ReferenceError: pass
    m = bpy.data.materials.new(kind + color); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    N = nt.nodes.new; L = nt.links.new
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = .62
    tc = N('ShaderNodeTexCoord')
    def noise_tex(sc, det=3):
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det
        L(tc.outputs['Object'], n.inputs['Vector']); return n
    def bump(src, strength, dist=.01):
        bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
        L(src, bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    def ramp(src, c1, c2, a=.35, z=.65):
        r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb(c1); r.color_ramp.elements[1].color = srgb(c2)
        r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = z
        L(src, r.inputs[0]); L(r.outputs[0], b.inputs['Base Color'])
    if kind in ('fabric', 'knit'):
        b.inputs['Roughness'].default_value = .92
        b.inputs['Sheen Weight'].default_value = .45; b.inputs['Sheen Roughness'].default_value = .45
        n = noise_tex(70 if kind == 'fabric' else 34, 2); bump(n.outputs[0], .35 if kind == 'fabric' else .8)
        n2 = noise_tex(3.2); ramp(n2.outputs[0], color, color2 or color)
    elif kind == 'wood':
        b.inputs['Roughness'].default_value = .48
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5 * scale, .7 * scale, 5 * scale)
        mp.inputs['Location'].default_value = (seed * 3.1, seed * 1.7, 0)
        L(tc.outputs['Object'], mp.inputs[0])
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 5; n.inputs['Distortion'].default_value = .5
        L(mp.outputs[0], n.inputs['Vector']); ramp(n.outputs[0], color, color2 or color, .3, .72); bump(n.outputs[0], .12)
    elif kind == 'ceramic':
        b.inputs['Roughness'].default_value = .34; b.inputs['Coat Weight'].default_value = .25
        n = noise_tex(6); ramp(n.outputs[0], color, color2 or color)
    elif kind == 'metal':
        b.inputs['Metallic'].default_value = .40; b.inputs['Roughness'].default_value = .30
    elif kind == 'leaf':
        b.inputs['Roughness'].default_value = .45; b.inputs['Subsurface Weight'].default_value = .0
        n = noise_tex(4); ramp(n.outputs[0], color, color2 or color)
    elif kind == 'wall':
        b.inputs['Roughness'].default_value = .9
        n = noise_tex(1.1, 4); ramp(n.outputs[0], color, color2 or color, .2, .8)
    elif kind == 'glass':
        b.inputs['Roughness'].default_value = .25; b.inputs['Alpha'].default_value = .55
    elif kind == 'glow':
        b.inputs['Roughness'].default_value = .5
        b.inputs['Emission Color'].default_value = srgb(color2 or color); b.inputs['Emission Strength'].default_value = emit
        m['glow'] = 1
    _m[key] = m
    return m

# ---------- geometry ----------
def mesh(verts, faces, material, smooth=True):
    """verts in grid coordinates."""
    me = bpy.data.meshes.new('m'); me.from_pydata([G(*v) for v in verts], [], faces)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('o', me); me.materials.append(material); return link(ob)

def box(cx, cy, z, w, d, h, material, r=.05, seg=4):
    """Rounded box. (cx, cy) footprint centre, z = underside."""
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * d, v.co.y * w, v.co.z * h))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('b', me); ob.location = G(cx, cy, z + h / 2); me.materials.append(material); link(ob)
    if r > 0:
        bv = ob.modifiers.new('bv', 'BEVEL'); bv.width = min(r, .49 * min(w, d, h)); bv.segments = seg
        for p in me.polygons: p.use_smooth = True
        wn = ob.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return ob

def pillow(cx, cy, z, w, d, h, material, e1=.55, e2=.42, rot=(0, 0, 0), sag=0.0, wob=.012, n=48):
    """Superellipsoid cushion. (cx,cy,z) is the CENTRE. e1/e2 lower = boxier."""
    def f(c, e): return math.copysign(abs(c) ** e, c)
    vs, fs = [], []
    rows, cols = n // 2, n
    for i in range(rows + 1):
        p = -math.pi / 2 + math.pi * i / rows
        for j in range(cols):
            t = 2 * math.pi * j / cols
            x = f(math.cos(p), e1) * f(math.cos(t), e2) * w / 2
            y = f(math.cos(p), e1) * f(math.sin(t), e2) * d / 2
            zz = f(math.sin(p), e1) * h / 2
            if sag: zz -= sag * max(0, 1 - (2 * x / w) ** 2) * max(0, 1 - (2 * y / d) ** 2) * (1 if zz > 0 else .2)
            q = noise.noise(Vector((x * 3 + cx * 7, y * 3 + cy * 5, zz * 3)))
            vs.append(Vector((x, y, zz)) * (1 + q * wob * 4))
    for i in range(rows):
        for j in range(cols):
            a = i * cols + j; b = i * cols + (j + 1) % cols; fs.append((a, b, b + cols, a + cols))
    from mathutils import Euler
    R = Euler(rot).to_matrix()
    vs = [tuple(R @ v + Vector((cx, cy, z))) for v in vs]
    return mesh(vs, fs, material)

def lathe(cx, cy, z, profile, material, n=48, closed=True, smooth_iter=2):
    """profile: [(radius, height)...] bottom to top, spun about z."""
    pr = [Vector((r, h)) for r, h in profile]
    for _ in range(smooth_iter):          # Chaikin corner cutting -> soft edges
        out = [pr[0]]
        for a, b in zip(pr, pr[1:]): out += [a * .8 + b * .2, a * .2 + b * .8]
        out.append(pr[-1]); pr = out
    vs, fs = [], []
    for r, h in pr:
        for j in range(n):
            t = 2 * math.pi * j / n; vs.append((cx + math.cos(t) * r, cy + math.sin(t) * r, z + h))
    for i in range(len(pr) - 1):
        for j in range(n):
            a = i * n + j; b = i * n + (j + 1) % n; fs.append((a, b, b + n, a + n))
    if closed:
        fs.append(tuple(range(n))); k = (len(pr) - 1) * n; fs.append(tuple(range(k, k + n)))
    return mesh(vs, fs, material)

def cyl(cx, cy, z, r, h, material, n=40, r2=None, soft=.02):
    r2 = r if r2 is None else r2; s = min(soft, h * .45)
    return lathe(cx, cy, z, [(r - s, 0), (r, s), (r2, h - s), (r2 - s, h)], material, n=n, smooth_iter=1)

def ball(cx, cy, z, r, material, squash=1.0, n=32):
    return pillow(cx, cy, z, 2 * r, 2 * r, 2 * r * squash, material, e1=1, e2=1, wob=0, n=n)

def tube(points, r, material, n=10, closed=False, taper=None):
    """Tube through grid-space points."""
    P = [Vector(p) for p in points]; vs, fs = [], []; m = len(P); up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        a = P[(i - 1) % m] if (closed or i > 0) else P[i]; b = P[(i + 1) % m] if (closed or i < m - 1) else P[i]
        t = (b - a).normalized(); s = t.cross(up)
        if s.length < .05: s = t.cross(Vector((1, 0, 0)))
        s.normalize(); u = s.cross(t); rr = r * (taper(i / (m - 1)) if taper else 1)
        for j in range(n):
            q = 2 * math.pi * j / n; vs.append(tuple(p + s * math.cos(q) * rr + u * math.sin(q) * rr))
    for i in range(m if closed else m - 1):
        for j in range(n):
            a = i * n + j; b = i * n + (j + 1) % n; k = ((i + 1) % m) * n; fs.append((a, b, k + (j + 1) % n, k + j))
    return mesh(vs, fs, material)

def leaf(base, direction, length, width, material, curl=.5, fold=.18, n=10, tip=1.0, split=False):
    """A curved leaf blade growing from `base` along `direction` (grid space)."""
    b = Vector(base); d = Vector(direction).normalized(); side = d.cross(Vector((0, 0, 1)))
    if side.length < .05: side = Vector((1, 0, 0))
    side.normalize(); up = side.cross(d); vs, fs = [], []; k = 6
    for i in range(n + 1):
        t = i / n; w = width * (math.sin(math.pi * min(1, t ** .75)) ** .8) * (1 - .15 * t) if 0 < t < 1 else .004
        if split and i % 2 and .2 < t < .9: w *= .80
        c = b + d * (length * t) - Vector((0, 0, 1)) * (curl * length * t * t)
        for j in range(k + 1):
            s = (j / k - .5); vs.append(tuple(c + side * (s * w) + up * (abs(s) * 2 * fold * w)))
    for i in range(n):
        for j in range(k):
            a = i * (k + 1) + j; fs.append((a, a + 1, a + k + 2, a + k + 1))
    ob = mesh(vs, fs, material); so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .008; return ob

def star(cx, cy, z, r, material, plane='gx', depth=.02, points=5, inner=.45, rot=0):
    """Flat star. plane 'gx' hangs on the right wall, 'gy' on the left wall, 'floor' lies down."""
    pts = []
    for i in range(points * 2):
        a = math.pi / 2 + math.pi * i / points + rot; q = r if i % 2 == 0 else r * inner
        pts.append((math.cos(a) * q, math.sin(a) * q))
    return plate(cx, cy, z, pts, material, plane, depth)

def crescent(cx, cy, z, r, material, plane='gx', depth=.02, bite=.55, flip=1):
    pts = []; n = 28
    for i in range(n + 1):
        a = -math.pi * .72 + 1.44 * math.pi * i / n; pts.append((-math.cos(a) * r * flip, math.sin(a) * r))
    x0, y0 = pts[0]
    for i in range(1, n):
        t = i / n; y = pts[-1][1] + (y0 - pts[-1][1]) * t; b = 1 - (y / max(1e-6, abs(y0))) ** 2
        pts.append(((abs(x0) * 1 - r * (1 + bite) * .62 * b) * flip * (1 if x0 * flip > 0 else -1) if False else x0 - flip * bite * r * b * 1.0, y))
    return plate(cx, cy, z, pts, material, plane, depth)

def plate(cx, cy, z, pts, material, plane='gx', depth=.02):
    n = len(pts); vs = []
    for s in (0, depth):
        for (a, b) in pts:
            vs.append((cx + a, cy + s, z + b) if plane == 'gx' else (cx + s, cy + a, z + b) if plane == 'gy' else (cx + a, cy + b, z + s))
    fs = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    ob = mesh(vs, fs, material, smooth=False); bv = ob.modifiers.new('b', 'BEVEL'); bv.width = depth * .3; bv.segments = 2; bv.limit_method = 'ANGLE'
    return ob

def lamp_light(cx, cy, z, energy=30, color=(1, .70, .40), r=.08):
    l = bpy.data.lights.new('lamp', 'POINT'); l.energy = energy; l.color = color; l.shadow_soft_size = r
    o = bpy.data.objects.new('lamp', l); o.location = G(cx, cy, z); link(o); o.hide_render = True; return o

def catcher(size=8, back=None):
    """Shadow plane. `back` is the distance to the wall behind a wall-bound object,
    so its shadow climbs the wall instead of running under it."""
    if back is not None:
        ob = mesh([(-size, -back, 0), (size, -back, 0), (size, size, 0), (-size, size, 0), (-size, -back, size), (size, -back, size)], [(0, 1, 2, 3), (4, 5, 1, 0)], mat('#c9b3a0'), smooth=False)
        ob.is_shadow_catcher = True; ob.name = 'catcher'; return ob
    ob = mesh([(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [(0, 1, 2, 3)], mat('#c9b3a0'))
    ob.is_shadow_catcher = True; ob.name = 'catcher'; return ob

def quarter_turn():
    """Turn the whole object a quarter so its front faces +gx (for the left wall)."""
    from mathutils import Matrix
    bpy.context.view_layer.update(); R = Matrix.Rotation(math.radians(90), 4, 'Z')
    for o in bpy.context.scene.objects:
        if o.name.startswith('key') or o.type == 'CAMERA': continue
        o.matrix_world = R @ o.matrix_world
    bpy.context.view_layer.update()

# ---------- render ----------
def bounds():
    dg = bpy.context.evaluated_depsgraph_get(); xs, ys = [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.name.startswith('catcher') or o.hide_render: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); M = e.matrix_world
        for v in me.vertices:
            p = M @ v.co; x, y = screen(p.y, p.x, p.z); xs.append(x); ys.append(y)
        e.to_mesh_clear()
    return min(xs), min(ys), max(xs), max(ys)

def shoot(path, pad=(44, 14, 96, 44), scale=1.0, glow=False, frame=None):
    """Render the scene; returns (w, h, anchor_x, anchor_y): the anchor is the
    pixel where the object's local origin (footprint centre, floor) lands."""
    sc = bpy.context.scene
    if frame is None:
        x0, y0, x1, y1 = bounds(); x0 -= pad[0]; y0 -= pad[1]; x1 += pad[2]; y1 += pad[3]
        frame = (math.floor(x0), math.floor(y0), math.ceil(x1), math.ceil(y1))
    x0, y0, x1, y1 = frame; w, h = x1 - x0, y1 - y0
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) / S; cam.clip_end = 200
    co = bpy.data.objects.new('c', cam); link(co)
    a = math.radians(30); fwd = Vector((-math.cos(a) / math.sqrt(2), -math.cos(a) / math.sqrt(2), -math.sin(a)))
    right = Vector((-1, 1, 0)).normalized(); up = right.cross(fwd)
    cx, cy = (x0 + x1) / 2 / S, -(y0 + y1) / 2 / S
    co.location = right * cx + up * cy - fwd * 40
    from mathutils import Matrix
    co.rotation_euler = Matrix((right, up, -fwd)).transposed().to_euler()
    sc.camera = co; sc.render.resolution_x = round(w * scale); sc.render.resolution_y = round(h * scale); sc.render.resolution_percentage = 100
    bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'); keep = bg.inputs[1].default_value
    lights = [o for o in sc.objects if o.type == 'LIGHT']
    if glow:
        bg.inputs[1].default_value = 0
        for o in lights: o.hide_render = not o.name.startswith('lamp')
        for o in sc.objects:
            if o.name.startswith('catcher'): o.hide_render = True
    else:
        for m in bpy.data.materials:
            if m.get('glow'):
                b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); m['e'] = b.inputs['Emission Strength'].default_value; b.inputs['Emission Strength'].default_value = 0
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    if glow:
        bg.inputs[1].default_value = keep
        for o in lights: o.hide_render = o.name.startswith('lamp')
        for o in sc.objects:
            if o.name.startswith('catcher'): o.hide_render = False
    else:
        for m in bpy.data.materials:
            if m.get('glow'):
                b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Strength'].default_value = m['e']
    bpy.data.objects.remove(co)
    return dict(w=round(w * scale), h=round(h * scale), ax=-x0, ay=-y0, frame=frame)
