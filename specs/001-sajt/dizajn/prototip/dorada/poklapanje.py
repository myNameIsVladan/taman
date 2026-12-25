# Koliko je AI pomjerio ivice u odnosu na render: python poklapanje.py <render.png> <dorada.png> <izlaz.png>
# Dorada se dovede na veličinu rendera, nađe se jedan zajednički pomak, pa se po poljima mjeri ostatak (u pikselima rendera).
import sys, numpy as np
from PIL import Image
a = Image.open(sys.argv[1]).convert('L'); b0 = Image.open(sys.argv[2]).convert('RGB'); W, H = a.size
s = max(W / b0.width, H / b0.height); b = b0.resize((round(b0.width * s), round(b0.height * s)), Image.LANCZOS); x, y = (b.width - W) // 2, (b.height - H) // 2; b = b.crop((x, y, x + W, y + H))
def iv(i): g = np.asarray(i, np.float32); gy, gx = np.gradient(g); m = np.hypot(gx, gy); return m / (m.mean() * 4 + 1e-6)
def pomak(p, q):
    w = np.outer(np.hanning(p.shape[0]), np.hanning(p.shape[1])); F = np.fft.rfft2((p - p.mean()) * w) * np.conj(np.fft.rfft2((q - q.mean()) * w)); F /= np.abs(F) + 1e-3 * np.abs(F).max()
    r = np.fft.irfft2(F, s=p.shape); k = np.unravel_index(r.argmax(), r.shape); d = [k[i] - p.shape[i] if k[i] > p.shape[i] // 2 else k[i] for i in (0, 1)]; return d[1], d[0], float(r.max() / (r.std() + 1e-9))
A, B = np.clip(iv(a), 0, 1), np.clip(iv(b.convert('L')), 0, 1); dx, dy, c = pomak(A, B); print('zajednicki pomak', dx, dy, 'px')
B2 = np.roll(B, (dy, dx), (0, 1)); N = 160; o = []
for j in range(0, H - N + 1, N // 2):
    for i in range(0, W - N + 1, N // 2):
        p, q = A[j:j + N, i:i + N], B2[j:j + N, i:i + N]
        if p.mean() < .05: continue
        u, v, k = pomak(p, q)
        if k > 9: o.append((float(np.hypot(u, v)), i, j, u, v))
r = np.array([z[0] for z in o]); print('polja', len(r), 'srednje %.2f' % r.mean(), 'p90 %.1f' % np.percentile(r, 90), 'najvise %.1f' % r.max(), '| preko 3 px: %d%%' % round((r > 3).mean() * 100)); print('najgora', [tuple(round(k, 1) for k in z) for z in sorted(o, reverse=True)[:5]])
Image.fromarray(np.roll(np.asarray(b), (dy, dx), (0, 1))).save(sys.argv[3])
