#!/bin/bash
# Red čekanja: svaki argument je jedan render ("kadar sirina uzoraka ..."), pa razvijanje. Čeka tuđi Blender.
cd "$(dirname "$0")"
for a in "$@"; do
  R="${a%%|*}"; Z="${a##*|}"
  powershell -NoProfile -ExecutionPolicy Bypass -File pusti.ps1 -Skripta render_taman.py -Arg "$R"
  powershell -NoProfile -ExecutionPolicy Bypass -File pusti.ps1 -Skripta razvij.py -Arg "$Z" -Graf 0 -Mem 2000
done
