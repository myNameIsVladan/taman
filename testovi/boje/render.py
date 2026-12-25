# Ista kuhinja u Blenderu (Cycles): elementi iz izvezi.cjs, soba, nebo i sunce kao u odobrenom renderu.
# blender -b --factory-startup -P render.py -- <kuhinja> <uzoraka>   ->  izlaz/<kuhinja>.f32 (linearno, 640 x 360)
import json, math, os, shutil, sys

OVDJE = os.path.dirname(os.path.abspath(__file__)); KORIJEN = os.path.abspath(os.path.join(OVDJE, '../..'))
sys.path.insert(0, os.path.join(KORIJEN, 'specs/001-sajt/dizajn/prototip/blender'))
import bpy
import numpy as np
import taman as T
from alat import *
from memorija import javi, straza

ime, uz = sys.argv[sys.argv.index('--') + 1:][:2]; uz = int(uz); straza(900)
IZL = os.path.join(OVDJE, 'izlaz'); O = json.load(open(os.path.join(IZL, ime + '.json'))); S = O['soba']; w, d, h = S['w'], S['d'], S['h']
T.ocisti(); M = T.materijali(); c = col('SOBA'); DEB, OKV, PRE = .3, .06, .035
B = lambda p: Vector((p[0], -p[2], p[1]))


def slikano(n, fajl, boja, hrap, preslikano, odsjaj=1):
    m, nt, b = nov(n); N, L = nt.nodes, nt.links; b.inputs['Roughness'].default_value = hrap; b.inputs['Specular IOR Level'].default_value = .5 * odsjaj
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(shutil.copy(os.path.join(KORIJEN, 'public/3d', fajl), IZL), check_existing=True); t.extension = 'MIRROR' if preslikano else 'REPEAT'
    k = N.new('ShaderNodeVectorMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = boja; L.new(t.outputs[0], k.inputs[0]); L.new(k.outputs[0], b.inputs['Base Color']); return m


def mreza(n, poz, nor, uv, mat):
    P = np.array(poz, np.float32).reshape(-1, 3); Q = np.array(nor, np.float32).reshape(-1, 3); k = len(P) // 3
    P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); Q = np.stack([Q[:, 0], -Q[:, 2], Q[:, 1]], 1)
    me = bpy.data.meshes.new(n); me.vertices.add(3 * k); me.vertices.foreach_set('co', P.ravel()); me.loops.add(3 * k); me.loops.foreach_set('vertex_index', np.arange(3 * k)); me.polygons.add(k); me.polygons.foreach_set('loop_start', np.arange(k) * 3)
    me.update(calc_edges=True); u = me.uv_layers.new(); u.data.foreach_set('uv', np.array(uv, np.float32)); me.normals_split_custom_set(Q.tolist()); me.materials.append(mat); o = bpy.data.objects.new(n, me); c.objects.link(o); return o


for n, s in O['skup'].items():
    if s['slika']: m = slikano('k-' + n, s['slika'], s['boja'], s['hrap'], s['preslikano'], s['odsjaj'])
    else:
        b = [.78, .77, .73] if n == 'plocice' else s['boja']; m = cist('k-' + n, b, s['hrap'], s['metal']); q = m.node_tree.nodes['Principled BSDF']; q.inputs['Specular IOR Level'].default_value = .5 * s['odsjaj']; q.inputs['Alpha'].default_value = s['providno']
    mreza(n, s['poz'], s['nor'], s['uv'], m)
pod = slikano('pod', 'pod.webp', (1, 1, 1), .46, False)
uvp = [q for x, z in ((0, d), (w, d), (w, 0), (0, d), (w, 0), (0, 0)) for q in (x * .42, -z * .42)]
mreza('pod', [q for x, z in ((0, d), (w, d), (w, 0), (0, d), (w, 0), (0, 0)) for q in (x, 0, z)], [0, 1, 0] * 6, uvp, pod)
zid = cist('zid', S['boje']['zid'], .95); plafon = cist('plafon', S['boje']['plafon'], 1.); stol = cist('stolarija', (.74, .73, .70), .45)
q = Dio('plafon', plafon, c, spojeno=True); q.kvadar(-DEB, w + DEB, -d - DEB, DEB, h, h + .1); q.gotovo()
q = Dio('ispod', zid, c, spojeno=True); q.kvadar(-DEB, w + DEB, -d - DEB, DEB, -.1, -.01); q.gotovo()
stk = Dio('stakla', M['staklo'], c); okv = Dio('okvir', stol, c)


def kv(dio, z, a0, a1, n0, n1, y0, y1): dio.kvadar(*dict(lijevi=(-n1, -n0, -a1, -a0), desni=(w + n0, w + n1, -a1, -a0), naspram=(a0, a1, -d - n1, -d - n0), kuhinja=(a0, a1, n0, n1))[z], y0, y1)


for ziD, duz in dict(kuhinja=w, naspram=w, lijevi=d, desni=d).items():
    zd = Dio('zid-' + ziD, zid, c, spojeno=True); pros = DEB if ziD in ('kuhinja', 'naspram') else 0; x = -pros
    for o in sorted((o for o in S['otvori'] if o['zid'] == ziD), key=lambda o: o['od']):
        a, b, y0, y1 = o['od'], o['od'] + o['sirina'], o['parapet'], o['parapet'] + o['visina']; kv(zd, ziD, x, a, 0, DEB, 0, h); x = b
        if y0 > 0: kv(zd, ziD, a, b, 0, DEB, 0, y0)
        kv(zd, ziD, a, b, 0, DEB, y1, h); kv(okv, ziD, a, b, .13, .21, y0, y0 + OKV); kv(okv, ziD, a, b, .13, .21, y1 - OKV, y1)
        for i in range(o['polja'] + 1):
            s = a + o['sirina'] * i / o['polja']; l, r = (s, s + OKV) if i == 0 else (s - OKV, s) if i == o['polja'] else (s - PRE, s + PRE); kv(okv, ziD, l, r, .13, .21, y0 + OKV, y1 - OKV)
        kv(stk, ziD, a + .02, b - .02, .16, .18, y0 + .02, y1 - .02)
        p = bpy.data.lights.new('portal', 'AREA'); p.shape = 'RECTANGLE'; p.size = o['sirina']; p.size_y = o['visina']; p.cycles.is_portal = True; po = bpy.data.objects.new('portal', p); m, ys, n = (a + b) / 2, (y0 + y1) / 2, DEB + .02
        po.location, smjer = dict(lijevi=((-n, -m, ys), (1, 0, 0)), desni=((w + n, -m, ys), (-1, 0, 0)), naspram=((m, -d - n, ys), (0, 1, 0)), kuhinja=((m, n, ys), (0, -1, 0)))[ziD]
        po.rotation_euler = Vector(smjer).to_track_quat('-Z', 'Z').to_euler(); c.objects.link(po)
    kv(zd, ziD, x, duz + pros, 0, DEB, 0, h); zd.gotovo()
    ob = [o for o in bpy.data.objects if o.name.startswith('zid-' + ziD)]; kp = O['kamera']['p']
    # zid iza kojeg stoji kamera ne vidi samo kamera
    if dict(kuhinja=kp[2] < 0, naspram=kp[2] > d, lijevi=kp[0] < 0, desni=kp[0] > w)[ziD]:
        for o in ob: o.visible_camera = False
okv.gotovo(); stk.gotovo()
k = O['sunce']; u = round((math.atan2(k[2], k[0]) - math.atan2(.52, -1)) / (2 * math.pi) * 64) / 64 * 360
nebo('autumn_hill_view_4k.exr', 200 + u, 1.0)
s = bpy.data.lights.new('sunce', 'SUN'); s.energy = 7.0; s.angle = math.radians(.7); s.color = (1.0, .86, .70); o = bpy.data.objects.new('sunce', s); o.rotation_euler = (-B(k)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o)
sc = bpy.context.scene; podesi(640, 360, uz); cm = bpy.data.cameras.new('k'); cm.sensor_fit = 'VERTICAL'; cm.angle = math.radians(O['kamera']['fov']); cm.clip_start = .02
ko = bpy.data.objects.new('k', cm); sc.collection.objects.link(ko); ko.location = B(O['kamera']['p']); ko.rotation_euler = (B(O['kamera']['c']) - ko.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = ko
sc.cycles.use_denoising = True; st = sc.render.image_settings; st.file_format = 'OPEN_EXR'; st.color_depth = '32'; f = os.path.join(IZL, ime + '.exr'); sc.render.filepath = f; javi('scena'); bpy.ops.render.render(write_still=True)
q = bpy.data.images.load(f); a = np.empty(q.size[0] * q.size[1] * q.channels, np.float32); q.pixels.foreach_get(a); a.reshape(q.size[1], q.size[0], q.channels)[::-1, :, :3].astype(np.float32).tofile(f[:-3] + 'f32'); print('RENDER', ime, flush=True); javi('kraj')
