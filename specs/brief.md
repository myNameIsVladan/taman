# Brief: kuhinje-po-mjeri

> Status: Odobren | Krug pitanja: 2 | Ažurirano: 2026-12-24
> Odobreno: 2026-12-24

## Početni opis (Vladanovim riječima)
Pravimo premium web sajt za dizajn, izradu i prodaju kuhinja po mjeri. Želim Awwwards / Site of the Day nivo dizajna, sa fotorealističnim 3D prikazima, interaktivnim konfiguratorom i vrhunskim korisničkim iskustvom.

Cilj je da korisnik može samostalno dizajnirati svoju kuhinju, vizualizovati je u prostoru i poslati upit za izradu.

**Ključne funkcionalnosti**
1. Interaktivni 3D konfigurator kuhinje u realnom vremenu.
2. Unos dimenzija prostorije, pozicije vrata, prozora i instalacija.
3. Izbor oblika kuhinje (L, U, linearna, paralelna, sa ostrvom).
4. Drag & drop dodavanje i pomjeranje kuhinjskih elemenata.
5. Promjena frontova, boja, materijala, tekstura, ručkica i radnih ploča.
6. Izbor sudopera, slavina, rasvjete i ugradnih uređaja.
7. Realistične animacije otvaranja ladica i ormarića.
8. Promjena podova, zidova, ambijenta i osvjetljenja.
9. Virtuelni obilazak kuhinje iz prvog lica.
10. Automatsko generisanje 2D i 3D nacrta sa dimenzijama.
11. Mogućnost učitavanja fotografije sopstvenog prostora i AI vizualizacije nove kuhinje.
12. Dinamički kalkulator okvirne cijene.
13. Čuvanje, dijeljenje i preuzimanje projekta u PDF formatu.
14. Slanje upita sa kompletnom konfiguracijom i zakazivanje mjerenja.
15. AI dizajner enterijera koji predlaže kombinacije materijala i raspored elemenata.
16. Galerija realizovanih projekata i katalog materijala.

**Kreativna direkcija**
Želim luksuznu, minimalističku estetiku inspirisanu italijanskim dizajnom enterijera. Prirodni materijali, orah, hrast, mermer, kamen, mat površine, elegantna tipografija i arhitektonska fotografija.

Zamisli hero sekciju u kojoj se tokom skrolovanja kuhinja postepeno sastavlja pred očima korisnika, od prazne prostorije i tehničkog nacrta do potpuno opremljene, fotorealistične kuhinje. Koristi cinematic animacije, WebGL, scroll-driven storytelling, makro prikaze materijala i elegantne tranzicije.

Želim da konfigurator bude intuitivan čak i za osobe koje nikada nisu koristile programe za dizajn enterijera. Poseban fokus na performanse i mobilno iskustvo.

Izbjegavaj generičan AI dizajn i klasične templejte. Sajt treba da izgleda kao rad nagrađivanog svjetskog digitalnog studija.

**Način rada**
Možeš koristiti Codex za generisanje slika, razvoj, kreiranje vizuelnih resursa i sve ostalo što ti je potrebno.

Prije početka izrade sačekaj da ti pošaljem reference. Detaljno ih analiziraj i postavljaj mi konkretna pitanja u nekoliko krugova dok u potpunosti ne razumiješ moju viziju. Razmišljaj kao kreativni direktor, arhitekta, dizajner enterijera, senior UX/UI dizajner i WebGL ekspert. Predloži dodatne inovativne funkcionalnosti, kreativni koncept, strukturu sajta, animacije i tehnički pristup. Kreni sa izradom tek nakon mog odobrenja.

## Vrsta i moduli
- Za koga: demo pod izmišljenim brendom, nudi se više proizvođača kuhinja
- Moduli: sajt + web-app (konfigurator, sačuvani projekti, upiti)
- Ima korisnički interfejs: da (→ faza dizajna: da)

---
## Šta znamo
### Cilj i problem
- Demo kojim Vladan pridobija proizvođače kuhinja; prilagođava se firmi koja kupi.
- Posjetilac sam dizajnira kuhinju, vidi je u prostoru i vidi kako bi izgledao upit za izradu.
- Kad se sudare realan izgled i broj funkcija, pobjeđuje realan izgled.
### Korisnici
- Vlasnik firme koji gleda demo i odlučuje.
- Njegov kupac: naručuje kuhinju po mjeri i nikada nije koristio program za dizajn enterijera.
### Obim: šta mora (prva verzija)
- **Tri nivoa kuhinja** (osnovna, srednja, premium), svi prikazani jednako lijepo; razlika je u materijalu i cijeni.
- **Šest gotovih kuhinja**, po dvije u nivou. Svaka može biti polazna tačka i mijenja joj se izgled.
- **Konfigurator, dva ulaza:** a) vođeno u četiri koraka (oblik, zidovi, oprema, voda i struja) pa slobodno mijenjanje i pomjeranje; b) gotova kuhinja kojoj se mijenjaju materijali i oprema.
- Šetnja iz prvog lica; ladice i ormarići se otvaraju na dodir.
- PDF sa tlocrtom, izgledom zidova, mjerama, spiskom elemenata i okvirnom cijenom.
- **AI vizualizacija** iz fotografije sopstvenog prostora i **AI dizajner**: rade uživo na demu preko API ključa sa malim limitom (odluka poslije pitanja 17, zamjenjuje odgovore 9 i 13).
- Kuhinja se sama provjerava (sudar vrata i ladica, razmaci, prolaz) i nudi ispravku.
- „Dan u kuhinji“: klizač od jutra do večeri i LED.
- Cijena kao raspon, po našem oglednom cjenovniku usklađenom sa domaćim cijenama.
- Frontovi: ravni (melamin, mat lak, furnir), ramovani klasični, rebrasti i staklo sa svjetlom.
- Uređaji, slavine i sudopere bez marke, u tri klase; firma kasnije ubacuje svoje marke.
- Cijena uključuje elemente, radnu ploču, okov i montažu; uređaji su poseban red koji se može isključiti.
- Galerija: naše kuhinje, jasno označene kao ogledni projekti, sa dugmetom „kreni od ove“; poređenje prije/poslije na njima.
- Upit i zakazivanje mjerenja samo kao prikaz: ništa se ne šalje i ne čuvaju se lični podaci.
- Telefon: isti tok kao na računaru, druge komande (izbor dodirom, pomjeranje strelicama ili zamjenom mjesta).
#### Šest kuhinja
| Nivo (od) | Kuhinja | Oblik |
|---|---|---|
| Osnovna, 1.800 € | bijela sa hrastom | jedan zid |
| Osnovna | maslinasta | mali L |
| Srednja, 4.000 € | tamna sa drvetom i LED-om | L |
| Srednja | plava ramovana | U |
| Premium, 9.000 € | orah i kamen, glavna kuhinja uvoda | sa ostrvom |
| Premium | svijetli hrast i travertin | paralelna |

Cijene su ogledne, sa montažom i bez uređaja; nije ih potvrdio proizvođač.

### Obim: šta može kasnije
- Panel za firmu (upiti, kalendar mjerenja, cjenovnik), stvarno slanje upita, prave fotografije radova.
- Neizabrane ideje iz pitanja 19: prilagođavanje visini korisnika, uzorci na kućnu adresu.
### Šta NE radimo
- Konfigurator za pretplatu više firmi u jednoj aplikaciji.
- Javni posjetioci ne koriste Vladanovu ChatGPT/Codex pretplatu (uslovi OpenAI-ja zabranjuju davanje naloga drugima).
- Tuđe fotografije kuhinja bez dozvole.
- Zvuk i muzika.
- Ljudi u kadrovima.
### Sadržaj i podaci
- 18 referenci je analizirano u `specs/reference.md`.
- Kuhinje, materijale, cjenovnik i tekstove pravimo sami.
### Integracije i kanali
- OpenAI API za AI sliku i AI dizajnera; ključ pravi Vladan i sam postavlja limit potrošnje. Naplaćuje se odvojeno od pretplate.
- Limit: **10 $ mjesečno** za cijeli sajt; po posjetiocu 2 slike i 10 poruka dnevno.
- Cijene provjerene 2026-12-24 na OpenAI cjenovniku (gpt-image-2.6): izlazna slika 1536×1024 je 0,034 $ (srednji) ili 0,041 $ (visoki kvalitet). Uz poslatu fotografiju računamo oko 0,05–0,06 $, a poruku oko 0,005 $; to su procjene, mjere se na probi.
### Izgled i ton
- Luksuzno i minimalistički, po uzoru na italijanski dizajn enterijera: orah, hrast, mermer, kamen, mat površine.
- Uvod: kuhinja od **oraha i kamena sa ostrvom**, LED ispod visećih, u **savremenom stanu sa pogledom na planine**; sastavlja se skrolom od praznog prostora i crteža do gotove.
- Glavna kuhinja: **bez ručkica** (tamni žlijeb), svijetli kamen krem podloge sa toplim žilama.
- Tragovi života u kadru (šolja, hljeb, krpa), bez ljudi.
- Uvod je kratak, 5 kadrova: prazan prostor, crtež, orah i kamen, svjetlo, gotova kuhinja. Dugme „Napravi svoju“ je stalno vidljivo.
- Tipografija: mirno pismo bez serifa, kao na arhitektonskom crtežu.
- Tekst se obraća na Vi, kratko i toplo.
- Svjetlo sajta prati dan: počinje jutrom na svijetloj podlozi, smiruje se ka večeri. Konfigurator ostaje svijetao.
- Elegantna tipografija i arhitektonska fotografija, bez generičnog AI izgleda i klasičnih templejta.
- Jezici: crnogorski i engleski od početka.
### Rok, budžet, održavanje
- Kadrovi uvoda se prave na **tri načina za poređenje**: render iz 3D-a, render sa AI doradom i Kling video. Vladan bira kad vidi rezultate; Kling pokreće on, a kupovina kredita traži njegovu dozvolu.
- Demo otvara svako sa linkom, bez pojavljivanja na Googleu.
- Nema roka. Prvo **proba realizma** na jednoj kuhinji (uvod, jedan kadar konfiguratora, ladica); ostalo tek kad Vladan potvrdi da izgleda pravo.
### Tehnička ograničenja
- Poseban fokus na performanse i mobilno iskustvo.
- Izrada počinje tek poslije Vladanovog odobrenja. Svaka potrošnja novca traži njegovu dozvolu.

## Pretpostavke
- [P1] Kad se AI limit potroši, posjetilac dobija gotov prompt i sliku svoje kuhinje iz 3D-a, da nastavi u svom AI-ju.
- [P2] Prije slanja fotografije na AI traži se saglasnost i jasno piše kome ide; kod nas se ne čuva.
- [P3] Provjera kuhinje i raspored rade po pravilima struke, bez AI-ja, da budu tačni i besplatni.
- [P4] Kad se mjesečni limit potroši, AI se sam isključuje do sljedećeg mjeseca.
- [P5] Pravila rasporeda i ogledni cjenovnik provjerava majstor prije nego što ih firma koristi sa kupcima.

## Prijedlozi koji čekaju odluku
- Tri nivoa prikaza: unaprijed renderovani kadrovi u uvodu, uvjerljiv 3D uživo u konfiguratoru, poseban render konačne kuhinje na zahtjev.

## Otvorena pitanja
Nijedno ne mijenja obim prve verzije.
- Ime brenda: riješeno 2026-12-24, **Taman**.
- Proba realizma: potvrđena 2026-12-25 („Izgleda stvarno“).
- Način izrade uvoda: Vladan još nije izabrao. Do tada važi pretpostavka iz speca: Codex dorada. Kling nije pokrenut.
- API ključ: Vladan ga pravi kad AI dio bude spreman.

## Spisak za klijenta
<!-- Pitanja označena (klijent), spremna za poziv ili mejl. -->

---
## Zajedničko razumijevanje
Pravimo demo sajt izmišljenog brenda kuhinja po mjeri, kojim Vladan pridobija proizvođače kuhinja. Sajt pokazuje šest kuhinja u tri nivoa, od osnovne za mali stan do oraha sa ostrvom, i svaka je prikazana jednako lijepo. Na početku se glavna kuhinja, orah i svijetli kamen u stanu sa pogledom na planine, sastavlja u pet kadrova dok se skroluje.

Posjetilac može odmah da napravi svoju kuhinju. Kreće ili kroz četiri koraka (oblik, zidovi, oprema, voda i struja) ili od gotove kuhinje. Zatim mijenja frontove, boje, radne ploče i uređaje, pomjera elemente, otvara ladice, prolazi kroz kuhinju i gleda je od jutra do večeri. Sajt ga upozorava na greške u rasporedu i nudi ispravku.

Cijelo vrijeme vidi okvirni raspon cijene sa montažom. Na kraju dobija PDF sa nacrtom i mjerama i vidi kako bi izgledao upit firmi, ali se u demu ništa ne šalje. Može i da ubaci fotografiju svog prostora i razgovara sa AI savjetnikom, uz limit od 10 $ mjesečno za cijeli sajt.

Sajt radi na telefonu i računaru, na crnogorskom i engleskom, i otvara se preko linka. U prvoj verziji nema panela za firmu, stvarnog slanja upita, zvuka ni pravih marki uređaja.

Realan izgled je važniji od broja funkcija. Zato prvo pravimo probu na jednoj kuhinji, a ostalo tek kad Vladan kaže da izgleda pravo. Uspjelo je ako firma poslije pregleda dema traži ponudu.

---
## Dnevnik pitanja
<!-- Krug N (datum): broj pitanja, ključni zaključci u 2–4 stavke. -->
### Krug 1 (2026-12-24): 20 pitanja
- Demo za više firmi, tri nivoa kuhinja, šest gotovih kuhinja, realizam ispred funkcija.
- Dva ulaza u konfigurator: vođeno pa slobodno, i gotova kuhinja.
- AI ide uživo preko API ključa sa malim limitom; Vladan je to promijenio u toku kruga.
- Prvo proba realizma na jednoj kuhinji.
### Krug 2 (2026-12-24): 16 pitanja
- Glavna kuhinja bez ručkica, svijetli kamen sa toplim žilama, pet kadrova, bez ljudi i bez zvuka.
- Četiri vrste frontova, uređaji bez marke u tri klase, cijena sa montažom.
- AI limit 10 $ mjesečno, 2 slike i 10 poruka po posjetiocu.
- Uvod se proba na tri načina, pa Vladan bira.
