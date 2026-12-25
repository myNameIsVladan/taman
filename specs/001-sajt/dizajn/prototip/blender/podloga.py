# Podaci za 3D uživo, iz prazne sobe: panorama, svjetlo na ravnima kuhinje i tabela boja.
# blender -b --factory-startup -P podloga.py -- pano <sirina> <uzoraka> [vece] | svjetlo <uzoraka> [vece] | boje eks=1.35 wb=5700 | linearno <ime>
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import taman as T
from alat import *
from memorija import straza, javi
arg = sys.argv[sys.argv.index('--') + 1:]; par = dict(a.split('=', 1) for a in arg if '=' in a); vrsta = arg[0]; vece = 'vece' in arg; nast = '-vece' if vece else ''
SIR = os.path.join(OUT, 'sirovo'); C = (2.10, -2.60, 1.35)                       # tačka panorame
straza(int(par.get('mem', 1200)))


def scena():
    T.ocisti(); M = T.materijali(vece); T.soba(M, vece); T.pogled(vece); T.svjetlo(vece); return M


def linearno(ime):
    """Uklanja šum i čuva linearne vrijednosti kao .npy (visina, širina, 3), red 0 je vrh slike."""
    T.ocisti(); s = bpy.context.scene; im = bpy.data.images.load(os.path.join(SIR, ime + '.exr'))
    ng = bpy.data.node_groups.new('r', 'CompositorNodeTree'); s.compositing_node_group = ng; ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); N, L = ng.nodes, ng.links
    i = N.new('CompositorNodeImage'); i.image = im; o = {x.name: x for x in i.outputs}; d = N.new('CompositorNodeDenoise')
    L.new(next(v for k, v in o.items() if k in ('Noisy Image', 'Combined', 'Image')), d.inputs['Image']); L.new(o['Denoising Normal'], d.inputs['Normal']); L.new(o['Denoising Albedo'], d.inputs['Albedo'])
    g = N.new('NodeGroupOutput'); L.new(d.outputs[0], g.inputs[0])
    import struct
    b = open(os.path.join(SIR, ime + '.exr'), 'rb').read(65536); k = b.index(b'dataWindow\x00box2i\x00') + 21; x0, y0, x1, y1 = struct.unpack('<4i', b[k:k + 16]); W, H = x1 + 1, y1 + 1
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.device = 'CPU'
    st = s.render.image_settings; st.file_format = 'OPEN_EXR'; st.color_depth = '32'; st.exr_codec = 'ZIP'; p = os.path.join(SIR, ime + '-lin.exr'); s.render.filepath = p; bpy.ops.render.render(write_still=True)
    q = bpy.data.images.load(p); a = np.empty(W * H * q.channels, np.float32); q.pixels.foreach_get(a); a = a.reshape(H, W, q.channels)[::-1, :, :3]
    np.save(os.path.join(SIR, ime + '.npy'), a.astype(np.float16)); os.remove(p); print('RENDER linearno', ime, a.shape, 'prosjek', a.mean((0, 1)), 'najvise', a.max(), flush=True)


if vrsta == 'pano':
    scena(); w, uz = int(arg[1]), int(arg[2]); podesi(w, w // 2, uz, prag=float(par.get('prag', .03)))
    d = bpy.data.cameras.new('pano'); o = bpy.data.objects.new('pano', d); bpy.context.scene.collection.objects.link(o); d.type = 'PANO'; d.panorama_type = 'EQUIRECTANGULAR'; d.clip_start = .01; d.clip_end = 500
    ime = 'pano-sunce' if 'sunce' in arg else f'pano{nast}'
    if 'sunce' in arg:
        s = bpy.context.scene; s.cycles.max_bounces = 0; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; bpy.data.objects['pogled'].hide_render = True; bpy.data.objects['portal'].hide_render = True
    o.location = C; o.rotation_euler = (math.pi / 2, 0, 0); javi('scena'); renderuj(o, ime + '.png'); javi('kraj'); linearno(ime)
elif vrsta == 'svjetlo':
    # bijele ravni: lice frontova (y=-.6), lice visećih (y=-.375), zid (y=-.013) i radna ploča sa ostrvom (z=.92). Prvo sve svjetlo, pa samo direktno sunce.
    RAV = dict(front=((0, -.60, 1.25), (4.3, 2.5), 'y'), gore=((0, -.375, 1.25), (4.3, 2.5), 'y'), zid=((0, -.013, 1.25), (4.3, 2.5), 'y'), ploca=((0, -1.4, .92), (4.3, 2.8), 'z'), pod=((1.46, -3.6, .003), (5.52, 7.2), 'z'))
    for ime, (sr, vel, osa) in RAV.items():
        if par.get('samo', ime) != ime: continue
        for dio in (('sve', 'sunce') if not vece else ('sve',)):
            scena(); cx = sr[0] or 2.10; m = cist('bijelo', (.5, .5, .5), 1.0); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
            r = Dio('ravan', m, col('R')); a, b = vel[0] / 2, vel[1] / 2; y, z = sr[1], sr[2]
            if osa == 'y': r.kvadar(cx - a, cx + a, y, y + .004, z - b, z + b)
            else: r.kvadar(cx - a, cx + a, y - b, y + b, z - .004, z)
            r.gotovo(); podesi(344, int(344 * vel[1] / vel[0] / 2) * 2, int(arg[1]), prag=.02); s = bpy.context.scene
            if dio == 'sunce':
                s.cycles.max_bounces = 0; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
                for o in bpy.data.objects:
                    if o.name.startswith('portal'): o.hide_render = True
            d = bpy.data.cameras.new('o'); d.type = 'ORTHO'; d.ortho_scale = vel[0]; d.clip_start = .0001; o = bpy.data.objects.new('o', d); s.collection.objects.link(o)
            # kamera tik ispred ravni; kod ravni 'ploca' gleda naniže sa y nagore u slici
            o.location = (cx, y - .3, z) if osa == 'y' else (cx, y, z + .3); o.rotation_euler = (math.pi / 2, 0, 0) if osa == 'y' else (0, 0, 0)
            n = f'sv-{ime}-{dio}{nast}'; renderuj(o, n + '.png'); linearno(n)
elif vrsta == 'boje':
    # tabela boja 32x32x32: isti razvoj kao na renderima. Ulaz je log2 raspon od -8 do +6 blendi oko 0,18
    T.ocisti(); s = bpy.context.scene; n = 32; v = 0.18 * 2 ** (np.linspace(0, 1, n) * 14 - 8); a = np.ones((n, n * n, 4), np.float32)
    for b in range(n):
        for g in range(n): a[g, b * n:(b + 1) * n, 0] = v; a[g, b * n:(b + 1) * n, 1] = v[g]; a[g, b * n:(b + 1) * n, 2] = v[b]
    im = bpy.data.images.new('t', n * n, n, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(a.ravel())
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = float(par.get('eks', 0))
    if 'wb' in par: s.view_settings.use_white_balance = True; s.view_settings.white_balance_temperature = float(par['wb']); s.view_settings.white_balance_tint = float(par.get('nij', 10))
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; f = os.path.join(OUT, f'boje{nast}.png'); im.save_render(f, scene=s); print('RENDER boje', f, flush=True)
elif vrsta == 'linearno': linearno(arg[1])
