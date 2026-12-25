# Provjera kvaliteta speca: Taman, sajt za kuhinje po mjeri

> Svrha: da spec bude dovoljno jasan za dizajn i plan. Kvačica znači da je SPEC
> dobar, ne da je nešto napravljeno.
> Provjereno: 2026-12-25

## Sadržaj
- [x] Nema tehnologija (framework, baza, jezik, API) u specu
- [x] Fokus na vrijednosti za korisnika/vlasnika
- [x] Razumljivo nekome ko nije programer (i klijentu)
- [x] Svi obavezni odjeljci popunjeni

## Potpunost
- [x] Nema preostalih oznaka [TREBA RAZJASNITI]
- [x] Svaki zahtjev je provjerljiv i jednoznačan
- [x] Kriterijumi uspjeha su mjerljivi i bez tehnologije
- [x] Svaka priča ima scenarije prihvatanja
- [x] Granični slučajevi navedeni
- [x] Obim jasno ograničen (Van obima popunjeno)
- [x] Pretpostavke i zavisnosti navedene

## Spremnost
- [x] Svaki FR je pokriven bar jednim scenarijem prihvatanja
- [x] Priče pokrivaju glavne tokove
- [x] Ništa iz speca ne protivrječi briefu ni ustavu

## Bilješke
- Svih 16 funkcija iz početnog opisa ima svoj zahtjev. Upit i zakazivanje su samo prikaz, kako je odlučeno u briefu.
- Iz koncepta su ušla četiri dodatka za prvu verziju: prilagođavanje firmi, „gdje ide novac“, „šta staje“ i poređenje dvije verzije.
- Novi brojevi koje brief nije imao, pa ih Vladan potvrđuje uz spec: raspon cijene ±10% [P8], dužina zida 150–600 cm i visina 230–300 cm [P7], samo pravougaone prostorije, 3 minuta do dva prijedloga (SC-001), jedan radni dan za demo nove firme (SC-008).
- Uvod: koncept kaže oko četiri ekrana, a potvrđena proba ima oko pet i po. Spec dozvoljava četiri do šest; tačna dužina se bira u dizajnu.
- Zavisi od drugih: majstor za pravila i cijene [P5], ključ za AI koji pravi Vladan (tek za US8 i US9), logo i cjenovnik stvarne firme (tek za US10).
- Brzina na pravom telefonu (NFR-003) još nije izmjerena.
