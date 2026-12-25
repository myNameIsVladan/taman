# Uporedi sliku uživo sa renderom iste kuhinje: razlika boje (ΔE 1976 u Lab) po površinama.
import json, os, sys
import numpy as np
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__)); IZL = os.path.join(D, 'izlaz')
tab = np.asarray(Image.open(os.path.join(D, '../../public/3d/boje.png')).convert('RGB')).astype(np.float64)


def kroz_tabelu(c):
    c = np.clip((np.log2(np.maximum(c, 1e-6) / .18) + 8) / 14, 0, 1) * 31; a = np.floor(c).astype(int); b = np.minimum(a + 1, 31); f = c - a; r = 0
    if tab.shape[0] != 32: raise SystemExit('tabela nije 1024 x 32')
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                R, G, Bl = (b if i else a)[..., 0], (b if j else a)[..., 1], (b if k else a)[..., 2]; t = (f[..., 0] if i else 1 - f[..., 0]) * (f[..., 1] if j else 1 - f[..., 1]) * (f[..., 2] if k else 1 - f[..., 2])
                r = r + tab[31 - G if OKR else G, Bl * 32 + R] * t[..., None]
    return r


def lab(c):
    c = c / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92) @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / np.array([.9505, 1, 1.089]); f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


# zelena osa tabele: crna je dolje ili gore, zavisno od toga kako je slika upisana
OKR = tab[0, 0].sum() > tab[-1, 0].sum()
for ime in sys.argv[1:]:
    O = json.load(open(os.path.join(IZL, ime + '.json'))); a = np.fromfile(os.path.join(IZL, ime + '.f32'), np.float32).reshape(360, 640, 3).astype(np.float64)
    r = kroz_tabelu(a * np.array(O['izlaganje'])); u = np.asarray(Image.open(os.path.join(IZL, ime + '-uzivo.png')).convert('RGB')).astype(np.float64)
    Image.fromarray(np.vstack([u, r]).clip(0, 255).astype(np.uint8)).save(os.path.join(IZL, ime + '-par.png'))
    P = lambda x: x.reshape(18, 20, 32, 20, 3).mean((1, 3)); L1, L2 = lab(P(u)), lab(P(r)); dE = np.sqrt(((L1 - L2) ** 2).sum(-1))
    # van sobe je render crn, a pogled kroz prozor nije ista slika: ta polja se ne porede
    lin = P(a * np.array(O['izlaganje'])).mean(-1); ima = (P((r.sum(-1, keepdims=True) > 24) * np.ones(3)).min(-1) > .98) & (lin < 1.6); dE, L1, L2 = dE[ima], L1[ima], L2[ima]
    print(f'{ime:10} ΔE sredina {dE.mean():.1f}  medijana {np.median(dE):.1f}  90% {np.percentile(dE, 90):.1f}  svjetlina {(L1 - L2)[..., 0].mean():+.1f}  a {(L1 - L2)[..., 1].mean():+.1f}  b {(L1 - L2)[..., 2].mean():+.1f}  polja {ima.sum()} od {ima.size}')
