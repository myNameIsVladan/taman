# Zajednički alat: gradnja geometrije od dasaka/ploča u stvarnim mjerama, materijali i sađenje.
import bpy, math, random, os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../..'))
PH = os.path.join(ROOT, 'izvor', 'polyhaven')
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../renderi'))
rnd = random.Random(7)


def col(name, parent=None):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


class Dio:
    """Skuplja kvadre i ploče u jedan objekat. Svaki komad ima svoj UV pomak i ton."""

    def __init__(s, name, mat, c, bevel=0.0, uv=1.0, seg=2, spojeno=False):
        s.spojeno = spojeno
        s.name, s.mat, s.c, s.bevel, s.uv, s.seg = name, mat, c, bevel, uv, seg
        s.v, s.f, s.uvs, s.t = [], [], [], []

    def _komad(s, pts, faces, grain, tint=None):
        """grain: jedinični vektor pravca vlakana (V osa teksture)."""
        b = len(s.v)
        s.v += [tuple(p) for p in pts]
        ou, ov = (0, 0) if s.spojeno else (rnd.random() * 7, rnd.random() * 7)
        t = rnd.random() if tint is None else tint
        g = Vector(grain).normalized()
        P = [Vector(p) for p in pts]
        for f in faces:
            n = (P[f[1]] - P[f[0]]).cross(P[f[-1]] - P[f[0]])
            n = n.normalized() if n.length > 1e-12 else Vector((0, 0, 1))
            gg = g if abs(n.dot(g)) < 0.9 else (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0)))
            vv = (gg - n * gg.dot(n)).normalized()
            uu = vv.cross(n)
            s.f.append([b + i for i in f])
            s.uvs.append([((P[i].dot(uu)) * s.uv + ou, (P[i].dot(vv)) * s.uv + ov) for i in f])
            s.t.append(t)

    def kvadar(s, x0, x1, y0, y1, z0, z1, grain=None, tint=None):
        d = (x1 - x0, y1 - y0, z1 - z0)
        if grain is None:
            grain = [(1, 0, 0), (0, 1, 0), (0, 0, 1)][d.index(max(d))]
        p = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        s._komad(p, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], grain, tint)

    def greda(s, a, b, w, h, up=(0, 0, 1), tint=None):
        """Kosa greda od a do b: širina w (bočno), visina h (po up)."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        side = d.cross(Vector(up)).normalized()
        u = side.cross(d).normalized()
        p = []
        for e in (a, b):
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p.append(e + side * (i * w / 2) + u * (j * h / 2))
        s._komad(p, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], d, tint)

    def profil(s, poly, x0, x1, tint=None):
        """Poligon u YZ ravni izvučen po X."""
        n = len(poly)
        p = [(x0, y, z) for y, z in poly] + [(x1, y, z) for y, z in poly]
        f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
        f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        s._komad(p, f, (1, 0, 0), tint)

    def daska(s, u0, u1, z0, zt0, zt1, f0, f1, osa='x', tint=None):
        """Uspravna daska sa kosim vrhom. osa: pravac širine daske; f0..f1 debljina po drugoj osi."""
        def P(u, f, z):
            return (u, f, z) if osa == 'x' else (f, u, z)
        p = [P(u0, f0, z0), P(u1, f0, z0), P(u1, f1, z0), P(u0, f1, z0), P(u0, f0, zt0), P(u1, f0, zt1), P(u1, f1, zt1), P(u0, f1, zt0)]
        s._komad(p, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], (0, 0, 1), tint)

    def gotovo(s):
        me = bpy.data.meshes.new(s.name)
        me.from_pydata(s.v, [], s.f)
        ul = me.uv_layers.new(name='UVMap')
        k = 0
        for uv in s.uvs:
            for c in uv:
                ul.data[k].uv = c
                k += 1
        a = me.attributes.new('ton', 'FLOAT', 'FACE')
        a.data.foreach_set('value', s.t)
        me.validate()
        me.update()
        # normale prema spolja, bez obzira na redosljed tjemena
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(s.name, me)
        s.c.objects.link(o)
        me.materials.append(s.mat)
        if s.bevel:
            m = o.modifiers.new('ivice', 'BEVEL')
            m.width, m.segments, m.limit_method, m.angle_limit = s.bevel, s.seg, 'ANGLE', math.radians(40)
            m.harden_normals = False
            for p in me.polygons:
                p.use_smooth = True
            w = o.modifiers.new('normale', 'WEIGHTED_NORMAL')
            w.keep_sharp = True
        return o


# ---------- materijali ----------
def nov(name):
    m = bpy.data.materials.get(name)
    if m:
        bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def slika(nt, f, nc=False):
    n = nt.nodes.new('ShaderNodeTexImage')
    n.image = bpy.data.images.load(os.path.join(PH, 'tex', f), check_existing=True)
    if nc:
        n.image.colorspace_settings.name = 'Non-Color'
    return n


def pbr(name, tex, skala=1.0, hue=0.5, sat=1.0, val=1.0, raspon=0.0, rough=(0.0, 1.0), nor=1.0, rot=0.0, boja=None, sheen=0.0, mix=1.0):
    """Teksturisan materijal. raspon: koliko se svaki komad razlikuje u tonu."""
    m, nt, b = nov(name)
    L, N = nt.links, nt.nodes
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (skala,) * 3; mp.inputs['Rotation'].default_value[2] = rot
    L.new(uv.outputs[0], mp.inputs[0])
    d = slika(nt, tex + '_diff.jpg'); L.new(mp.outputs[0], d.inputs[0])
    h = N.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = hue; h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val
    L.new(d.outputs[0], h.inputs['Color'])
    if raspon:
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'ton'
        r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = val * (1 - raspon); r.inputs['To Max'].default_value = val * (1 + raspon)
        L.new(a.outputs['Fac'], r.inputs['Value']); L.new(r.outputs[0], h.inputs['Value'])
    out = h.outputs[0]
    if boja:
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = mix
        L.new(out, x.inputs[6]); x.inputs[7].default_value = (*boja, 1); out = x.outputs[2]
    L.new(out, b.inputs['Base Color'])
    if os.path.exists(os.path.join(PH, 'tex', tex + '_rough.jpg')):
        g = slika(nt, tex + '_rough.jpg', True); L.new(mp.outputs[0], g.inputs[0])
        r2 = N.new('ShaderNodeMapRange'); r2.inputs['To Min'].default_value, r2.inputs['To Max'].default_value = rough
        L.new(g.outputs[0], r2.inputs['Value']); L.new(r2.outputs[0], b.inputs['Roughness'])
    if nor and os.path.exists(os.path.join(PH, 'tex', tex + '_nor.jpg')):
        t = slika(nt, tex + '_nor.jpg', True); L.new(mp.outputs[0], t.inputs[0])
        q = N.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = nor; q.uv_map = 'UVMap'
        L.new(t.outputs[0], q.inputs['Color']); L.new(q.outputs[0], b.inputs['Normal'])
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
    return m


def cist(name, boja, rough=0.5, metal=0.0, talas=0.0, sum_r=0.0, coat=0.0, talas_skala=1.5):
    m, nt, b = nov(name)
    b.inputs['Base Color'].default_value = (*boja, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    N, L = nt.nodes, nt.links
    if sum_r or talas:
        g = N.new('ShaderNodeNewGeometry')
    if sum_r:
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 3.0; t.inputs['Detail'].default_value = 8
        L.new(g.outputs['Position'], t.inputs['Vector'])
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.3; r.inputs['From Max'].default_value = 0.7
        r.inputs['To Min'].default_value = rough - sum_r; r.inputs['To Max'].default_value = rough + sum_r
        L.new(t.outputs[0], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    if talas:
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = talas_skala; t.inputs['Detail'].default_value = 1
        L.new(g.outputs['Position'], t.inputs['Vector'])
        u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = talas; u.inputs['Distance'].default_value = 0.02
        L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    return m


def staklo(name='staklo', boja=(0.955, 0.968, 0.96)):
    """Arhitektonsko staklo: odsjaj po Fresnelu, svjetlo prolazi bez kaustike."""
    m, nt, b = nov(name)
    N, L = nt.nodes, nt.links
    N.remove(b)
    out = N['Material Output']
    tr = N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*boja, 1)
    gl = N.new('ShaderNodeBsdfAnisotropic') if 'ShaderNodeBsdfGlossy' not in dir(bpy.types) else N.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = 0.0
    fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.52
    mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = 1.0; mu.inputs[2].default_value = 0.0; mu.use_clamp = True
    lp = N.new('ShaderNodeLightPath')
    sub = N.new('ShaderNodeMath'); sub.operation = 'MAXIMUM'
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'
    # blago neravna površina: odsjaj se lomi kao na pravom staklu
    g = N.new('ShaderNodeNewGeometry'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 0.8; t.inputs['Detail'].default_value = 0
    u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.05; u.inputs['Distance'].default_value = 0.01
    L.new(g.outputs['Position'], t.inputs['Vector']); L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], gl.inputs['Normal'])
    mix = N.new('ShaderNodeMixShader')
    # na izlaznoj strani ploče obrni indeks, inače se svjetlo zarobi u debljini stakla
    ior = N.new('ShaderNodeMapRange'); ior.inputs['To Min'].default_value = 1.52; ior.inputs['To Max'].default_value = 1 / 1.52
    L.new(g.outputs['Backfacing'], ior.inputs['Value']); L.new(ior.outputs[0], fr.inputs[0])
    L.new(fr.outputs[0], mu.inputs[0])
    L.new(lp.outputs['Is Shadow Ray'], sub.inputs[0]); L.new(lp.outputs['Is Diffuse Ray'], sub.inputs[1]); L.new(sub.outputs[0], inv.inputs[1])
    L.new(mu.outputs[0], k.inputs[0]); L.new(inv.outputs[0], k.inputs[1])
    L.new(k.outputs[0], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(gl.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
    return m


def svijetli(name, boja, jacina):
    m, nt, b = nov(name)
    b.inputs['Base Color'].default_value = (*boja, 1)
    b.inputs['Emission Color'].default_value = (*boja, 1)
    b.inputs['Emission Strength'].default_value = jacina
    return m


# ---------- modeli iz biblioteke ----------
def ucitaj(ime, c):
    """Dodaje sve mreže iz modela u kolekciju c i vraća ih."""
    p = os.path.join(PH, 'mod', ime, ime + '.blend')
    with bpy.data.libraries.load(p, link=False) as (src, dst):
        dst.objects = src.objects
    r = []
    for o in dst.objects:
        if o and o.type == 'MESH':
            c.objects.link(o)
            r.append(o)
    return r


def spoji(objs, ime):
    """Spaja mreže jednog predmeta i spušta ga na z=0, centrirano."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vs = [v.co for v in o.data.vertices]
    mn = Vector([min(v[i] for v in vs) for i in range(3)]); mx = Vector([max(v[i] for v in vs) for i in range(3)])
    o.data.transform(Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z)))
    o.name = ime
    return o


def zasadi(ime, izvor, tacke, c):
    """tacke: (x, y, z, rot, skala, indeks). Instance preko geometrijskih čvorova."""
    me = bpy.data.meshes.new(ime)
    me.from_pydata([t[:3] for t in tacke], [], [])
    for n, k in (('rot', 3), ('skala', 4)):
        me.attributes.new(n, 'FLOAT', 'POINT').data.foreach_set('value', [t[k] for t in tacke])
    me.attributes.new('indeks', 'INT', 'POINT').data.foreach_set('value', [int(t[5]) for t in tacke])
    nag = me.attributes.new('nagib', 'FLOAT', 'POINT'); nag.data.foreach_set('value', [rnd.uniform(-0.09, 0.09) for _ in tacke])
    o = bpy.data.objects.new(ime, me); c.objects.link(o)
    ng = bpy.data.node_groups.new(ime, 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = izvor
    ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True

    def at(n, t):
        a = N.new('GeometryNodeInputNamedAttribute'); a.data_type = t; a.inputs['Name'].default_value = n
        return next(s for s in a.outputs if s.enabled and s.name == 'Attribute')
    cx = N.new('ShaderNodeCombineXYZ'); L.new(at('rot', 'FLOAT'), cx.inputs[2]); L.new(at('nagib', 'FLOAT'), cx.inputs[0])
    L.new(gi.outputs[0], ip.inputs['Points']); L.new(ci.outputs[0], ip.inputs['Instance'])
    L.new(at('indeks', 'INT'), ip.inputs['Instance Index']); L.new(cx.outputs[0], ip.inputs['Rotation']); L.new(at('skala', 'FLOAT'), ip.inputs['Scale'])
    L.new(ip.outputs[0], go.inputs[0])
    o.modifiers.new('sadnja', 'NODES').node_group = ng
    return o


# ---------- nebo i render ----------
def nebo(hdr, rot, jacina):
    w = bpy.context.scene.world or bpy.data.worlds.new('nebo')
    bpy.context.scene.world = w
    w.use_nodes = True
    w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 2048   # 8k mapa bi pojela memoriju
    nt = w.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(rot)
    e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(PH, 'hdri', hdr), check_existing=True)
    bg = N.new('ShaderNodeBackground'); bg.inputs[1].default_value = jacina
    o = N.new('ShaderNodeOutputWorld')
    L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], e.inputs[0]); L.new(e.outputs[0], bg.inputs[0]); L.new(bg.outputs[0], o.inputs[0])
    return bg


def podesi(sirina, visina, uzoraka, eksp=0.0, izgled='AgX - Medium High Contrast', prag=0.02):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'CUDA'; p.get_devices()
    for d in p.devices:
        d.use = d.type == 'CUDA'
    c = s.cycles
    c.device = 'GPU'; c.samples = uzoraka; c.use_adaptive_sampling = True; c.adaptive_threshold = prag
    c.use_denoising = False; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    try:
        c.denoising_use_gpu = False
    except Exception:
        pass
    c.max_bounces = 10; c.transparent_max_bounces = 24; c.transmission_bounces = 8; c.glossy_bounces = 5; c.diffuse_bounces = 5
    c.sample_clamp_indirect = 8; c.caustics_reflective = False; c.caustics_refractive = False
    s.render.use_persistent_data = False
    s.render.use_texture_cache = True; s.render.use_auto_generate_texture_cache = True
    c.debug_use_texture_cache_eviction = True
    s.render.resolution_x, s.render.resolution_y = sirina, visina
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = izgled
    except Exception as e:
        print('look', e, [i.identifier for i in s.view_settings.bl_rna.properties['look'].enum_items])
    s.view_settings.exposure = eksp


def kamera(ime, poz, cilj, mm, shift_y=0.0, fokus=None, f=8.0):
    d = bpy.data.cameras.new(ime); o = bpy.data.objects.new(ime, d); bpy.context.scene.collection.objects.link(o)
    d.lens = mm; d.shift_y = shift_y; d.clip_end = 2000
    o.location = poz
    v = Vector(cilj) - Vector(poz)
    if shift_y is not None:
        pass
    o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
    if fokus:
        d.dof.use_dof = True; d.dof.focus_distance = fokus; d.dof.aperture_fstop = f
    return o


def renderuj(cam, fajl):
    """Snima sirov višeslojni EXR; uklanjanje šuma radi razvij.py u odvojenom procesu (manje memorije)."""
    import time
    s = bpy.context.scene
    s.camera = cam
    for vl in s.view_layers:
        vl.cycles.denoising_store_passes = True
    st = s.render.image_settings
    try:
        st.media_type = 'MULTI_LAYER_IMAGE'
    except Exception:
        pass
    st.file_format = 'OPEN_EXR_MULTILAYER'; st.color_depth = '16'; st.exr_codec = 'DWAA'
    s.render.use_file_extension = True
    os.makedirs(os.path.join(OUT, 'sirovo'), exist_ok=True)
    s.render.filepath = os.path.join(OUT, 'sirovo', os.path.splitext(fajl)[0])
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'RENDER {fajl} {time.time() - t:.0f}s', flush=True)
