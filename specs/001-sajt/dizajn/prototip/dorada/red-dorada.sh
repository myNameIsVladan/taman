#!/bin/bash
# Čeka da se kadar izrenderuje (noviji od ovog reda), pa ga daje Codexu na doradu i mjeri poklapanje.
cd "$(dirname "$0")"; touch .pocetak
ceka() { for i in $(seq 1 1440); do [ "../renderi/$1.png" -nt .pocetak ] && sleep 4 && return 0; sleep 5; done; echo "NEMA $1"; return 1; }
radi() { python - "$1" "$2" <<'P'
import sys; t=open('dorada.txt',encoding='utf-8').read().replace('{SPISAK}',sys.argv[2].replace('\\n','\n')); open(f'zahtjev-{sys.argv[1]}.txt','w',encoding='utf-8',newline='\n').write(t)
P
codex exec --skip-git-repo-check -s workspace-write - < "zahtjev-$1.txt" > "zahtjev-$1.log" 2>&1; echo "codex $1 izlaz $?"; }
if ceka detalj; then cp ../renderi/detalj.png .; radi 2 "- detalj.png -> detalj-b.png (close view of the countertop, tap, bowl of lemons and walnut drawers, morning sun)"; [ -f detalj-b.png ] && python poklapanje.py detalj.png detalj-b.png ../renderi/detalj-b.png; fi
if ceka telefon-vece; then
  # slika je 1:2, a alat daje oko 9:16: sa strane se doda ogledalo ivice, koje se poslije odsiječe
  python - <<'P'
import numpy as np; from PIL import Image
for n in ('jutro','vece'):
    a=np.asarray(Image.open(f'../renderi/telefon-{n}.png').convert('RGB')); Image.fromarray(np.pad(a,((0,0),(56,56),(0,0)),mode='reflect')).save(f'telefon-{n}.png')
P
  radi 3 "- telefon-jutro.png -> telefon-jutro-b.png (PORTRAIT, morning, low sun from the left)\n- telefon-vece.png -> telefon-vece-b.png (PORTRAIT, evening, warm light strip under the wall cabinets, dusk outside)"
  for n in jutro vece; do [ -f telefon-$n-b.png ] && python poklapanje.py ../renderi/telefon-$n.png telefon-$n-b.png ../renderi/telefon-$n-b.png; done
fi
