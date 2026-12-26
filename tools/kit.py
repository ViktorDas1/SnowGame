# Snow Shovel — modelling kit for the sprite renderer (Blender as a Python module).
import bpy, math, random
from mathutils import Vector, noise
pi, sin, cos = math.pi, math.sin, math.cos
LIGHTS = []   # warm light points of the current model: (x, y, z, radius, rgb)

def lin(h):
    if not isinstance(h, str): return tuple(h)
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

_m = {}
def mat(c, rough=.6, metal=0, emit=0, sss=0, coat=0, trans=0, bump=0, scale=8, alpha=1):
    key = (str(c), rough, metal, emit, sss, coat, trans, bump, scale, alpha)
    if key in _m: return _m[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; col = lin(c)
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Alpha'].default_value = alpha
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (.25, .35, .5); b.inputs['Subsurface Scale'].default_value = .25
    if emit:
        b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5
        tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .06
        nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[1].position = .7
        rp.color_ramp.elements[0].color = (*[x * .72 for x in col], 1); rp.color_ramp.elements[1].color = (*[min(1, x * 1.12) for x in col], 1)
        nt.links.new(n.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
    _m[key] = m; return m

SNOW = lambda: mat('#f4f8ff', .6, sss=.25, bump=.1, scale=12)
WOOD = lambda c='#8a5530': mat(c, .7, bump=.35, scale=6)
STONE = lambda c='#8a8f9c': mat(c, .85, bump=.6, scale=5)
WIN = lambda: mat('#ff7d14', .4, emit=2.4)
GOLD = lambda: mat('#ffc23d', .25, metal=1)
IRON = lambda: mat('#2b2f3a', .45, metal=.7)
ICE = lambda: mat('#bfe6ff', .12, trans=.55, coat=.6, sss=.2)

def _fin(o, m, bev=0, smooth=True, sub=0):
    o.data.materials.clear(); o.data.materials.append(m if not isinstance(m, str) else mat(m))
    if bev:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = 3; md.limit_method = 'ANGLE'
    if sub:
        md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = sub
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if not sub:
            try: o.data.set_sharp_from_angle(angle=.7)
            except Exception: pass
    return o
R = lambda r: tuple(math.radians(a) for a in r)
def box(p, s, m, r=(0, 0, 0), bev=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=R(r)); o = bpy.context.object; o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return _fin(o, m, bev)
def cyl(p, r, h, m, rot=(0, 0, 0), r2=None, v=40, bev=.02):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=p, rotation=R(rot))
    return _fin(bpy.context.object, m, bev)
def ball(p, r, m, s=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=p, rotation=R(rot)); o = bpy.context.object; o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return _fin(o, m)
def tor(p, r, t, m, rot=(0, 0, 0), s=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=16, major_radius=r, minor_radius=t, location=p, rotation=R(rot))
    o = bpy.context.object; o.scale = s; return _fin(o, m)
def mesh(v, f, m, bev=0, smooth=True, p=(0, 0, 0), r=(0, 0, 0), sub=0):
    me = bpy.data.meshes.new('x'); me.from_pydata([Vector(a) for a in v], [], f); me.update()
    o = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = R(r)
    return _fin(o, m, bev, smooth, sub)
def ext(pts, d, m, p=(0, 0, 0), r=(90, 0, 0), bev=.04):
    """Extrude a 2D polygon by d, centred. Default rotation stands it up facing the camera."""
    n = len(pts); a = sum(pts[i][0] * pts[(i+1) % n][1] - pts[(i+1) % n][0] * pts[i][1] for i in range(n))
    if a < 0: pts = pts[::-1]
    v = [(x, y, -d/2) for x, y in pts] + [(x, y, d/2) for x, y in pts]
    f = [tuple(range(n))[::-1], tuple(range(n, 2*n))] + [(i, (i+1) % n, n + (i+1) % n, n + i) for i in range(n)]
    return mesh(v, f, m, bev, True, p, r)
def lathe(prof, m, p=(0, 0, 0), r=(0, 0, 0), seg=48, sub=0):
    v, f = [], []; n = len(prof)
    for i in range(seg):
        a = 2 * pi * i / seg
        for rr, z in prof: v.append((max(rr, .0005) * cos(a), max(rr, .0005) * sin(a), z))
    for i in range(seg):
        for j in range(n - 1):
            k = (i + 1) % seg; f.append((i*n+j, k*n+j, k*n+j+1, i*n+j+1))
    return mesh(v, f, m, 0, True, p, r, sub)
def tube(pts, t, m, cyc=False, taper=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = t; c.bevel_resolution = 6; c.use_fill_caps = True
    s = c.splines.new('NURBS' if len(pts) > 2 else 'POLY'); s.points.add(len(pts) - 1)
    for i, q in enumerate(pts):
        s.points[i].co = (*q, 1)
        if taper: s.points[i].radius = taper[i]
    if len(pts) > 2: s.order_u = 3; s.use_endpoint_u = not cyc
    s.use_cyclic_u = cyc
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    c.materials.append(m if not isinstance(m, str) else mat(m)); return o
def lump(p, s, m=None, seed=1, amt=.12, freq=1.3, flat=True):
    """A soft drift or pillow of snow."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=p); o = bpy.context.object
    for v in o.data.vertices:
        c = v.co.copy(); n = noise.noise(c * freq + Vector((seed * 7.1, seed * 3.3, 0)))
        c *= 1 + n * amt * 2
        if flat and c.z < 0: c.z *= .12
        v.co = (c.x * s[0], c.y * s[1], c.z * s[2])
    return _fin(o, m or SNOW())
def lit(x, y, z, r=3, c=(1, .62, .26)): LIGHTS.append((x, y, z, r, c))
def star2(n, a, b, off=pi/2): return [((a if i % 2 == 0 else b) * cos(off + i*pi/n), (a if i % 2 == 0 else b) * sin(off + i*pi/n)) for i in range(2*n)]
def eyes(x, y, z, r=.05, gap=.16, m=None):
    for s in (-1, 1):
        ball((x + s * gap, y, z), r, m or mat('#11131c', .15, coat=1)); ball((x + s * gap - r*.3, y - r*.75, z + r*.4), r*.3, mat('#ffffff', .3, emit=1))

def roof(w, d, h, z, m, ov=.28, snow=True, seed=1, thick=.14, axis='x'):
    """Gable roof with the ridge along x, covered by a thick rounded snow blanket with a drooping edge."""
    rng = random.Random(seed); W, D = w/2 + ov, d/2 + ov; rot = (0, 0, 90 if axis == 'y' else 0)
    for s in (-1, 1):
        ang = math.degrees(math.atan2(h, D)); L = math.hypot(h, D)
        a = box((0, s*D/2, z + h/2), (2*W, L, thick), m, (s * -ang, 0, 0), .03)
        for i in range(5):
            u = (i + .5) / 5
            box((0, s*D*u, z + h*(1-u) + thick*.62), (2*W + .02, .05, .05), m, (s * -ang, 0, 0), .01)
        if snow:
            nx, ny = 44, 16; v = []; f = []; sh = .34
            for j in range(ny + 1):
                for i in range(nx + 1):
                    U = i / nx * 2 - 1; t = j / ny
                    e = min(1, (1 - abs(U)) * 9) ** .5 * min(1, (1.0 - t) * 6 + .001) ** .5
                    n = noise.noise(Vector((U * W * 1.1 + seed * 9, t * 2.2, s * 3))) * .5
                    drop = (.86 + .13 * noise.noise(Vector((U * W * 1.9 + seed, 4, s))))
                    y = s * D * t * min(1.02, drop + .04)
                    v.append((U * (W - .03), y, z + h * (1 - t * drop) + thick * .7 + (sh * (.75 + n)) * e))
            for j in range(ny):
                for i in range(nx):
                    q = j*(nx+1)+i; f.append((q, q+1, q+nx+2, q+nx+1) if s > 0 else (q, q+nx+1, q+nx+2, q+1))
            o = mesh(v, f, SNOW()); md = o.modifiers.new('k', 'SOLIDIFY'); md.thickness = .12; md.offset = -1
    if axis == 'y': _rot90()
def _rot90(): pass
def gable(w, d, h, m, base=0):
    """Walls with triangular ends at ±x."""
    return h
def window(x, y, z, w=.42, h=.6, frame='#5b3a22', m=None, side=False, shut=None):
    r = (0, 0, 90) if side else (0, 0, 0); fr = WOOD(frame)
    def B(dx, dz, sx, sz, mm, dep=.1, out=0):
        p = (x + (out if side else dx), y + (dx if side else -out), z + dz); return box(p, (sx, dep, sz), mm, r, .012)
    B(0, 0, w, h, m or WIN(), .06)
    for q in (-1, 1): B(q*w/2, 0, .06, h + .1, fr, .14); B(0, q*h/2, w + .1, .06, fr, .14)
    B(0, 0, .035, h, fr, .1); B(0, .02, w, .035, fr, .1)
    B(0, -h/2 - .06, w + .2, .07, fr, .26); 
    s = lump((x + (.05 if side else 0), y - (0 if side else .05), z - h/2 - .03), ((.13, w*.55, .1) if side else (w*.55, .13, .1)))
    if shut:
        for q in (-1, 1): B(q*(w/2 + .15), 0, .2, h + .08, mat(shut, .6), .06, .02)
def door(x, y, z, w=.6, h=1.05, c='#7a2f22', arch=False):
    box((x, y, z + h/2), (w + .16, .12, h + .1), WOOD('#4a2f1c')); box((x, y - .04, z + h/2 - .02), (w, .12, h), WOOD(c))
    box((x, y - .1, z + h*.72), (w*.5, .04, h*.26), WIN()); ball((x + w*.33, y - .13, z + h*.42), .04, GOLD())
    tor((x, y - .13, z + h*.72), .17, .05, mat('#2f7a45', .8, bump=.5, scale=30), (90, 0, 0)); ball((x, y - .18, z + h*.72 - .17), .045, mat('#d3262b', .4))
    box((x, y - .3, z + .05), (w + .4, .5, .12), STONE()); lump((x + w*.6, y - .3, z + .08), (.2, .22, .16))
def chimney(x, y, z, h=1.1, c='#8a4a3a'):
    box((x, y, z + h/2), (.42, .42, h), STONE(c)); box((x, y, z + h), (.54, .54, .12), STONE('#6d6f7a')); lump((x, y, z + h + .04), (.3, .3, .2)); 
def lantern(x, y, z, s=1):
    cyl((x, y, z), .1*s, .2*s, mat('#ffb950', .3, emit=14), v=8); cyl((x, y, z + .13*s), .15*s, .1*s, IRON(), r2=.03*s, v=8); cyl((x, y, z - .11*s), .11*s, .03*s, IRON(), v=8); lit(x, y, z, 2.6*s)
def garland(a, b, sag=.25, n=9, cols=('#ffce54', '#ff6b5e', '#6fd3ff', '#8df08a')):
    A, B = Vector(a), Vector(b); pts = []
    for i in range(n + 1):
        t = i / n; q = A.lerp(B, t); q.z -= sag * 4 * t * (1 - t); pts.append(q)
    tube([tuple(q) for q in pts], .015, IRON())
    for i, q in enumerate(pts[1:-1]): ball((q.x, q.y - .02, q.z - .06), .055, mat(cols[i % len(cols)], .3, emit=6))
def skirt(w, d, seed=1):
    """Snow banked against the walls."""
    rng = random.Random(seed)
    for i in range(int((w + d) * 2.4)):
        t = rng.random(); s = rng.choice((0, 0, 1, 2))
        x, y = ((t - .5) * w, -d/2) if s == 0 else ((-1 if s == 1 else 1) * w/2, (t - .5) * d)
        if s == 0 and abs(x) < .55: continue
        lump((x, y, 0), (rng.uniform(.3, .6), rng.uniform(.22, .38), rng.uniform(.14, .32)), seed=i + seed)
def house(w, d, h, rh, wall, roofc, trim='#5b3a22', seed=1, stone=True, timber=False, axis='x'):
    m = mat(wall, .8, bump=.18, scale=9)
    if stone: box((0, 0, .18), (w + .1, d + .1, .4), STONE(), bev=.05)
    if axis == 'x':
        box((0, 0, h/2), (w, d, h), m)
        for s in (-1, 1): ext([(-d/2, 0), (d/2, 0), (0, rh)], .1, m, (s*(w/2 - .05), 0, h), (90, 0, 90), .01)
        roof(w, d, rh, h, WOOD(roofc), seed=seed)
    if timber:
        for x in (-w/2, -w/4, w/4, w/2): box((x, -d/2 - .02, h/2), (.12, .08, h), WOOD(trim))
        for z in (.45, h*.55, h - .06): box((0, -d/2 - .02, z), (w + .1, .08, .11), WOOD(trim))
    for sx in (-1, 1):
        box((sx*w/2, -d/2, h/2), (.14, .14, h), WOOD(trim))
    for s in (-1, 1): window(s*(w/2 + .02), 0, h*.55, .55, .7, trim, side=True); window(s*(w/2 + .02), 0, h + rh*.3, .36, .42, trim, side=True)
    skirt(w, d, seed); lit(0, -d/2 - .5, .8, max(3.2, w * .9))
def gfront(w, d, h, rh, wall, roofc, trim='#5b3a22', seed=1):
    """House whose gable faces the camera."""
    m = mat(wall, .8, bump=.18, scale=9); box((0, 0, .18), (w + .1, d + .1, .4), STONE(), bev=.05); box((0, 0, h/2), (w, d, h), m)
    for s in (-1, 1): ext([(-w/2, 0), (w/2, 0), (0, rh)], .1, m, (0, s*(d/2 - .05), h), (90, 0, 0), .01)
    before = set(bpy.data.objects); roof(d, w, rh, h, WOOD(roofc), seed=seed)
    e = bpy.data.objects.new('piv', None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - before:
        if o is not e: o.parent = e
    e.rotation_euler = (0, 0, pi/2)
    for sx in (-1, 1):
        box((sx*w/2, -d/2, h/2), (.14, .14, h), WOOD(trim))
        for yy in (-d*.22, d*.22): window(sx*(w/2 + .02), yy, h*.55, .5, .7, trim, side=True)
    skirt(w, d, seed); lit(0, -d/2 - .5, .8, max(3.2, w * .9))
def pine(h=3, r=1.05, tiers=5, seed=1, snow=1, col='#1f5a48', lights=False, z0=0):
    rng = random.Random(seed); cyl((0, 0, .25 + z0), .14, .6, WOOD('#5a3a26'))
    for i in range(tiers):
        t = i / tiers; rr = r * (1 - t) ** .85 + .12; z = z0 + .35 + t * h * .86; hh = h / tiers * 1.55; v = []; f = []; N = 60
        for j in range(N):
            a = 2*pi*j/N; k = 1 + .13 * sin(a * 9 + i * 1.7) + .06 * rng.uniform(-1, 1)
            v.append((rr*k*cos(a), rr*k*sin(a), z - .16 * k + .05*sin(a*9 + i)))
        for j in range(N):
            a = 2*pi*j/N; k = 1 + .1 * sin(a * 9 + i * 1.7); v.append((rr*.55*k*cos(a), rr*.55*k*sin(a), z + hh*.36))
        v.append((0, 0, z + hh)); v.append((0, 0, z + .05))
        for j in range(N):
            k = (j + 1) % N; f += [(j, k, N + k, N + j), (N + j, N + k, 2*N), (k, j, 2*N + 1)]
        mesh(v, f, mat(col, .85, bump=.5, scale=14), sub=1)
        if snow:
            v = []; f = []
            for ring, (q, dz) in enumerate(((.8, .05), (.6, .17), (.34, .3))):
                for j in range(N):
                    a = 2*pi*j/N; k = 1 + .13 * sin(a * 9 + i * 1.7) + .22 * noise.noise(Vector((cos(a)*2, sin(a)*2, i*3 + seed))) * (2 - ring)
                    v.append((rr*q*k*cos(a), rr*q*k*sin(a), z - .13 + (1 - q) * hh * .92 + dz * .55))
            v.append((0, 0, z + hh * .95)); 
            for g in (0, N):
                for j in range(N): k = (j + 1) % N; f.append((g+j, g+k, g+N+k, g+N+j))
            for j in range(N): f.append((2*N + j, 2*N + (j+1) % N, 3*N))
            mesh(v, f, SNOW(), sub=1)
        if lights:
            for j in range(9):
                a = 2*pi*j/9 + i; ball((rr*cos(a)*1.0, rr*sin(a)*1.0, z - .08), .06, mat(('#ffce54', '#ff6257', '#69c9ff', '#8df08a')[(j + i) % 4], .3, emit=9))
    lump((0, 0, z0), (r*.75, r*.75, .22), seed=seed)
