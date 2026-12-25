# Fontovi za sajt (woff2 po dijelovima) i jedan spojen TTF po debljini za PDF. python izrada/fontovi.py
import os, shutil
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools.subset import Subsetter, Options

K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
I = os.path.join(K, 'node_modules/@fontsource/sofia-sans-semi-condensed/files')
O = os.path.join(K, 'public/fontovi')
os.makedirs(O, exist_ok=True)
ZNACI = ''.join(chr(c) for c in range(0x20, 0x7F)) + 'čćšžđČĆŠŽĐ€–—„“”’…×·−±²°½'
for d in (400, 600, 700):
    dijelovi = []
    for p in ('latin', 'latin-ext'):
        izvor = os.path.join(I, f'sofia-sans-semi-condensed-{p}-{d}-normal.woff2')
        shutil.copy(izvor, os.path.join(O, f'sofia-{p}-{d}.woff2'))
        f = TTFont(izvor)
        f.flavor = None
        t = os.path.join(O, f'_{p}.ttf')
        f.save(t)
        dijelovi.append(t)
    if d != 600:
        f = Merger().merge(dijelovi)
        o = Options()
        o.layout_features = ['kern']
        o.notdef_outline = True
        s = Subsetter(o)
        s.populate(text=ZNACI)
        s.subset(f)
        for n in f['name'].names:
            if n.nameID in (1, 16):
                n.string = 'Sofia Sans Semi Condensed'
        izlaz = os.path.join(O, f'pdf-{d}.ttf')
        f.save(izlaz)
        fali = [z for z in ZNACI if ord(z) not in f.getBestCmap()]
        print(d, os.path.getsize(izlaz) // 1024, 'KB', 'fali:', [hex(ord(z)) for z in fali])
    for t in dijelovi:
        os.remove(t)
