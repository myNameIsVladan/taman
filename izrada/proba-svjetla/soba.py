# Prazna soba iz sobe.json u Blenderu: jačina svjetla na pet ravni, za poređenje sa src/3d/svjetlo.ts.
# blender -b --factory-startup -P soba.py -- nebo | <soba> <uzoraka>
# Koordinate sajta: x desno uz zid kuhinje, y gore, z u sobu. Blender: (x, -z, y).
import json, math, os, sys

OVDJE = os.path.dirname(os.path.abspath(__file__))
PROTO = os.path.join(OVDJE, '../../specs/001-sajt/dizajn/prototip/blender')
sys.path.insert(0, os.path.abspath(PROTO))
import bpy
import numpy as np
import taman as T
from alat import *
from memorija import javi, straza

arg = sys.argv[sys.argv.index('--') + 1:]
IZL = os.path.join(OVDJE, 'mjereno')
os.makedirs(IZL, exist_ok=True)
straza(1200)
DEB, OKV, PRE = 0.3, 0.06, 0.035  # debljina zida, okvir prozora, pola prečke


def citaj(fajl):
    q = bpy.data.images.load(fajl); W, H = q.size; a = np.empty(W * H * q.channels, np.float32)
    q.pixels.foreach_get(a); return a.reshape(H, W, q.channels)[..., :3]  # red 0 je dno


if arg[0] == 'nebo':
    # slika neba u koordinatama sajta, 64 x 32, a njeno sunce izdvojeno kao pravac i jačina
    a = citaj(os.path.join(PH, 'hdri', 'autumn_hill_view_4k.exr')).astype(np.float64); H, W = a.shape[:2]
    u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H; f = -(u - .5) * 2 * math.pi; t = (v - .5) * math.pi
    r = math.radians(-200); F, TT = np.meshgrid(f + r, t); X = np.cos(TT) * np.cos(F); Y = np.cos(TT) * np.sin(F); Z = np.sin(TT)
    D = np.stack([X, Z, -Y], -1); dw = (2 * math.pi / W) * (math.pi / H) * np.cos(TT)
    L = a.mean(-1); k = np.unravel_index(L.argmax(), L.shape); s = D[k]; blizu = (D @ s) > math.cos(math.radians(4))
    prsten = ((D @ s) > math.cos(math.radians(7))) & ~blizu; okolo = np.median(a[prsten], 0)
    E = ((a - okolo) * blizu[..., None] * dw[..., None]).sum((0, 1)); a[blizu] = okolo
    OW, OH = 64, 32; iu = ((np.arctan2(D[..., 2], D[..., 0]) / (2 * math.pi) + .5) * OW).astype(int) % OW; iv = np.clip(((np.arcsin(np.clip(D[..., 1], -1, 1)) / math.pi + .5) * OH).astype(int), 0, OH - 1)
    m = np.zeros((OH * OW, 3)); g = np.bincount((iv * OW + iu).ravel(), dw.ravel(), OH * OW)
    for c in range(3): m[:, c] = np.bincount((iv * OW + iu).ravel(), (a[..., c] * dw).ravel(), OH * OW) / g
    m.astype(np.float16).tofile(os.path.join(IZL, 'nebo.bin'))
    json.dump(dict(ka=[float(x) for x in s], E=[float(x) for x in E], najvise=float(L.max())), open(os.path.join(IZL, 'nebo-sunce.json'), 'w'))
    print('RENDER nebo: sunce ka', s, 'E', E, 'prosjek neba', m.mean(0), flush=True); sys.exit(0)

ime, uz = arg[0], int(arg[1]); S = json.load(open(os.path.join(OVDJE, 'sobe.json')))[ime]; w, d, h = S['w'], S['d'], S['h']
T.ocisti(); M = T.materijali(); c = col('SOBA')
q = Dio('pod', M['pod'], c, spojeno=True); q.kvadar(-DEB, w + DEB, -d - DEB, DEB, -.05, 0, grain=(0, 1, 0)); q.gotovo()
q = Dio('plafon', M['plafon'], c, spojeno=True); q.kvadar(-DEB, w + DEB, -d - DEB, DEB, h, h + .1); q.gotovo()
z = Dio('zidovi', M['zid'], c, spojeno=True); okv = Dio('okvir', M['bronza'], c); stk = Dio('stakla', M['staklo'], c)


def kv(dio, zid, a0, a1, n0, n1, y0, y1):
    """Kvadar uz zid: a duž zida, n od unutrašnje ravni ka spolja, y visina."""
    k = dict(lijevi=(-n1, -n0, -a1, -a0), desni=(w + n0, w + n1, -a1, -a0), naspram=(a0, a1, -d - n1, -d - n0), kuhinja=(a0, a1, n0, n1))[zid]
    dio.kvadar(*k, y0, y1)


for zid, duz in dict(kuhinja=w, naspram=w, lijevi=d, desni=d).items():
    pros = DEB if zid in ('kuhinja', 'naspram') else 0; x = -pros
    for o in sorted((o for o in S['otvori'] if o['zid'] == zid), key=lambda o: o['od']):
        a, b, y0, y1 = o['od'], o['od'] + o['sirina'], o['parapet'], o['parapet'] + o['visina']
        kv(z, zid, x, a, 0, DEB, 0, h)
        if y0 > 0: kv(z, zid, a, b, 0, DEB, 0, y0)
        kv(z, zid, a, b, 0, DEB, y1, h); x = b
        kv(okv, zid, a, b, .13, .21, y0, y0 + OKV); kv(okv, zid, a, b, .13, .21, y1 - OKV, y1)
        for i in range(o['polja'] + 1):
            s = a + o['sirina'] * i / o['polja']; l, r = (s, s + OKV) if i == 0 else (s - OKV, s) if i == o['polja'] else (s - PRE, s + PRE)
            kv(okv, zid, l, r, .13, .21, y0 + OKV, y1 - OKV)
        kv(stk, zid, a + .02, b - .02, .16, .18, y0 + .02, y1 - .02)
        p = bpy.data.lights.new('portal', 'AREA'); p.shape = 'RECTANGLE'; p.size = o['sirina']; p.size_y = o['visina']; p.cycles.is_portal = True
        po = bpy.data.objects.new('portal', p); m, ys = (a + b) / 2, (y0 + y1) / 2; n = DEB + .02
        poz, smjer = dict(lijevi=((-n, -m, ys), (1, 0, 0)), desni=((w + n, -m, ys), (-1, 0, 0)), naspram=((m, -d - n, ys), (0, 1, 0)), kuhinja=((m, n, ys), (0, -1, 0)))[zid]
        po.location = poz; po.rotation_euler = Vector(smjer).to_track_quat('-Z', 'Z').to_euler(); c.objects.link(po)
    kv(z, zid, x, duz + pros, 0, DEB, 0, h)
z.gotovo(); okv.gotovo(); stk.gotovo()
bg = nebo('autumn_hill_view_4k.exr', 200, 1.0)
s = bpy.data.lights.new('sunce', 'SUN'); s.energy = 7.0; s.angle = math.radians(.7); s.color = (1.0, .86, .70)
o = bpy.data.objects.new('sunce', s); o.rotation_euler = Vector((1.0, .52, -.46)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o)

bijelo = cist('bijelo', (.5, .5, .5), 1.0); bijelo.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
# ravni vidi samo kamera, pa ne mijenjaju svjetlo u sobi
RAV = dict(front=(.60, 'z'), gore=(.375, 'z'), zid=(.013, 'z'), ploca=(.92, 'y'), pod=(.004, 'y')); objekti = {}
for r, (poz, osa) in RAV.items():
    q = Dio('ravan-' + r, bijelo, c)
    if osa == 'z': q.kvadar(.02, w - .02, -poz, -poz + .003, .02, h - .02)
    else: q.kvadar(.02, w - .02, -d + .02, -.02, poz - .003, poz)
    q.gotovo(); ob = next(x for x in bpy.data.objects if x.name.startswith('ravan-' + r)); objekti[r] = ob
    ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = ob.visible_shadow = False
sc = bpy.context.scene; podesi(96, 56, uz); sc.cycles.use_adaptive_sampling = False; sc.cycles.sample_clamp_indirect = 0; javi('scena')
if 'cpu' in arg: sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
st = sc.render.image_settings; st.file_format = 'OPEN_EXR'; st.color_depth = '32'
for dio in ('sve', 'sunce'):
    if dio == 'sunce':
        sc.cycles.max_bounces = 0; bg.inputs[1].default_value = 0; sc.cycles.samples = max(64, uz // 8)
        for ob in bpy.data.objects:
            if ob.name.startswith('portal'): ob.hide_render = True
    for r, (poz, osa) in RAV.items():
        for k, ob in objekti.items(): ob.hide_render = k != r
        vis = h if osa == 'z' else d; sc.render.resolution_x = 96; sc.render.resolution_y = max(8, round(96 * vis / w / 4) * 4)
        cm = bpy.data.cameras.new('o'); cm.type = 'ORTHO'; cm.ortho_scale = max(w, vis); cm.clip_start = .0001; ko = bpy.data.objects.new('o', cm); sc.collection.objects.link(ko)
        ko.location = (w / 2, -poz - .01, h / 2) if osa == 'z' else (w / 2, -d / 2, poz + .01); ko.rotation_euler = (math.pi / 2, 0, 0) if osa == 'z' else (0, 0, 0)
        sc.camera = ko; f = os.path.join(IZL, f'{ime}-{r}-{dio}.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
        a = citaj(f) * 2 * math.pi  # zračenje sive ravni -> jačina svjetla
        a.astype(np.float32).tofile(f[:-3] + 'f32'); os.remove(f); print('RENDER', ime, r, dio, a.shape, a.mean((0, 1)), flush=True)
javi('kraj')
