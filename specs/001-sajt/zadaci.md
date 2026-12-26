# Zadaci: Taman, sajt za kuhinje po mjeri

> Cjelina: 001-sajt | Kreirano: 2026-12-25 | Status: Potvrđen 2026-12-25, u gradnji
> Ulaz: `plan.md`, `spec.md`, `dizajn/dizajn.md` (samo izgled A), `model-podataka.md`, `ugovori/`, `istrazivanje.md`

Faze prate etape iz odobrenog plana, pa se jedna priča ponekad gradi u dva koraka (prvo račun, pa ekran).
`[P]` = može uporedo sa susjednim zadacima. `[USn]` = korisnička priča. Prototip (`proto/`) znači `specs/001-sajt/dizajn/prototip/`.
Poslije svake faze: `pnpm provjeri` (tipovi, stil, testovi, build) prolazi, pa lokalni commit.

## Faza 0: Postavljanje i tri probe

- [X] T001 Astro projekat po planu: `package.json`, `astro.config.mjs`, `tsconfig.json`, folderi iz plana, zaključane verzije → provjera: `pnpm build` prolazi
- [X] T002 [P] Biome, `astro check`, Vitest, Playwright i zajednička komanda `pnpm provjeri`; `.env.example`, `.gitignore` → provjera: prazan test prolazi
- [X] T003 [P] Tokeni i stilovi izgleda A iz `proto/web/a-tokeni.css`, `a.css`, `a-ekrani.css` u `src/izgled/tokeni.css` i `src/izgled/stilovi/`; fontovi u `public/fontovi/` → provjera: tokeni jednaki prototipu
- [X] T004 Okvir stranice `src/izgled/Stranica.astro`: zaglavlje, meni, podnožje, jezik, `noindex`, slika za dijeljenje; `src/tekst/me.ts` i `en.ts` sa istim ključevima → provjera: test da oba fajla imaju iste ključeve
- [X] T005 Podešavanje firme sa ponudom i cjenovnikom iz prototipa: `src/firma/{firma,materijali,uredjaji,cjenovnik}.ts` i `provjera.ts` → provjera: obrisana cijena prekida build i ispisuje šta nedostaje
- [X] T006 **Proba svjetla:** dvije nove sobe (300 × 300 sa jednim prozorom, 600 × 500 sa dva) u `izrada/proba-svjetla/`, iste u Blenderu i u `src/3d/svjetlo.ts`; nebo iz same slike neba → prolazi: do 8% na zidovima i frontovima, do 15% na podu i ploči; inače rezerva iz R1
- [ ] T007 [P] **Proba PDF-a:** jedan list sa slikom, crtežom i slovima č, ć, š, ž, đ u `src/nacrt/pdf.ts` → prolazi: tekst se može označiti, crtež je oštar, otvara se na računaru i telefonu. *Računar prolazi; čeka se telefon (`/moja-kuhinja`, „Preuzmite PDF“; probna strana je obrisana)*
- [X] T008 [P] **Proba brzine:** ispis broja slika u sekundi u konfiguratoru, dostupan na kućnoj mreži → Vladan pošalje broj sa svog telefona; cilj najmanje 30. *Izmjereno 2026-12-25 na prototipu (`proto/web/brzina.html`), redom puna oštrina / najsporiji trenuci / manja oštrina: Vladanov iPhone (Safari, 402 px, oštrina 3) 60 / 56 / 60; računar (GTX 1650) 74 / 74 / 74*

**Kontrolna tačka:** rezultati tri probe upisani u `istrazivanje.md`. Ako je neka pala, uvodi se njena rezerva iz plana prije nastavka.

## Faza 1: Kuhinja bez slike (US2, US3, US4)
**Cilj:** iz mjera i izbora dobiti ispravan raspored, cijenu i link za svih pet oblika.
**Samostalna provjera:** 100 nasumičnih kuhinja prolazi sve testove, bez ijednog ekrana.

### Testovi, pišu se prvi
- [X] T009 [P] [US2] `src/kuhinja/raspored.test.ts`: 100 nasumičnih kuhinja, zbir širina i popune jednak dužini zida; prozor, vrata i kratak zid
- [X] T010 [P] [US4] `src/kuhinja/pravila.test.ts`: za svako od šest pravila jedan ispravan i jedan pogrešan raspored
- [X] T011 [P] [US2] `src/kuhinja/cijena.test.ts`: stavke, uređaji posebno, raspon ±10% na 50 €, tri najveće razlike
- [X] T012 [P] [US6] `src/kuhinja/link.test.ts`: svaka kuhinja jednaka poslije zapisa i čitanja, do 300 znakova; oštećen, stariji i nepoznat zapis; materijal van ponude

### Izrada
- [X] T013 [US2] Oblik podataka u `src/kuhinja/model.ts` po `model-podataka.md`
- [X] T014 [US2] Slaganje jednog niza u `src/kuhinja/raspored/niz.ts` (mašina uz sudoperu, dozvoljene širine, popuna)
- [X] T015 [US3] Oblici u `src/kuhinja/raspored/oblici.ts`: jedan zid, L, U, paralelna, ostrvo; uglovi, prozori i vrata; razlog kad oblik ne staje
- [X] T016 [US4] Pravila i upozorenja u `src/kuhinja/pravila.ts`, sa zonama otvaranja vrata i ladica
- [X] T017 [US4] „Ispravi“ u `src/kuhinja/ispravke.ts`: prihvata se samo bez novog upozorenja; inače uputstvo → provjera: nasumične greške, nijedna ispravka ne pravi novu
- [X] T018 [US2] Cijena i spisak elemenata u `src/kuhinja/cijena.ts` i `spisak.ts`
- [X] T019 [US6] Zapis kuhinje u link u `src/kuhinja/link.ts`
- [X] T020 [US2] Stanje, „Vrati“ i „Ponovi“, i čuvanje u uređaju u `src/kuhinja/istorija.ts`; kad je čuvanje isključeno, sajt radi
- [X] T021 [US3] Dva prijedloga u `src/kuhinja/prijedlozi.ts` (povoljniji i sa više ladica), sa spiskom šta je pomjereno, koliko i zašto
- [X] T022 [P] [US7] Podaci šest kuhinja u `src/firma/kuhinje/` → provjera: nijedna ne daje upozorenje u osnovnoj mjeri, a „od“ cijena nije ispod klase iz speca

**Kontrolna tačka:** SC-004 (bez PDF-a) i SC-005 prolaze.

## Faza 2: 3D za sve oblike (US2, US5)
**Cilj:** svaka kuhinja iz faze 1 izgleda stvarno u svojoj sobi.
**Samostalna provjera:** probna strana prikaže svih pet oblika, ujutru i uveče.

- [X] T023 [US2] `src/3d/scena.ts` i `dotjerivanje.ts`: 3D iz `proto/alat3d/uzivo.js` odvojen od dugmadi; prima kuhinju, vraća sliku i dodirnuti element → provjera: glavna kuhinja ista kao u prototipu, razlika slike do 2% *Izmjerena razlika je 3,4% i 2,8%; cilj od 2% nije postignut, a Vladan je 25.12. potvrdio da izgleda stvarno*
  - Stanje 2026-12-25: scena je gotova, ali mjera nije postignuta: razlika je 3,4% ujutru i 2,8% uveče. Čeka Vladanovu ocjenu na telefonu.
- [X] T024 [US2] `src/3d/soba.ts`: soba po mjerama sa vratima i prozorima
- [X] T025 [US2] `src/3d/svjetlo.ts` u pozadini (Web Worker), za svaku promjenu sobe; slika se za to vrijeme ne zaustavlja
- [X] T026 [US2] Sjenke i zaklanjanje za sve nizove i ostrvo u `src/3d/mape.ts` (prototip zna samo jedan zid)
- [X] T027 [P] [US2] Frontovi u `src/3d/materijali.ts`: ravni, ramovani, rebrasti i staklo sa svjetlom; sve boje, ploče, obloge i podovi iz ponude
- [X] T028 [P] [US2] Elementi u `src/3d/elementi.ts`: donji, viseći, visoki, ugaoni, popuna; ručke i kuhinja bez ručki
- [X] T029 [P] [US2] Sudopere, slavine i rasvjeta u `src/3d/oprema.ts`
- [X] T030 [P] [US2] Uređaji bez marke u tri klase u `src/3d/uredjaji.ts`
- [X] T031 [US2] Ploča za kuvanje i napa na zidu, ne samo na ostrvu
- [X] T032 [US5] Otvaranje svih vrata i ladica u `src/3d/otvaranje.ts`, sa usporenjem na kraju; sadržaj u ladicama i broj predmeta
- [X] T033 [US5] Šetnja u `src/3d/setnja.ts`: dodir i tastatura, bez prolaska kroz zid i elemente, za sve oblike
- [X] T034 [US5] Dan od jutra do večeri u `src/3d/dan.ts` za svaku sobu; LED uveče
- [X] T035 [US2] Tri ambijenta prostora (jutarnje, sjeverno i gradsko svjetlo) kroz isto računanje svjetla
- [X] T036 [US2] Bez 3D-a: slike, nacrt, spisak i cijena rade kad WebGL ne postoji ili se prekine
  - Stanje 2026-12-25: bez 3D-a (od početka ili kad se prekine) konfigurator prikazuje veliki nacrt sa kotama, spisak i cijenu, a prijedlozi u koracima nacrt umjesto slike. Gotove slike kuhinja dolaze sa galerijom u fazi 5.
- [X] T037 [US2] Mjerenje boja uživo prema renderu u `testovi/boje/` za L, U i paralelnu kuhinju → provjera: tabela u `istrazivanje.md`

**Kontrolna tačka (Vladan):** svih pet oblika na telefonu. Pitanje: da li i dalje izgleda stvarno?

## Faza 3: Konfigurator i četiri koraka (US2, US3, US4) 🎯 MVP
**Cilj:** kupac od svojih mjera dođe do svoje kuhinje i cijene.
**Samostalna provjera:** od praznog početka do prijedloga i izmjene, na 390 i 1440 px.

- [X] T038 [P] [US2] Zajedničko ponašanje u `src/ponasanje/`: klizač, povlačenje, panel, tastatura, smanjeno kretanje
- [X] T039 [US2] Konfigurator `src/pages/[...jezik]/napravite.astro` po `proto/web/a-kuhinja.html`: 3D, svi izbori, razlika u cijeni, nacrt zida i tlocrt *Glavno dugme je „Kopirajte link“ dok u fazi 6 ne nastane „Moja kuhinja“; savjetnik stiže u fazi 7*
- [X] T040 [US2] Povlačenje i upis dužine za svaki zid; korak 5 cm povlačenjem, 1 cm upisom
- [X] T041 [US2] Cijena stalno vidljiva, stavke, isključivanje uređaja, tri izbora sa razlikom
- [X] T042 [US3] Koraci 1 i 2 `src/pages/[...jezik]/koraci.astro` po `proto/web/a-koraci.html`: oblik i zidovi, vrata, prozori, „Ne znam svoje mjere“
- [X] T043 [US3] Koraci 3 i 4: oprema, voda i struja; povratak čuva odgovore
- [X] T044 [US3] Dva prijedloga sa slikom, cijenom, spiskom i objašnjenjem šta je pomjereno
- [X] T045 [US4] Prevlačenje elementa na računaru, u 3D-u i na nacrtu zida
- [X] T046 [US4] Traka elementa za telefon i tastaturu: lijevo, desno, zamijeni, dodaj, ukloni
- [X] T047 [US4] Upozorenje na samom mjestu, dugme „Ispravi“ i poruka šta je promijenjeno
- [X] T048 [US2] Tekstualni spisak elemenata i mjera uz 3D, za čitač ekrana
- [X] T049 [US3] Tokovi u `testovi/konfigurator.spec.ts` i `testovi/koraci.spec.ts`, mišem, dodirom i tastaturom; okretanje telefona i prekid veze. *3D testovi idu jedan po jedan (`pnpm e2e`), jer više njih odjednom preoptereti grafičku*

**Kontrolna tačka (Vladan):** pregled na telefonu i računaru.

## Faza 4: Početna i uvod (US1)
**Samostalna provjera:** od otvaranja do konfiguratora kroz sva tri ulaza.

- [X] T050 [US1] Uvod `src/uvod/{uvod,crtez}.ts` iz `proto/web/uvod.js`: pet kadrova, metar, „Preskočite uvod“, smanjeno kretanje sa tri mirne slike
- [X] T051 [US1] Početna `src/pages/[...jezik]/index.astro` po `proto/web/a.html`; „Napravite svoju“ stalno dostupno
- [X] T052 [US1] Tri ulaza: moje mjere, gotova kuhinja, rečenica koja predlaže jednu od šest kuhinja
- [X] T053 [US6] „Nastavite gdje ste stali“ na početnoj
- [X] T054 [US1] Tok u `testovi/pocetna.spec.ts`; prva slika do 2,5 s i uvod do 5 MB na simuliranom 4G

**Kontrolna tačka (Vladan):** pregled početne.

## Faza 5: Moja kuhinja (US6)
**Samostalna provjera:** ista kuhinja na ekranu, u PDF-u i na drugom uređaju.

- [X] T055 [P] [US6] Nacrti u `src/nacrt/tlocrt.ts` i `zid.ts` za sve oblike i svaki zid
- [X] T056 [US6] Cijeli PDF u `src/nacrt/pdf.ts` (listovi u `src/nacrt/listovi.ts`, isti za ekran, štampu i PDF) po `proto/web/a-nacrt.html`; broj strana raste sa brojem zidova; napomena da nije za izradu
- [X] T057 [US6] Test da su mjere, spisak i cijena u PDF-u jednaki ekranu, na 100 kuhinja (SC-004)
- [X] T058 [US6] `src/pages/[...jezik]/moja-kuhinja.astro` i `nacrt.astro`: link, QR, preuzimanje
- [X] T059 [US6] Primjer upita i termina, sa oznakom da se u demu ništa ne šalje
- [X] T060 [US6] Poređenje `src/pages/[...jezik]/uporedi.astro`: samo razlike i cijena
- [X] T061 [US6] Tok u `testovi/moja-kuhinja.spec.ts`: link na drugom uređaju, oštećen link, povratak

**Dopuna 26. 12. 2026. (Vladan):** slobodne širine, još elemenata, nacrt po kome kuhinja može da se pravi.

- [X] T061a [US4] Slobodne širine i nove vrste u `src/kuhinja/model.ts`, `uredi.ts`, `raspored/niz.ts`, `pravila.ts`; link verzije 2, verzija 1 se i dalje čita
- [X] T061b [US4] Novi elementi u `src/3d/elementi.ts` i `unutra.ts`, iz istih frontova kao nacrt (`src/kuhinja/fronte.ts`)
- [X] T061c [US4] Širina, zamjena i viseći u konfiguratoru (`src/ekrani/napravite.ts`)
- [X] T061d [US6] Način izrade firme u `src/firma/izrada.ts`; krojna lista, frontovi i okov u `src/nacrt/izrada.ts`, sa testovima
- [X] T061e [US6] Detaljan zid (`src/nacrt/detalj.ts`) i oznake u spisku za kupca, i listovi za majstora u `src/nacrt/majstor.ts`
- [X] T061f [US6] Izbor „Za vas“ i „Za majstora“ na strani nacrta, dva PDF-a
- [X] T061g [US1] Viseći mijenjaju mjesta, šire se i pored visokog i nape, izbor visokog elementa u 3D-u, dugmad širine na 5 cm (`src/kuhinja/uredi.ts`, `src/ekrani/napravite.ts`)
- [X] T061h [US1] Prvi ekran kaže šta se nudi, kraći uvod, mjere u metrima (`src/pages/[...jezik]/index.astro`, `src/ponasanje/mjera.ts`)
- [X] T061i [US1] Budžet, promjena cijene, sličice elemenata, vodič, ostrvo ne zaklanja izabrani element (`src/kuhinja/budzet.ts`, `src/nacrt/slicica.ts`, `src/ekrani/vodic.ts`, `src/3d/scena.ts`)

**Kontrolna tačka (Vladan):** odobrenje glavne kuhinje. Ostalih pet ne počinje prije toga.

## Faza 6: Kuhinje, materijali, kako radimo (US7)
**Samostalna provjera:** kupac bez konfiguratora nađe kuhinju, materijal i odgovor kako se radi.

- [X] T062 [US7] Renderi i svjetlo za bijelu sa hrastom, u `izrada/`, pa Vladanovo odobrenje (urađeno 26. 12. 2026, odobreno 26. 12. 2026)
- [X] T063 [US7] Isto za maslinastu (mali L) (urađeno 26. 12. 2026, odobreno 26. 12. 2026)
- [X] T064 [US7] Isto za tamnu sa drvetom i LED-om (L) (urađeno 26. 12. 2026, odobreno 26. 12. 2026)
- [X] T065 [US7] Isto za plavu ramovanu (U) (urađeno 26. 12. 2026, odobreno 26. 12. 2026)
- [X] T066 [US7] Isto za svijetli hrast i travertin (paralelna) (urađeno 26. 12. 2026, odobreno 26. 12. 2026)
- [X] T067 [P] [US7] `src/pages/[...jezik]/kuhinje/index.astro`: ista razmjera, filteri po nivou, obliku i dužini, oznaka „ogledni projekat“
- [X] T068 [P] [US7] `src/pages/[...jezik]/kuhinje/[id].astro`: kadrovi, jutro i veče, prije i poslije, mjere, cijena, „Krenite od ove“
- [X] T069 [P] [US7] `src/pages/[...jezik]/materijali.astro`: Prostor i Mreža; izbliza, na kuhinji, u ruci, dodavanje u kuhinju
- [X] T070 [P] [US7] `src/pages/[...jezik]/kako-radimo.astro`
- [X] T071 [US7] Tok u `testovi/sadrzaj.spec.ts`

**Kontrolna tačka (Vladan):** svaka kuhinja posebno.

## Faza 7: AI (US8, US9)
**Prije početka (Vladan):** API ključ i mjesečni limit na OpenAI nalogu. Sve do pravih poziva radi se sa lažnim odgovorima, bez troška.

- [X] T072 [P] [US8] Test limita `src/server/limit.test.ts`: istovremeni pozivi, pun limit, novi dan, novi mjesec, neuspio poziv
- [X] T073 [US8] Limit u `src/server/limit.ts` i `src/pages/api/stanje.ts` po `ugovori/ai.md`
- [X] T074 [P] [US8] Priprema fotografije u pregledaču `src/ponasanje/fotografija.ts`: smanjenje, bez lokacije, jasna poruka za format koji ne ide
- [X] T075 [US8] `src/pages/api/slika.ts` i `src/server/{openai,zahtjev}.ts`
- [X] T076 [US8] `src/pages/[...jezik]/fotografija.astro` po `proto/web/a-fotografija.html`: saglasnost, čekanje, prije i poslije, greška, limit sa gotovim tekstom zahtjeva
- [X] T077 [P] [US8] `src/pages/[...jezik]/privatnost.astro`: kome fotografija ide i do 30 dana čuvanja kod OpenAI-ja
- [X] T078 [P] [US9] Test savjetnika `src/server/savjetnik.test.ts`: samo stavke iz kataloga, prolazi pravila, cijena iz cjenovnika, van teme, struja i gas
- [X] T079 [US9] `src/pages/api/savjetnik.ts` i `src/server/savjetnik.ts`
- [X] T080 [US9] Panel savjetnika u konfiguratoru: razgovor, „Primijenite“, limit, put kroz četiri koraka
- [X] T081 [US8] Probni pozivi sa pravim ključem **uz Vladanovo „da“ i navedenu najveću cijenu**: 5 fotografija i 20 poruka; stvarna cijena i kvalitet u `istrazivanje.md`. Urađeno 26. 12. 2026 na našim slikama (6 slika, 26 poruka, 0,29 $); fotografije pravih stanova još čekaju
- [X] T081a [US8] Slika kuhinje uz fotografiju prostora: `src/pages/api/slika.ts`, `src/server/{slika,zahtjev}.ts`, `src/ekrani/{fotografija,uzor}.ts`
- [X] T081b [US11] Test i račun `src/kuhinja/sa-slike.ts`: redoslijed sa slike, tačna dužina, bez upozorenja i kad je slika loše pročitana
- [X] T081c [US11] Čitanje slike `src/server/prepoznaj.ts` i `src/pages/api/prepoznaj.ts`, dnevni broj u `src/server/limit.ts`
- [X] T081d [US11] Stranica `src/pages/[...jezik]/sa-slike.astro` i `src/ekrani/sa-slike.ts`, ulazi sa „Kuhinja“ i iz konfiguratora, tok u `testovi/sa-slike.spec.ts`
- [X] T081e [US11] Zidovi kako stoje na slici, dio na ivici slike, uski element uz ugao umjesto zamjene mjesta, obloga „Dekor hrasta“: `src/server/prepoznaj.ts`, `src/kuhinja/sa-slike.ts`
- [X] T081f [US8] [US11] Jedna stranica `/sa-slike` za zid i kuhinju, 3D kao posljednji korak: `src/pages/[...jezik]/sa-slike.astro`, `src/ekrani/sa-slike.ts`; `/fotografija` preusmjerava na nju

**Kontrolna tačka (Vladan):** kvalitet AI slike; bez dobrog rezultata AI slika ostaje isključena.

## Faza 8: Engleski, podešavanje firme, kvalitet (US10)
- [ ] T082 [US1] Engleski tekst u `src/tekst/en.ts`, uključujući PDF, upozorenja i savjetnika; promjena jezika čuva kuhinju i mjesto na strani
- [ ] T083 [US10] Proba sa drugom, izmišljenom firmom: ime, logo, boja, cjenovnik → provjera: nigdje ne ostaje „Taman“; mjeri se vrijeme (SC-008)
- [ ] T084 [P] axe na svim stranicama, cijeli tok tastaturom, kontrast i preko slika
- [ ] T085 [P] Brzina i veličina: NFR-002, NFR-003 i SC-003; Lighthouse
- [ ] T086 Safari i Firefox: cijeli tok u Playwrightu (WebKit i Firefox), pa Vladanov telefon
- [ ] T087 [P] Stranica 404 i poruke o greškama običnim riječima (NFR-008)
- [ ] T088 [P] `README.md`: pokretanje, okruženja, tajne, nova firma korak po korak
- [ ] T089 Svi scenariji prihvatanja iz speca, jedan po jedan, sa rezultatom u `provjera.md`

**Kontrolna tačka (Vladan):** pregled prevoda i cijelog sajta; proba sa 5 ljudi (SC-001).

## Faza 9: Objava
- [ ] T090 `objava/Dockerfile`, `docker-compose.yml`, provjera rada; kontejner prvo lokalno, do 256 MB → provjera: AI brojač preživi ponovno pokretanje
- [X] T091 `objava/caddy-blok.txt` i `objavi.sh`, sa kopijom starog fajla i povratkom
- [X] T092 Objava na `taman.vladandjurovic.com`, **tek na Vladanovo „da“** za DNS, Caddy i kontejner; odmah poslije provjera ostalih sajtova na serveru

---
## Zavisnosti i redoslijed
- Faza 0 → 1 → 2 → 3 → (4 i 5 mogu uporedo) → 6 → 8 → 9.
- Faza 7 zavisi samo od faze 3 i Vladanovog ključa; može i poslije faze 6.
- Renderi (T062–T066) idu jedan po jedan, zbog memorije računara.

## Strategija
MVP je kraj faze 3: kupac unese mjere, dobije kuhinju, mijenja je i vidi cijenu. Najrizičnije je 3D za sve oblike, pa se zato provjerava u fazama 0 i 2, prije većine ekrana.

## Pokrivenost
| Zahtjev | Zadaci |
|---|---|
| FR-001, FR-002, FR-003, FR-004, FR-005 | T050, T051, T054 |
| FR-006, FR-007 | T052 |
| FR-008 | T004, T082 |
| FR-010 | T022, T039, T068 |
| FR-011 | T040 |
| FR-012 | T009, T014 |
| FR-013 | T027, T028, T039 |
| FR-014 | T027, T035, T039 |
| FR-015 | T029, T030, T039 |
| FR-016 | T020, T039 |
| FR-020, FR-021, FR-022, FR-023 | T011, T018, T041 |
| FR-030 | T042, T043 |
| FR-031 | T015, T042 |
| FR-032, FR-033 | T042 |
| FR-034 | T043 |
| FR-035, FR-036 | T021, T044 |
| FR-037 | T043 |
| FR-040 | T045, T046 |
| FR-041 | T045 |
| FR-042 | T046 |
| FR-043 | T010, T016, T047 |
| FR-044 | T017, T047 |
| FR-045, FR-046 | T061a, T061b, T061c |
| FR-050, FR-051 | T032 |
| FR-052 | T033 |
| FR-053 | T034 |
| FR-054 | T023 |
| FR-060, FR-061 | T055, T056, T057 |
| FR-047 | T061g |
| FR-024, FR-025, FR-048, FR-049 | T061i |
| FR-067, FR-068 | T061d, T061e, T061f |
| FR-062 | T012, T019, T058, T061 |
| FR-063 | T060 |
| FR-064 | T020, T053 |
| FR-065, FR-066 | T059 |
| FR-070, FR-071, FR-073 | T067 |
| FR-072 | T068 |
| FR-074, FR-075 | T069 |
| FR-076 | T070 |
| FR-080 | T076, T077 |
| FR-081 | T074, T075 |
| FR-082 | T076 |
| FR-083 | T072, T073 |
| FR-084 | T076 |
| FR-085 | T072, T075 |
| FR-086 | T081a |
| FR-087, FR-088 | T081b, T081c, T081d |
| FR-087a | T081e |
| FR-089 | T081f |
| FR-090, FR-091, FR-092, FR-093 | T078, T079 |
| FR-094 | T079, T080 |
| FR-100, FR-102 | T005 |
| FR-101 | T005, T083 |
| NFR-001 | T037, T062–T066 |
| NFR-002, NFR-003 | T008, T054, T085 |
| NFR-004 | T049, T086 |
| NFR-005 | T048, T084 |
| NFR-006 | T073, T074, T077 |
| NFR-007 | T004 |
| NFR-008 | T087 |
