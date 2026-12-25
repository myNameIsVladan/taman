# blender -b --factory-startup -P render_taman.py -- <kadar> <sirina> <uzoraka> [vece] [prazno] [cpu] [ime=] [ladica=0.4] [sunce=1] [nebo=1] [prag=0.02] [mem=900]
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import taman as T
from alat import *
from memorija import straza, javi
arg = sys.argv[sys.argv.index('--') + 1:]
par = dict(a.split('=', 1) for a in arg if '=' in a); kadar, sirina, uz = arg[0], int(arg[1]), int(arg[2]); vece = 'vece' in arg
straza(int(par.get('mem', 900))); T.ocisti()
M = T.materijali(vece); T.soba(M, vece); T.pogled(vece, float(par['pogled']) if 'pogled' in par else None)
if 'prazno' not in arg:
    T.kuhinja(M, float(par.get('ladica', 0)))
if 'prazno' not in arg and 'zidna' not in arg:
    T.ostrvo(M); T.zivot(M, vece)
    for x, r in ((1.18, 3.2), (1.84, 3.0), (2.50, 3.25)): T.stolica(M, x, -2.86, r)
T.svjetlo(vece, float(par.get('sunce', 1)), float(par['nebo']) if 'nebo' in par else None)
cam, om = T.snimatelj(kadar, float(par.get('f', 5.6)), float(par['fokus']) if 'fokus' in par else None)
v = int(round(sirina / om / 2) * 2); podesi(sirina, v, uz, prag=float(par.get('prag', 0.02)))
s = bpy.context.scene
if 'cpu' in arg:
    s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 4
if 'zidna' in arg:
    os.makedirs(os.path.join(OUT, 'crtez'), exist_ok=True); json.dump(T.crtez(cam, sirina, v), open(os.path.join(OUT, 'crtez', kadar + '.json'), 'w'))
javi('scena'); renderuj(cam, par.get('ime', kadar) + '.png'); javi('kraj')
