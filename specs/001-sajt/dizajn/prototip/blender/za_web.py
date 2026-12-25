# Priprema podatke za 3D uživo i slike uvoda. python za_web.py uzivo | uvod
import os, sys, json, colorsys, numpy as np
from PIL import Image
P = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); S = os.path.join(P, 'renderi', 'sirovo'); T = os.path.abspath(os.path.join(P, '../../../../izvor/teksture')); O = os.path.join(P, 'web', 'uzivo'); os.makedirs(O, exist_ok=True)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
def u8(a): return np.clip(a * 255 + np.random.default_rng(1).random(a.shape) , 0, 255).astype(np.uint8)
def sazmi(a, w, h):                       # površinsko smanjivanje, linearno
    H, W = a.shape[:2]; k = H // h, W // w; a = a[:k[0] * h, :k[1] * w]; return a.reshape(h, k[0], w, k[1], 3).mean((1, 3))
def loge(a): return (np.log2(np.maximum(a, 1e-6) / .18) + 7.5) / 13.0
def pisi_bin(a, ime): np.ascontiguousarray(a[::-1]).astype(np.float16).tofile(os.path.join(O, ime)); print(ime, a.shape, os.path.getsize(os.path.join(O, ime)) // 1024, 'KB')
def web(a, ime, q): Image.fromarray(a).save(os.path.join(O, ime), quality=q, method=6); print(ime, a.shape, os.path.getsize(os.path.join(O, ime)) // 1024, 'KB')
if sys.argv[1] == 'uzivo':
    n = '-vece' if 'vece' in sys.argv else ''
    p = np.load(os.path.join(S, f'pano{n}.npy')).astype(np.float32); H, W = p.shape[:2]; web(u8(loge(p)), f'soba{n}.webp', 92)
    if W >= 4096: web(u8(loge(sazmi(p, 2560, 1280) if W % 2560 == 0 else np.asarray([np.asarray(Image.fromarray(p[..., c]).resize((2560, 1280), Image.LANCZOS)) for c in range(3)]).transpose(1, 2, 0))), f'soba-m{n}.webp', 80)
    else: web(u8(loge(p)), f'soba-m{n}.webp', 78)
    m = sazmi(p, 512, 256); pisi_bin(np.roll(m, -128, 1), f'okolina{n}.bin')
    f = os.path.join(S, 'pano-sunce.npy')
    a = m if n else np.maximum(m - sazmi(np.load(f).astype(np.float32), 512, 256), m * .03); web(u8(loge(a)), f'soba-amb{n}.webp', 90)
    for i, (w, h) in dict(front=(86, 50), gore=(86, 50), zid=(86, 50), ploca=(86, 56), pod=(86, 112)).items():
        if not os.path.exists(os.path.join(S, f'sv-{i}-sve{n}.npy')): print('NEMA', i); continue
        a = np.load(os.path.join(S, f'sv-{i}-sve{n}.npy')).astype(np.float32)
        if not n: a = np.maximum(a - np.load(os.path.join(S, f'sv-{i}-sunce.npy')).astype(np.float32), a.min() * .5)
        a = sazmi(a, w, h); k = np.pad(a, ((2, 2), (2, 2), (0, 0)), mode='edge'); a = np.mean([k[2 + y:2 + y + h, 2 + x:2 + x + w] for y in (-2, -1, 0, 1, 2) for x in (-2, -1, 0, 1, 2)], 0); pisi_bin(a, f'sv-{i}{n}.bin')
    if not n:
        o = lin(np.asarray(Image.open(os.path.join(T, 'orah-zid.jpg'))).astype(np.float32) / 255); v = o.max(-1, keepdims=True); o = np.clip(v - (v - o) * 1.12, 0, 1) * .62; Image.fromarray(u8(srgb(o))).resize((2048, 1170), Image.LANCZOS).save(os.path.join(O, 'orah.webp'), quality=84, method=6)
        # pod: isti hrast kao u Blenderu (zasićenost .50, svjetlina .98, topli ton)
        d = lin(np.asarray(Image.open(os.path.join(T, '../polyhaven/tex/oak_wood_planks_diff.jpg')).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float32) / 255); v = d.max(-1, keepdims=True); d = (v - (v - d) * .50) * .98 * np.array([1, .965, .89]); Image.fromarray(u8(srgb(d))).save(os.path.join(O, 'pod.webp'), quality=82, method=6)
        k = lin(np.asarray(Image.open(os.path.join(T, 'kamen-1.png')).convert('RGB')).astype(np.float32) / 255); v = k.max(-1, keepdims=True); k = v - (v - k) * .8; Image.fromarray(u8(srgb(k))).resize((1536, 864), Image.LANCZOS).save(os.path.join(O, 'kamen.webp'), quality=84, method=6)
        Image.open(os.path.join(P, 'renderi', 'boje.png')).convert('RGB').save(os.path.join(O, 'boje.png'), optimize=True)
    print('ukupno', sum(os.path.getsize(os.path.join(O, f)) for f in os.listdir(O)) // 1024, 'KB')
elif sys.argv[1] == 'uvod':
    U = os.path.join(P, 'web', 'uvod'); os.makedirs(U, exist_ok=True); R = os.path.join(P, 'renderi')
    for k, sir in (('siroko', 1920), ('telefon', 900)):
        j = os.path.join(R, 'crtez', k + '.json')
        if os.path.exists(j): open(os.path.join(U, k + '.json'), 'w', encoding='utf-8').write(open(j, encoding='utf-8').read())
        for n in ('prazno', 'zidna', 'vece', 'jutro', 'vece-b', 'jutro-b', 'zidna-b'):
            f = os.path.join(R, f'{k}-{n}.png')
            if os.path.exists(f): im = Image.open(f).convert('RGB'); im.save(os.path.join(U, f'{k}-{n}.webp'), quality=82, method=6); print(k, n, im.size, os.path.getsize(os.path.join(U, f'{k}-{n}.webp')) // 1024, 'KB')
    for n in ('detalj', 'detalj-b'):
        f = os.path.join(R, n + '.png')
        if os.path.exists(f): Image.open(f).convert('RGB').save(os.path.join(U, n + '.webp'), quality=82, method=6); print(n, os.path.getsize(os.path.join(U, n + '.webp')) // 1024, 'KB')
