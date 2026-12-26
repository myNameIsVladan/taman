# Model podataka: Taman

> Uz `plan.md`. Nema baze ni naloga. Sve mjere su cijeli centimetri, cijene cijeli evri. Oblik podataka provjerava zod.

## 1. Kuhinja
Jedini podatak koji kupac pravi. Živi u memoriji stranice, u njegovom uređaju i u linku.

| Polje | Vrijednosti | Pravilo |
|---|---|---|
| `v` | broj verzije zapisa, sada 1 | nepoznata verzija → poruka i početna kuhinja |
| `oblik` | `zid`, `L`, `U`, `paralelna`, `ostrvo` | mora stati u prostor (FR-031) |
| `prostor` | `sirina` 150–600, `dubina` 150–800, `visina` 230–300 | glavni zid je uvijek zid 0 |
| `otvori[]` | `vrsta` (vrata, prozor), `zid` 0–3, `od`, `sirina`, za prozor i `parapet`, `visina` | ne preklapaju se i ne izlaze iz zida |
| `voda`, `struja` | `zid`, `od` | na zidu gdje stoji kuhinja |
| `nizovi[]` | vidi *Niz* | po jedan za svaki zid ili ostrvo koje oblik koristi |
| `izbor` | front, otvaranje, radna ploča, zidna obloga, sudopera, slavina, svjetlo, pod, boja zida, ambijent | samo stavke iz ponude firme |
| `uredjaji` | `klasa` 1–3, spisak vrsta, `uCijeni` | uređaji su poseban red koji se isključuje |
| `polazna` | jedna od šest kuhinja ili prazno | za povratak i naslov |

**Niz**: `mjesto` (zid 0–3 ili ostrvo), `pocetak`, `duzina`, `donji[]`, `gornji[]`.
Zbir širina u `donji` i popune jednak je `duzina` (FR-012). Isto važi za `gornji`, gdje se računa i praznina ispred prozora.

**Element**: `id`, `vrsta`, `sirina`.

| Vrsta | Gdje | Širine |
|---|---|---|
| ladice, vrata | donji, ostrvo | 30, 40, 45, 50, 60, 80, 90 |
| sudopera | donji, ostrvo | 60, 80, 90 |
| mašina za suđe | donji | 45, 60 |
| ploča sa rernom, ploča | donji, ostrvo | 60, 80, 90 |
| visoki: frižider, rerna, ostava | donji (cijela visina) | 60 |
| ugaoni | donji, gornji | 90 × 90 |
| viseći, napa | gornji | 30–90, napa 60 i 90 |
| popuna, praznina | oba | 1–29; praznina prati prozor ili visoki element |

**Stanja:** započeta → složena → provjerena (nema upozorenja). Stanje se računa, ne upisuje se.
**Istorija:** posljednjih 50 stanja u memoriji, za „Vrati“ i „Ponovi“. Povlačenje jedne linije je jedan korak.

## 2. Šta se računa iz kuhinje
Jedna kuhinja, jedan račun. Ekran, PDF, poređenje i savjetnik dobijaju iste rezultate iz istih funkcija.

- **Raspored u prostoru**: položaj svakog elementa, zone otvaranja vrata i ladica, prolazi.
- **Upozorenja**: `pravilo`, `elementi`, `mjesto`, `tekst`, `ispravka` (ili uputstvo ako ispravke nema).
- **Spisak elemenata**: vrsta, širina, komada.
- **Cijena**: stavke, uređaji posebno, raspon ±10% na 50 €, tri izbora sa najvećom razlikom.
- **Nacrti**: tlocrt i izgled svakog zida kao SVG.
- **Svjetlo sobe**: zavisi samo od `prostor`, `otvori` i boja zida i poda (R1).

## 3. Pravila kuhinje
| Oznaka | Pravilo iz speca | „Ispravi“ radi |
|---|---|---|
| P1 | vrata, ladice i uređaji se ne sudaraju | pomjeranje ili popuna 5 cm uz ugao i zid |
| P2 | prolaz najmanje 100 cm | uže ili pomjereno ostrvo; ako ne staje, uputstvo |
| P3 | 40 cm između ploče i sudopere | zamjena mjesta ili element od 40 cm |
| P4 | ploča nije uz visoki element ni uz zid | zamjena mjesta |
| P5 | mašina odmah uz sudoperu | pomjeranje mašine |
| P6 | širina u rasponu za tu vrstu (`DOZVOLJENE`); slaganje samo predlaže standardne, ostatak popuna | ponovno slaganje niza |

Ispravka se prihvata samo ako poslije nje nema nijednog novog upozorenja (FR-044).

## 4. Ponuda i podešavanje firme
Fajlovi u `src/firma/`, jedno mjesto za sve (FR-100). Provjeravaju se prije builda; nepotpuno podešavanje prekida build i ispisuje šta nedostaje (FR-102).

- **Firma**: ime, logo (SVG), boja linije (kontrast prema papiru najmanje 4,5:1), kontakt, adresa sajta.
- **Materijal**: `id`, ime na oba jezika, vrsta, nivo cijene, opis na oba jezika, slike uzorka, podaci za 3D, da li je u ponudi.
- **Uređaj i oprema**: vrsta, klasa, mjere, cijena.
- **Cjenovnik**: cijena po vrsti i širini elementa, množilac fronta, radna ploča po metru, obloga po metru, okov, svjetlo, montaža, širina raspona.
- **Šest kuhinja**: puna `Kuhinja` za svaku, ime, opis, kadrovi, svjetlo iz Blendera.

## 5. AI potrošnja (server)
Jedan fajl `/podaci/ai.json`:

| Polje | Opis |
|---|---|
| `mjesec` | npr. `2026-12`; novi mjesec poništava brojače (FR-083) |
| `potroseno`, `rezervisano` | u milionitim dijelovima dolara |
| `dan`, `so` | sol se mijenja svakog dana |
| `posjetioci` | otisak → broj slika, poruka, čitanja slike i plaćenih neuspjeha za taj dan; briše se sutradan. Poslije 6 plaćenih neuspjeha staje se do sutra |

Bez poruka, fotografija, adresa i imena. Neuspio poziv vraća rezervaciju i ne računa se posjetiocu (FR-085).

## 6. Čuvanje u uređaju kupca
`localStorage`: posljednja kuhinja i jezik. Ništa lično (P9). Ako je čuvanje isključeno, sajt radi, samo ne nudi nastavak.
