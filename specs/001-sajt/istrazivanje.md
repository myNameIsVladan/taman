# Istraživanje: Taman

> Cjelina: 001-sajt | 2026-12-25 | Uz `plan.md`

## R1. Svjetlo u sobi proizvoljnih mjera
**Problem.** U prototipu je svjetlo izračunato u Blenderu za jednu sobu (5,52 × 7,20 × 2,62 m, jedan veliki prozor). Spec traži zid od 150 do 600 cm, visinu 230–300 cm i vrata i prozore gdje ih kupac stavi. Za to se svjetlo ne može pripremiti unaprijed.

**Odluka.** Svjetlo prazne sobe računa pregledač: zidovi se podijele na oko 800 polja, uzme se nebo i sunce kroz prozore, pa šest do sedam odbijanja. Rezultat ima isti oblik kao sadašnji podaci iz Blendera, pa ostatak 3D-a ostaje kakav je odobren. Račun ide u pozadini (Web Worker), a slika se za to vrijeme ne zaustavlja. Šest gotovih kuhinja zadržava svjetlo iz Blendera u osnovnoj mjeri.

**Proba, 2026-12-25** (`dizajn/prototip/alat3d/proba-svjetla.mjs`, ista soba, poređenje sa Blenderom, Node na ovom računaru):

| Površina | Prosjek račun / Blender | Srednje odstupanje | 90% tačaka do |
|---|---|---|---|
| Zid | 1,00 | 3,6% | 9,5% |
| Lice visećih | 0,98 | 3,8% | 12,0% |
| Lice frontova | 0,98 | 3,1% | 12,5% |
| Radna ploča | 1,08 | 13,4% | 35,4% |
| Pod | 0,71 | 23,4% | 70,2% |

Vrijeme: 0,2–0,3 s za sobu i 0,1 s za 1.600 tačaka.

**Šta ova proba dokazuje, a šta ne.** Jačina neba je podešena na istoj sobi na kojoj je mjereno, pa rezultat pokazuje da postupak može da opiše svjetlo, ali ne i da pogađa drugu sobu. Pod odstupa najvjerovatnije zato što slika neba ima svoje sunce: kad je ono grubo dodato u račun, odstupanje poda palo je sa 40% na 23%. U gradnji se nebo uzima iz same slike. **Provjera u etapi 0:** dvije nove sobe (mala sa jednim običnim prozorom, i velika) izračunaju se i u Blenderu i u pregledaču. Prolazi ako je srednje odstupanje do 8% na zidovima i frontovima i do 15% na podu i ploči.

**Ako ne prođe:** Blender unaprijed izračuna dvanaest tipičnih soba, a sajt uzima najbližu i skalira je. Manje tačno, ali i dalje bez servera.

**Rezultat etape 0, 2026-12-25: PROLAZI.** Izvor `src/3d/svjetlo.ts`, scene i poređenje u `izrada/proba-svjetla/` (`node izrada/proba-svjetla/uporedi.mjs`). Nebo i njegovo sunce čitaju se iz same slike neba; ništa nije podešavano prema mjerenjima.

| Površina | Mala 3 × 3 m, jedan prozor | Velika 6 × 5 m, prozor i vrata na drugom zidu | Cilj |
|---|---|---|---|
| Lice frontova | 4,9% (90% do 14,2%) | 4,9% (90% do 12,9%) | 8% |
| Lice visećih | 5,8% (90% do 18,1%) | 4,0% (90% do 11,0%) | 8% |
| Zid | 5,3% (90% do 14,7%) | 3,6% (90% do 9,5%) | 8% |
| Radna ploča | 7,0% (90% do 18,0%) | 4,3% (90% do 11,2%) | 15% |
| Pod | 4,9% (90% do 13,0%) | 4,0% (90% do 11,4%) | 15% |

Broj je srednje (medijana) odstupanje po poljima, bez direktnog glavnog sunca, koje crta 3D uživo. Prva verzija je u maloj sobi bila oko 12% pretamna na uspravnim površinama, jer nije računala odbijanje od špaletni; poslije tog dodatka obje sobe prolaze. Velika soba je mjerena tek poslije, bez izmjena. Račun traje 0,2–0,6 s, a slojevi za 3D još 0,4–0,5 s na ovom računaru; na telefonu nije mjereno, pa zato ide u pozadini. Nije provjereno: prozor na zidu kuhinje i prozor na desnom zidu (desni je provjeren samo testom ogledala). Rezerva sa 12 unaprijed izračunatih soba nije potrebna.

**Odbačeno.** Svjetlo sa servera (trošak i čekanje pri svakoj promjeni mjere); puno praćenje zraka u pregledaču, `three-gpu-pathtracer` 0.0.31 (rana verzija, sporo na telefonu); ravnomjerno svjetlo bez računa (kuhinja izgleda kao program, a ne kao fotografija).

## R2. Osnova sajta
**Odluka.** Astro 7.5 sa `@astrojs/node`, TypeScript, bez Reacta.
**Razlog.** Prototip je običan HTML, CSS i JavaScript i već je odobren. 3D je pisan direktno za three.js, sa sopstvenim sjenčenjem. Stranice su gotove unaprijed, a server ima samo dva mala posla (AI slika i savjetnik).
**Odbačeno.** Next.js + React Three Fiber, kako je pisalo u konceptu: odobreni 3D i izgled morali bi se pisati drugi put, uz više koda na telefonu i rizik da slika više ne bude ista.

## R3. Verzije
Provjereno 2026-12-25 u npm registru: astro 7.5.3, @astrojs/node 11.2.2, zod 4.6.7, gsap 3.15.1, n8ao 2.1.2, jspdf 4.2.1, svg2pdf.js 2.10.0, qrcode-generator 2.0.4, openai 7.82.1, vitest 5.1.2, @playwright/test 1.66.1, @biomejs/biome 2.6.12.
- **TypeScript 6, ne 7:** `@astrojs/check` 0.9 podržava samo 5 i 6.
- **three 0.187, ne 0.188:** boje su izmjerene prema renderu na toj verziji, a nova ume da promijeni račun svjetla. Verzija se zaključava.
- **GSAP** je besplatan i za komercijalnu upotrebu, po svojoj standardnoj licenci. n8ao je CC0.

## R4. PDF
**Odluka.** Fajl se pravi u pregledaču, sa jsPDF i svg2pdf.js. Tlocrt i izgled zida već postoje kao SVG crteži, pa u PDF idu kao oštre linije. Fontovi se ugrađuju zbog slova č, ć, š, ž i đ.
**Razlog.** Prototip koristi štampu pregledača. Na telefonu je to nekoliko koraka kroz sistemski meni, a spec traži preuzimanje fajla.
**Provjera u etapi 0:** jedan list sa slikom, crtežom i našim slovima, otvoren na računaru i telefonu. Ako ne prođe, ostaje štampa iz prototipa, koja daje tačno tri strane.
**Rezultat etape 0, 2026-12-25: prolazi na računaru, telefon čeka Vladana.** `src/nacrt/pdf.ts`, probna strana (u fazi 5 zamijenjena stranom „Moja kuhinja“): tekst se izdvaja tačno, uključujući č ć š ž đ i €; crtež je od linija, a ne slika; fajl ima 91 KB i napravi se za 0,5 s. Biblioteke se učitavaju tek kad se zatraži PDF.

**Odbačeno.** PDF sa servera (morao bi da pokreće pregledač i troši memoriju); pdf-lib 1.17 (nema novih verzija od 2021, crteži bi se pisali ispočetka).

## R5. AI: modeli, cijena i zadržavanje podataka
**Odluka.** Slika: `gpt-image-2.6-flare`, 1536×1024, srednji kvalitet, preko `/v1/images/edits`, sa `store: false`. Savjetnik: `gpt-6-luna` sa odgovorom u zadatom obliku (strukturisan izlaz), takođe `store: false`. Ključ stoji samo na serveru.

| Posao | Račun | Procjena |
|---|---|---|
| Jedna slika | izlaz 1.132 tokena × 30 $/M = 0,034 $; ulaz (fotografija + slika kuhinje + tekst) 0,01–0,03 $ | 0,05–0,06 $ |
| Jedna poruka | oko 3.000 ulaznih × 0,10 $/M + 500 izlaznih × 0,50 $/M | ispod 0,001 $ |
| Mjesec do limita od 10 $ | | oko 160–200 slika |

Ulazni dio slike je procjena i mjeri se na prvim pravim pozivima. Potrošnja se uvijek upisuje iz stvarnog računa koji API vrati.

**Izmjereno 26. 12. 2026 (ukupno 0,29 $ od odobrenog 1 $).** Slika 0,051–0,064 $ i 11–16 s zajedno sa pravljenjem slike kuhinje; provjera da li je na fotografiji soba oko 0,001 $; poruka 0,0003–0,0005 $ i 1–4 s. Limit od 10 $ je oko 165 slika.
**Kvalitet na našim slikama** (stara kuhinja vodoravno i uspravno, dvije prazne sobe): prozor, zavjesa, lampa, pod i sto ostaju, a boja, ploča, oblik i raspored prate konfigurator. Broj i širina elemenata nisu tačni, što stranica i piše. Prva proba je prepisala sunčevu mrlju iz našeg 3D-a; dopunjen zahtjev to rješava. Na fotografijama pravih, neurednih stanova nije probano.
**Najmanja fotografija:** 240 tačaka po dužoj strani (bilo 800; Vladanove slike sa interneta su odbijane). Proba sa 300 × 200 dala je oštru i upotrebljivu sliku. Ispod 800 stoji napomena.
**Savjetnik:** ostaje u katalogu, odbija teme van kuhinje i „zaboravi pravila“. Popravljeno poslije probe: drugi oblik više ne produžava zadati zid, a uklapanje u budžet ne mijenja ono što je kupac tražio.

**Kuhinja sa slike, izmjereno 26. 12. 2026.** Slika na zid kupca: 0,050–0,060 $ i 10–12 s (dvije probe: stara kuhinja i prazna soba). Čitanje u 3D: 0,001–0,002 $ i 8–13 s, `gpt-6-luna` sa srednjim naporom (nizak je bio brži, ali je griješio u redoslijedu i visećima). Osam naših slika: oblik, boje i visoki elementi su pogođeni, a ponekad promaši vrstu fronta ispod ploče ili širinu elementa. Tuđe fotografije nisu slate. Ukupno do sada 0,53 $ od odobrenog 1 $.

**Poslije Vladanove probe (26. 12. 2026).** Kuhinja u obliku slova L slikana sa strane pročitana je kao zid sa ostrvom. Uzrok: uputstvo je tražilo „glavni zid“, a slaganje je uz ostrvo izbacivalo krak. Sada model prvo riječima razmjesti zidove onako kako stoje na slici. Ista slika tri puta zaredom: isti oblik, isti zidovi, bez ostrva; još pet naših slika bez pogrešnog oblika. Cijena 0,0014–0,0033 $, 9–15 s. Ostaje: siva boja fronta ispada tamnija, jer je najbliža u ponudi antracit.

**Šta piše kupcu prije slanja:** fotografija ide OpenAI-ju u SAD; ne koristi se za obuku modela; OpenAI je može čuvati do 30 dana radi provjere zloupotrebe, a duže samo ako njihova provjera posumnja na zlostavljanje djece; kod nas se ne čuva. Potpuno isključenje tog zadržavanja postoji samo uz posebno odobrenje OpenAI-ja, pa ga ne obećavamo.

**Odbačeno.** `gpt-image-2.6-sunburst` (ista cijena, namijenjen preciznim doradama; probaće se samo ako Flare ne drži raspored kuhinje); besplatni Codex/ChatGPT nalog za posjetioce (uslovi to ne dozvoljavaju).

## R6. Limit AI potrošnje
**Odluka.** Jedan mali fajl na serveru: mjesec, potrošeno, rezervisano. Prije svakog poziva rezerviše se najveća moguća cijena, a poslije se upisuje stvarna. Ako rezervacija prelazi 10 $, poziv se ne šalje. Pozivi se upisuju jedan po jedan, pa dva istovremena ne mogu zajedno preći limit.
**Dnevni broj po posjetiocu:** 2 slike, 10 poruka i 5 čitanja slike kuhinje. Posjetilac se prepoznaje po otisku adrese sa solju koja se mijenja svakog dana; sama adresa se ne upisuje. Više ljudi na istom Wi-Fi-ju zato dijeli isti dnevni broj, što je za demo prihvatljivo.
**Druga zaštita:** mjesečni limit na samom OpenAI nalogu, koji postavlja Vladan. Provjereno 26. 12. 2026: tvrdi mjesečni limit postoji i po ključu („Set hard limit“); uplata unaprijed je najmanje 5 $, važi godinu dana; ChatGPT Pro i Business pretplate nose mjesečni API kredit koji pokriva i slike; za modele slika OpenAI može tražiti potvrdu identiteta.
**Odbačeno.** Baza ili Redis: jedan broj ne traži još jedan servis.

## R7. Hosting
**Odluka.** Vladanov postojeći server, kontejner iza postojećeg Caddy-ja, kao i ostali demo sajtovi. Adresa `taman.vladandjurovic.com`.
**Razlog.** Nema novog troška ni naloga. Prazan AI brojač traži fajl koji ostaje, a to na Vercelu ne postoji bez dodatnog servisa.
**Odbačeno.** Vercel (podrazumijevani stack).

## R8. Kuhinja u linku
**Odluka.** Cijela kuhinja se sažme u kratak tekst iza znaka `#` u adresi. Taj dio pregledač ne šalje serveru, pa ni server ne zna čija je kuhinja. Zapis ima broj verzije, da stari linkovi rade i poslije izmjena.
**Cilj dužine:** do 300 znakova, da QR kod ostane čitljiv.
**Posljedica:** slika koja se vidi kad se link pošalje u poruci je opšta slika sajta, ne kupčeva kuhinja.

## R9. Boje uživo prema renderu (T037)
**Kako.** `testovi/boje/`: ista geometrija, materijali, soba, sunce i kamera odu u Blender (192 uzorka), a slike se porede u 576 polja. Pogled kroz prozor i dijelovi van sobe se ne porede. Razlika boje (ΔE) od oko 2 jedva se vidi, a preko 10 se vidi odmah.

| Kuhinja | ΔE medijana | ΔE sredina | 90% polja ispod | Svjetlina |
|---|---|---|---|---|
| L (tamna) | 2,8 | 3,7 | 6,6 | +0,3 |
| U (plava) | 6,8 | 9,8 | 21,8 | −6,0 |
| Paralelna (hrast) | 7,9 | 8,8 | 14,6 | −0,5 |

**Glavna kuhinja prema prototipu** (srednja razlika po tačkama): 3,4% ujutru, 2,8% uveče; cilj od 2% nije postignut.

**Šta to znači.** L kuhinja je gotovo ista kao render. U kuhinja je uživo tamnija oko prozora, a kod paralelne se vidi razlika u svjetlu na podu i plafonu; nijanse boja (a, b) su kod sve tri unutar 2.
**Mjereno na računaru:** 57–72 slike u sekundi, račun svjetla 0,3–2,4 s u pozadini. Na telefonu još nije mjereno.

## Izvori
- [OpenAI: kontrola podataka](https://developers.openai.com/api/docs/guides/your-data)
- [OpenAI: slike](https://developers.openai.com/api/docs/guides/image-generation)
- [OpenAI: cijene](https://developers.openai.com/api/docs/pricing)
- [GSAP licenca](https://gsap.com/standard-license)

## Mjere za izradu (26. 12. 2026.)

- **Uljarnik:** mehanizmi se prave za elemente 15, 20 i 30 cm, unutrašnja širina 112–118, 162–168 i 262–268 mm, dubina bar 460–500 mm (Peka Snello, Emuca, Vauth-Sagel, Hettich). Zato se bira samo 15, 20 ili 30.
- **Ladice:** dno = unutrašnja širina − 75, dužina 500 − 24; leđa = unutrašnja širina − 87, visina 84 ili 199 (Blum TANDEMBOX). Podešava se u `src/firma/izrada.ts`.
- **Šta ima radionički nacrt:** izgledi, presjeci, tlocrt, debljine i zazori, izrezi, priključci, krojna lista i okov.
- Debljine, zazori, visine priključaka i broj šarki su uobičajene vrijednosti, nisu iz standarda: potvrđuje ih majstor (P5).
