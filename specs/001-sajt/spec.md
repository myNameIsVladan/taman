# Spec: Taman, sajt za kuhinje po mjeri

> Cjelina: 001-sajt | Kreirano: 2026-12-25 | Status: Odobren
> Izvor: `specs/brief.md`, `specs/koncept.md`, `dizajn/proba-realizma.md`
> Odobreno: 2026-12-25

Demo izmišljenog brenda kojim Vladan pridobija proizvođače kuhinja. Posjetilac sam napravi kuhinju, vidi je kako bi stvarno izgledala, zna okvirnu cijenu i vidi šta bi firma dobila od njega. Kad se sudare realan izgled i broj funkcija, pobjeđuje realan izgled.

## Ko koristi sajt

| Uloga | Šta radi | Nalog |
|---|---|---|
| Vlasnik firme | gleda demo i odlučuje da li želi ovakav sajt | ne treba |
| Kupac kuhinje | pravi svoju kuhinju, nikada nije koristio program za enterijer | ne treba |
| Vladan | prilagođava demo firmi i prati AI potrošnju | nema ga na sajtu; radi u podešavanjima projekta |

## Korisničke priče i provjera

Oznake u zagradama vezuju scenario za zahtjeve ispod.

### US1: Uvod koji pokaže kuhinju po mjeri (Prioritet: P1)
Vlasnik firme otvori link, najčešće na telefonu. Dok skroluje, prazan zid postaje kuhinja od oraha i kamena: plava linija, crtež, materijal, veče, jutro.

**Zašto ovaj prioritet:** u prvih deset sekundi odlučuje da li će gledati dalje.
**Samostalna provjera:** link se otvori na telefonu i uvod se prođe do dugmeta „Napravite svoju“.

**Scenariji prihvatanja:**
1. **Dato** prvi dolazak na sajt, **kad** se stranica otvori, **onda** se prva slika, ime i dugme „Napravite svoju“ vide odmah, prije bilo kakve animacije. (FR-001, FR-002)
2. **Dato** otvoren uvod, **kad** posjetilac skroluje naprijed ili nazad, **onda** se pet kadrova smjenjuje istim redom u oba smjera, a crtež i mjere leže tačno na kuhinji. (FR-003)
3. **Dato** otvoren uvod, **kad** posjetilac izabere „Preskoči“, **onda** odmah stiže na „Odakle krećete?“. (FR-004, FR-006)
4. **Dato** uređaj na kome je uključeno smanjeno kretanje, **kad** se otvori početna, **onda** se umjesto animacije vide tri mirne slike sa istim tekstom. (FR-005)
5. **Dato** odjeljak „Odakle krećete?“, **kad** posjetilac izabere „Ne znam šta želim“ i dopuni rečenicu „Želim kuhinju koja je…“, **onda** dobije jednu od šest kuhinja, razlog u jednoj rečenici i dugme „Krenite od ove“. (FR-006, FR-007)
6. **Dato** bilo koja stranica na crnogorskom, **kad** posjetilac prebaci na engleski, **onda** ostaje na istom mjestu i sa istom kuhinjom, a sav tekst je na engleskom. (FR-008)

### US2: Gotova kuhinja prilagođena mom zidu (Prioritet: P1)
Kupac izabere jednu od šest kuhinja, povuče plavu liniju do dužine svog zida i mijenja joj izgled. Cijena se mijenja pred njim.

**Zašto ovaj prioritet:** najkraći put do „ovo bi bila moja kuhinja“ i dio koji je proba već potvrdila.
**Samostalna provjera:** glavna kuhinja se svede sa 4,20 m na drugu dužinu, promijene se front, ploča i slavina, i svaki put se vidi nova slika i cijena.

**Scenariji prihvatanja:**
1. **Dato** gotova kuhinja, **kad** kupac povuče plavu liniju ili upiše dužinu zida, **onda** se elementi preslože tako da ukupna širina bude tačno jednaka zidu, a spisak širina se odmah osvježi. (FR-010, FR-011, FR-012)
2. **Dato** kuhinja na ekranu, **kad** kupac promijeni front, boju, ručkicu, radnu ploču, zidnu oblogu, pod ili boju zida, **onda** se promjena vidi na samoj kuhinji, a pogled ostaje gdje je bio. (FR-013, FR-014)
3. **Dato** kuhinja na ekranu, **kad** kupac izabere drugu klasu uređaja, sudoperu, slavinu ili rasvjetu, **onda** se predmet zamijeni i cijena osvježi. (FR-015, FR-020)
4. **Dato** vidljiva cijena, **kad** je kupac dodirne, **onda** vidi stavke, uređaje kao poseban red koji može da isključi i tri izbora koji cijenu najviše mijenjaju, svaki sa iznosom razlike. (FR-020, FR-021, FR-022)
5. **Dato** bilo koja cijena na sajtu, **kad** je posjetilac vidi, **onda** je to raspon sa oznakom da je okviran i ogledan. (FR-023)
6. **Dato** promjena koja se kupcu ne sviđa, **kad** izabere „Vrati“, **onda** se kuhinja vrati na prethodno stanje. (FR-016)

### US3: Moja kuhinja u četiri koraka (Prioritet: P1)
Kupac koji zna svoj prostor odgovori na četiri pitanja i dobije dva gotova prijedloga: povoljniji i onaj sa više ladica.

**Zašto ovaj prioritet:** obećanje sajta je da kuhinju može da napravi i neko ko to nikada nije radio.
**Samostalna provjera:** osoba koja prvi put vidi sajt bez pomoći stigne od prvog koraka do dva prijedloga.

**Scenariji prihvatanja:**
1. **Dato** prvi korak, **kad** kupac bira oblik, **onda** nudi mu se jedan zid, L, U, paralelna i ostrvo, a oblik koji ne staje u unijete mjere ostaje vidljiv sa kratkim razlogom. (FR-030, FR-031)
2. **Dato** korak „Zidovi“, **kad** kupac povuče liniju ili upiše mjere i doda vrata i prozor, **onda** se prostorija mijenja pred njim i svaka mjera piše uz zid. (FR-032)
3. **Dato** kupac koji ne zna mjere, **kad** izabere „Ne znam svoje mjere“, **onda** dobije tipične mjere koje kasnije može da promijeni. (FR-033)
4. **Dato** koraci „Oprema“ i „Voda i struja“, **kad** kupac izabere uređaje i dodirne zid sa instalacijama, **onda** sajt složi dva prijedloga sa slikom, cijenom i spiskom elemenata. (FR-034, FR-035)
5. **Dato** prijedlog u kome je nešto moralo da se pomjeri, **kad** se prikaže, **onda** piše šta je pomjereno, koliko i zašto. (FR-036)
6. **Dato** bilo koji korak, **kad** se kupac vrati nazad, **onda** raniji odgovori ostaju sačuvani. (FR-037)

### US4: Slobodno pomjeranje uz provjeru (Prioritet: P2)
Kupac pomjera, dodaje i zamjenjuje elemente. Sajt mu na samom mjestu kaže šta u stvarnoj kuhinji ne bi radilo.

**Zašto ovaj prioritet:** daje potpunu slobodu, ali kuhinja iz US2 i US3 vrijedi i bez nje.
**Samostalna provjera:** namjerno se napravi svaka greška sa spiska pravila; svaka se označi i ispravi dugmetom.

**Scenariji prihvatanja:**
1. **Dato** računar, **kad** kupac prevuče element, **onda** ostali naprave mjesto i element sjedne na dozvoljenu poziciju. (FR-040, FR-041)
2. **Dato** telefon, **kad** kupac dodirne element, **onda** ga pomjera strelicama, zamjenjuje, dodaje ili uklanja, bez finog prevlačenja. (FR-040, FR-042)
3. **Dato** raspored koji krši pravilo, **kad** greška nastane, **onda** se na tom mjestu pojavi upozorenje običnim riječima i dugme „Ispravi“. (FR-043, FR-044)
4. **Dato** upozorenje, **kad** kupac dodirne „Ispravi“, **onda** se greška ukloni bez nove greške, a sajt kaže šta je promijenio. (FR-044)
5. **Dato** greška koju sajt ne umije sam da ispravi, **kad** je prikaže, **onda** umjesto dugmeta stoji šta kupac može da uradi. (FR-044)

### US5: Kuhinja koja se koristi, ne samo gleda (Prioritet: P2)
Kupac otvara ladice, prolazi kroz kuhinju i gleda je od jutra do večeri.

**Zašto ovaj prioritet:** po ovome se demo pamti.
**Samostalna provjera:** na telefonu se otvori ladica, prođe se kroz kuhinju i svjetlo se vrati iz večeri u jutro.

**Scenariji prihvatanja:**
1. **Dato** kuhinja na ekranu, **kad** kupac dodirne ladicu ili vrata, **onda** se otvore kao prava, uspore na kraju i pokažu unutrašnjost. (FR-050)
2. **Dato** otvorena ladica, **kad** kupac pogleda unutra, **onda** vidi stvarne predmete i koliko ih staje, npr. „12 tanjira i 6 šerpi“. (FR-051)
3. **Dato** kuhinja na ekranu, **kad** kupac izabere šetnju, **onda** gleda iz visine očiju, kreće se dodirom ili tastaturom i ne prolazi kroz zid ni kroz elemente. (FR-052)
4. **Dato** klizač „Dan u kuhinji“, **kad** ga kupac pomjeri, **onda** svjetlo prelazi od jutra do večeri i uveče se pali LED. (FR-053)
5. **Dato** kupac prestane da pomjera pogled, **kad** se slika smiri, **onda** se sama dotjera dok ivice i sjenke ne postanu meke. (FR-054)

### US6: Ponesem svoju kuhinju (Prioritet: P2)
Kupac preuzme nacrt, pošalje link ukućanima, uporedi dvije verzije i vidi kako bi izgledao upit firmi.

**Zašto ovaj prioritet:** vlasniku firme ovo pokazuje šta bi stvarno dobio od kupca.
**Samostalna provjera:** jedna kuhinja se preuzme kao PDF, otvori preko linka na drugom uređaju i uporedi sa izmijenjenom verzijom.

**Scenariji prihvatanja:**
1. **Dato** završena kuhinja, **kad** kupac preuzme PDF, **onda** u njemu su slika, 3D pogled sa mjerama, tlocrt, izgled svakog zida, spisak elemenata i raspon cijene, isti kao na ekranu. (FR-060, FR-061)
2. **Dato** kuhinja na računaru, **kad** kupac skenira kod ili pošalje link, **onda** se ista kuhinja otvori na drugom uređaju bez naloga. (FR-062)
3. **Dato** dva linka, **kad** ih kupac uporedi, **onda** vidi obje kuhinje jednu pored druge i samo ono što se razlikuje, uključujući cijenu. (FR-063)
4. **Dato** kupac zatvori stranicu, **kad** se vrati na istom uređaju, **onda** mu sajt ponudi da nastavi gdje je stao. (FR-064)
5. **Dato** sažetak kuhinje, **kad** kupac otvori upit i termin mjerenja, **onda** vidi primjer poruke koju bi firma dobila i jasnu oznaku da se u demu ništa ne šalje. (FR-065, FR-066)

### US7: Kuhinje, materijali i kako radimo (Prioritet: P2)
Kupac razgleda šest kuhinja i materijale, i u svakom trenutku može da prenese ono što mu se sviđa u svoju kuhinju.

**Zašto ovaj prioritet:** daje širinu ponude, od osnovne kuhinje za mali stan do oraha sa ostrvom.
**Samostalna provjera:** iz kataloga se materijal doda u kuhinju, a iz galerije se krene od gotove kuhinje.

**Scenariji prihvatanja:**
1. **Dato** stranica „Kuhinje“, **kad** kupac filtrira po nivou, obliku ili dužini, **onda** vidi samo odgovarajuće kuhinje, sve u istoj razmjeri. (FR-070, FR-071)
2. **Dato** stranica jedne kuhinje, **kad** je kupac otvori, **onda** vidi kadrove, klizač jutro–veče, poređenje prije/poslije, mjere, cijenu, oznaku „ogledni projekat“ i „Krenite od ove“. (FR-072, FR-073)
3. **Dato** katalog materijala, **kad** kupac prebaci Prostor / Mreža i otvori uzorak, **onda** ga vidi izbliza, na kuhinji i u ruci, i može da ga doda u svoju kuhinju. (FR-074, FR-075)
4. **Dato** stranica „Kako radimo“, **kad** je kupac pročita, **onda** zna korake od mjerenja do montaže i šta radi on, a šta firma. (FR-076)

### US8: Nova kuhinja na fotografiji mog prostora (Prioritet: P3)
Kupac ubaci fotografiju svoje stare kuhinje ili praznog prostora i dobije sliku sa kuhinjom koju je napravio.

**Zašto ovaj prioritet:** snažan utisak, ali zavisi od spoljne AI usluge i ima mjesečni limit.
**Samostalna provjera:** jedna fotografija sa telefona da sliku, a poslije druge slike istog dana sajt ponudi zamjenu.

**Scenariji prihvatanja:**
1. **Dato** kupac bira fotografiju, **kad** još nije dao saglasnost, **onda** piše kome fotografija ide, koliko se tamo zadržava i da je mi ne čuvamo, a slanje nije moguće. (FR-080, FR-081)
2. **Dato** data saglasnost, **kad** se slika napravi, **onda** kupac vidi prije i poslije, oznaku da je sliku napravio AI i da mjere sa slike nisu tačne. (FR-082)
3. **Dato** potrošen dnevni ili mjesečni limit, **kad** kupac zatraži sliku, **onda** dobije sliku svoje kuhinje i gotov tekst zahtjeva koje može da upotrijebi u svom AI alatu. (FR-083, FR-084)
4. **Dato** fotografija koja ne prikazuje prostor ili usluga koja ne odgovara, **kad** pokušaj ne uspije, **onda** piše razlog i šta dalje, a pokušaj se ne oduzima od dnevnog broja. (FR-085)

5. **Dato** slika kuhinje koja se kupcu sviđa, **kad** je doda uz fotografiju prostora, **onda** na njegov zid ide ta kuhinja umjesto one iz konfiguratora; bez nje sve radi kao i do sada. (FR-086)
6. **Dato** jedna stranica za obje slike, **kad** kupac doda sliku zida, sliku kuhinje, obje ili nijednu, **onda** stranica prije slanja kaže šta će dobiti, a gdje nema njegove slike uzima našu. (FR-089)
7. **Dato** slika kuhinje na zidu kupca, **kad** on to želi, **onda** je kao posljednji korak pretvara u 3D na istoj stranici, a do slike može da se vrati. (FR-089)

### US9: Razgovor sa AI savjetnikom (Prioritet: P3)
Kupac svojim riječima kaže šta želi („svijetla, djeca, malo mjesta“) i dobije prijedlog koji jednim dodirom postaje njegova kuhinja.

**Zašto ovaj prioritet:** korisno kad kupac ne zna odakle da krene, ali isto nudi i US3 bez AI-ja.
**Samostalna provjera:** jedna želja da prijedlog koji se može primijeniti, prolazi provjeru i ima cijenu.

**Scenariji prihvatanja:**
1. **Dato** otvoren savjetnik, **kad** kupac opiše želju, **onda** dobije jedan do dva prijedloga materijala i rasporeda sa kratkim razlogom i dugmetom „Primijeni“. (FR-090, FR-091)
2. **Dato** prijedlog savjetnika, **kad** se prikaže, **onda** sadrži samo ono što postoji u katalogu, prolazi provjeru kuhinje i ima cijenu iz cjenovnika. (FR-091, FR-092)
3. **Dato** pitanje koje nema veze sa kuhinjom, **kad** ga kupac postavi, **onda** ga savjetnik kratko vrati na temu. (FR-093)
4. **Dato** potrošen limit poruka, **kad** kupac pošalje novu, **onda** piše kada može ponovo i nudi se put kroz četiri koraka. (FR-083, FR-094)

### US10: Demo pod imenom firme (Prioritet: P3)
Prije sastanka Vladan zamijeni ime, logo, boju linije, materijale i cijene, pa firma vidi svoj sajt.

**Zašto ovaj prioritet:** najkorisnije za prodaju, ali tek kad sve ostalo radi.
**Samostalna provjera:** napravi se demo za drugu izmišljenu firmu bez izmjena bilo čega osim podešavanja.

**Scenariji prihvatanja:**
1. **Dato** novo ime, logo, boja i cjenovnik na jednom mjestu, **kad** ih Vladan zamijeni, **onda** se promijene na svim stranicama, u PDF-u i u odgovorima savjetnika. (FR-100, FR-101)
2. **Dato** nepotpuno podešavanje, **kad** ga Vladan pokrene, **onda** dobije spisak onoga što nedostaje, a posjetilac nikada ne vidi praznu cijenu ni tuđe ime. (FR-102)

### US11: Kuhinja sa slike u 3D-u (Prioritet: P3)
Kupac doda sliku kuhinje koja mu se sviđa i dobije sličnu u konfiguratoru, sa mjerama, nacrtom i cijenom.

**Zašto ovaj prioritet:** kupci često dođu sa slikom sa interneta; ovako ta slika odmah postaje nešto što firma može da napravi. Traženo 26. 12. 2026.
**Samostalna provjera:** jedna slika kuhinje da kuhinju bez upozorenja, sa istim redoslijedom i najbližim bojama.

**Scenariji prihvatanja:**
1. **Dato** slika kuhinje i saglasnost, **kad** se pročita, **onda** kupac uporedo vidi svoju sliku i kuhinju u 3D-u, oblik, dužinu, materijale i cijenu, i otvara je u konfiguratoru jednim dodirom. (FR-087)
2. **Dato** boja, oblik ili dio kojeg nemamo, **kad** se kuhinja složi, **onda** piše šta je uzeto kao najbliže, šta je izostavljeno i da kuhinja nije ista. (FR-088)
3. **Dato** upisana dužina zida, **kad** se kuhinja složi, **onda** je zid tačno toliko dug; bez upisa piše da je dužina procjena. (FR-087)
4. **Dato** slika na kojoj nema kuhinje ili potrošen dnevni broj, **kad** kupac pokuša, **onda** piše razlog i put kroz četiri koraka. (FR-083, FR-085)

### Granični slučajevi
- Zid je kraći od najmanje kuhinje koja može da se koristi: sajt kaže koliko nedostaje i nudi najbliži oblik koji staje.
- Prozor ili vrata su tamo gdje bi išao visoki element: raspored ih zaobilazi i kaže šta je pomjereno.
- Ostatak zida ne može da se popuni standardnim širinama: rješava se popunom, koja se vidi u spisku.
- Link je oštećen ili je napravljen u starijoj verziji: otvara se ono što može, uz poruku šta nije preneseno.
- Materijal iz linka više ne postoji: zamijeni se najbližim i to piše.
- Uređaj ne može da prikaže 3D: umjesto njega se vide slike iste kuhinje, a izbor, cijena i PDF rade.
- Veza pukne usred rada: kuhinja ostaje na ekranu i u uređaju, a ono što nije učitano može da se ponovi.
- Telefon se okrene ili se prozor promijeni: pogled i izbor ostaju isti.
- Fotografija je prevelika ili u formatu koji telefon ne umije da pošalje: piše najveća veličina i koji formati rade.
- Dva posjetioca istovremeno potroše posljednji dio mjesečnog limita: limit se ne prelazi.

## Zahtjevi

### Uvod, ulazi i jezik
- **FR-001**: Početna MORA odmah pokazati prvu sliku, ime brenda, dugme „Napravite svoju“ i rečenicu šta se nudi: „Kuhinja po mjeri. Napravite je i odmah vidite okvirnu cijenu.“ *(Dopunjeno 26. 12. 2026.)*
- **FR-002**: Dugme „Napravite svoju“ MORA biti dostupno tokom cijelog uvoda.
- **FR-003**: Uvod MORA pokazati pet kadrova iz koncepta (linija, crtež, orah i kamen, veče, jutro) vezanih za skrol, dužine četiri do pet ekrana. *(Skraćeno sa šest 26. 12. 2026.)*
- **FR-004**: Posjetilac MORA moći da preskoči uvod.
- **FR-005**: Uz smanjeno kretanje uvod MORA biti zamijenjen sa tri mirne slike istog sadržaja.
- **FR-006**: Početna MORA ponuditi tri ulaza: „Znam svoje mjere“, „Hoću gotovu kuhinju“ i „Ne znam šta želim“.
- **FR-007**: Ulaz „Ne znam šta želim“ MORA kroz dopunjavanje jedne rečenice predložiti jednu od šest kuhinja, bez AI-ja.
- **FR-008**: Sav sadržaj, uključujući PDF, upozorenja i odgovore savjetnika, MORA postojati na crnogorskom i engleskom; promjena jezika ne smije da izbriše kuhinju.

### Prilagođavanje kuhinje
- **FR-010**: Svaka od šest kuhinja MORA moći da bude polazna tačka.
- **FR-011**: Korisnik MORA moći da zada dužinu zida povlačenjem linije (korak 5 cm) i upisom (tačnost 1 cm). Upis se prima i u metrima („4,2“, „3,5 m“). Isto važi za mjere u četiri koraka. *(Dopunjeno 26. 12. 2026.)*
- **FR-012**: Zbir širina elemenata i popune MORA biti tačno jednak dužini zida.
- **FR-013**: Korisnik MORA moći da mijenja: front (ravni u melaminu, mat laku i furniru; ramovani; rebrasti; staklo sa svjetlom), boju, ručkicu ili kuhinju bez ručkica, radnu ploču i zidnu oblogu.
- **FR-014**: Korisnik MORA moći da mijenja pod, boju zida i ambijent prostora.
- **FR-015**: Korisnik MORA moći da bira sudoperu, slavinu, rasvjetu i ugradne uređaje bez marke, u tri klase.
- **FR-016**: Korisnik MORA moći da vrati i ponovi posljednje promjene.

### Cijena
- **FR-020**: Okvirna cijena MORA biti stalno vidljiva u konfiguratoru i mijenjati se uz svaku promjenu.
- **FR-021**: Cijena MORA obuhvatiti elemente, radnu ploču, okov i montažu; uređaji su poseban red koji se može isključiti.
- **FR-022**: Sajt MORA pokazati tri izbora koji cijenu najviše mijenjaju, sa iznosom razlike.
- **FR-023**: Svaka cijena MORA biti raspon označen kao okviran i ogledan dok je firma ne potvrdi.
- **FR-024**: Korisnik MORA moći da upiše budžet, na početnoj i u konfiguratoru. Sajt kaže da li kuhinja staje po gornjoj procjeni, koliko je preko, koje izmjene je spuštaju u budžet i šta još staje; sve se primjenjuje jednim dodirom i vraća jednim „Vrati“. Kad ni sve izmjene nisu dovoljne, to se jasno kaže. Iznos ostaje samo u uređaju. *(Dodato 26. 12. 2026.)*
- **FR-025**: Poslije svake izmjene uz cijenu se MORA kratko pokazati za koliko se promijenila. *(Dodato 26. 12. 2026.)*

### Vođeno pravljenje
- **FR-030**: Vođeni put MORA imati četiri koraka: oblik, zidovi, oprema, voda i struja.
- **FR-031**: Oblik koji ne staje u prostor MORA biti označen sa razlogom i ne može se izabrati.
- **FR-032**: Korisnik MORA moći da unese dužine zidova, visinu prostorije, vrata i prozore sa položajem i širinom.
- **FR-033**: Sajt MORA ponuditi tipične mjere korisniku koji ne zna svoje.
- **FR-034**: Korisnik MORA moći da izabere klasu i vrste uređaja i da označi gdje su voda i struja.
- **FR-035**: Sajt MORA složiti dva prijedloga (povoljniji i sa više ladica) sa slikom, cijenom i spiskom, po pravilima struke i bez AI-ja.
- **FR-036**: Uz svaki prijedlog MORA pisati šta je pomjereno u odnosu na unos i zašto.
- **FR-037**: Povratak na raniji korak MORA sačuvati unijeto.

### Slobodno mijenjanje i provjera
- **FR-040**: Korisnik MORA moći da pomjeri, doda, zamijeni i ukloni element.
- **FR-041**: Na računaru se element MORA moći prevlačiti, a ostali se tome prilagođavaju.
- **FR-042**: Na telefonu i tastaturi MORAJU postojati iste mogućnosti bez prevlačenja.
- **FR-043**: Sajt MORA stalno provjeravati pravila iz odjeljka *Pravila kuhinje* i pokazati upozorenje na samom mjestu.
- **FR-044**: Uz upozorenje MORA stajati „Ispravi“ ili, ako to nije moguće, uputstvo šta uraditi. Ispravka ne smije napraviti novu grešku.
- **FR-045**: Korisnik MORA moći da promijeni širinu svakog elementa, donjeg i visećeg, na 1 cm. Uređaji i elementi sa gotovim mehanizmom biraju se u širinama u kojima se prave. Zbir ostaje jednak dužini zida: razliku preuzima susjed, a sajt kaže koji i na koju mjeru. *(Dodato 26. 12. 2026. na Vladanov zahtjev.)*
- **FR-047**: Viseći MORAJU moći da mijenjaju mjesta među sobom (dugmad, miš, tastatura). Napa, ugaoni, prozor i visoki element stoje, a preko njih se zamijene dva elementa. Viseći koje je korisnik uredio ostaju u istom redoslijedu kad se donji promijene, osim kad se zid drugačije podijeli; tada sajt to kaže. Dodir visokog elementa uvijek bira taj element. Kad dugme ne može ništa da uradi, na dodir kaže zašto. *(Dodato 26. 12. 2026. na Vladanov zahtjev.)*
- **FR-048**: Ostrvo NE SMIJE da zakloni element koji se uređuje: dok je izabran element iza njega, ostrvo je samo tanak crtež. *(Dodato 26. 12. 2026.)*
- **FR-049**: Pri prvom otvaranju konfiguratora MORA se pokazati vodič u tri koraka koji ne pokriva kuhinju, može da se preskoči i ponovo pozove, a pređe dalje i kad korisnik sam uradi korak. U „Zamijeni“ i „Dodaj“ svaki element ima i sličicu. *(Dodato 26. 12. 2026.)*
- **FR-046**: Osim osnovnih, MORAJU postojati: uljarnik (izvlačni za flaše), izvlačne kante za smeće, otvorene police (donje i gornje), ladica sa vratima, tri ladice, izvlačna ostava, visoki element za usisivač i metle, viseći sa vratima na podizanje i popuna. *(Dodato 26. 12. 2026.)*

### Doživljaj
- **FR-050**: Sve ladice i vrata MORAJU se otvarati na dodir, sa kretanjem kao kod stvarnog okova.
- **FR-051**: Otvorena ladica MORA pokazati sadržaj i koliko staje.
- **FR-052**: Korisnik MORA moći da prođe kroz kuhinju iz visine očiju, na telefonu i računaru, bez prolaska kroz zidove i elemente.
- **FR-053**: Klizač „Dan u kuhinji“ MORA voditi svjetlo od jutra do večeri, uz LED uveče.
- **FR-054**: Kad se pogled zaustavi, slika se MORA sama dotjerati do mirnog, završnog izgleda.

### Moja kuhinja
- **FR-060**: Korisnik MORA moći da preuzme PDF sa slikom, 3D pogledom sa mjerama, tlocrtom, izgledom svakog zida, spiskom elemenata i cijenom.
- **FR-061**: Mjere, spisak i cijena u PDF-u MORAJU biti isti kao na ekranu, uz napomenu da nacrt nije za izradu bez mjerenja na licu mjesta.
- **FR-067**: Nacrt za kupca MORA imati oznaku svakog elementa, širine donjih i visećih, visine, način otvaranja i otvore u zidu. *(Dodato 26. 12. 2026.)*
- **FR-068**: Mora postojati i nacrt za majstora, u milimetrima: tlocrt sa kotama, svaki zid sa frontovima i bez njih, presjek, svaki element posebno, radna ploča sa izrezima, krojna lista, frontovi, okov i priključci. Način izrade (debljine, zazori, okov) je podešavanje firme, i piše da ga majstor potvrđuje. Nacrt za majstora vidi i preuzima i kupac (odluka vlasnika, 26. 12. 2026.). *(Dodato 26. 12. 2026.)*
- **FR-062**: Svaka kuhinja MORA moći da se otvori na drugom uređaju preko linka ili koda, bez naloga. Link ne sadrži lične podatke.
- **FR-063**: Korisnik MORA moći da uporedi dvije kuhinje i vidi razlike u izboru i cijeni.
- **FR-064**: Sajt MORA na istom uređaju zapamtiti posljednju kuhinju i ponuditi nastavak.
- **FR-065**: Prikaz upita i zakazivanja mjerenja MORA pokazati šta bi firma dobila, na izmišljenom primjeru kupca.
- **FR-066**: Prikaz upita MORA jasno reći da se u demu ništa ne šalje; sajt ne traži i ne čuva lične podatke.

### Sadržaj sajta
- **FR-070**: Sajt MORA prikazati svih šest kuhinja iz tabele ispod, u istoj razmjeri i jednakom kvalitetu slike za sva tri nivoa.
- **FR-071**: Kuhinje MORAJU moći da se filtriraju po nivou, obliku i dužini.
- **FR-072**: Stranica kuhinje MORA imati kadrove, klizač jutro–veče, poređenje prije/poslije, mjere, cijenu i „Krenite od ove“.
- **FR-073**: Svaka kuhinja u galeriji MORA biti označena kao ogledni projekat, a ne kao izveden rad.
- **FR-074**: Katalog materijala MORA imati prikaz Prostor i prikaz Mreža sa imenima i nivoom cijene.
- **FR-075**: Uzorak MORA moći da se vidi izbliza, na kuhinji i u ruci, i da se doda u kuhinju na kojoj korisnik radi.
- **FR-076**: Stranica „Kako radimo“ MORA opisati mjerenje, nacrt, izradu i montažu, i podjelu posla između kupca i firme.

### AI na fotografiji i savjetnik
- **FR-080**: Prije slanja fotografije korisnik MORA dati saglasnost uz jasan tekst kome ide i koliko se tamo zadržava.
- **FR-081**: Fotografija se MORA smanjiti i očistiti od podataka o lokaciji prije slanja; sajt je ne čuva.
- **FR-082**: Rezultat MORA biti označen kao AI slika i prikazan uz original.
- **FR-083**: AI MORA stati na 2 slike, 10 poruka i 5 čitanja slike kuhinje po posjetiocu dnevno i na 10 $ mjesečno za cijeli sajt, a sljedećeg mjeseca se sam ponovo uključiti.
- **FR-084**: Kad je limit potrošen, korisnik MORA dobiti sliku svoje kuhinje i gotov tekst zahtjeva za svoj AI alat.
- **FR-085**: Neuspio pokušaj MORA dati razumljiv razlog i ne računa se u dnevni broj korisnika.
- **FR-086**: Korisnik MOŽE uz fotografiju prostora dodati i sliku kuhinje; tada na zid ide ona, a stranica MORA reći da je slična i da mjere nisu tačne.
- **FR-087**: Kuhinja pročitana sa slike MORA imati samo stavke iz kataloga, proći provjeru kuhinje i otvoriti se u konfiguratoru sa cijenom iz cjenovnika.
- **FR-087a**: Zidovi sa slike MORAJU ostati kako su na slici (isti oblik, ista strana, isti redoslijed); dio koji samo viri na ivici slike se ne slaže i to se kaže, a uz ugaonu kuhinju izostaje ostrvo, nikad zid. Soba MORA biti dovoljno široka da se kuhinja vidi sa strane: bar 4,2 m za ugaonu i za ostrvo, 3,6 m za kuhinju uz jedan zid, osim kad je kupac upisao taj zid.
- **FR-088**: Stranica MORA reći da kuhinja nije ista kao na slici i navesti šta je uzeto kao najbliže, izostavljeno ili pretpostavljeno.
- **FR-089**: Slika zida i slika kuhinje MORAJU biti na jednoj stranici, obje po želji. Uvijek se prvo pravi slika; bez ijedne kupčeve slike ona je iz našeg 3D-a i ne troši AI. Gotovu sliku kupac po želji pretvara u 3D, pa dodaje u konfigurator. Bez slike kuhinje 3D ne troši AI. Stranica MORA reći da se soba kupca ne prenosi u 3D, samo dužina zida.
- **FR-090**: Savjetnik MORA razumjeti želju napisanu običnim riječima, na oba jezika.
- **FR-091**: Prijedlog savjetnika MORA sadržati samo stavke iz kataloga, proći provjeru kuhinje i moći da se primijeni jednim dodirom.
- **FR-092**: Cijenu prijedloga MORA računati isti cjenovnik kao u konfiguratoru, nikad AI.
- **FR-093**: Savjetnik MORA ostati na temi kuhinje i ne smije davati uputstva za radove na struji, vodi i gasu, već uputiti na majstora.
- **FR-094**: Kad AI nije dostupan, svi ostali dijelovi sajta MORAJU raditi bez promjene.

### Prilagođavanje firmi
- **FR-100**: Ime, logo, boja linije, kontakt, materijali i cjenovnik MORAJU se mijenjati na jednom mjestu.
- **FR-101**: Promjena se MORA vidjeti na svim stranicama, u PDF-u i u odgovorima savjetnika.
- **FR-102**: Nepotpuno podešavanje MORA biti prijavljeno prije objave, sa spiskom šta nedostaje.

## Pravila kuhinje
Početna pravila; majstor ih potvrđuje prije upotrebe sa pravim kupcima.

| Pravilo | Granica |
|---|---|
| Vrata, ladice i uređaji | ne sudaraju se međusobno, sa zidom ni sa ručicom rerne kad su otvoreni |
| Prolaz između dva reda ili do ostrva | najmanje 100 cm |
| Radni prostor između ploče za kuvanje i sudopere | najmanje 40 cm |
| Ploča za kuvanje | nije uz sam visoki element ni uz zid |
| Mašina za suđe | odmah uz sudoperu |
| Širine elemenata | 30, 40, 45, 50, 60, 80 i 90 cm, ostatak je popuna |

## Šest kuhinja

| Nivo (od) | Kuhinja | Oblik |
|---|---|---|
| Osnovna, 1.800 € | bijela sa hrastom | jedan zid |
| Osnovna | maslinasta | mali L |
| Srednja, 4.000 € | tamna sa drvetom i LED-om | L |
| Srednja | plava ramovana | U |
| Premium, 9.000 € | orah i kamen, glavna kuhinja uvoda | sa ostrvom |
| Premium | svijetli hrast i travertin | paralelna |

## Ključni entiteti
- **Kuhinja**: oblik, mjere prostora, otvori, instalacije, elementi po redu, materijali, uređaji, ambijent. Stanja: započeta → složena → provjerena (bez upozorenja). Podijeljena je kopija; izmjena kod drugog ne mijenja original.
- **Element**: vrsta (donji, gornji, visoki, ostrvo, popuna), širina, šta je unutra, koliko staje.
- **Materijal**: ime na oba jezika, vrsta, za šta se koristi, nivo cijene, uzorak.
- **Uređaj i oprema**: vrsta, klasa (tri), mjere, cijena.
- **Cjenovnik**: cijene po stavci i nivou, montaža, širina raspona.
- **Podešavanje firme**: ime, logo, boja linije, kontakt, ponuda materijala, cjenovnik.
- **AI potrošnja**: mjesec, potrošeno, broj po posjetiocu za taj dan. Bez sadržaja poruka i fotografija.

## Sadržaj

| Stranica | Cilj | Glavna akcija |
|---|---|---|
| Početna | utisak, pa izbor ulaza | Napravite svoju |
| Kuhinje | pokazati raspon od osnovne do premium | Krenite od ove |
| Stranica kuhinje (6) | uvjeriti u jednu kuhinju | Krenite od ove |
| Napravite svoju | napraviti kuhinju | Moja kuhinja |
| Materijali | izabrati po izgledu | Dodajte u moju kuhinju |
| Kako radimo | ukloniti strah od procesa | Napravite svoju |
| Moja kuhinja | ponijeti nacrt i vidjeti upit | Preuzmite PDF |
| Privatnost | šta se dešava sa fotografijom i podacima | nazad |

- Tekstove, kuhinje, materijale i ogledni cjenovnik pravimo sami. Obraćanje je na Vi, kratko i toplo.
- Tuđe fotografije kuhinja se ne koriste bez dozvole. U kadrovima nema ljudi, a na sajtu nema zvuka.
- Nema izmišljenih ocjena, nagrada ni utisaka kupaca.

## Nefunkcionalni zahtjevi
- **NFR-001** (realnost): svaka od šest kuhinja prolazi istu provjeru kao proba: boje i svjetlo uživo upoređuju se sa završnom slikom, a konačnu ocjenu daje Vladan na svom telefonu.
- **NFR-002** (brzina): na prosječnom telefonu na 4G prva slika se vidi za najviše 2,5 s; uvod troši do 5 MB, a prva scena konfiguratora do 6 MB.
- **NFR-003** (glatkoća): kretanje kroz kuhinju ima najmanje 30 slika u sekundi na telefonu i 60 na računaru.
- **NFR-004** (uređaji): isti tok na telefonu od 360 px širine do velikog ekrana, u aktuelnim verzijama najčešćih pregledača.
- **NFR-005** (pristupačnost): sve može tastaturom; dugmad su najmanje 44 px; kontrast teksta je najmanje 4,5:1; uz svaki 3D prikaz postoji tekstualni spisak elemenata i mjera.
- **NFR-006** (privatnost): sajt ne čuva lične podatke ni fotografije i nema praćenja posjetilaca. Tajni ključevi nikad nisu vidljivi posjetiocu.
- **NFR-007** (dostupnost u pretrazi): demo otvara svako sa linkom, ali se ne pojavljuje u pretraživačima. Poslat link prikazuje naslov i sliku.
- **NFR-008** (poruke): svaka greška je napisana običnim riječima i kaže šta dalje.

## Kriterijumi uspjeha
- **SC-001**: Najmanje 4 od 5 osoba koje nikada nisu koristile program za enterijer stignu od početne do dva prijedloga za najviše 3 minuta, bez pomoći.
- **SC-002**: Vladan na svom telefonu za svaku od šest kuhinja potvrdi da izgleda stvarno.
- **SC-003**: Promjena materijala i cijene vidi se za najviše pola sekunde kad je materijal već učitan, a najviše 2 sekunde kad nije.
- **SC-004**: Na 100 nasumičnih kuhinja zbir širina je uvijek jednak dužini zida, a mjere, spisak i cijena u PDF-u jednaki su onima na ekranu.
- **SC-005**: Svako pravilo kuhinje se provjerava bar jednim ispravnim i jednim pogrešnim rasporedom i uvijek tačno reaguje; nijedna od šest kuhinja ne daje upozorenje u svojoj osnovnoj mjeri.
- **SC-006**: AI potrošnja ni u jednom mjesecu ne prelazi 10 $.
- **SC-007**: Kuhinja poslata linkom na drugom uređaju je ista u 100% provjerenih slučajeva.
- **SC-008**: Demo za novu firmu, kad su logo, materijali i cijene spremni, napravi se za najviše jedan radni dan.
- **SC-009**: Bar jedna firma kojoj je demo pokazan zatraži ponudu.

## Van obima
- Stvarno slanje upita i zakazivanje, panel za firmu, kalendar, nalozi korisnika.
- Više firmi u jednoj aplikaciji i pretplata.
- Prave marke uređaja i fotografije izvedenih radova.
- Kuhinja u stvarnoj veličini kroz kameru telefona, mjerenje kamerom, spisak za krojenje.
- Prilagođavanje visini korisnika i uzorci na kućnu adresu.
- Kosi zidovi, kosi plafoni i prostorije koje nisu pravougaone.
- Nacrt za izradu: PDF je okviran, tačne mjere uzima majstor.

## Pretpostavke
- [P1] Kad se AI limit potroši, posjetilac dobija gotov tekst zahtjeva i sliku svoje kuhinje.
- [P2] Prije slanja fotografije traži se saglasnost i jasno piše kome ide; kod nas se ne čuva.
- [P3] Provjera kuhinje i raspored rade po pravilima struke, bez AI-ja.
- [P4] Kad se mjesečni limit potroši, AI se sam isključuje do sljedećeg mjeseca.
- [P5] Pravila i ogledni cjenovnik provjerava majstor prije nego što ih firma koristi sa kupcima.
- [P6] Uvod ide u verziji sa AI doradom iz probe, a čist render ostaje gdje mjere moraju biti tačne. Ako Vladan kasnije izabere video, mijenjaju se samo kadrovi, ne i tok uvoda.
- [P7] Zid može biti dug 150–600 cm, a prostorija visoka 230–300 cm.
- [P8] Raspon cijene je 10% ispod i iznad izračunate vrijednosti, zaokružen na 50 €; cijene su u evrima na oba jezika.
- [P9] „Zapamti moju kuhinju“ čuva samo izbor kuhinje, i to samo u uređaju posjetioca.
- [P10] Glavna kuhinja se radi do kraja prije ostalih pet, pa se kvalitet odobrava na jednoj.

## Razjašnjenja
- 2026-12-26: Slika se pravi prva u svim slučajevima, i kad kupac doda samo kuhinju (Vladan: „zelim da prvo pravimo samo sliku, i onda… moze da izabere da pretvori u 3d i onda doda u konfigurator“). Uklanjanje sačuvane kuhinje je izbačeno za sada.
- 2026-12-26: Stranice „Na vašoj fotografiji“ i „Kuhinja sa slike“ spojene su u jednu, a 3D je posljednji korak po želji (FR-089). Vladan: „da sve bude na jednom linku… opciono slika zida, opciono slika kuhinje, i onda… 3d kao poslednji korak ako korisnik zeli“.
- 2026-12-26: Vladan: „lose prostor pravi, em je los ugao, em je preuzak prostor“. Širina sobe više nije dužina zadnjeg niza (FR-087a).
- 2026-12-26: Vladanova proba sa slikom sa interneta dala je pogrešan oblik i ostrvo kojeg nema; dodat FR-087a i zidna obloga „Dekor hrasta“.
- 2026-12-26: Dodaju se slika kuhinje na zid kupca i kuhinja sa slike u 3D-u (Vladan: „Da, obje“). Gotov 3D model iz slike je odbačen: nema elemenata koji se mijenjaju, mjera ni cijene.
- 2026-12-25: Sajt se pravi u dvije verzije izgleda, A „Radni list“ i B „Dan kod kuće“ (Vladan: „idemo sa oba, napravi obije verzije“). *Zamijenjeno sljedećom odlukom.*
- 2026-12-25: Gradi se samo izgled A „Radni list“ (Vladan: „samo cemo a verziju raditi, ne mora b“). Izgled B ostaje kao prototip.
