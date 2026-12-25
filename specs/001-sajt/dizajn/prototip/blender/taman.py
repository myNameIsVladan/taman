# Kuhinja od oraha i svijetlog kamena, u stvarnim mjerama (metri).
# Zid kuhinje je na y=0 i gleda prema -y. Kuhinja ide od x=0 do x=4.20. Prozor je na lijevom zidu.
from alat import *

TX = os.path.join(ROOT, 'izvor', 'teksture')
DUZ, VRH, LIN = 4.20, 2.43, 1.45            # dužina zida, vrh elemenata, visina plave linije
PL0, PL1 = 0.90, 0.92                       # radna ploča
SOBA = dict(x0=-1.30, x1=4.22, y1=-7.2, h=2.62)
PRO = (-4.95, -0.55)                        # prozor po y
OST = dict(x0=0.55, x1=3.05, y0=-2.70, y1=-1.75)
F = 0.003                                   # razmak između frontova
SIR = [0.60, 0.60, 0.90, 0.90, 0.60, 0.60]
IVX = [round(sum(SIR[:i]), 3) for i in range(7)]


def ocisti():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'


class DioU(Dio):
    """Kao Dio, ali UV računa zadata funkcija (tacka, normala) -> (u, v). Tako god i žile teku preko više komada."""

    def __init__(s, name, mat, c, uvf, bevel=0.0, seg=2):
        super().__init__(name, mat, c, bevel=bevel, seg=seg)
        s.uvf = uvf

    def _komad(s, pts, faces, grain, tint=None):
        b, P = len(s.v), [Vector(p) for p in pts]
        sr = sum(P, Vector()) / len(P)
        s.v += [tuple(p) for p in pts]
        for f in faces:
            n = (P[f[1]] - P[f[0]]).cross(P[f[-1]] - P[f[0]]).normalized()
            if n.dot(P[f[0]] - sr) < 0: n = -n
            s.f.append([b + i for i in f]); s.uvs.append([s.uvf(P[i], n) for i in f]); s.t.append(0.5)


def meko(prof, k=8):
    """Zaobljen profil kroz iste tačke (Catmull-Rom), za vaze i činije."""
    p = [prof[0]] + list(prof) + [prof[-1]]; r = []
    for i in range(1, len(p) - 2):
        for j in range(k):
            t = j / k; r.append(tuple(max(0, .5 * (2 * p[i][q] + (p[i + 1][q] - p[i - 1][q]) * t + (2 * p[i - 1][q] - 5 * p[i][q] + 4 * p[i + 1][q] - p[i + 2][q]) * t * t + (3 * p[i][q] - p[i - 1][q] - 3 * p[i + 1][q] + p[i + 2][q]) * t ** 3)) if q == 0 else .5 * (2 * p[i][q] + (p[i + 1][q] - p[i - 1][q]) * t + (2 * p[i - 1][q] - 5 * p[i][q] + 4 * p[i + 1][q] - p[i + 2][q]) * t * t + (3 * p[i][q] - p[i - 1][q] - 3 * p[i + 1][q] + p[i + 2][q]) * t ** 3) for q in (0, 1)))
    return r + [prof[-1]]


def okreni(ime, prof, mat, c, poz=(0, 0, 0), seg=72, glatko=50, rot=(0, 0, 0)):
    """Rotaciono tijelo iz profila (r, z)."""
    v, f, m = [], [], len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(seg):
        for j in range(m - 1):
            a, b = i * m + j, ((i + 1) % seg) * m + j
            f.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new(ime); me.from_pydata(v, [], f); me.validate()
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(glatko))
    o = bpy.data.objects.new(ime, me); o.location = poz; o.rotation_euler = rot; c.objects.link(o); me.materials.append(mat)
    return o


def cijev(ime, tacke, r, mat, c, glatko=True, zatvori=False):
    cu = bpy.data.curves.new(ime, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 24; cu.use_fill_caps = True
    if glatko:
        s = cu.splines.new('BEZIER'); s.bezier_points.add(len(tacke) - 1)
        for b, t in zip(s.bezier_points, tacke): b.co = t; b.handle_left_type = b.handle_right_type = 'AUTO'
    else:
        s = cu.splines.new('POLY'); s.points.add(len(tacke) - 1)
        for b, t in zip(s.points, tacke): b.co = (*t, 1)
    s.use_cyclic_u = zatvori
    o = bpy.data.objects.new(ime, cu); c.objects.link(o); cu.materials.append(mat)
    return o


def rupa(o, x0, x1, y0, y1, z0, z1, r=0.0):
    """Izrezuje kvadar iz objekta, prije zaobljavanja ivica."""
    d = Dio(o.name + '_rez', o.data.materials[0], col('REZ')); d.kvadar(x0, x1, y0, y1, z0, z1); q = d.gotovo()
    if r:
        b = q.modifiers.new('r', 'BEVEL'); b.width = r; b.segments = 8; b.limit_method = 'ANGLE'
    q.hide_render = True; q.hide_viewport = False; q.display_type = 'WIRE'
    m = o.modifiers.new('rupa', 'BOOLEAN'); m.object = q; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    o.modifiers.move(len(o.modifiers) - 1, 0)


# ---------- materijali ----------
def tx(nt, f, nc=False, ext='MIRROR'):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(TX, f), check_existing=True); n.extension = ext
    n.interpolation = 'Cubic'
    if nc: n.image.colorspace_settings.name = 'Non-Color'
    return n


def orah(name, fajl, val=1.0, sat=1.0):
    """Mat uljeni orah: boja iz slike, pore i sjaj iz iste slike i sitnog šuma po dužini goda."""
    m, nt, b = nov(name); N, L = nt.nodes, nt.links
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    d = tx(nt, fajl); L.new(uv.outputs[0], d.inputs[0])
    h = N.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value = val; h.inputs['Saturation'].default_value = sat
    L.new(d.outputs[0], h.inputs['Color'])
    g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (900, 900, 22)
    L.new(g.outputs['Position'], mp.inputs[0])
    p = N.new('ShaderNodeTexNoise'); p.inputs['Scale'].default_value = 1.0; p.inputs['Detail'].default_value = 2; L.new(mp.outputs[0], p.inputs['Vector'])
    pr = N.new('ShaderNodeMapRange'); pr.inputs['From Min'].default_value = 0.30; pr.inputs['From Max'].default_value = 0.44; L.new(p.outputs[0], pr.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 0.55
    cr = N.new('ShaderNodeMapRange'); cr.inputs['To Min'].default_value = 0.62; L.new(pr.outputs[0], cr.inputs['Value'])
    L.new(h.outputs[0], mx.inputs[6]); L.new(cr.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])
    bw = N.new('ShaderNodeRGBToBW'); L.new(d.outputs[0], bw.inputs[0])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.05; r.inputs['From Max'].default_value = 0.35; r.inputs['To Min'].default_value = 0.50; r.inputs['To Max'].default_value = 0.36
    L.new(bw.outputs[0], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 0.6; L.new(bw.outputs[0], ad.inputs[0]); L.new(pr.outputs[0], ad.inputs[2])
    u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.22; u.inputs['Distance'].default_value = 0.0002
    L.new(ad.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value = 0.45
    return m


def kamen(name, fajl, rough=0.30):
    m, nt, b = nov(name); N, L = nt.nodes, nt.links
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    d = tx(nt, fajl); L.new(uv.outputs[0], d.inputs[0])
    g = N.new('ShaderNodeNewGeometry')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 420; n.inputs['Detail'].default_value = 3; L.new(g.outputs['Position'], n.inputs['Vector'])
    c = N.new('ShaderNodeMapRange'); c.inputs['From Min'].default_value = 0.3; c.inputs['From Max'].default_value = 0.7; c.inputs['To Min'].default_value = 0.955; c.inputs['To Max'].default_value = 1.03; L.new(n.outputs[0], c.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 0.80; L.new(d.outputs[0], hs.inputs['Color']); L.new(hs.outputs[0], mx.inputs[6]); L.new(c.outputs[0], mx.inputs[7])
    L.new(mx.outputs[2], b.inputs['Base Color'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 7; n2.inputs['Detail'].default_value = 6; L.new(g.outputs['Position'], n2.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.3; r.inputs['From Max'].default_value = 0.7; r.inputs['To Min'].default_value = rough - 0.06; r.inputs['To Max'].default_value = rough + 0.08; L.new(n2.outputs[0], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    b.inputs['Subsurface Weight'].default_value = 0.0
    return m


def zavjesa_mat():
    m, nt, b = nov('zavjesa'); N, L = nt.nodes, nt.links
    b.inputs['Base Color'].default_value = (0.80, 0.77, 0.71, 1); b.inputs['Roughness'].default_value = 0.95
    t = N.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (0.82, 0.78, 0.70, 1)
    p = N.new('ShaderNodeBsdfTransparent'); a = N.new('ShaderNodeMixShader'); a.inputs[0].default_value = 0.5; c = N.new('ShaderNodeMixShader'); c.inputs[0].default_value = 0.22
    L.new(b.outputs[0], a.inputs[1]); L.new(t.outputs[0], a.inputs[2]); L.new(a.outputs[0], c.inputs[1]); L.new(p.outputs[0], c.inputs[2]); L.new(c.outputs[0], N['Material Output'].inputs[0])
    return m


def hljeb_mat():
    m, nt, b = nov('hljeb'); N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 9; L.new(tc.outputs['Object'], n.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0.32; e[0].color = (0.11, 0.035, 0.012, 1); e[1].position = 0.72; e[1].color = (0.62, 0.42, 0.24, 1); k = r.color_ramp.elements.new(0.52); k.color = (0.36, 0.15, 0.045, 1)
    L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.72
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 5; L.new(tc.outputs['Object'], n2.inputs['Vector'])
    u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.6; u.inputs['Distance'].default_value = 0.003; L.new(n2.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    return m


def materijali(vece=False):
    M = dict(
        orah=orah('orah', 'orah-zid.jpg', .62, 1.12), orah2=orah('orah_ostrvo', 'orah-ostrvo.jpg', .62, 1.12),
        kamen=kamen('kamen', 'kamen-1.png'), kamen2=kamen('kamen_ostrvo', 'kamen-2.png'),
        bronza=cist('bronza', (0.045, 0.036, 0.029), 0.38, 0.85, sum_r=0.05),
        korpus=cist('korpus', (0.020, 0.018, 0.017), 0.7),
        crno=cist('crno_staklo', (0.006, 0.006, 0.007), 0.045), crnomat=cist('crno_mat', (0.018, 0.018, 0.019), 0.42),
        celik=cist('celik', (0.42, 0.40, 0.37), 0.27, 1.0, sum_r=0.05), topao=cist('topla_bronza', (0.33, 0.235, 0.15), 0.26, 1.0, sum_r=0.04),
        zid=cist('zid', (0.735, 0.715, 0.68), 0.92, talas=0.10, talas_skala=5), plafon=cist('plafon', (0.80, 0.79, 0.77), 0.95), lajsna=cist('lajsna', (0.76, 0.745, 0.71), 0.55),
        pod=pbr('pod', 'oak_wood_planks', skala=0.42, sat=0.50, val=0.98, boja=(1.0, 0.965, 0.89), rough=(0.30, 0.62), nor=0.7),
        keramika=cist('keramika', (0.77, 0.74, 0.68), 0.32, sum_r=0.05, coat=0.15), keramika2=cist('keramika_tamna', (0.115, 0.095, 0.078), 0.55, sum_r=0.08),
        kafa=cist('kafa', (0.030, 0.012, 0.005), 0.12), staklo=staklo(), hljeb=hljeb_mat(), zavjesa=zavjesa_mat(),
        daska=pbr('daska', 'oak_wood_planks', skala=1.7, sat=0.95, val=0.80, rough=(0.45, 0.75), nor=0.3), lan=pbr('lan', 'rough_linen', skala=4.0, sat=0.0, val=1.0, boja=(0.80, 0.73, 0.62), rough=(0.8, 1.0), sheen=0.2),
        koza=cist('koza', (0.085, 0.045, 0.026), 0.46, sum_r=0.07, talas=0.05, talas_skala=60), list=cist('list', (0.055, 0.085, 0.032), 0.48), grana=cist('grana', (0.10, 0.065, 0.040), 0.8),
        limun=cist('limun', (0.70, 0.43, 0.035), 0.42, talas=0.25, talas_skala=260), ulje=cist('ulje', (0.23, 0.17, 0.02), 0.08),
        led=svijetli('led', (1.0, 0.70, 0.42), 17.0 if vece else 0.0), led2=svijetli('led_ostrvo', (1.0, 0.70, 0.42), 20.0 if vece else 0.0),
        sat=svijetli('sat', (0.75, 0.88, 1.0), 1.6),
    )
    if not vece:
        for k in ('led', 'led2'): M[k].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.82, 0.80, 0.76, 1)
    return M


# ---------- soba ----------
def soba(M, vece=False):
    c = col('SOBA'); S = SOBA; x0, x1, y1, h = S['x0'], S['x1'], S['y1'], S['h']
    d = Dio('pod', M['pod'], c, spojeno=True); d.kvadar(x0 - .35, x1 + .2, y1 - .2, .2, -.05, 0, grain=(0, 1, 0)); d.gotovo()
    z = Dio('zidovi', M['zid'], c, bevel=.003, spojeno=True)
    z.kvadar(x0 - .3, x1 + .2, 0, .2, 0, h + .1); z.kvadar(x1, x1 + .2, y1, .1, 0, h + .1); z.kvadar(x0 - .3, x1 + .2, y1 - .2, y1, 0, h + .1)
    z.kvadar(x0 - .3, x0, PRO[1], .1, 0, h + .1); z.kvadar(x0 - .3, x0, y1 - .1, PRO[0], 0, h + .1); z.kvadar(x0 - .3, x0, PRO[0], PRO[1], 2.48, h + .1)
    z.gotovo()
    p = Dio('plafon', M['plafon'], c, spojeno=True); p.kvadar(x0 - .3, x1 + .2, y1 - .2, .2, h, h + .1); p.gotovo()
    l = Dio('lajsna', M['lajsna'], c, bevel=.002); l.kvadar(x1 - .012, x1, y1, -.64, 0, .07); l.kvadar(x0, x0 + .012, PRO[1], -.0, 0, .07); l.gotovo()
    # prozor od poda do vrha, tri polja
    r = Dio('okvir', M['bronza'], c, bevel=.002); g = Dio('stakla', M['staklo'], c); n = 3; w = (PRO[1] - PRO[0]) / n; X = x0 - .17
    r.kvadar(X - .04, X + .04, PRO[0], PRO[1], 0, .055); r.kvadar(X - .04, X + .04, PRO[0], PRO[1], 2.425, 2.48)
    for i in range(n + 1):
        y = PRO[0] + i * w; a = .055 if i in (0, n) else .04
        r.kvadar(X - .038, X + .038, max(PRO[0], y - a), min(PRO[1], y + a), .055, 2.425)
    for i in range(n): g.kvadar(X - .012, X + .012, PRO[0] + i * w + .03, PRO[0] + (i + 1) * w - .03, .05, 2.43)
    r.gotovo(); g.gotovo()
    # zavjesa, skupljena uz daljni kraj prozora
    v, f, uv = [], [], []; k = 220; y0, y1z = -5.35, -4.55
    for i in range(k + 1):
        t = i / k; y = y0 + (y1z - y0) * t; a = .035 + .012 * math.sin(t * 9)
        for j in range(2):
            v.append((x0 + .13 + a * math.sin(t * 58 + .4 * math.sin(t * 13)) * (1 if j else .75), y + .012 * math.sin(t * 116), .012 if j == 0 else h - .03))
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k)]
    me = bpy.data.meshes.new('zavjesa'); me.from_pydata(v, [], f)
    for q in me.polygons: q.use_smooth = True
    o = bpy.data.objects.new('zavjesa', me); c.objects.link(o); me.materials.append(M['zavjesa'])


def pogled(vece=False, jacina=None):
    """Fotografija planina izvan prozora: vidi je kamera i odsjaj, ali ne osvjetljava sobu."""
    f = 'pogled-vece.png' if vece else 'pogled-jutro.png'; m, nt, b = nov('pogled'); N, L = nt.nodes, nt.links
    e = N.new('ShaderNodeEmission'); d = tx(nt, f, ext='EXTEND'); gm = N.new('ShaderNodeGamma'); gm.inputs[1].default_value = 1.0 if vece else 1.35; L.new(d.outputs[0], gm.inputs[0]); L.new(gm.outputs[0], e.inputs[0]); e.inputs[1].default_value = jacina if jacina is not None else (.55 if vece else 2.1); N.remove(b); L.new(e.outputs[0], N['Material Output'].inputs[0])
    # ploča stoji uspravno na x=-26, horizont slike (42% visine) je u visini očiju
    s, v = 62.0, 62.0 * 941 / 1672; x, z0 = -26.0, 1.4 - .42 * v; yc = 8.0
    me = bpy.data.meshes.new('pogled'); me.from_pydata([(x, yc - s / 2, z0), (x, yc + s / 2, z0), (x, yc + s / 2, z0 + v), (x, yc - s / 2, z0 + v)], [], [(0, 1, 2, 3)])
    u = me.uv_layers.new(name='UVMap')
    for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): u.data[i].uv = q
    o = bpy.data.objects.new('pogled', me); col('SOBA').objects.link(o); me.materials.append(m)
    o.visible_diffuse = False; o.visible_shadow = False


# ---------- kuhinja ----------
def uv_orah(p, n):
    if abs(n.x) > .7: return ((-(p.y + .6) if n.x < 0 else DUZ + p.y + .6) / DUZ, p.z / 2.4)
    if abs(n.z) > .7: return (p.x / DUZ, (p.z + p.y + .6) / 2.4)
    return (p.x / DUZ, p.z / 2.4)


def uv_kamen(p, n):
    """Radna ploča i zidna obloga su jedna tabla 3,2 x 1,8 m, presavijena na spoju."""
    if n.y < -.7 and p.y < -.3: return (p.x / 3.2, (.05 - (PL1 - p.z)) / 1.8)
    if abs(n.y) > .7: return (p.x / 3.2, (.67 + p.z - PL1) / 1.8)
    return (p.x / 3.2, (p.y + .67) / 1.8)


def uv_orah_o(p, n):
    if abs(n.x) > .7: return (p.y / 2.5, p.z / .92)
    return ((p.x - OST['x0']) / 2.5, p.z / .92)


def uv_kamen_o(p, n):
    if abs(n.x) > .7:
        a = PL1 - p.z
        return (((-a if p.x < 1.5 else 2.5 + a) + .35) / 3.2, (p.y + 2.9) / 1.8)
    if abs(n.y) > .7:
        s = (p.x - OST['x0'] + .35) / 3.2
        return (s, ((.2 if p.y < -2.2 else 1.15) + (p.z - PL1) * (1 if p.y < -2.2 else -1)) / 1.8)
    return ((p.x - OST['x0'] + .35) / 3.2, (p.y + 2.9) / 1.8)


FRONTOVI = []     # (oznaka, x0, x1, z0, z1, y) za crtež i za konfigurator


def kuhinja(M, ladica=0.0):
    c = col('KUHINJA'); FRONTOVI.clear()
    k = Dio('korpus', M['korpus'], c); k.kvadar(.004, 3.0, -.545, -.002, .09, .898); k.kvadar(3.0, 4.196, -.575, -.002, .09, VRH); k.gotovo()
    s = Dio('sokla', M['bronza'], c, bevel=.001); s.kvadar(0, DUZ, -.535, -.52, 0, .092); s.gotovo()
    z = Dio('zljeb', M['bronza'], c, bevel=.001)
    z.kvadar(0, 3.0, -.566, -.546, .855, .899)                                   # tamni žlijeb ispod ploče
    for a, b in ((0, .6), (2.1, 3.0)): z.kvadar(a + .002, b - .002, -.566, -.546, .455, .505)
    z.kvadar(3.583, 3.617, -.586, -.576, .095, VRH)                              # uspravni žlijeb između visokih
    z.gotovo()
    f = DioU('frontovi', M['orah'], c, uv_orah, bevel=.0009, seg=3)

    def front(oz, x0, x1, z0, z1, y=-.60, dub=.019, d=None, pom=0.0):
        FRONTOVI.append((oz, x0, x1, z0, z1, y)); (d or f).kvadar(x0 + F / 2, x1 - F / 2, y - pom, y + dub - pom, z0 + F / 2, z1 - F / 2)
    D0, D1 = .095, .862
    for oz, a, b in (('A', 0, .6), ('D', 2.1, 3.0)):
        front(oz + '1', a, b, D0, .465); front(oz + '2', a, b, .495, D1, pom=ladica if oz == 'D' else 0)
    front('B1', .6, 1.2, D0, D1); front('C1', 1.2, 1.65, D0, D1); front('C2', 1.65, 2.1, D0, D1)
    front('E1', 3.0, 3.585, D0, D1); front('E2', 3.0, 3.585, 1.459, VRH); front('G1', 3.615, 4.2, D0, D1); front('G2', 3.615, 4.2, D1, VRH)
    for oz, a, b in (('a', 0, .6), ('b', .6, 1.2), ('c1', 1.2, 1.65), ('c2', 1.65, 2.1), ('d1', 2.1, 2.55), ('d2', 2.55, 3.0)): front(oz, a, b, LIN, VRH, y=-.375)
    f.gotovo()
    b = DioU('bokovi', M['orah'], c, uv_orah, bevel=.0008)
    b.kvadar(-.019, 0, -.60, -.001, 0, PL0); b.kvadar(-.019, 0, -.375, -.001, LIN, VRH)
    b.kvadar(2.9985, 3.0, -.5995, -.001, PL1 - .03, VRH); b.kvadar(0, 2.998, -.354, -.052, LIN, LIN + .018); b.kvadar(0, 2.998, -.354, -.002, LIN + .02, VRH); b.gotovo()
    # LED profil, tik iza donje ivice frontova: to je „plava linija“ uveče
    a = Dio('led_profil', M['bronza'], c); a.kvadar(.0, 2.999, -.352, -.332, LIN - .003, LIN + .001); a.gotovo()
    a = Dio('led', M['led'], c); a.kvadar(.0, 2.999, -.350, -.336, LIN - .0125, LIN - .0032); a.gotovo()
    # kamen
    p = DioU('ploca', M['kamen'], c, uv_kamen, bevel=.0016, seg=3); p.kvadar(-.021, 2.998, -.622, -.0005, PL0, PL1); p = p.gotovo()
    q = DioU('obloga', M['kamen'], c, uv_kamen, bevel=.0006); q.kvadar(-.002, 2.998, -.0125, -.0005, PL1 + .0008, LIN + .002); q.gotovo()
    # sudopera ispod ploče i slavina
    rupa(p, 1.38, 1.92, -.515, -.125, .8, 1.0, r=.012)
    t = Dio('korito', M['celik'], c, bevel=.004); X0, X1, Y0, Y1, B = 1.372, 1.928, -.523, -.117, .70
    t.kvadar(X0, X1, Y0, Y1, B, B + .004); t.kvadar(X0, X0 + .004, Y0, Y1, B, PL0 - .0005); t.kvadar(X1 - .004, X1, Y0, Y1, B, PL0 - .0005); t.kvadar(X0, X1, Y0, Y0 + .004, B, PL0 - .0005); t.kvadar(X0, X1, Y1 - .004, Y1, B, PL0 - .0005); t.gotovo()
    sx, sy = 1.65, -.066
    okreni('slavina_stopa', [(0, 0), (.026, 0), (.026, .006), (.019, .009), (.019, .075), (.0135, .08), (.0135, .10), (0, .10)], M['topao'], c, (sx, sy, PL1))
    cijev('slavina', [(sx, sy, PL1 + .09), (sx, sy, 1.21), (sx, sy - .055, 1.30), (sx, sy - .13, 1.325), (sx, sy - .205, 1.29), (sx, sy - .235, 1.21), (sx, sy - .235, 1.165)], .0115, M['topao'], c)
    cijev('slavina_rucka', [(sx + .018, sy, PL1 + .048), (sx + .085, sy, PL1 + .066)], .0055, M['topao'], c, glatko=False)
    # rerna: crno staklo u stubu
    o = Dio('rerna', M['crno'], c, bevel=.0015); o.kvadar(3.003, 3.582, -.602, -.578, .8645, .8645 + .487); o.kvadar(3.003, 3.582, -.602, -.578, 1.3545, 1.4565); o.gotovo()
    o = Dio('rerna_lajsna', M['topao'], c, bevel=.0006); o.kvadar(3.003, 3.582, -.6035, -.6, 1.3495, 1.3535); o.gotovo()
    tc = bpy.data.curves.new('sat', 'FONT'); tc.body = '19:40' if M['led'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value else '07:10'; tc.size = .022; tc.align_x = 'CENTER'
    to = bpy.data.objects.new('sat', tc); to.location = (3.29, -.6032, 1.397); to.rotation_euler = (math.pi / 2, 0, 0); c.objects.link(to); tc.materials.append(M['sat'])
    # maska do plafona, sa sjenkom od 1 cm
    m = Dio('maska', M['zid'], c, bevel=.002, spojeno=True); m.kvadar(-.019, 3.0, -.36, -.001, VRH + .011, SOBA['h'] + .01); m.kvadar(3.0, 4.23, -.585, -.001, VRH + .011, SOBA['h'] + .01); m.gotovo()
    x = Dio('popuna', M['korpus'], c); x.kvadar(4.2, 4.219, -.575, -.55, 0, VRH); x.kvadar(0, 4.2, -.33, -.05, VRH, VRH + .012); x.gotovo()


def ostrvo(M):
    c = col('OSTRVO'); x0, x1, y0, y1 = OST['x0'], OST['x1'], OST['y0'], OST['y1']; yp = y0 + .29
    k = Dio('o_korpus', M['korpus'], c); k.kvadar(x0 + .021, x1 - .021, yp + .02, y1 - .056, .09, .898); k.gotovo()
    s = Dio('o_sokla', M['bronza'], c, bevel=.001); s.kvadar(x0 + .021, x1 - .021, yp + .05, yp + .065, 0, .09); s.kvadar(x0 + .021, x1 - .021, y1 - .085, y1 - .07, 0, .09); s.kvadar(x0 + .021, x1 - .021, y1 - .054, y1 - .034, .855, .899); s.gotovo()
    f = DioU('o_frontovi', M['orah2'], c, uv_orah_o, bevel=.0009, seg=3); n = 4; w = (x1 - x0 - .044) / n
    for i in range(n):
        a = x0 + .022 + i * w
        f.kvadar(a + F / 2, a + w - F / 2, yp, yp + .019, .0935, .896)                         # strana prema trpezi
        for z0, z1 in ((.0935, .465), (.495, .862)): f.kvadar(a + F / 2, a + w - F / 2, y1 - .034, y1 - .015, z0, z1)
    f.gotovo()
    p = DioU('o_kamen', M['kamen2'], c, uv_kamen_o, bevel=.0016, seg=3); p.kvadar(x0, x1, y0, y1, PL0, PL1)
    p.kvadar(x0, x0 + .02, y0, y1, 0, PL0 - .0002); p.kvadar(x1 - .02, x1, y0, y1, 0, PL0 - .0002); p.gotovo()
    h = Dio('ploca_kuvanje', M['crno'], c, bevel=.0014); h.kvadar(1.42, 2.20, -2.30, -1.79, PL1 + .0002, PL1 + .0046); h.gotovo()
    h = Dio('odvod', M['crnomat'], c, bevel=.002); h.kvadar(1.755, 1.865, -2.24, -1.85, PL1 + .0046, PL1 + .0088); h.gotovo()


def visilica(M):
    c = col('OSTRVO'); yc = -2.24
    b = Dio('visilica', M['bronza'], c, bevel=.003); b.kvadar(.95, 2.65, yc - .011, yc + .011, 1.76, 1.80); b.gotovo()
    b = Dio('visilica_led', M['led2'], c); b.kvadar(.96, 2.64, yc - .007, yc + .007, 1.7585, 1.7605); b.gotovo()
    for x in (1.15, 2.45): cijev('zica', [(x, yc, 1.80), (x, yc, SOBA['h'])], .0012, M['crnomat'], c, glatko=False); okreni('kapa', [(0, 0), (.03, 0), (.03, -.018), (0, -.018)], M['bronza'], c, (x, yc, SOBA['h']))


def stolica(M, x, y, rot):
    c = col('STOLICE'); z = .65
    e = bpy.data.objects.new('stolica', None); c.objects.link(e); e.location = (x, y, 0); e.rotation_euler = (0, 0, rot); D = []
    D.append(okreni('sjediste', [(0, z), (.165, z), (.183, z + .008), (.19, z + .024), (.187, z + .042), (.172, z + .055), (.13, z + .06), (0, z + .056)], M['koza'], c))
    D.append(okreni('prsten', [(.150, z - .02), (.172, z - .02), (.172, z - .001), (.150, z - .001), (.150, z - .02)], M['crnomat'], c))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; D.append(cijev('noga', [(.155 * math.cos(a), .155 * math.sin(a), z - .012), (.215 * math.cos(a), .215 * math.sin(a), .004)], .0085, M['crnomat'], c, glatko=False))
    r = .155 + .06 * (z - .24) / z; t = [(r * math.cos(2 * math.pi * i / 48), r * math.sin(2 * math.pi * i / 48), .24) for i in range(48)]; D.append(cijev('oslonac', t, .0075, M['topao'], c, glatko=False, zatvori=True))
    # nizak naslon
    t = [(.195 * math.cos(math.radians(a)), .195 * math.sin(math.radians(a)), z + .17) for a in range(200, 341, 5)]; D.append(cijev('naslon', t, .017, M['koza'], c))
    for a in (222, 318): D.append(cijev('drzac', [(.172 * math.cos(math.radians(a)), .172 * math.sin(math.radians(a)), z - .01), (.195 * math.cos(math.radians(a)), .195 * math.sin(math.radians(a)), z + .17)], .006, M['crnomat'], c, glatko=False))
    for o in D: o.parent = e


# ---------- tragovi života ----------
def solja(M, c, x, y, z, rot=0.0):
    okreni('tacna', [(0, .003), (.045, .003), (.068, .012), (.0705, .0135), (.069, .0155), (.046, .007), (0, .007)], M['keramika'], c, (x, y, z))
    okreni('solja', [(0, .008), (.024, .008), (.0245, .012), (.033, .028), (.0385, .050), (.0395, .066), (.0385, .0672), (.0372, .066), (.0362, .050), (.031, .030), (.022, .015), (0, .013)], M['keramika'], c, (x, y, z))
    okreni('kafa', [(0, .0555), (.0366, .0555)], M['kafa'], c, (x, y, z)); a = rot; R = lambda u, h: (x + u * math.cos(a), y + u * math.sin(a), z + h)
    cijev('drska', [R(.0375, .057), R(.056, .056), R(.059, .040), R(.047, .026), R(.0325, .026)], .0033, M['keramika'], c)


def hljeb(M, c, x, y, z, rot):
    import bmesh
    me = bpy.data.meshes.new('hljeb'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1.0)
    from mathutils import noise
    for v in bm.verts:
        p = v.co.copy(); s = 1 + .05 * noise.noise(p * 2.1) + .018 * noise.noise(p * 7)
        q = Vector((p.x * .148 * s, p.y * .066 * s, max(-.028, p.z * .056 * s)))
        if p.z > .15:                                              # tri zareza po kori
            for k in (-.075, -.005, .065):
                d = abs((q.x - k) - q.y * .55); q.z -= .0085 * math.exp(-(d / .006) ** 2) * min(1, (p.z - .15) * 2.2); q.z += .004 * math.exp(-((d - .013) / .007) ** 2) * p.z
        v.co = q
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('hljeb', me); o.location = (x, y, z + .028); o.rotation_euler = (0, 0, rot); c.objects.link(o); me.materials.append(M['hljeb'])


def grancice(M, c, x, y, z, n=7, sjeme=3):
    """Maslinove grančice u vazi."""
    r = random.Random(sjeme); V, Fc = [], []
    for i in range(n):
        a = 2 * math.pi * i / n + r.uniform(-.4, .4); h = r.uniform(.30, .50); nag = r.uniform(.10, .26); T = []
        for j in range(7):
            t = j / 6; T.append(Vector((x + math.cos(a) * nag * t ** 1.5 + r.uniform(-.006, .006), y + math.sin(a) * nag * t ** 1.5 + r.uniform(-.006, .006), z + h * t - .06 * t * t)))
        cijev('grana', T, .0016, M['grana'], c)
        for j in range(26):
            t = r.uniform(.28, 1.0) * 6; k = min(5, int(t)); P = T[k].lerp(T[k + 1], t - k); sm = (T[k + 1] - T[k]).normalized()
            b = r.uniform(0, 6.28); side = (sm.cross(Vector((math.cos(b), math.sin(b), .3)))).normalized(); d = (sm * .55 + side).normalized(); w = d.cross(Vector((r.uniform(-1, 1), r.uniform(-1, 1), 1))).normalized(); L = r.uniform(.035, .058); W = L * .11; g = len(V)
            nn = d.cross(w); V.extend([P, P + d * L * .35 + w * W + nn * .001, P + d * L * .35 - w * W + nn * .001, P + d * L * .7 + w * W * .85, P + d * L * .7 - w * W * .85, P + d * L - nn * .003]); Fc.extend([(g, g + 1, g + 2), (g + 1, g + 3, g + 4, g + 2), (g + 3, g + 5, g + 4)])
    me = bpy.data.meshes.new('listovi'); me.from_pydata([tuple(v) for v in V], [], Fc)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('listovi', me); c.objects.link(o); me.materials.append(M['list'])


def zivot(M, vece=False):
    c = col('ZIVOT'); z = PL1 + .0002
    d = Dio('daska_hljeb', M['daska'], c, bevel=.004); d.kvadar(-.20, .20, -.115, .115, 0, .018, grain=(1, 0, 0)); d = d.gotovo(); d.location = (2.62, -2.30, z); d.rotation_euler = (0, 0, .16)
    hljeb(M, c, 2.60, -2.29, z + .018, .24)
    solja(M, c, 1.12, -2.42, z, -.6)
    k = Dio('krpa', M['lan'], c, bevel=.002); k.kvadar(-.12, .12, -.085, .085, 0, .007); k.kvadar(-.118, .119, -.083, .082, .0072, .0135); k = k.gotovo(); k.location = (2.27, -2.50, z); k.rotation_euler = (0, 0, -.22)
    # na radnoj ploči uz zid
    okreni('daska_okrugla', [(0, 0), (.146, 0), (.15, .004), (.15, .016), (.146, .02), (0, .02)], M['daska'], c, (.36, -.074, z + .150), rot=(math.radians(80), 0, 0))
    d = Dio('daska_uska', M['orah'], c, bevel=.004); d.kvadar(-.085, .085, -.009, .009, 0, .34, grain=(0, 0, 1)); d = d.gotovo(); d.location = (.52, -.085, z); d.rotation_euler = (math.radians(-10), 0, 0)
    okreni('vaza', [(0, 0)] + meko([(.040, 0), (.050, .004), (.066, .030), (.075, .075), (.066, .122), (.040, .157), (.027, .180), (.0285, .203), (.0275, .206), (.0255, .203), (.024, .180), (.030, .158)]) + [(0, .15)], M['keramika'], c, (2.76, -.21, z)); grancice(M, c, 2.76, -.21, z + .17)
    okreni('cinija', [(0, 0)] + meko([(.048, 0), (.054, .006), (.10, .035), (.128, .072), (.1265, .0745), (.124, .072), (.096, .040), (.05, .016)]) + [(0, .014)], M['keramika2'], c, (2.36, -.27, z))
    for i, (a, b, h) in enumerate(((-.040, .012, .052), (.036, .034, .052), (.012, -.042, .054), (.0, .008, .098))):
        o = okreni('limun', [(0, -.040), (.005, -.039), (.012, -.033), (.024, -.020), (.029, 0), (.024, .020), (.012, .033), (.006, .040), (0, .042)], M['limun'], c, (2.36 + a, -.27 + b, z + h)); o.rotation_euler = (1.35 + i * .3, i * 1.1, i * 2.0)
    okreni('boca', [(0, 0), (.031, 0), (.033, .004), (.033, .150), (.0315, .160), (.028, .170), (.020, .181), (.0145, .192), (.0125, .205), (.012, .235), (.0145, .237), (.0145, .247), (0, .247)], M['ulje'], c, (.17, -.13, z)); okreni('cep', [(0, .247), (.010, .247), (.010, .264), (0, .264)], M['grana'], c, (.17, -.13, z))


# ---------- svjetlo ----------
def svjetlo(vece=False, sunce=1.0, nebo_j=None):
    c = col('SVJETLO')
    p = bpy.data.lights.new('portal', 'AREA'); p.shape = 'RECTANGLE'; p.size = PRO[1] - PRO[0]; p.size_y = 2.4; p.cycles.is_portal = True
    o = bpy.data.objects.new('portal', p); o.location = (SOBA['x0'] - .32, sum(PRO) / 2, 1.24); o.rotation_euler = Vector((1, 0, 0)).to_track_quat('-Z', 'Z').to_euler(); c.objects.link(o)
    if vece:
        w = bpy.context.scene.world or bpy.data.worlds.new('vece'); bpy.context.scene.world = w; w.use_nodes = True
        b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.10, .19, .42, 1); b.inputs[1].default_value = 1.0 if nebo_j is None else nebo_j
        if not b.outputs[0].links: w.node_tree.links.new(b.outputs[0], (w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')).inputs[0])
        # ugrađena spot svjetla, prigušena
        for x, y, w in ((.35, -1.25, 14), (3.6, -1.25, 20), (.75, -3.35, 34), (1.85, -3.35, 34), (2.95, -3.35, 34), (.6, -5.6, 30), (3.2, -5.6, 30)):
            s = bpy.data.lights.new('spot', 'SPOT'); s.energy = w; s.color = (1, .74, .48); s.spot_size = math.radians(82); s.spot_blend = .8; s.shadow_soft_size = .03
            o = bpy.data.objects.new('spot', s); o.location = (x, y, SOBA['h'] - .01); c.objects.link(o)
        return
    nebo('autumn_hill_view_4k.exr', 200, 1.0 if nebo_j is None else nebo_j)
    # nebo osvjetljava sobu, ali se ne odslikava: u odsjajima se vidi slika planina. Inače nebo, koje ta slika ne zaklanja, sprži pod uz prozor
    w = bpy.context.scene.world; w.cycles_visibility.glossy = False
    s = bpy.data.lights.new('sunce', 'SUN'); s.energy = 7.0 * sunce; s.angle = math.radians(.7); s.color = (1.0, .86, .70)
    o = bpy.data.objects.new('sunce', s); o.rotation_euler = Vector((1.0, .52, -.46)).to_track_quat('-Z', 'Y').to_euler(); c.objects.link(o)


KAD = {   # poz, cilj, mm, omjer, pomak objektiva x, y
    'siroko': ((2.55, -6.75, 1.36), (2.55, 0, 1.36), 29, 16 / 9, -.175, -.020),
    'telefon': ((2.02, -7.0, 1.34), (2.02, 0, 1.34), 23.6, 1 / 2, .0, .03),
    'detalj': ((.10, -1.95, 1.34), (2.35, -.35, .80), 42, 16 / 9, 0, 0),
    'ladica': ((1.55, -1.70, 1.52), (2.60, -.55, .72), 34, 16 / 9, 0, 0),
    'zid': ((2.10, -3.35, 1.30), (2.10, 0, 1.24), 24, 16 / 9, 0, 0),
}


def snimatelj(ime, f=5.6, fokus=None):
    poz, cilj, mm, om, sx, sy = KAD[ime]; o = kamera(ime, poz, cilj, mm, fokus=fokus, f=f); o.data.shift_x = sx; o.data.shift_y = sy
    return o, om


def crtez(cam, sirina, visina):
    """Tačke modela u koordinatama slike (0..1, y naniže), za plavu liniju i crtež preko fotografije."""
    from bpy_extras.object_utils import world_to_camera_view as w
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = sirina, visina; bpy.context.view_layer.update()
    def P(x, y, z): q = w(s, cam, Vector((x, y, z))); return [round(q.x, 5), round(1 - q.y, 5)]
    R = lambda x0, x1, z0, z1, y: [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]
    return dict(omjer=sirina / visina, linija=[P(-1.3, 0, LIN), P(DUZ, 0, LIN)], kota=[P(0, 0, LIN + .14), P(DUZ, 0, LIN + .14)],
                frontovi=[dict(id=o, t=R(a, b, c, d, y), naZidu=R(a, b, c, d, 0)) for o, a, b, c, d, y in FRONTOVI],
                ploca=dict(prednja=R(-.02, 3.0, PL0, PL1, -.622), naZidu=R(0, 3.0, PL0, PL1, 0)), sirine=[dict(cm=int(round(SIR[i] * 100)), t=[P(IVX[i], 0, .02), P(IVX[i + 1], 0, .02)]) for i in range(6)],
                rerna=dict(t=R(3.003, 3.582, .8645, 1.4565, -.602), naZidu=R(3.0, 3.585, .862, 1.459, 0)))
