"""Renders the bounty product art used by the app, the website and the sample review clips.

Every product is modelled from scratch here, so there are no stock or third-party assets.

  Blender -b -P render_products.py -- still  <scene> <out.png>  [width height samples]
  Blender -b -P render_products.py -- clip   <scene> <take 1-3> <out_dir>

Scenes: serum, trainer, onigiri, mic, tote, tees
"""
import bpy, math, random, sys
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

argv = sys.argv[sys.argv.index('--') + 1:]
MODE, SCENE = argv[0], argv[1]
random.seed(7)

# ---------- helpers ----------
def srgb(hex_, a=1.0):
    h = hex_.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)

def mat(name, color, rough=.45, metal=0, trans=0, coat=0, ior=1.45, sheen=0, bump=None, emit=0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['IOR'].default_value = ior
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .08
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Scale'].default_value = .06
    if emit:
        b.inputs['Emission Color'].default_value = srgb(color); b.inputs['Emission Strength'].default_value = emit
    if bump:
        kind, scale, strength = bump
        if kind == 'weave':
            t = n.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = scale
            t.inputs['Mortar Size'].default_value = .03; out = t.outputs['Fac']
        else:
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale
            t.inputs['Detail'].default_value = 6; out = t.outputs[0]
        tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], t.inputs['Vector'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = .02
        l.new(out, bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def finish(o, m=None, smooth=True, bevel=0, seg=4, sub=0):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        x = o.modifiers.new('b', 'BEVEL'); x.width = bevel; x.segments = seg; x.limit_method = 'ANGLE'; x.angle_limit = math.radians(35)
    if sub:
        x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o

def mesh(name, verts, faces, m=None, **k):
    d = bpy.data.meshes.new(name); d.from_pydata(verts, [], faces); d.update()
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
    return finish(o, m, **k)

def box(size, loc, m, bevel=.05, rot=(0, 0, 0), seg=6):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel=bevel, seg=seg)

def sphere(r, loc, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); o = bpy.context.object
    o.scale = scale; return finish(o, m)

def lathe(profile, m, loc=(0, 0, 0), steps=96):
    v, f, n = [], [], len(profile)
    for s in range(steps):
        a = 2 * math.pi * s / steps
        for r, z in profile: v.append((r * math.cos(a), r * math.sin(a), z))
    for s in range(steps):
        for i in range(n - 1):
            a, b = s * n + i, ((s + 1) % steps) * n + i
            f.append((a, b, b + 1, a + 1))
    o = mesh('lathe', v, f, m); o.location = loc
    return o

def rounded(points, r=.06, seg=8):
    """Rounds the corners of a lathe profile."""
    out = [points[0]]
    for i in range(1, len(points) - 1):
        p0, p, p1 = map(Vector, (points[i - 1], points[i], points[i + 1]))
        a, b = (p0 - p), (p1 - p); d = min(r, a.length * .49, b.length * .49)
        s, e = p + a.normalized() * d, p + b.normalized() * d
        for k in range(seg + 1):
            t = k / seg; out.append(tuple(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t ** 2))
    return out + [points[-1]]

def tube(pts, r, m, flat=1.0, cyclic=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.resolution_u = 16; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = not cyclic; s.use_cyclic_u = cyclic; s.order_u = 4
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m)
    return o

FONT = None
def text(body, size, m, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), spacing=1.0):
    global FONT
    if FONT is None:
        import os
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../apps/mobile/node_modules/@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf')
        FONT = bpy.data.fonts.load(path) if os.path.exists(path) else False
    c = bpy.data.curves.new('txt', 'FONT'); c.body = body; c.size = size; c.fill_mode = 'NONE'; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = spacing
    if FONT: c.font = FONT
    o = bpy.data.objects.new('txt', c); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    # Blender 5.0 misfills glyphs made only of straight lines (w, H). Triangulate the outlines
    # here and keep the triangles whose centre is inside, by the even-odd rule.
    pts = [Vector(v.co[:2]) for v in d.vertices]; edges = [tuple(e.vertices) for e in d.edges]
    vs, _, tris, *_ = delaunay_2d_cdt(pts, edges, [], 0, size * 1e-4)
    def inside(q):
        hit = False
        for i, j in edges:
            p, r = pts[i], pts[j]
            if (p.y > q.y) != (r.y > q.y) and q.x < p.x + (q.y - p.y) / (r.y - p.y) * (r.x - p.x): hit = not hit
        return hit
    keep = [t for t in tris if inside(sum((vs[i] for i in t), Vector((0, 0))) / len(t))]
    keep = [t if (vs[t[1]] - vs[t[0]]).cross(vs[t[2]] - vs[t[0]]) > 0 else t[::-1] for t in keep]
    d = bpy.data.meshes.new('txt'); d.from_pydata([(v.x, v.y, 0) for v in vs], [], keep)
    k = bpy.data.objects.new('txt', d); bpy.context.collection.objects.link(k); d.materials.clear(); d.materials.append(m)
    k.location = loc; k.rotation_euler = rot
    return k

def wrap_text(body, size, radius, z, m, facing=-math.pi / 2, spacing=1.0):
    """Text laid on a cylinder of the given radius."""
    o = text(body, size, m, rot=(0, 0, 0), spacing=spacing)
    for v in o.data.vertices:
        a = facing + v.co.x / radius; r = radius + .03 + v.co.z
        v.co = (r * math.cos(a), r * math.sin(a), z + v.co.y)
    return o

def loft(stations, m, name='loft', ring=40, **k):
    """stations: list of (x, cy, zbase, halfwidth, height, power). Cross-sections are superellipses standing on zbase."""
    v, f = [], []
    for x, cy, zb, w, h, p in stations:
        for i in range(ring):
            a = 2 * math.pi * i / ring; c, s = math.cos(a), math.sin(a)
            v.append((x, cy + w * math.copysign(abs(c) ** (2 / p), c), zb + h / 2 + h / 2 * math.copysign(abs(s) ** (2 / p), s)))
    n = len(stations)
    for j in range(n - 1):
        for i in range(ring):
            a, b = j * ring + i, j * ring + (i + 1) % ring
            f.append((a, b, b + ring, a + ring))
    f.append(tuple(range(ring))[::-1]); f.append(tuple((n - 1) * ring + i for i in range(ring)))
    return mesh(name, v, f, m, **k)

def lerp_table(table, t):
    for (a, va), (b, vb) in zip(table, table[1:]):
        if t <= b:
            u = (t - a) / (b - a); u = u * u * (3 - 2 * u); return va + (vb - va) * u
    return table[-1][1]

def group(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('grp', None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3
    return e

def track(fn):
    before = set(bpy.data.objects); fn(); return [o for o in bpy.data.objects if o not in before]

# ---------- set ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True

def studio(color, key=900, fill=260, rim=500, ambient=.5):
    bg = S.world.node_tree.nodes['Background']; bg.inputs[0].default_value = srgb(color); bg.inputs[1].default_value = ambient
    prof = [(-9, 0)] + [(5 + 3 * math.sin(a), 3 - 3 * math.cos(a)) for a in [i * math.pi / 40 for i in range(21)]] + [(8, 16)]
    v = [(x, y, z) for x in (-16, 16) for y, z in prof]; n = len(prof)
    mesh('cyc', v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat('cyc', color, rough=.8))
    def area(loc, size, e, col='#ffffff', look=(0, 0, 1.2)):
        d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.size = size; d.color = srgb(col)[:3]
        o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-4.5, -3.5, 6.5), 2.4, key * .78, '#fff4e8'); area((5, -5, 3), 5, fill * .65); area((3.5, 3.2, 5.5), 1.6, rim * .7, '#ffffff')

# ---------- products ----------
def serum():
    studio('#F29AA0')
    glass = mat('glass', '#F7C3C4', rough=.12, trans=.92, ior=1.42, coat=.5)
    liquid = mat('liq', '#F0566E', rough=.05, trans=.7, ior=1.34)
    if MODE == 'clip':  # Eevee turns nested glass muddy, so clips use a solid glossy bottle
        glass = mat('glass', '#EE5F75', rough=.12, coat=1)
    white = mat('cap', '#FFF7F4', rough=.28, coat=.6); ink = mat('ink', '#5A1220', rough=.4); rubber = mat('rub', '#FFE9E6', rough=.5, sss=.2)
    def bottle():
        lathe(rounded([(0, 0), (.78, 0), (.78, 2.05), (.3, 2.28), (.3, 2.5)], .17), glass)
        lathe(rounded([(0, .09), (.69, .09), (.69, 1.5), (0, 1.5)], .13), liquid)
        lathe(rounded([(.0, 2.36), (.41, 2.36), (.41, 2.98), (.27, 3.0), (0, 3.0)], .05), white)
        for i in range(40):
            a = i * math.pi / 20; box((.02, .028, .5), (.412 * math.cos(a), .412 * math.sin(a), 2.67), white, bevel=.006, rot=(0, 0, a), seg=2)
        lathe(rounded([(0, 2.98), (.25, 2.98), (.25, 3.3), (.29, 3.5), (.16, 3.82), (0, 3.84)], .12), rubber)
        wrap_text('GlowPop', .36, .785, 1.12, white); wrap_text('Hydra Cloud Serum', .125, .785, .78, white)
    group(track(bottle), loc=(0, 0, 0), rot=(0, 0, .16))
    drop = mat('drop', '#EE5F75' if MODE == 'clip' else '#F0798A', rough=.03, trans=0 if MODE == 'clip' else .75, ior=1.36, coat=1)
    for x, y, r in [(-1.35, -.55, .3), (-1.02, -1.15, .13), (1.3, -.35, .42), (1.02, -1.1, .17), (1.72, -1.0, .1), (-1.75, -.95, .09), (.35, -1.35, .08), (-1.7, .5, .2)]:
        sphere(r, (x, y, r * .62), drop, (1, 1, .66))

def trainer():
    studio('#4F9A72', key=760)
    knit = mat('knit', '#F4F1E4', rough=.85, sheen=.3, bump=('noise', 90, .5)); foam = mat('foam', '#FFFDF5', rough=.6)
    out = mat('outsole', '#12412E', rough=.5); ink = mat('i', '#12412E', rough=.5); hot = mat('hot', '#FF6B3D', rough=.5); lining = mat('lin', '#12412E', rough=.9, sheen=.4)
    W = [(0, .16), (.05, .36), (.2, .42), (.42, .37), (.68, .53), (.85, .47), (.95, .3), (1, .1)]
    H = [(0, .6), (.04, 1.2), (.1, 1.42), (.24, 1.3), (.36, 1.2), (.5, .92), (.68, .62), (.85, .5), (.95, .36), (1, .14)]
    L = 3.9
    curve = lambda t: .1 * math.sin(t * math.pi) - .02
    lift = lambda t: .2 * max(0, (t - .72) / .28) ** 2
    def shoe():
        N = 40
        up = loft([(t * L, curve(t), .34 + lift(t) - .12 * t, lerp_table(W, t), lerp_table(H, t) + .1, 2.3) for t in [i / N for i in range(N + 1)]], knit, 'upper', sub=1)
        # collar opening: scoop an ellipsoid out of the ankle
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(.74, curve(.18), 1.86), segments=48, ring_count=24); c = bpy.context.object
        c.scale = (.7, .335, .82); c.rotation_euler = (0, .16, 0); c.data.materials.append(lining); up.data.materials.append(lining)
        b = up.modifiers.new('cut', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = c; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'; c.hide_render = True; c.hide_viewport = True
        loft([(t * (L + .24) - .12, curve(t), .12 + lift(t), lerp_table(W, t) + .055, .5 - .2 * t - .1 * max(0, (t - .8) / .2) ** 2, 3.4) for t in [i / N for i in range(N + 1)]], foam, 'mid', sub=1)
        loft([(t * (L + .16) - .08, curve(t), .04 + lift(t), lerp_table(W, t) + .035, .15, 4) for t in [i / N for i in range(N + 1)]], out, 'out', sub=1)
        # side stripes follow the upper
        def side(t, frac, sgn):
            w, h = lerp_table(W, t), lerp_table(H, t); s = 2 * frac - 1
            return (t * L, curve(t) + sgn * (w * (1 - abs(s) ** 2.3) ** (1 / 2.3) + .012), .34 + lift(t) - .12 * t + (h + .1) * frac)
        for sgn in (-1, 1):
            for k, mm in enumerate((ink, hot)):
                tube([side(.36 + k * .085 + i * .021, .74 - i * .105 + .02 * k, sgn) for i in range(7)], .05, mm)
            tube([side(.985 - i * .06, .3 + .012 * i, sgn) for i in range(6)], .022, ink)
        # tongue and laces
        top = lambda t: .44 + lift(t) - .12 * t + lerp_table(H, t)
        tg = [(t * L, curve(t), top(t) + .03) for t in (.62, .54, .46, .38)] + [(.345 * L, curve(.34), 1.7), (.325 * L, curve(.32), 1.8)]
        o = tube(tg, .055, foam); o.scale = (1, 3.2, 1); o.location.y = -2.2 * curve(.45)
        for i in range(6):
            t = .39 + i * .045; w = lerp_table(W, t) * .62
            tube([(t * L, curve(t) - w, top(t) - .12), (t * L + .01, curve(t) - w * .72, top(t) + .1), (t * L + .05, curve(t) + w * .72, top(t) + .1), (t * L + .07, curve(t) + w, top(t) - .12)], .04, hot)
        tube([(-.02, curve(0), 1.42), (-.17, curve(0), 1.66), (-.02, curve(0), 1.86), (.1, curve(0), 1.74)], .04, hot)
    group(track(shoe), loc=(-1.62, -.1, .62), rot=(.0, -.16, -.62), scale=.88)
    ped = mat('ped', '#2F7D57', rough=.7); box((2.5, 1.7, .95), (-.55, .55, .32), ped, .05, (0, 0, -.5)); 
    sphere(.3, (1.5, -1.0, .3), hot)

def onigiri():
    studio('#F0AC2E', key=1000)
    rice = mat('rice', '#FFFBF0', rough=.38, sss=.35); nori = mat('nori', '#14231A', rough=.42, bump=('noise', 35, 1.0)); sesame = mat('ses', '#3A2414', rough=.4); plum = mat('plum', '#C5283D', rough=.2, coat=.7); dish = mat('dish', '#C2410C', rough=.22, coat=.8)
    grain = bpy.data.meshes.new('grain')
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=12, ring_count=8); g = bpy.context.object; g.scale = (.045, .045, .09); bpy.ops.object.transform_apply(scale=True)
    finish(g, rice); grain = g.data; bpy.data.objects.remove(g)
    def ball(seed):
        rnd = random.Random(seed)
        pts = []
        for i in range(96):
            a = 2 * math.pi * i / 96; r = .86 + .16 * math.cos(3 * (a - math.pi / 2)); pts.append((r * math.cos(a), r * math.sin(a)))
        n = len(pts); rings = [(-.36, .84), (-.42, .7), (-.3, .97), (0, 1.02), (.3, .97), (.36, .84), (.42, .7)]; rings = [(-.42, .72), (-.36, .88), (-.2, 1), (.2, 1), (.36, .88), (.42, .72)]
        v = [(x * s, y, z * s + .82) for y, s in rings for x, z in pts]
        f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + i for i in range(n))]
        body = mesh('body', v, f, rice)
        def spot():
            u = rnd.random()
            a = rnd.random() * 2 * math.pi; i = int(a / 2 / math.pi * n) % n; x, z = pts[i]
            if u < .42:
                y = rnd.uniform(-.3, .3); s = 1 + rnd.uniform(-.01, .02); return (x * s, y, z * s + .82)
            s = math.sqrt(rnd.random()) * .93; side = -1 if u < .74 else 1
            return (x * s, side * (.42 - max(0, s - .72) * .35), z * s + .82)
        for _ in range(1500):
            o = bpy.data.objects.new('g', grain); bpy.context.collection.objects.link(o); o.location = spot(); o.rotation_euler = [rnd.uniform(0, math.pi) for _ in range(3)]
        # nori band wraps under the base
        w = .43; prof = [(-.545, .95), (-.56, .3), (-.52, -.0), (-.32, -.085), (.32, -.085), (.52, -.0), (.56, .3), (.545, .95)]
        vv = [(x, y, z + .02) for x in (-w, -w / 3, w / 3, w) for y, z in prof]; k = len(prof)
        o = mesh('nori', vv, [(c * k + i, c * k + i + 1, (c + 1) * k + i + 1, (c + 1) * k + i) for c in range(3) for i in range(k - 1)], nori, sub=2)
        s = o.modifiers.new('so', 'SOLIDIFY'); s.thickness = .022
    group(track(lambda: ball(1)), loc=(-.35, .2, .2), rot=(-.06, 0, .32), scale=1.18)
    b = group(track(lambda: ball(2)), loc=(1.0, -.85, .2), rot=(-.1, 0, -.42), scale=.74)
    lathe(rounded([(0, 0), (1.95, 0), (2.15, .16), (2.06, .2), (1.88, .09), (0, .09)], .05), dish, (.1, -.05, .06))
    sphere(.2, (-1.15, -1.1, .33), plum); sphere(.16, (-.75, -1.42, .3), plum)
    rnd = random.Random(4)
    for _ in range(70):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(.9, 1.75)
        o = sphere(.034, (.1 + r * math.cos(a), -.05 + r * math.sin(a), .175), sesame if rnd.random() < .6 else rice, (.6, 1, .5)); o.rotation_euler = (0, 0, a * 3)

def mic():
    studio('#7FA6EE', key=850, fill=320)
    shell = mat('shell', '#FBFCFF', rough=.22, coat=.7); dark = mat('dark', '#0D1F45', rough=.35, coat=.4); fur = mat('fur', '#0D1F45', rough=.95, sheen=.6); led = mat('led', '#6BFFB0', emit=9); steel = mat('steel', '#DDE3EE', rough=.2, metal=1)
    def puff(loc, r):
        base = sphere(r * .82, loc, fur)
        rnd = random.Random(3); vs, fs = [], []
        for _ in range(9000):
            u, th = rnd.uniform(-1, 1), rnd.uniform(0, 2 * math.pi); q = math.sqrt(1 - u * u); d = Vector((q * math.cos(th), q * math.sin(th), u))
            j = Vector([rnd.uniform(-.5, .5) for _ in range(3)]); tip = d * r * rnd.uniform(1.0, 1.14) + j * r * .3 + Vector((0, 0, -.05)); t = d.orthogonal().normalized() * .011; t.rotate(__import__('mathutils').Quaternion(d, rnd.uniform(0, 6.28)))
            c = Vector(loc); i = len(vs); mid = (d * r * .8 + tip) / 2 + d * .02
            vs += [tuple(c + d * r * .7 + t), tuple(c + d * r * .7 - t), tuple(c + mid + t * .8), tuple(c + mid - t * .8), tuple(c + tip)]; fs += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 4)]
        mesh('fur', vs, fs, fur)
    def unit(with_puff):
        box((1.15, .52, 1.7), (0, 0, .85), shell, .2, seg=10)
        box((.9, .02, .5), (0, -.262, .42), dark, .008); text('softbyte', .2, shell, (0, -.276, .42))
        sphere(.05, (.36, -.26, 1.42), led, (1, .4, 1))
        for i in range(5): sphere(.03, (-.36 + i * .1, -.258, 1.42), dark, (1, .4, 1))
        box((.5, .07, 1.15), (0, .36, .95), steel, .03); box((.5, .16, .08), (0, .3, 1.5), steel, .02)
        lathe(rounded([(0, 1.66), (.3, 1.66), (.3, 1.82), (0, 1.82)], .03), dark)
        if with_puff: puff((0, 0, 2.2), .56)
        else:
            lathe(rounded([(0, 1.8), (.27, 1.8), (.27, 2.02), (.16, 2.12), (0, 2.13)], .08), steel)
    group(track(lambda: unit(True)), loc=(-.45, .1, .06), rot=(0, 0, .3), scale=1.12)
    group(track(lambda: unit(False)), loc=(1.12, -.75, .32), rot=(-1.18, .0, -.55), scale=.82)

def tote():
    studio('#B99AE6', key=950)
    canvas = mat('canvas', '#FFF6E4', rough=.9, sheen=.25, bump=('weave', 34, .55)); ink = mat('ink', '#3A1D6E', rough=.7); strap = mat('strap', '#3A1D6E', rough=.85, bump=('weave', 40, .5)); red = mat('red', '#FF6A4D', rough=.4, coat=.4); steel = mat('st', '#F4F0FF', rough=.25, metal=.9); green = mat('gr', '#2F8F5B', rough=.55)
    def bag():
        N, M = 34, 72; v, f = [], []
        for j in range(N + 1):
            t = j / N; z = 2.35 * t; w = 1.08 + .1 * t + .03 * math.sin(t * 7); d = .5 * (1 - .32 * t) + .04 * math.sin(t * 9)
            for i in range(M):
                a = 2 * math.pi * i / M; c, s = math.cos(a), math.sin(a); p = 5 - 2.4 * t
                x = w * math.copysign(abs(c) ** (2 / p), c); y = d * math.copysign(abs(s) ** (2 / p), s)
                fold = .035 * math.sin(x * 6 + z * 2.2) * math.sin(z * 1.9 + .5) * (1 if s < 0 else .6); sag = -.05 * t ** 4 * math.cos(x * 1.4)
                v.append((x, y + fold, z + sag * (1 if j == N else t)))
        f = [(j * M + i, j * M + (i + 1) % M, (j + 1) * M + (i + 1) % M, (j + 1) * M + i) for j in range(N) for i in range(M)] + [tuple(range(M))[::-1]]
        o = mesh('bag', v, f, canvas, sub=1); s = o.modifiers.new('so', 'SOLIDIFY'); s.thickness = .035; o.modifiers.move(1, 0)
        t1 = text('still', .52, ink, (0, -.545, 1.28)); t2 = text('sunday', .52, ink, (0, -.555, .84))
        for sgn, y, top in ((-1, -.4, 3.75), (1, .36, 3.55)):
            pts = [(-.55, y - .06 * -sgn, 1.72), (-.56, y + .03 * sgn, 2.3), (-.5, y, 3.0), (-.26, y - .1 * sgn, top), (.26, y - .1 * sgn, top), (.5, y, 3.0), (.56, y + .03 * sgn, 2.3), (.55, y - .06 * -sgn, 1.72)]
            c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '3D'; c.extrude = .085; c.bevel_depth = .016; c.resolution_u = 20; c.twist_mode = 'Z_UP'
            sp = c.splines.new('NURBS'); sp.points.add(len(pts) - 1)
            for p, q in zip(sp.points, pts): p.co = (*q, 1)
            sp.use_endpoint_u = True; sp.order_u = 4; o = bpy.data.objects.new('s', c); bpy.context.collection.objects.link(o); c.materials.append(strap)
        lathe(rounded([(0, .6), (.24, .6), (.24, 2.72), (.17, 2.84), (0, 2.85)], .06), steel, (.52, .02, 0))
        for i, (x, h) in enumerate([(-.5, 3.35), (-.3, 3.55), (-.7, 3.1)]):
            tube([(x + .1, .08, 1.5), (x + .06, .08, 2.6), (x, .06, h - .2)], .025, green)
            lathe(rounded([(0, -.2), (.13, -.16), (.17, 0), (.11, .24), (0, .2)], .06), red, (x, .06, h), 24)
        box((.5, .1, 1.5), (.02, .12, 2.12), red, .02, (0, .1, 0))
    group(track(bag), loc=(0, 0, .02), rot=(0, 0, .3), scale=.96)

def tees():
    studio('#C9C6BE', key=620)
    cols = ['#23242A', '#F7F5F0', '#C8452F', '#8FA3B8', '#F7F5F0']
    z = .02; rnd = random.Random(2)
    for i, c in enumerate(cols):
        m = mat(f't{i}', c, rough=.95, sheen=.3, bump=('noise', 120, .35)); h = .4
        rot = rnd.uniform(-.09, .09) + .35
        def fold():
            for k in range(3):
                o = box((2.3 - .05 * k, 1.7 - .07 * k, h / 3 * 1.02), (0, .03 * k, h / 3 * (k + .5)), m, .06, seg=5)
            o = lathe(rounded([(.36, h - .01), (.46, h - .01), (.46, h + .045), (.36, h + .045), (.36, h - .01)], .02), m, (0, -.42, 0)); o.scale = (1.15, .55, 1)
        group(track(fold), loc=(rnd.uniform(-.05, .05), 0, z), rot=(0, 0, rot)); z += h + .015

BUILD = dict(serum=serum, trainer=trainer, onigiri=onigiri, mic=mic, tote=tote, tees=tees)
# look-at height, distance, camera height, per scene
FRAME = dict(serum=(1.72, 13.6, 2.9), trainer=(1.05, 11.4, 4.9), onigiri=(.75, 11.2, 4.0), mic=(1.42, 12.4, 3.2), tote=(1.75, 13.2, 3.0), tees=(.75, 11.2, 4.3))
BUILD[SCENE]()

cam = bpy.data.cameras.new('c'); C = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(C); S.camera = C
target_z, dist, height = FRAME[SCENE]
def aim(angle, d, h, tz, tx=0):
    C.location = (d * math.sin(angle), -d * math.cos(angle), h)
    C.rotation_euler = (Vector((tx, 0, tz)) - C.location).to_track_quat('-Z', 'Y').to_euler()

r = S.render; r.image_settings.file_format = 'PNG'
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'

if MODE == 'preview':
    r.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 16; S.eevee.use_raytracing = True
    cam.lens = 62; cam.shift_y = -.17; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36
    r.resolution_x, r.resolution_y = 450, 620; r.filepath = argv[2]; aim(0, dist, height, target_z); bpy.ops.render.render(write_still=True)
elif MODE == 'still':
    out = argv[2]; w, h, spp = (list(map(int, argv[3:6])) + [900, 1240, 64][len(argv[3:6]):])
    r.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.cycles.max_bounces = 8
    cam.lens = 62; cam.shift_y = -.17; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36
    r.resolution_x, r.resolution_y = w, h; r.filepath = out; aim(0, dist, height, target_z)
    bpy.ops.render.render(write_still=True)
else:
    take, out = int(argv[2]), argv[3]
    r.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 16; S.eevee.use_raytracing = True
    r.resolution_x, r.resolution_y = 432, 768; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 55
    F = 72; S.frame_start, S.frame_end = 1, F
    for fr in range(1, F + 1):
        t = (fr - 1) / F; e = math.sin(2 * math.pi * t)  # loops seamlessly
        if take == 1: aim(.32 * e, dist * .98, height, target_z + .1); 
        elif take == 2: aim(-.5 + .1 * e, dist * (.62 + .05 * math.cos(2 * math.pi * t)), height * .62, target_z + .15)
        else: aim(.45 + .16 * e, dist * .84, height * 1.75, target_z - .1)
        C.keyframe_insert('location', frame=fr); C.keyframe_insert('rotation_euler', frame=fr)
    r.filepath = out + '/f'; bpy.ops.render.render(animation=True)
