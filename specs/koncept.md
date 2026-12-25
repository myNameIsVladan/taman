# Koncept: „Plava linija“

> Status: odobren 2026-12-24
> Odluke iz pitanja su u `brief.md`, uzori u `reference.md`, skica uvoda u `skica-uvoda.svg`.

## 1. Ideja
Prije nego što okači prvi element, majstor zategne konac sa plavom kredom, pusti ga i na zidu ostane ravna plava linija. Od nje se mjeri sve ostalo. Tu počinje svaka kuhinja po mjeri, a nijedan sajt iz referenci to ne pokazuje.

Ta linija vodi cijeli sajt:
- u uvodu je **prva mjera** na praznom zidu, pa donja ivica visećih elemenata na crtežu, a uveče **LED svjetlo** na istom mjestu
- u konfiguratoru je **alat**: povuče se da se zid produži, i na njoj piše mjera
- između stranica je **prelaz**: linija pukne preko ekrana i ispod nje se otvori sljedeća

Plava kreda je i boja brenda. Uz orah je suprotna i svježa, i odvaja nas od crno-zlatnih i bež luksuznih sajtova. Koristi se samo za ono što se mjeri, bira ili pomjera.

Svjetlo sajta prati dan, kako je dogovoreno, ali je ovdje u drugom planu. Tako se ovaj demo jasno razlikuje od montažnih kuća, gdje je dan glavna ideja.

## 2. Ime: Taman
Izabrano 2026-12-24. Taman znači ni manje ni više, tačno koliko treba, dakle „po mjeri“ u riječi koju svi koriste. Prateća rečenica: „Taman za vaš zid.“ (prijedlog, potvrđuje se u dizajnu).

Razmatrana su i imena Pedalj, Dlan, Nadohvat, Sklad i Potaman.

Provjera: brza pretraga nije našla firmu za kuhinje sa ovim imenom. Domeni taman.me, .rs i .com su zauzeti; za demo to nije važno, jer se šalje kao link. Registar firmi i žigovi nisu provjereni, pa se to radi prije svake stvarne upotrebe imena.

## 3. Uvod u pet kadrova
| # | Kadar | Šta se desi na skrol | Tekst |
|---|---|---|---|
| 1 | Prazan stan, jutro, planine kroz prozor | konac pukne, na zidu ostane plava linija i mjera 4,20 m | „Prvo povučemo liniju.“ |
| 2 | Crtež na zidu u prirodnoj veličini | iz linije se iscrtaju elementi sa širinama 60 i 90 | „Onda crtamo oko vaših navika.“ |
| 3 | Orah i kamen, izbliza | materijal puni crtež od poda naviše; god teče preko svih frontova; ploča sjedne svojom težinom | „Jedno stablo, bez prekida.“ |
| 4 | Veče | sunce ode, linija se upali kao LED | bez teksta |
| 5 | Sljedeće jutro: cijela kuhinja sa ostrvom, šolja kafe i hljeb | kamera se povuče nazad | dva broja: 4,20 m i „od 9.000 €“, dugme „Napravite svoju“ |

- Prva slika i dugme „Napravite svoju“ vide se odmah, bez čekanja na animaciju.
- Uvod je dug oko četiri ekrana i može da se preskoči.
- Uz isključene animacije u telefonu ili računaru, prikazuju se tri mirne slike.

## 4. Struktura sajta
1. **Početna**, šest cjelina:
   1. uvod
   2. **Odakle krećete?** Tri ulaza: „Znam svoje mjere“, „Hoću gotovu kuhinju“, „Ne znam šta želim“ (rečenica koja se dopunjava: „Želim kuhinju koja je…“)
   3. **šest kuhinja** u istoj razmjeri i kadru, da se vidi koliko je koja velika
   4. **ladica**: presjek, mehanizam, otvaranje, pa pogled odozgo na ono što je unutra
   5. **materijali**: tačka na kuhinji otvara uzorak
   6. **od mjere do montaže**: koraci, pa upit
2. **Kuhinje:** svih šest, filteri nivo, oblik i dužina. Stranica kuhinje: kadrovi, klizač jutro–veče, prije/poslije, mjere, cijena, „Krenite od ove“.
3. **Napravite svoju:** konfigurator.
4. **Materijali:** prekidač Prostor / Mreža; svaki uzorak se vidi izbliza, u kuhinji i u ruci. „Dodajte u moju kuhinju.“
5. **Kako radimo:** mjerenje, nacrt, izrada, montaža; šta radi kupac, a šta firma.
6. **Moja kuhinja:** sažetak po stavkama, cijena, PDF, link, prikaz upita i termina mjerenja.

## 5. Konfigurator
**Dva ulaza, ista kuhinja.** Četiri koraka daju dva prijedloga (povoljniji i sa više ladica), a gotova kuhinja se odmah prilagodi unijetoj dužini zida.

| Korak | Šta korisnik radi | Šta sajt radi |
|---|---|---|
| 1. Oblik | dodirne crtež: jedan zid, L, U, paralelna, ostrvo | pokaže samo oblike koji staju |
| 2. Zidovi | povuče plavu liniju ili upiše mjeru; doda vrata i prozor | nudi tipične mjere stana ako korisnik ne zna svoje |
| 3. Oprema | izabere klasu uređaja i da li ide mašina, stub ili mikrotalasna | rezerviše širine |
| 4. Voda i struja | dodirne zid gdje su | složi kuhinju i kaže šta je pomjerio i zašto |

**Ekran na računaru:** kuhinja preko cijelog ekrana, tlocrt u uglu kao navigacija, izbori desno, cijena stalno dolje desno.
**Ekran na telefonu:** kuhinja u gornjoj polovini, izbori u donjoj, cijena stalno pri vrhu. Element se dodirne, pa pomjeri strelicama ili zamijeni; na telefonu nema finog prevlačenja.

**Provjera kuhinje.** Upozorenje se vidi na samom mjestu, uz jedno dugme „Ispravi“. Početna pravila, koja majstor treba da potvrdi:
- vrata i ladice se ne sudaraju međusobno, sa zidom ni sa ručicom rerne
- prolaz između dva reda najmanje 100 cm
- ploča za kuvanje i sudopera imaju radni prostor između sebe, najmanje 40 cm
- ploča nije uz sam visoki ormar ili zid
- mašina za suđe je uz sudoperu
- standardne širine elemenata su 30, 40, 45, 50, 60, 80 i 90 cm, a ostatak se rješava popunom

## 6. Dodatni prijedlozi
**Za prvu verziju:**
- **Prilagođavanje firmi:** ime, logo, boja linije, materijali i cjenovnik su u jednoj datoteci. Isti demo tako brzo postane sajt firme kojoj ga pokazuješ. Za prodaju je ovo najkorisniji dodatak.
- **Gdje ide novac:** dodir na cijenu pokaže tri izbora koji je najviše mijenjaju, npr. „Radna ploča u dekoru kamena umjesto kamena: −1.200 €“.
- **Šta staje:** otvorena ladica pokaže stvarne predmete i broj, npr. „12 tanjira i 6 šerpi“.
- **Dvije verzije jedna pored druge:** link se pošalje ukućanima, oni promijene šta hoće i vrate svoj link. Bez naloga i bez čuvanja podataka.

**Kasnije:** kuhinja u stvarnoj veličini kroz kameru telefona, mjerenje kamerom, spisak za krojenje, panel za firmu, uzorci na kućnu adresu.

## 7. Pokret
- Kreće se samo ono što se kreće i u stvarnosti: ladica klizi, vrata se okreću, ploča sjeda. Ništa ne lebdi i ne iskače.
- Ladica se zatvara kao prava: brzo, pa mekano na kraju.
- Jedan glavni pokret odjednom. Prelaz između stranica traje do pola sekunde.
- Iz detalja u cjelinu: krupni kadar materijala se širi dok ne postane kuhinja.

## 8. Izgled
- **Podloga:** jutarnja krečna bijela sa malo hladne sive; ka kraju stranice topli mrak. Konfigurator ostaje svijetao.
- **Boja:** plava kreda, jedina jaka boja. Sve ostalo dolazi iz materijala na slikama.
- **Slova:** jedno mirno pismo bez serifa sa punim č, ć, š, ž, đ; brojevi jednake širine, kao kote na crtežu. Tačno pismo se bira u dizajnu, na pravim naslovima.
- **Raspored:** uz fotografiju idu najviše jedna rečenica i dva broja. Tekst nikad preko šarenog dijela slike.
- **Izbjegavamo:** zlatne ukrase, kurziv u drugom redu naslova, kartice sa ikonicama, staklene zamućene panele i rečenice tipa „gdje se dizajn susreće sa životom“.

## 9. Tehnika
**Jedan model, tri upotrebe.** Svaka kuhinja se modeluje u Blenderu u stvarnim mjerama. Iz istog modela dolaze kadrovi za uvod, slike za kuhinje i 3D za konfigurator.

| Dio | Rješenje | Zašto |
|---|---|---|
| Uvod | niz unaprijed napravljenih kadrova vezan za skrol | fotografski izgled i na slabijem telefonu |
| Šest kuhinja | 3D sa unaprijed izračunatim svjetlom za jutro i veče, plus renderi | isti postupak kao Ardela, koja sa njim staje u 13,5 MB |
| Sopstvena kuhinja | elementi se prave u kodu iz mjera; svjetlo i meke sjenke uživo | raspored je slobodan, pa se svjetlo ne može pripremiti unaprijed |
| Završna slika | na računaru se slika dotjera kad se kamera zaustavi; na telefonu AI slika iz 3D prikaza, u okviru limita | realan izgled na kraju, bez servera za render |

- *Zamijenjeno odobrenim planom 2026-12-25: Astro, three.js bez Reacta i Vladanov server umjesto Next.js-a, React Three Fibera i Vercela (`001-sajt/plan.md`, O1 i O6).*
- **Osnova:** Next.js, TypeScript, Tailwind sa tokenima, three.js preko React Three Fibera, GSAP, Vercel. Verzije se potvrđuju u planu.
- **Dotjerivanje slike u pregledaču** ide preko biblioteke `three-gpu-pathtracer` (MIT, još u ranoj verziji 0.0.31). Ako proba ne bude dobra, ostaje AI slika.
- **Tri načina za uvod**, isti kadar i ista kuhinja: (a) render, (b) render sa Codex doradom, (c) Kling između ključnih kadrova. Slike (b) i (c) se mjere prema modelu, jer AI može da pomjeri ivicu ili promijeni broj ladica.
- **Čuvanje:** cijela kuhinja je zapisana u linku. Nema baze ni naloga; QR kod prenosi rad sa računara na telefon i obrnuto.
- **PDF:** pravi se u pregledaču: tlocrt, pogled na svaki zid sa mjerama, spisak elemenata, raspon cijene i slika.
- **AI:** ključ stoji samo na serveru. Naš brojač zaustavlja AI na 10 $ mjesečno i na 2 slike i 10 poruka po posjetiocu dnevno; limit na OpenAI nalogu je druga zaštita. Savjetnik predlaže samo elemente i materijale iz našeg kataloga, prijedlog prolazi provjeru kuhinje, a cijenu računa cjenovnik, ne AI.
- **Fotografija prostora:** uz saglasnost, smanjena i bez podataka o lokaciji; mi je ne čuvamo. Koliko je OpenAI zadržava provjerava se u planu i piše posjetiocu.
- **Ciljevi za prosječan telefon na 4G:** glavna slika do 2,5 s; uvod do 5 MB; prva scena konfiguratora do 6 MB; najmanje 30 slika u sekundi (60 na računaru).
- **Pristupačnost:** tastatura, smanjeno kretanje, tekstualni spisak elemenata i mjera uz svaki 3D prikaz.
- **Link:** bez pojavljivanja u pretrazi.

## 10. Plan
| Faza | Šta dobijaš | Tvoja odluka |
|---|---|---|
| 1. Proba realizma | orah kuhinja: kadrovi uvoda na tri načina, jedan zid u konfiguratoru uživo, ladica koja se otvara; sve na tvom telefonu | da li izgleda pravo i koji način za uvod |
| 2. Dizajn (poslije speca, kako traži ustav) | prvi ekran i ekran konfiguratora u dva pravca, pa ključni ekrani za telefon i računar | izbor pravca i odobrenje ekrana |
| 3. Spec i plan | tačan spisak funkcija, zadaci, provjere | odobrenje plana |
| 4. Glavna kuhinja | uvod, konfigurator, provjera, cijena i PDF do kraja | odobrenje kvaliteta |
| 5. Cio sajt | ostale stranice, materijali, AI, engleski | pregled na uređajima |
| 6. Ostalih pet kuhinja | isti postupak, jedna po jedna | odobrenje svake |
| 7. Završno | brzina, telefoni, pristupačnost, link za slanje | odobrenje objave |

Proba ide u `specs/001-*/dizajn/prototip/`, pa ne traži odobren plan. Rok ima smisla dati poslije nje, kad se izmjeri render.

## 11. Rizici
- **Najteži dio je 3D uživo u slobodnom rasporedu.** Neće biti kao render. Zato je baš on u probi. Ako ne prođe, slobodan raspored dobija mirniji, crtački izgled sa pravim materijalima, a fotografski izgled ostaje na gotovim kuhinjama i završnoj slici.
- **Razlika između gotove i izmijenjene kuhinje.** Kad se pomjeri element, unaprijed izračunato svjetlo više ne važi. Prelaz mora biti neprimjetan i mjeri se u probi.
- **Računar.** Na prvom projektu montažnih kuća jedan spoljašnji kadar 1600×900 trajao je 50–63 s. Niz od oko 120 kadrova je zato najmanje dva sata, a enterijer je obično sporiji. Memorija ne trpi dva Blendera odjednom, pa se render usklađuje sa druga dva projekta.
- **Šest kuhinja, četiri vrste frontova i tri klase uređaja** su mnogo modela. Elementi se zato prave iz istih dijelova, a uređaji se dijele između kuhinja.
- **Ogledne cijene i pravila** nije potvrdio majstor. To piše i na sajtu dok se ne provjeri.
