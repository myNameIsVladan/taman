# Koliko memorije troši ovaj proces i koliko je ostalo sistemu (Windows, u MB)
import ctypes
from ctypes import wintypes as w
class PMC(ctypes.Structure):
    _fields_ = [('cb', w.DWORD), ('pf', w.DWORD)] + [(n, ctypes.c_size_t) for n in ('pws', 'ws', 'a', 'b', 'c', 'd', 'commit', 'vrh')]
class MSX(ctypes.Structure):
    _fields_ = [('len', w.DWORD), ('load', w.DWORD)] + [(n, ctypes.c_ulonglong) for n in ('tp', 'ap', 'tpf', 'apf', 'tv', 'av', 'ave')]
def moja():
    p = PMC(); p.cb = ctypes.sizeof(p); f = ctypes.windll.psapi.GetProcessMemoryInfo; f.argtypes = [w.HANDLE, ctypes.POINTER(PMC), w.DWORD]
    k = ctypes.windll.kernel32.GetCurrentProcess; k.restype = w.HANDLE; f(k(), ctypes.byref(p), p.cb); return p.commit >> 20, p.vrh >> 20
def slobodno():
    m = MSX(); m.len = ctypes.sizeof(m); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.apf >> 20
def javi(t): a, b = moja(); print(f'MEM {t}: {a} MB (vrh {b}), slobodno {slobodno()}', flush=True)

def straza(najmanje=350):
    """Prekida ovaj render čim sistemu ponestane memorije, da ne obori tuđe programe. Izlaz 3 = pokušaj kasnije."""
    import threading, time, os
    def prati():
        while True:
            time.sleep(0.7)
            if slobodno() < najmanje: print('PREKID memorija', slobodno(), 'moja', moja(), flush=True); os._exit(3)
    threading.Thread(target=prati, daemon=True).start()
if __name__ == '__main__':      # python memorija.py <MB> : čeka dok toliko nije slobodno dva puta zaredom
    import sys, time
    treba, dobro, t0 = int(sys.argv[1]), 0, time.time()
    while dobro < 2:
        dobro = dobro + 1 if slobodno() >= treba else 0; time.sleep(3)
        if time.time() - t0 > 14400: sys.exit(1)
