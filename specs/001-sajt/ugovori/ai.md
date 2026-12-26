# Ugovor: AI rute

Zajedničko: `POST`, samo sa iste adrese (provjera `Origin`), odgovor JSON, `Cache-Control: no-store`. Poruke i fotografije se ne upisuju nigdje, ni u dnevnik servera. Ključ se nikad ne vraća.

## `POST /api/slika`
`multipart/form-data`: `fotografija` (JPEG, najviše 1536 px po dužoj strani, 3 MB), `kuhinja` (JPEG slika iz 3D-a; izostaje kad uređaj nema 3D), `zapis` (kuhinja), `jezik`, `saglasnost=da`, a po želji i `uzor` (JPEG slika kuhinje koja se kupcu sviđa; tada ide ona, a `kuhinja` izostaje).

Pregledač prije slanja smanji i ponovo zapiše fotografiju, čime nestaju lokacija i ostali skriveni podaci (FR-081). Server to provjeri i odbija fotografiju koja ih još ima. Tekst zahtjeva sastavlja server iz `zapis`, nikad od slobodnog teksta kupca.

Odgovor 200: `{ "slika": "<webp, base64>", "preostalo": 1 }`

## `POST /api/prepoznaj`
`multipart/form-data`: `slika` (JPEG, iste granice), `saglasnost=da`, `duzina` (cio broj cm, 180–600, najduži zid; izostaje kad je kupac ne zna).

Odgovor 200: `{ "zapis": "…", "iznova": false, "bezDijela": false, "cijela": true, "odsjeceno": false, "priblizno": ["boja"], "preostalo": 4 }`
- `iznova`: raspored sa slike nije mogao da ostane; `bezDijela`: dio kuhinje je izostavljen; `cijela`: vidi li se kuhinja cijela; `odsjeceno`: na ivici slike viri dio koji nije složen; `priblizno`: polja za koja u katalogu nema dobre zamjene.
- AI vraća samo vrste elemenata, širine i oznake; server slaže kuhinju i provjerava pravila (FR-087).

## `POST /api/savjetnik`
`{ "poruke": [{ "ko": "kupac" | "savjetnik", "tekst": "…" }], "zapis": "…", "jezik": "me" | "en" }`; cio razgovor do 20 stavki, zadnja je kupčeva, a njegove su do 500 znakova.

Odgovor 200:
```json
{ "tekst": "…", "prijedlozi": [{ "naziv": "…", "razlog": "…", "zapis": "…", "cijena": [6200, 7600] }], "preostalo": 8 }
```
- AI vraća samo oznake iz kataloga i izmjene; server od njih pravi kuhinju, provjerava pravila i računa cijenu (FR-091, FR-092). Prijedlog koji ne prođe se odbacuje; ako nijedan ne prođe, odgovor kaže da takva kuhinja ne staje i zašto.
- Cijene i mjere koje AI napiše u tekstu se uklanjaju.
- Pitanje van teme → kratko vraćanje na kuhinju. Struja, voda i gas → upućivanje na majstora (FR-093).

## Greške
`{ "greska": "<oznaka>", "kada": "<datum, ako se zna>" }`; rečenicu za kupca bira stranica, na njegovom jeziku.

| Oznaka | HTTP | Kad | Kupac dobija |
|---|---|---|---|
| `bez_saglasnosti` | 400 | nema saglasnosti | povratak na saglasnost |
| `zahtjev` | 400 | tuđi sajt ili neispravni podaci | opšta poruka |
| `nije_soba` | 422 | na fotografiji nema prostora | razlog, pokušaj se ne računa |
| `nije_kuhinja` | 422 | na slici kuhinje nema kuhinje | isto |
| `odbijeno` | 422 | OpenAI odbije sadržaj | isto |
| `losa_slika` | 422 | nije slika, prevelika, ima skrivene podatke | razlog, pokušaj se ne računa |
| `dnevni_limit` | 429 | 2 slike, 10 poruka ili 5 čitanja | kada može ponovo; gotov tekst zahtjeva i slika kuhinje |
| `mjesecni_limit` | 503 | dostignuto 10 $ | isto, i datum ponovnog uključenja |
| `ai_nedostupan` | 503 | nema ključa, greška ili predugo čekanje (90 s slika, 20 s poruka) | razlog i put bez AI-ja, ne računa se |

Bez ključa u podešavanju sajt radi, a AI dijelovi odmah nude gotov tekst zahtjeva i put kroz četiri koraka (FR-094).

## `GET /api/stanje`
`{ "slike": 2, "poruke": 10, "citanja": 5, "ukljuceno": true, "kada": "<datum>", "mjesecni": true }` (`mjesecni` samo kad je mjesečni limit pun): preostalo za tog posjetioca, da stranica limit pokaže prije slanja. Koristi se i kao provjera da kontejner radi.
