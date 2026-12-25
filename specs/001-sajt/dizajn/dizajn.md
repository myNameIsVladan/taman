# Dizajn: Sajt za kuhinje po mjeri „Taman“

> Cjelina: 001-sajt | Kreirano: 2026-12-25 | Status: Odobren; gradi se samo A „Radni list“
> Izvor: `spec.md` (odobren 2026-12-25), `specs/koncept.md` (odobren 2026-12-24)
> Odobreno (Vladan): 2026-12-25 | Odobreno (klijent): nema stvarnog klijenta, demo za više firmi | Krug izmjena: 0 / 2

## 1. Ulaz

- **Ko:** ljudi koji prave kuhinju, često sa telefona. Traže odgovor na tri pitanja: da li mi se sviđa, da li staje, koliko košta.
- **Šta treba da osjete:** da gledaju pravu kuhinju, a ne program. Realan izgled ide ispred broja funkcija.
- **Brend:** ime „Taman“, bez gotovog logotipa. Plava kreda `#2B50C8` je jedina jaka boja i koristi se za ono što se mjeri, bira ili pomjera.
- **Bez:** zlatnih ukrasa, kurziva u naslovima, kartica sa ikonicama, zamućenih staklenih panela, patetičnih rečenica i teksta preko šarenog dijela slike.
- **Uređaji:** računar i telefon ravnopravno; tastatura, vidljiv fokus i smanjeno kretanje obavezni.

## 2. Pravci

Oba pravca imaju isti sadržaj, istu računicu cijene i istu živu 3D kuhinju. Razlikuje se kako sajt izgleda i kako se koristi.

### Pravac A: Radni list

Sajt je majstorov list na kome se crta kuhinja. Slika leži na papiru, a mjere i nacrt su stalno pred kupcem.

- **Boje:** hladna krečna `#E9EDEB`, list `#F7F9F8`, mastilo `#15181B`, plava kreda. Glavno dugme je plavo.
- **Pismo:** Sofia Sans Semi Condensed 400 / 600 / 700, u duhu tehničkog crteža.
- **Oblik:** pravi uglovi, tanke linije, bez sjenki.
- **Prepoznatljivo:** metar ispod uvoda koji se izvlači sa skrolom od 0 do 4,20 m; šest kuhinja snimljenih u istoj razmjeri; cijena u sastavnici crteža.
- **Tri ulaza:** jedan ispod drugog, sva tri odmah vidljiva.
- **Konfigurator:** 3D u okviru, ispod njega izgled zida sa širinama i tlocrt, desno uzorci sa razlikom u cijeni ispod svakog.
- **Telefon:** naslov na papiru, slika u okviru, nacrt između 3D-a i izbora.

### Pravac B: Dan kod kuće

Slika je preko cijelog ekrana i sajt se skoro ne vidi. Dan na stranici ide od jutra do večeri.

- **Boje:** jutro `#E6E7E5`, veče `#1A1512`, slovo `#1B1A18`. Glavno dugme je tamno, a plava ostaje samo za liniju i izabrano.
- **Pismo:** Hanken Grotesk 300 / 400 / 500 / 600, veliko i tanko.
- **Oblik:** meki uglovi 10–16 px, uzorci sa pravom sjenkom.
- **Prepoznatljivo:** plava tačka se vuče direktno na fotografiji i kuhinja raste; ladica se otvara skrolom; kraj stranice pita „Koliko je dug vaš zid?“.
- **Tri ulaza:** tri velike rečenice; otvorena mijenja sliku pored sebe.
- **Konfigurator:** 3D do ivice ekrana, izabrani uzorak se izvuče preko slike, tlocrt u uglu, cijena dolje desno. Razlika u cijeni po uzorku na računaru vidi se tek u računu.
- **Telefon:** slika preko cijelog ekrana, u konfiguratoru polica sa uzorcima dolje i cijena gore.

### Preporuka

**B kao osnova, sa nacrtom i razlikama u cijeni iz pravca A u konfiguratoru.** B ostavlja najjači prvi utisak i najviše liči na pravu kuhinju. A bolje odgovara na „da li staje“ i „koliko košta“. Nacrt bi u B bio list koji se otvara dodirom na tlocrt.

**Izabrano 2026-12-25: oba.** Vladan: „idemo sa oba, napravi obije verzije“. Prave se dvije pune verzije istog sajta. Sadržaj, 3D, pravila i cjenovnik su zajednički; razlikuju se izgled, raspored i način korišćenja.

**Izmjena 2026-12-25, pri odobrenju plana: gradi se samo A.** Vladan: „samo cemo a verziju raditi, ne mora b“. Sve što ispod piše za B ostaje kao opis prototipa i ne ulazi u gradnju.

## 3. Dizajn sistem (tokeni)

Izvor su `prototip/web/a-tokeni.css` i `prototip/web/b-tokeni.css`. Sve vrijednosti i stanja vide se na `a-sistem.html` i `b-sistem.html`.

| | A: Radni list | B: Dan kod kuće |
|---|---|---|
| Pozadina | papir `#E9EDEB`, list `#F7F9F8` | jutro `#E6E7E5`, polica `#F3F3F1`, veče `#1A1512` |
| Tekst | `#15181B`, pomoćni `#525A5F` | `#1B1A18`, pomoćni `#5B5955`, uveče `#EFE8DE` |
| Plava kreda | `#2B50C8`, i na glavnom dugmetu | `#2B50C8`, samo mjera, izbor i pomjeranje |
| Greška | `#A3281C` | `#A3281C` |
| Pismo | Sofia Sans Semi Condensed 400 / 600 / 700 | Hanken Grotesk 300 / 400 / 500 / 600 |
| Uglovi i sjenke | pravi uglovi, linije, bez sjenki | 10–20 px, sjenka samo ispod uzoraka i panela |
| Rub stranice | po tokenu `--rub` | 40 px, na telefonu 20 px |

Tamni režim ne postoji: veče je dio sadržaja, ne podešavanje.

## 4. Komponente

| Komponenta | Stanja | A | B |
|---|---|---|---|
| Dugme | mirno, hover, pritisnuto, fokus, isključeno | puno plavo | tamno, uveče svijetlo |
| Uzorak | mirno, hover, izabrano, razlika u cijeni | mreža sa imenom i cijenom | komad koji se izvuče preko slike |
| Polje za mjeru | mirno, fokus, greška sa razlogom | red u tabeli | broj unutar rečenice |
| Klizač dana (u konfiguratoru među izborima, ispod „Kuda gleda prozor“; preko slike je smetao, Vladan 2026-12-25) | miš, dodir, tastatura | metar sa podjelom | tanka linija |
| Prije/poslije | miš, dodir, tastatura | u okviru | preko cijele širine |
| Nacrt zida i tlocrt | mjere, izabran element | stalno vidljiv | otvara se dodirom na tlocrt |
| Traka elementa | lijevo, desno, zamijeni, podijeli, gotovo | ravna traka | zaobljena traka |
| Upozorenje | tačka na mjestu, objašnjenje, „Ispravi“ | isto | isto |
| Savjetnik | prazno, odgovor, primijenjeno, limit | panel lijevo | panel lijevo |
| Učitavanje, prazno, poruka | — | isto | isto |

## 5. Ekrani

Svaki ekran postoji u obje verzije, za računar i telefon. Ime fajla je `a-…` ili `b-…`.

| Ekran | Fajl | Pokriva | Razlika između A i B |
|---|---|---|---|
| Početna | `a.html`, `b.html` | US1, FR-001–007, FR-064 | list sa metrom / slika preko cijelog ekrana |
| Kuhinje | `-kuhinje` | US7, FR-070, 071, 073 | šest slika u istoj razmjeri / ista soba u kojoj se kuhinja mijenja |
| Jedna kuhinja | `-stranica` | US7, FR-072, 073 | podaci i nacrt / slika, uzorci, velika linija prije/poslije |
| Materijali | `-materijali` | US7, FR-074, 075 | mreža / traka slika i polica; uzorak preko cijelog ekrana |
| Kako radimo | `-kako` | US7, FR-076 | osa sa metrom / slika prati korak koji se čita |
| Četiri koraka | `-koraci` | US3, FR-030–037 | crtež i obrazac / jedno pitanje po ekranu, mjere u rečenici |
| Konfigurator | `-kuhinja` | US2, US4, US5, US9, FR-010–023, 040–054, 090–094 | nacrt i svi izbori na listu / 3D preko ekrana, jedna grupa izbora |
| Moja kuhinja, upit | `-moja` | US6, FR-062–066 | dokument / veče, jutro, nacrt, upit |
| Nacrt i PDF | `-nacrt` | US6, FR-060, 061 | ista tri lista A4, drugi izgled |
| Poređenje | `-uporedi` | US6, FR-063 | tabela / razlike između dvije slike |
| Vaša fotografija | `-fotografija` | US8, FR-080–085 | isto, drugi raspored; stanja izbor, pravi, gotovo, greška, limit |
| Privatnost | `-privatnost` | NFR-006 | — |
| Dizajn sistem | `-sistem` | tokeni, stanja, granični slučajevi | — |

US10 (demo pod imenom firme) nema svoj ekran: mijenja se na jednom mjestu, pa se rješava u planu.

## 6. Kretanje i interakcije

- Uvod: linija, crtež, orah, krupni kadar, veče, jutro. Vezan je za skrol i nikad ne ide sam.
- Dugmad i uzorci: 160–260 ms, brz početak i mek kraj. Pritisak malo smanji dugme. Tastatura nema animaciju.
- Promjena velike slike (B, Kuhinje i Kako radimo): pretapanje 400–500 ms, bez pomjeranja.
- Smanjeno kretanje: umjesto uvoda tri mirne slike sa istim tekstom (FR-005), ladica je odmah otvorena, prelazi su isključeni.

## 7. Prototip i provjera

- Spisak svih ekrana: `prototip/web/index.html`. Pregledne slike: `pregled/ekrani-a.jpg`, `pregled/ekrani-b.jpg`.
- Stranice prave `prototip/izrada/a.mjs` i `prototip/izrada/b.mjs`; zajednički sadržaj je u `prototip/izrada/zajednicko.mjs`. Početne stranice se mijenjaju direktno.
- Provjereno 2026-12-25 u Chrome-u na računaru, obje verzije:
  - širine 360, 390, 820, 1280, 1440 i 1920: bez vodoravnog viška i bez grešaka u konzoli i mreži;
  - cijeli tok na 1440 i 390 px: filteri, uzorak, četiri koraka i prijedlozi, promjena materijala, vrati i ponovi, dužina upisom, povlačenjem i tastaturom, dan, pogledi, račun, šetnja, premještanje elementa, savjetnik, link, termin, poređenje, AI tok do limita, oštećen link;
  - kontrast teksta na punoj podlozi najmanje 4,5:1 (krupan 3:1), svako polje i dugme ima ime, smanjeno kretanje, PDF od tačno tri strane.
- Dugmad su najmanje 44 px. Izuzetak: jezičci u B konfiguratoru na niskom ekranu računara (38 px).
- **Nije provjereno:** brzina i dodir na pravom telefonu, Safari, Firefox i čitač ekrana. Kontrast teksta preko slike gledan je samo okom.

### Šta je u prototipu stvarno, a šta nije

- Cijena je ogledna, ali se stvarno računa. Glavna kuhinja daje 9.000–11.000 €, bijela 1.800–2.200 €.
- „Od“ cijene šest kuhinja računa isti obračun, za početnu dužinu svake kuhinje. Klase iz speca (1.800 / 4.000 / 9.000 €) ostaju donja granica klase.
- 3D ima jedan zid od 2,70 do 4,20 m, sa ostrvom ili bez. L, U i paralelna postoje kao tlocrt; u 3D-u dolaze u gradnji. Zato kod tih kuhinja piše da slika pokazuje glavni zid.
- Element se pomjera dugmadima. Prevlačenje mišem, dodavanje i uklanjanje (FR-040, FR-041) dolaze u gradnji.
- Rebrasti i stakleni frontovi, izbor sudopere i ambijent prostora (FR-013, 014, 015) još nisu ponuđeni.
- Engleski je prekidač uz poruku; tekst stiže u gradnji (FR-008).
- Savjetnik odgovara po spisku pravila, ne preko AI. Nova kuhinja na fotografiji je gotov primjer i ništa se ne šalje.
- Fotografije ladice, ruke sa uzorkom i stare i nove kuhinje napravljene su ili dorađene preko Codexa.

## 8. Povratne informacije

—
