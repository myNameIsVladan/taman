#!/bin/bash
# Kadrovi za telefon, priprema za Codex (slici 1:2 se dodaju ogledala ivica do 9:16), pa nova panorama sobe za 3D uživo
cd "$(dirname "$0")"; O="mem=1200 prag=0.02"; J="eks=1.35 wb=5700"; V="eks=1.7 sjaj=0.12"
bash red.sh "telefon 900 176 ime=telefon-jutro $O|telefon-jutro $J" "telefon 900 200 vece ime=telefon-vece $O|telefon-vece $V" "telefon 900 144 prazno ime=telefon-prazno $O|telefon-prazno $J" "telefon 900 176 zidna ime=telefon-zidna $O|telefon-zidna $J"
cd ../dorada; python - <<'P'
import numpy as np; from PIL import Image
for n in ('jutro','vece'):
    a=np.asarray(Image.open(f'../renderi/telefon-{n}.png').convert('RGB')); Image.fromarray(np.pad(a,((0,0),(56,56),(0,0)),mode='reflect')).save(f'telefon-{n}.png')
P
cd ../blender; P() { powershell -NoProfile -ExecutionPolicy Bypass -File pusti.ps1 -Skripta podloga.py -Arg "$1" -Mem "$2"; }
rm -f ../renderi/sirovo/pano.npy; P "pano 4096 96 mem=1000" 3000; [ -f ../renderi/sirovo/pano.npy ] || P "linearno pano mem=1000" 4500
python za_web.py uzivo
