# blender -b -P razvij.py -- <ime> [eks=0.0] [izgled=...] : uklanja šum i razvija sliku kao fotografiju
import bpy, sys, os
O = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../renderi'))
arg = sys.argv[sys.argv.index('--') + 1:]
par = dict(a.split('=', 1) for a in arg if '=' in a)
for ime in [a for a in arg if '=' not in a]:
    if os.path.getsize(os.path.join(O, 'sirovo', ime + '.exr')) < 3e5 or ('obrisi' in par and os.path.getsize(os.path.join(O, 'sirovo', ime + '.exr')) < 5e6): print('PRESKOCENO', ime, flush=True); continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    im = bpy.data.images.load(os.path.join(O, 'sirovo', ime + '.exr'))
    ng = bpy.data.node_groups.new('razvoj', 'CompositorNodeTree'); s.compositing_node_group = ng
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    N, L = ng.nodes, ng.links
    i = N.new('CompositorNodeImage'); i.image = im
    out = {o.name: o for o in i.outputs}
    print('IZLAZI', im.type, im.size[:], list(out))
    d = N.new('CompositorNodeDenoise')
    pick = lambda *k: next(o for n, o in out.items() if all(x in n for x in k))
    L.new(pick('Noisy') if any('Noisy' in k for k in out) else (out.get('Combined') or out.get('Image')) , d.inputs['Image']); L.new(pick('Denoising', 'Normal'), d.inputs['Normal']); L.new(pick('Denoising', 'Albedo'), d.inputs['Albedo'])
    # blagi sjaj oko jakih izvora, kao na pravom objektivu
    g = N.new('CompositorNodeGlare')
    for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', 1.6), ('Strength', float(par.get('sjaj', 0.08))), ('Size', 0.55)):
        try: g.inputs[k].default_value = v
        except Exception as e: print('glare', k, e)
    L.new(d.outputs[0], g.inputs['Image'])
    go = N.new('NodeGroupOutput'); L.new(g.outputs[0], go.inputs[0])
    s.render.resolution_x, s.render.resolution_y = i.image.size if i.image.size[0] else (1280, 720)
    if not i.image.size[0]:
        import struct
        b = open(im.filepath, 'rb').read(65536); k = b.index(b'dataWindow\x00box2i\x00') + 21; x0, y0, x1, y1 = struct.unpack('<4i', b[k:k + 16]); s.render.resolution_x, s.render.resolution_y = x1 + 1, y1 + 1
    s.render.resolution_percentage = 100
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co
    s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.device = 'CPU'; s.cycles.use_denoising = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = par.get('izgled', 'AgX - Medium High Contrast'); s.view_settings.exposure = float(par.get('eks', 0))
    if 'wb' in par:
        s.view_settings.use_white_balance = True; s.view_settings.white_balance_temperature = float(par['wb']); s.view_settings.white_balance_tint = float(par.get('nij', 10))
    st = s.render.image_settings; st.file_format = 'PNG'
    s.render.filepath = os.path.join(O, par.get('u', ''), ime + '.png')
    bpy.ops.render.render(write_still=True)
    print('RAZVIJENO', ime, s.render.resolution_x, s.render.resolution_y, flush=True)
