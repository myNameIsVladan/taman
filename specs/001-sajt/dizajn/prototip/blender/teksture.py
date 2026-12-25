# Slaže četiri lista oraha u jednu tablu za cio zid (4,20 x 2,40 m) i jednu za ostrvo (2,5 x 0,92 m). Spojevi padaju na ivice frontova.
import os, numpy as np
from PIL import Image
T = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../izvor/teksture'))
L = [np.asarray(Image.open(os.path.join(T, f'orah-{i}.png')).convert('RGB')).astype(np.float32) for i in (1, 2, 3, 4)]
cilj_m, cilj_s = L[0].mean((0, 1)), L[0].std((0, 1))
def sredi(a):   # ista boja i kontrast na svim listovima, bez sporih prelaza svjetline po visini i širini
    a = (a - a.mean((0, 1))) / a.std((0, 1)) * cilj_s + cilj_m
    niz = a.mean(1).mean(1); niz = np.convolve(np.pad(niz, 200, mode='edge'), np.ones(401) / 401, 'valid'); a = a - (niz - niz.mean())[:, None, None] * 0.8
    return np.clip(a, 0, 255)
L = [sredi(a) for a in L]; h, w = L[0].shape[:2]; pm = h / 2.40                      # tačaka po metru
def uzmi(a, sir, od=0.0): x = int(od * pm); n = int(round(sir * pm)); assert x + n <= a.shape[1], (x + n, a.shape); return a[:, x:x + n]
zid = np.concatenate([uzmi(L[0], 1.2), uzmi(L[1], 0.9), uzmi(L[2], 0.9), uzmi(L[3], 1.2)], 1)
Image.fromarray(zid.astype(np.uint8)).save(os.path.join(T, 'orah-zid.jpg'), quality=95, subsampling=0)
v = int(0.92 * pm); g = [L[1][-v:, :], L[2][:v, :]]; ost = np.concatenate([uzmi(g[0], 1.25), uzmi(g[1], 1.25)], 1)
Image.fromarray(ost.astype(np.uint8)).save(os.path.join(T, 'orah-ostrvo.jpg'), quality=95, subsampling=0)
print('orah-zid', zid.shape, 'orah-ostrvo', ost.shape, 'prosjek', cilj_m.round())
