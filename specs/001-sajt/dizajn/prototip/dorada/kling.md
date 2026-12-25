# Kling: način (c) za uvod

**Status:** nije pokrenuto. Pokreće Vladan na svom nalogu, tek kad odobri broj kredita.

## Tri klipa, po 5 sekundi, 1080p, bez zvuka

| # | Početna slika | Krajnja slika | Šta se dešava |
|---|---|---|---|
| 1 | `siroko-prazno.png` | `siroko-zidna.png` | kuhinja se sastavi uz zid, od poda naviše |
| 2 | `siroko-zidna.png` | `detalj.png` | kamera priđe radnoj ploči i slavini |
| 3 | `siroko-vece.png` | `siroko-jutro.png` | noć pređe u jutro |

Slike su u `../renderi/`.

## Krediti

Prema više nezvaničnih vodiča, klip od 5 s u 1080p bez zvuka (model 3.0) troši oko 40 kredita. Tri klipa su onda **oko 120**, a sa po jednim ponavljanjem **oko 240**. Da li početna i krajnja slika mijenjaju cijenu nije potvrđeno: mjerodavan je broj koji Kling pokaže prije dugmeta za pravljenje.

## Zahtjevi (engleski)

**1.** Fixed camera on a tripod, no camera movement at all. An empty sunlit room. Walnut kitchen cabinets, drawers and wall units assemble calmly against the back wall from the floor upwards, piece by piece, each sliding into its exact place and stopping. Morning sunlight stays the same. No people, no hands, no text.

**2.** Slow, smooth, steady camera move towards the countertop, tap and stone backsplash. Nothing in the kitchen moves or changes shape. Natural morning light, realistic interior film. No people, no text.

**3.** Fixed camera on a tripod, no camera movement at all. Time passes from evening to morning: the light strip under the wall cabinets fades out, daylight grows in the window and warm sunlight slides across the cabinets and floor. Furniture, stools and objects do not move. No people, no text.

**Ne želimo (negative):** camera shake, warped cabinet lines, extra drawers, extra handles, changing number of doors, flicker, people, text, logo.

## Provjera

Prvi i zadnji kadar svakog klipa mjere se prema renderu (`poklapanje.py`). Klip u kome se promijeni broj frontova ili ivica ode više od nekoliko piksela ne ulazi u uvod.
