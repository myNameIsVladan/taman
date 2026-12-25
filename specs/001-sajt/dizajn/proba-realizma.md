# Proba realizma

**Status:** potvrđena 2026-12-25. Vladan je odgovorio „Izgleda stvarno“, pa rad na sajtu ide dalje. Brzinu na pravom telefonu i izbor načina za uvod nije naveo.

## Šta se probava

1. **3D uživo:** jedan zid od oraha koji se slaže prema dužini, ladica koja se otvara, tri fronta.
2. **Uvod na skrol** na tri načina: (a) render, (b) render sa Codex doradom, (c) Kling.

## 3D uživo: šta je izmjereno

| Šta | Rezultat |
|---|---|
| Orah na suncu | render 176/130/101, uživo 176/127/95 |
| Orah u sjenci | render 70/41/24, uživo 71/42/25 |
| Kamen u sjenci | render 126/111/100, uživo 146/126/112 (uživo malo svjetliji) |
| Brzina | 75 sličica u sekundi na GTX 1650, prozor 1440×810 |
| Preuzimanje | oko 1,8 MB podataka i slika + 0,8 MB koda prije sažimanja |
| Dužina zida | 2,70–4,20 m, korak 5 cm; provjereno 4,20 i 3,35 |

Boje su mjerene na uporedivim, ne istim mjestima u kadru, pa su orijentacija, a ne tačna razlika.

**Nije provjereno:** pravi telefon. Širina 390 px je gledana u pregledaču na računaru, sa njegovom grafičkom karticom.

## Kako radi

- Svjetlo prazne sobe je izračunato unaprijed u Blenderu, a kuhinja se gradi iz mjera i stoji u tom svjetlu. Zato raspored može da se mijenja.
- Sunce je pravo i baca sjenke kroz isti prozor kao u renderu.
- Dok se kamera pomjera, slika je brza. Kad stane, za oko sekundu se dotjera: glatke ivice i meke sjenke.

## Uvod

- Linije, crtež i mjere su projektovani iz modela, pa leže tačno na renderu.
- Veče se otvara iz plave linije koja stane na mjesto LED trake i ostane kao svjetlo. Bez teksta, kako koncept traži.
- Slike za računar su ukupno oko 200 KB, bez krupnog kadra.

## Codex dorada: mjerenje

| Kadar | Srednji pomak ivica | 90% polja do | Polja preko 3 px |
|---|---|---|---|
| Jutro 1920×1080 | 1,5 px | 2,2 px | 7% |
| Veče 1920×1080 | 1,1 px | 2,2 px | 8% |
| Krupni kadar 1920×1080 | 2,7 px | 6,1 px | 28% |
| Telefon jutro 900×1800 | 0,5 px | 1,0 px | 1% |
| Telefon veče 900×1800 | 0,7 px | 1,4 px | 0% |
| Kontrola (render samo umanjen) | 0,4 px | 1,0 px | 0% |

- Broj, širina i raspored frontova su isti. Dobitak je na orahu, koži, hljebu i večernjem svjetlu.
- Krupni kadar je najviše pomjeren: slavina ima drugačiji vrh, a spojevi frontova su malo pomaknuti. U uvodu to ne smeta, jer se taj kadar ne preklapa ni sa jednim drugim.
- Na telefonu je dorađeno jutro osjetno toplije od praznog zida i oraha koji ostaju render.
- Mane: cifre na satu rerne nijesu čitljive, šara kamena iza sudopere je drugačija, a najveća slika koju alat daje je 1672×941.

## Otvoreno

- [x] Ponovljeni jutarnji kadrovi i krupni kadar; ubačeni u uvod i pregledani na 1440×810.
- [x] Kadrovi za telefon sa širim uglom; uvod pregledan na 390×844 u pregledaču na računaru.
- [x] Codex dorada krupnog kadra i telefona; ubačena u uvod i pregledana na 390×844 i 1440×810.
- [ ] Kling: `prototip/dorada/kling.md`, čeka odobrenje kredita.
- [ ] Pregled na Vladanovom telefonu: `node posluzi.mjs 4650 <Wi-Fi adresa računara>`, pa `uzivo.html?brzina` (ispisuje brzinu).
