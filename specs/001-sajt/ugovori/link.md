# Ugovor: link kuhinje

`https://<adresa>/<jezik>/<stranica>#k=<zapis>`

- `jezik`: prazno za crnogorski, `en` za engleski.
- `zapis`: verzija zapisa (jedan znak), pa sažeta kuhinja u base64url. Do 300 znakova za svaku od šest kuhinja.
- Isti zapis otvara istu kuhinju na oba jezika (SC-007).
- U zapisu nema ličnih podataka (FR-062). Dio iza `#` se ne šalje serveru.
- Poređenje: `#k=<prva>&d=<druga>`.

| Slučaj | Ponašanje |
|---|---|
| oštećen ili prekratak zapis | poruka „Ovaj link nije potpun“, dugme za početnu kuhinju |
| starija verzija zapisa | otvara se ono što može, uz poruku šta nije preneseno |
| novija nepoznata verzija | ista poruka |
| materijal više nije u ponudi | zamjena iz iste grupe, uz poruku šta je zamijenjeno |
| mjere van granica | ne otvara se, ista poruka kao za oštećen zapis |

Stara verzija zapisa se i dalje čita. Test čuva po jedan primjer svake verzije.

| Verzija | Razlika |
|---|---|
| 1 | vrsta donjeg elementa u 4 bita |
| 2 (od 26. 12. 2026.) | vrsta donjeg elementa u 5 bita, zbog novih elemenata; ostalo isto |

Redoslijed vrsta u `DONJI` i `GORNJI` je dio zapisa: nove se dodaju samo na kraj.
