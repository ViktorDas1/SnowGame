"""Renders every 3D model to a 2D sprite.
   python render_sprites.py OUT_DIR [name-prefix ...]     (needs `pip install bpy pillow numpy`)
   Writes one trimmed .webp per model plus sprites.json (size, ground anchor, warm lights)."""
import bpy, sys, os, json, math, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, models_world as mw, models_words as ws
from kit import *
import numpy as np
from PIL import Image
OUT = sys.argv[1]; PICK = sys.argv[2:]; os.makedirs(OUT, exist_ok=True)
S = bpy.context.scene; PITCH = math.radians(42)   # camera looks down at 42° above the ground

def reset():
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for o in list(c): c.remove(o)
    kit.LIGHTS.clear()
def setup(rig, samples):
    S.render.engine = 'CYCLES'; c = S.cycles; c.samples = samples; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces = 5; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    S.render.film_transparent = True; S.render.threads_mode = 'AUTO'; S.render.use_persistent_data = False
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Punchy' if rig != 'plain' else 'None'; S.view_settings.exposure = .35
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    wd = S.world or bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']
    def sun(rot, e, col, ang=6):
        bpy.ops.object.light_add(type='SUN', rotation=R(rot)); l = bpy.context.object.data; l.energy = e; l.color = col; l.angle = math.radians(ang)
    if rig == 'night':
        bg.inputs[0].default_value = (.16, .25, .52, 1); bg.inputs[1].default_value = .85
        sun((30, -30, 0), 3.7, (.6, .76, 1), 5); sun((66, 24, 0), 1.5, (1, .58, .34), 20)
    else:
        bg.inputs[0].default_value = (.5, .58, .8, 1); bg.inputs[1].default_value = .75
        sun((42, -32, 0), 3.4, (1, .9, .76), 12); sun((-50, 30, 0), 1.6, (.5, .68, 1), 10)
def camera(ppu, px, centre_z=0):
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; o = bpy.data.objects.new('c', cam); S.collection.objects.link(o); S.camera = o
    d = Vector((0, -cos(PITCH), sin(PITCH))); o.location = Vector((0, 0, centre_z)) + d * 40; o.rotation_euler = (pi/2 - PITCH, 0, 0)
    S.render.resolution_x, S.render.resolution_y = px; S.render.resolution_percentage = 100; cam.ortho_scale = max(px) / ppu; cam.clip_end = 100
def ground():
    bpy.ops.mesh.primitive_plane_add(size=60); o = bpy.context.object; o.is_shadow_catcher = True; o.data.materials.append(mat('#8fa4cc', .9))
def shoot():
    p = '/tmp/_shot_%d.png' % os.getpid(); S.render.filepath = p; bpy.ops.render.render(write_still=True); return Image.open(p).convert('RGBA')
def bounds():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); lo = [1e9]*2; hi = [-1e9]*2
    for o in S.objects:
        if o.type not in ('MESH', 'CURVE') or o.is_shadow_catcher: continue
        e = o.evaluated_get(dg)
        for c in e.bound_box:
            v = e.matrix_world @ Vector(c); a, b = v.x, v.z * cos(PITCH) + v.y * sin(PITCH)
            lo = [min(lo[0], a), min(lo[1], b)]; hi = [max(hi[0], a), max(hi[1], b)]
    return lo, hi
def save(im, name, ppu, cx, cy, q=88):
    """cx, cy: pixel of the ground origin. Trims, writes webp and returns the metadata row."""
    a = np.array(im).astype(float); al = a[..., 3]/255; lo = al < .62
    al = np.where(lo, np.clip((al - .13)/.49, 0, 1)*.62, al)      # drop the faint sky-occlusion haze, keep real shadows
    a[..., 3] = al*255; dark = lo & (a[..., :3].max(-1) < 40); a[dark, 0], a[dark, 1], a[dark, 2] = 14, 20, 56
    a = a.astype('uint8'); a[a[..., 3] < 6] = 0; ys, xs = np.nonzero(a[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)
    return dict(w=int(x1 - x0), h=int(y1 - y0), ax=round(float(cx - x0), 1), ay=round(float(cy - y0), 1), u=ppu,
                l=[[round(l[0], 2), round(-l[1], 2), round(l[2], 2), l[3], [round(c, 2) for c in l[4]]] for l in kit.LIGHTS])
ROT = 24
TURN = {n: (ROT if i % 2 else -ROT) for i, n in enumerate([k for k in mw.M if k.startswith('b_') and k not in ('b_rink',)])}
TURN.update(b_ruin=-ROT, m_snowplow_hall=-20, m_icebound_schooner=-22, m_great_snowblower=28, i_crate=-20, w_luge=-38, w_ballon=0, w_train=14, w_voiture=16, w_cadeau=24, w_table=0, w_lit=-28, w_chaise=-26, w_maison=-22, w_tambour=0, w_bateau=10)
def turn(deg):
    if not deg: return
    e = bpy.data.objects.new('turn', None); S.collection.objects.link(e); bpy.context.view_layer.update()
    for o in list(S.objects):
        if o is not e and o.parent is None and o.type not in ('LIGHT', 'CAMERA'): o.parent = e
    a = math.radians(deg); e.rotation_euler = (0, 0, a)
    kit.LIGHTS[:] = [(x*cos(a) - y*sin(a), x*sin(a) + y*cos(a), z, r, c) for x, y, z, r, c in kit.LIGHTS]
def one(name, fn, ppu, rig, samples, shadow=True, square=False):
    global PITCH; PITCH = math.radians(20 if square else 42); reset(); setup(rig, samples); fn(); turn(TURN.get(name, 0)); lo, hi = bounds(); pad = .35 if shadow else .06
    if square:
        side = max(hi[0] - lo[0], hi[1] - lo[1]) + .16; ppu = 440 / side; px = (440, 440); mx, my = (lo[0] + hi[0])/2, (lo[1] + hi[1])/2
    else:
        W, H = hi[0] - lo[0] + pad*2 + (hi[1]*.45 if shadow else 0), hi[1] - lo[1] + pad*2; px = (int(W*ppu), int(H*ppu)); mx, my = (lo[0] + hi[0])/2 + (hi[1]*.225 if shadow else 0), (lo[1] + hi[1])/2
    camera(ppu, px); up = Vector((0, sin(PITCH), cos(PITCH))); S.camera.location += Vector((mx, 0, 0)) + up*my
    if shadow: ground()
    im = shoot()
    if square:   # trim, then fit every picture to the same visual size
        bb = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); im = im.crop(bb); k = 244 / max(im.size); im = im.resize((max(1, round(im.width*k)), max(1, round(im.height*k))), Image.LANCZOS)
        c = Image.new('RGBA', (256, 256)); c.paste(im, ((256 - im.width)//2, (256 - im.height)//2)); im = c; im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); return dict(w=256, h=256, u=round(ppu, 1))
    return save(im, name, ppu, px[0]/2 - mx*ppu, px[1]/2 + my*ppu)
meta_p = os.path.join(OUT, 'sprites.json'); meta = json.load(open(meta_p)) if os.path.exists(meta_p) else {}
want = lambda n: not PICK or any(n.startswith(p) for p in PICK)
def run(name, *a, **k):
    if not want(name): return
    t = time.time()
    try: meta[name] = one(name, *a, **k); print(name, round(time.time() - t, 1), 's', flush=True)
    except Exception: print('FAIL', name); traceback.print_exc()
    json.dump(meta, open(meta_p, 'w'), separators=(',', ':'))
def frames(name, build, cells, side, ppu, samples, mask=None, cols=8, dy=.35):
    """A sprite sheet of same-size frames; the ground origin sits at the same pixel in every frame."""
    if not want(name): return
    t = time.time(); px = int(side*ppu); rows = (len(cells) + cols - 1)//cols; sheet = Image.new('RGBA', (cols*px, rows*px)); msheet = Image.new('L', sheet.size)
    for i, c in enumerate(cells):
        reset(); setup('night', samples); build(*c[:-1]); turn(c[-1]); camera(ppu, (px, px)); up = Vector((0, sin(PITCH), cos(PITCH))); S.camera.location += up*dy; ground(); im = shoot(); pos = (i % cols*px, i//cols*px)
        a = np.array(im).astype(float); al = a[..., 3]/255; lo = al < .62; a[..., 3] = np.where(lo, np.clip((al - .13)/.49, 0, 1)*.62, al)*255; a = a.astype('uint8'); a[a[..., 3] < 6] = 0; sheet.paste(Image.fromarray(a), pos)
        if mask:
            full = np.array(im)[..., 3].astype(int); h = bpy.data.materials.new('h'); h.use_nodes = True; nt = h.node_tree; ho = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(ho.outputs[0], nt.nodes['Material Output'].inputs[0])
            for o in S.objects:
                if o.type in ('MESH', 'CURVE') and o.data.materials and o.data.materials[0] is mask(): o.data.materials[0] = h
            S.cycles.samples = 12; im2 = np.array(shoot())[..., 3].astype(int); msheet.paste(Image.fromarray(np.clip(full - im2, 0, 255).astype('uint8')), pos)
    sheet.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
    if mask: m = Image.new('RGBA', sheet.size, (255, 255, 255, 0)); m.putalpha(msheet); m.save(os.path.join(OUT, name + '_mask.webp'), quality=80, method=6)
    meta[name] = dict(f=px, cols=cols, ax=px/2, ay=round(px/2 + dy*ppu, 1), u=ppu); json.dump(meta, open(meta_p, 'w'), separators=(',', ':')); print(name, round(time.time() - t, 1), 's', flush=True)
COAT = lambda: mat('#e9e9ee', .9, bump=.35, scale=16)
def villager(step):
    def hat():
        lathe([(.31, 0), (.34, .07), (.31, .17)], mat('#fbf6ee', .95, bump=.7, scale=18), (0, 0, 1.38)); lathe([(.31, .13), (.28, .3), (.15, .45), (0, .48)], COAT(), (0, 0, 1.38)); ball((0, 0, 1.93), .11, mat('#fbf6ee', 1, bump=.8, scale=30))
    mw.person(COAT(), hat, step=step)
def shovel(s):
    b = s['blade']; metal = lambda c: mat(c, .28, metal=.35, coat=.7); W2, D2 = 1.02, .8; v = []; f = []; n = 14; m = 8
    for j in range(m + 1):
        for i in range(n + 1):
            u, t = i/n*2 - 1, j/m; v.append((u*W2*(1 - .1*t), -1.75 + t*D2, .05 + .5*t*t + .3*abs(u)**4*(.35 + t*.65)))
    for j in range(m):
        for i in range(n): q = j*(n+1) + i; f.append((q, q+1, q+n+2, q+n+1))
    o = mesh(v, f, metal(b[1]), sub=1); md = o.modifiers.new('k', 'SOLIDIFY'); md.thickness = .07; o.modifiers.move(len(o.modifiers) - 1, 0)
    tube([v[i] for i in range(n + 1)], .055, metal(s['lip'][1])); tube([v[m*(n+1) + i] for i in range(n + 1)], .05, metal(b[3]))
    if s.get('stripes'):
        for u in (-.62, 0, .62): tube([(u*W2*(1 - .1*t), -1.75 + t*D2, .1 + .5*t*t + .3*abs(u)**4*(.35 + t*.65)) for t in (.05, .35, .65, .97)], .05, metal(s['stripes']))
    lump((0, -1.3, .2), (.72, .33, .3), seed=2); tube([(0, -1.02, .5), (0, -.7, .66), (0, -.18, .98)], .05, mat(s['shaft'][1], .5, coat=.3)); cyl((0, -.98, .54), .085, .24, metal(s['collar'][1]), (60, 0, 0)); tube([(-.15, -.15, 1.0), (.15, -.15, 1.0)], .055, mat(s['grip'], .4, coat=.5))
    e = s.get('emblem')
    if e: ext([(x*.2, y*.2) for x, y in {'star': star2(5, 1, .45), 'maple': mw.MAPLE, 'snowflake': star2(6, 1, .35), 'fleur': star2(3, 1, .4), 'belt': [(-1, -.6), (1, -.6), (1, .6), (-1, .6)]}.get(e, star2(4, 1, .5))], .06, mat('#fff2c8', .3, metal=.4, emit=.6), (0, -.9, .72), (28, 0, 0), .01)
if __name__ == '__main__':
    n = int(os.environ.get('SAMPLES', 48))
    for k, d in mw.M.items(): run(k, d['fn'], d['ppu'], d['rig'], n)
    for k, f in ws.W.items(): run('w_' + k.rstrip('_'), f, 100, 'studio', n, False, True)
    for g, c, gold in (('v_wooden_sled', '#a86b3a', 0), ('v_racer_sled', '#d8323c', 0), ('v_golden_sled', '#f0c040', 1)): frames(g, lambda c=c, gold=gold: mw.sled(c, gold), [(d*22.5,) for d in range(16)], 3.2, 90, 20)
    frames('v_old_snowmobile', mw.snowmobile, [(d*22.5,) for d in range(16)], 3.8, 90, 24); frames('v_skis', mw.skis, [(d*22.5,) for d in range(16)], 3.2, 90, 16)
    frames('c_villager', villager, [(st, d*22.5) for st in (0, .75, 1.1, -.75, -1.1) for d in range(16)], 3.0, 90, 24, COAT)
    for s in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skins.json'))): frames('s_' + s['id'], lambda s=s: shovel(s), [(d*22.5,) for d in range(16)], 4.2, 80, 16, dy=0)
