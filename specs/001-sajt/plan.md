# Plan: Taman, sajt za kuhinje po mjeri

> Cjelina: 001-sajt | Kreirano: 2026-12-25 | Status: Odobren
> Ulaz: `spec.md`, `dizajn/dizajn.md`, `.sd/ustav.md`
> Odobreno: 2026-12-25, uz izmjenu: radi se samo verzija A „Radni list“ (Vladan: „samo cemo a verziju raditi, ne mora b“)

## Sažetak
Sajt u izgledu A „Radni list“. Sve što kuhinja zna o sebi (mjere, raspored, pravila, cijena, nacrt, link) piše se jednom i testira bez ekrana; stranice samo prikazuju rezultat. Odobreni prototip se ne piše ispočetka, nego se sređuje u Astro sa TypeScriptom. Server radi samo dva posla, AI sliku i savjetnika, uz limit od 10 $ mjesečno. Najteži dio je 3D u sobi bilo kojih mjera, pa se on provjerava prvi.

## Tehnički kontekst
- **Jezik/verzija:** TypeScript 6 (strict), Node 24, pnpm. Python samo za Blender i pripremu slika.
- **Framework / glavne zavisnosti:** Astro 7.5, `@astrojs/node` 11.2, three 0.187 (zaključano), n8ao, GSAP (samo uvod), zod 4.6, jsPDF 4.2 + svg2pdf.js, qrcode-generator. OpenAI se zove običnim `fetch`, bez paketa `openai` (dva poziva, jedna zavisnost manje). Bez Reacta i Tailwinda.
- **Podaci / baza:** nema baze. Kuhinja je u linku i u uređaju kupca; AI brojač je jedan fajl na serveru.
- **Autentikacija:** nema.
- **Testiranje:** Vitest (raspored, pravila, cijena, link, limit), Playwright (tokovi na 390 i 1440 px), axe (pristupačnost), Lighthouse, mjerenje boja uživo prema renderu. Biome i `astro check`.
- **Hosting i okruženja:** lokalno → produkcija na Vladanovom postojećem serveru, iza postojećeg Caddy-ja.
- **Spoljni servisi:** OpenAI API (Vladanov ključ). Codex za slike samo u izradi.
- **Ciljne platforme / uređaji:** od 360 px do velikog ekrana; posljednje dvije verzije Chromea, Safarija, Firefoxa i Edgea. Bez WebGL-a kupac vidi slike, nacrt, spisak i cijenu.
- **Ciljevi performansi:** prva slika do 2,5 s na 4G; uvod do 5 MB; prva scena konfiguratora do 6 MB; promjena materijala do 0,5 s; 30 slika u sekundi na telefonu, 60 na računaru.
- **Ograničenja:** jedan Blender u isto vrijeme zbog memorije; svaka potrošnja traži Vladanovu dozvolu; `noindex`.

## Provjera ustava (KAPIJA)
| Pravilo | Prije | Poslije | Napomena |
|---|---|---|---|
| I. Razumijevanje prije koda | da | da | brief, spec i dizajn odobreni |
| II. Odobrenja | da | da | izgled 3D-a, svaka kuhinja, API ključ, DNS i objava traže posebno „da“ |
| III. Dizajn prije gradnje | da | da | tokeni verzije A prenose se bez izmjene |
| IV. Mali provjerljivi koraci | da | da | etape ispod; sva računica ima testove |
| V. Jednostavno, Docker za servise | da | da | nema baze, jedan kontejner; odstupanja na dnu |
| VI. Podaci i tajne | da | da | ključ samo na serveru; fotografije i poruke se ne čuvaju |
| VII. Tekst i jezik | da | da | crnogorski i engleski u odvojenim fajlovima |
| VIII. Kvalitet | da | da | axe, Lighthouse i pravi telefon prije objave |

## Kako radi
```
Kuhinja (jedan zapis) ──► ekran, PDF, link, QR
   │
   ├─ raspored → pravila → „Ispravi“
   ├─ cijena i spisak
   ├─ nacrti (SVG)
   └─ 3D: soba + elementi + svjetlo (račun u pozadini)

Server:  /api/slika   /api/savjetnik ──► limit ──► OpenAI
```
- **Jedno stanje.** Svaka promjena mijenja `Kuhinju`; sve ostalo se iz nje računa. Zato se ekran i PDF ne mogu razići (SC-004).
- **3D ne zna za ekran.** Prima kuhinju i vraća sliku i dodirnuti element. U prototipu su 3D i dugmad u istom fajlu, pa se razdvajaju.
- **Svjetlo.** Gotove kuhinje koriste svjetlo iz Blendera; čim se promijeni prostor, pregledač ga računa sam (`istrazivanje.md`, R1).

## Odluke
| # | Odluka | Razlog | Odbačeno |
|---|---|---|---|
| O1 | Astro umjesto Next.js-a *(mijenja koncept, odjeljak 9)* | odobreni prototip i 3D su običan JavaScript; manje koda na telefonu | Next.js + React Three Fiber: pisanje svega drugi put i rizik da odobrena slika više ne bude ista |
| O2 | CSS iz prototipa umjesto Tailwinda | izgled je odobren i ima tokene | isti izgled napisan drugi put |
| O3 | Samo izgled A; prototip B ostaje u `dizajn/prototip/` kao referenca *(2026-12-25)* | Vladanova odluka pri odobrenju plana | obje verzije u istoj aplikaciji |
| O4 | Adrese bez oznake verzije: `/kuhinje`, engleski `/en/kuhinje` | jedan izgled, kraći linkovi | `/a/…` i `/b/…` |
| O5 | Svjetlo sobe računa pregledač | mjere sobe bira kupac; proba na zidovima odstupa 3–4% | server za render; ravnomjerno svjetlo |
| O6 | Vladanov server, `taman.vladandjurovic.com` | bez novog troška, isto kao ostali demo sajtovi | Vercel: AI brojač bi tražio još jedan servis |
| O7 | PDF kao pravi fajl, napravljen u pregledaču | na telefonu se preuzima jednim dodirom | štampa pregledača ostaje kao rezerva |
| O8 | Dnevni AI broj po otisku adrese koji se svakog dana mijenja | ne čuva lični podatak | nalozi, kolačići za praćenje |
| O9 | Demo za firmu = isti kod, drugi `src/firma/`, drugi kontejner | više firmi u jednoj aplikaciji je van obima | baza firmi i panel |
| O11 | AI slika ima odnos stranica kupčeve fotografije, a ne uvijek 1536×1024 | prije i poslije se poklapaju, i kod uspravne fotografije | isjecanje na 3:2 |
| O12 | `checkOrigin` u Astru isključen; obje AI rute same porede Origin i Host | Astro ne zna port ni adresu iza Caddy-ja i odbijao je i naš sajt | podešavanje dozvoljenih domena po firmi |
| O13 | Kuhinja sa slike: AI čita samo vrste, širine i oznake iz kataloga, a kuhinju slaže `src/kuhinja/sa-slike.ts` | rezultat se mijenja, ima mjere i cijenu, i uvijek prolazi pravila; ispod 0,2 centa po slici | alati koji od slike prave 3D model: jedan komad bez mjera i cijene |
| O10 | Uvod ostaje u verziji sa Codex doradom (P6) | već ugrađen u izgled A i pregledan | Kling: čeka Vladanov odgovor o kreditima; mijenja samo kadrove |

Obrazloženja, mjerenja i izvori: `istrazivanje.md`.

## Struktura projekta
```
kuhinje-po-mjeri/
├─ src/
│  ├─ pages/        [...jezik]/{index,kuhinje,kuhinje/[id],materijali,kako-radimo,
│  │                koraci,napravite,moja-kuhinja,nacrt,uporedi,fotografija,privatnost} · 404
│  │                api/{slika,savjetnik,stanje}.ts
│  ├─ kuhinja/      model · raspored · pravila · ispravke · cijena · spisak · link · istorija   (čista logika, testovi pored)
│  ├─ nacrt/        tlocrt · zid · listovi (kupac) · majstor · pdf
│  ├─ 3d/           scena · soba · svjetlo (radnik) · materijali · elementi/ · uredjaji/ · setnja · dan · dotjerivanje
│  ├─ izgled/       tokeni.css · stilovi · dijelovi (Astro)
│  ├─ ponasanje/    klizač · povlačenje · panel · konfigurator · koraci · uvod
│  ├─ firma/        firma.ts · materijali.ts · uredjaji.ts · cjenovnik.ts · kuhinje/ · provjera.ts
│  ├─ tekst/        me.ts · en.ts
│  └─ server/       limit.ts · openai.ts · zahtjev.ts
├─ public/          fontovi, slike, 3D podaci
├─ izrada/          Blender i Python skripte (iz prototipa)
├─ testovi/         tokovi u pregledaču, mjerenje boja
├─ objava/          Dockerfile · docker-compose.yml · caddy-blok.txt · objavi.sh
├─ izvor/           ulazne teksture (postoji)
└─ specs/           dokumenti i prototip (ostaju kao referenca)
```

## Model podataka
→ `model-podataka.md`

## Ugovori / API
→ `ugovori/link.md` (kuhinja u linku), `ugovori/ai.md` (slika, savjetnik, limit)

## Etape
| Etapa | Šta Vladan dobija | Njegova odluka |
|---|---|---|
| 0. Temelj i tri probe | prazan sajt sa izgledom A i testovima; svjetlo u dvije nove sobe, PDF sa našim slovima, brzina na telefonu | brzina na telefonu |
| 1. Kuhinja bez slike (US2, US3, US4) | raspored, pravila, cijena i link za svih pet oblika, sa testovima | nema |
| 2. 3D za sve oblike (US2, US5) | L, U, paralelna i ostrvo u sobi po mjeri; svi frontovi, sudopere i uređaji | **da li i dalje izgleda stvarno** |
| 3. Konfigurator i četiri koraka (US2, US3, US4) | puna kuhinja po mjeri, prevlačenje, „Ispravi“ | pregled |
| 4. Početna i uvod (US1) | uvod i tri ulaza povezani sa konfiguratorom | pregled |
| 5. Moja kuhinja (US6) | PDF, link, QR, poređenje, primjer upita | **odobrenje glavne kuhinje** |
| 6. Kuhinje, materijali, kako radimo (US7) | ostalih pet kuhinja, jedna po jedna, sa svojim renderima | odobrenje svake |
| 7. AI (US8, US9) | slika na fotografiji i savjetnik uživo, sa limitom | API ključ i limit na nalogu |
| 8. Engleski, podešavanje firme, kvalitet (US10) | prevod, proba sa drugom firmom, pristupačnost, brzina, Safari i Firefox | pregled prevoda |
| 9. Objava | adresa sa `noindex` | posebno „da“ za DNS, Caddy i objavu |

Rok se ne obećava prije etape 2, jer tek ona pokazuje koliko traje jedna kuhinja.

## Provjere
| Šta | Kako |
|---|---|
| SC-004 mjere, spisak, cijena | 100 nasumičnih kuhinja: zbir je jednak zidu, a PDF i ekran imaju iste brojeve |
| SC-005 pravila | za svako pravilo ispravan i pogrešan raspored; svih šest kuhinja bez upozorenja |
| SC-006 limit | istovremeni pozivi, pun limit i novi mjesec, sa lažnim OpenAI-jem |
| SC-007 link | svaka kuhinja iz linka jednaka polaznoj, na oba jezika |
| NFR-001 realnost | boje uživo prema renderu iste kuhinje, pa Vladanova ocjena na telefonu |
| NFR-005 pristupačnost | axe na svim stranicama, cijeli tok samo tastaturom |
| SC-001 snalaženje | 5 ljudi, od početne do dva prijedloga za 3 minuta; organizuje Vladan prije objave |

## Okruženja i isporuka
- **Lokalno:** `pnpm dev`; AI bez ključa vraća gotov primjer, jasno označen.
- **Staging:** nema posebnog; isti kontejner se prvo pokrene lokalno.
- **Produkcija:** kontejner `taman` na postojećem serveru, do 256 MB memorije, sa malim trajnim folderom za AI brojač. Slika kontejnera se pravi na računaru i prenosi. Caddy dobija jedan blok, uz kopiju starog fajla, `caddy validate` i provjeru ostalih sajtova odmah poslije. Povratak: prethodna slika ostaje na serveru.
- **Git:** lokalni commit poslije svake etape. GitHub repo samo ako ga Vladan zatraži; do tada se provjere pokreću lokalno.
- **Tajne (.env ključevi, bez vrijednosti):** `OPENAI_API_KEY`, `AI_MJESECNI_LIMIT_USD`, `SAJT_ADRESA`, `PODACI_FOLDER`, `IZA_POSREDNIKA`
- **Mjesečni trošak:** 0 € novog bez AI-ja; AI najviše 10 $.

## Rizici
- **Svjetlo u drugoj sobi ne bude dovoljno tačno.** Proba je rađena samo na jednoj sobi. Provjerava se u etapi 0; rezerva je dvanaest unaprijed izračunatih soba.
- **3D zastajkuje na telefonu.** Brzina još nije izmjerena na pravom uređaju. Mjeri se u etapi 0; rezerva su manja rezolucija i mirnije sjenke dok se kamera kreće.
- **Šest kuhinja i pet oblika su mnogo posla.** Zato se elementi sklapaju iz istih dijelova, a ostalih pet kuhinja čeka odobrenje glavne.
- **AI promijeni raspored kuhinje na fotografiji.** Rezultat nosi oznaku da mjere sa slike nisu tačne; mjeri se na probnim slikama prije uključivanja.
- **Memorija računara pri renderovanju.** Blender se pokreće samo kad je ima dovoljno i nikad uz druga dva projekta.
- **Pravila i cjenovnik nije potvrdio majstor.** To piše na sajtu dok se ne provjeri.

## Odstupanja od ustava
| Pravilo | Zašto je potrebno | Zašto jednostavnije ne ide |
|---|---|---|
| V. Podrazumijevani stack (Astro umjesto Next.js-a, bez Tailwinda, bez Vercela) | O1, O2, O6 | već jeste jednostavnije: manje zavisnosti i nema novog servisa |
