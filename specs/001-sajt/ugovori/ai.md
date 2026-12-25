# Ugovor: AI rute

Zajedničko: `POST`, samo sa iste adrese (provjera `Origin`), odgovor JSON, `Cache-Control: no-store`. Poruke i fotografije se ne upisuju nigdje, ni u dnevnik servera. Ključ se nikad ne vraća.

## `POST /api/slika`
`multipart/form-data`: `fotografija` (JPEG, najviše 1536 px po dužoj strani, 3 MB), `kuhinja` (JPEG slika iz 3D-a), `zapis` (kuhinja), `jezik`, `saglasnost=da`.

Pregledač prije slanja smanji i ponovo zapiše fotografiju, čime nestaju lokacija i ostali skriveni podaci (FR-081). Server to provjeri i odbija fotografiju koja ih još ima. Tekst zahtjeva sastavlja server iz `zapis`, nikad od slobodnog teksta kupca.

Odgovor 200: `{ "slika": "<webp, base64>", "preostalo": 1 }`

## `POST /api/savjetnik`
`{ "poruke": [{ "ko": "kupac" | "savjetnik", "tekst": "…" }], "zapis": "…", "jezik": "me" | "en" }`; do 10 poruka, svaka do 500 znakova.

Odgovor 200:
```json
{ "tekst": "…", "prijedlozi": [{ "naziv": "…", "razlog": "…", "zapis": "…", "cijena": [6200, 7600] }], "preostalo": 8 }
```
- AI vraća samo oznake iz kataloga i izmjene; server od njih pravi kuhinju, provjerava pravila i računa cijenu (FR-091, FR-092). Prijedlog koji ne prođe se odbacuje; ako nijedan ne prođe, odgovor kaže da takva kuhinja ne staje i zašto.
- Cijene i mjere koje AI napiše u tekstu se uklanjaju.
- Pitanje van teme → kratko vraćanje na kuhinju. Struja, voda i gas → upućivanje na majstora (FR-093).

## Greške
`{ "greska": "<oznaka>", "poruka": "<za kupca>", "kada": "<datum, ako se zna>" }`

| Oznaka | HTTP | Kad | Kupac dobija |
|---|---|---|---|
| `bez_saglasnosti` | 400 | nema saglasnosti | povratak na saglasnost |
| `losa_slika` | 422 | nije slika, prevelika, nije prostor | razlog, pokušaj se ne računa |
| `dnevni_limit` | 429 | 2 slike ili 10 poruka | kada može ponovo; gotov tekst zahtjeva i slika kuhinje |
| `mjesecni_limit` | 503 | dostignuto 10 $ | isto, i datum ponovnog uključenja |
| `ai_nedostupan` | 503 | nema ključa, greška ili predugo čekanje (90 s slika, 20 s poruka) | razlog i put bez AI-ja, ne računa se |

Bez ključa u podešavanju sajt radi, a AI dijelovi odmah nude gotov tekst zahtjeva i put kroz četiri koraka (FR-094).

## `GET /api/stanje`
`{ "slike": 2, "poruke": 10, "ukljuceno": true }`: preostalo za tog posjetioca, da stranica limit pokaže prije slanja. Koristi se i kao provjera da kontejner radi.
