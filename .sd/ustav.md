# Ustav projekta

<!-- Verzija: 1.0.0 | Usvojen: 2026-12-24 | Izmijenjen: 2026-12-24 -->
<!-- Kopira se u svaki projekat kao .sd/ustav.md. Projekat smije da ga prilagodi,
     ali svaka izmjena podiže verziju (MAJOR: uklonjeno/promijenjeno pravilo,
     MINOR: novo pravilo, PATCH: formulacija) i upisuje se u dnevnik na dnu. -->

Ovo su pravila koja važe za svaki projekat. „MORA“ se ne preskače. „TREBA“ se preskače
samo uz razlog upisan u `plan.md` → *Odstupanja od ustava*.

## I. Prvo razumijevanje, pa kod
- MORA postojati odobren `brief.md` prije speca, odobren `spec.md` prije dizajna/plana,
  i odobren `plan.md` prije pisanja koda.
- MORA se pitati kad nešto nije jasno. Ne izmišljati zahtjeve. Pretpostavka je dozvoljena
  samo ako je upisana u odjeljak *Pretpostavke* i vidljiva korisniku.
- Spec opisuje **šta i zašto** (bez tehnologija). Plan opisuje **kako**.

## II. Ništa ne ide dalje bez odobrenja
- Svaka faza se završava porukom „čeka odobrenje“. Faza je odobrena tek kad Vladan
  napiše „odobravam“ (ili jasno isto) i to se upiše u `.sd/projekat.json`.
- Ništa se ne šalje klijentu, ne objavljuje i ne deployuje na produkciju bez odobrenja
  za taj konkretan korak.

## III. Dizajn prije gradnje (kad postoji korisnički interfejs)
- Projekti sa modulom `sajt`, `web-app` ili `mobilna` MORAJU proći fazu dizajna i
  odobrenje (Vladana, pa klijenta ako je klijentski projekat) prije plana.
- Dizajn se pravi kao prototip u kodu. Tokeni (boje, tipografija, razmaci) iz dizajna
  su jedini izvor stilova u gradnji.

## IV. Mali koraci, svaki provjerljiv
- Svaki zadatak MORA biti vezan za zahtjev (FR-xxx) ili korisničku priču (USx) i imati
  način provjere.
- Poslije svakog zadatka kod se builda i testovi prolaze prije označavanja `[X]`.
- Logika (računanje, pravila, obrada podataka, automatizacije) TREBA imati automatske
  testove. Čisto vizuelni dijelovi se provjeravaju pregledom.

## V. Jednostavno i zamjenjivo
- Koristi se podrazumijevani stack (`stack/podrazumijevano.md`) osim kad postoji razlog
  za drugačije. Razlog se upisuje u `plan.md` → *Odluke*.
- Bez apstrakcija „za svaki slučaj“. Bez biblioteke kad je dovoljno 20 linija koda.
- Automatizacije i servisi se od prvog dana pakuju kao Docker image (odredište je
  podešavanje, ne prepravka).

## VI. Podaci i tajne
- Tajne (API ključevi, lozinke) nikad u kodu ni u gitu. Samo `.env` + `.env.example`.
- Nalozi za spoljne servise (WhatsApp Business, AI, domen, hosting) u klijentskim
  projektima glase na klijenta.
- Lični podaci se čuvaju samo koliko treba i to se navodi u specu.

## VII. Tekst i jezik
- Tekst za korisnike piše se jasno, bez prodajnih fraza. Crnogorski/srpski u ijekavici,
  latinica, osim kad spec kaže drugačije. Drugi jezik samo ako je u specu.
- Dokumentacija projekta (spec, plan, zadaci) piše se na istom jeziku.

## VIII. Kvalitet koji se uvijek provjerava
- Mobilni prikaz, pristupačnost (kontrast, fokus, alt tekst), brzina učitavanja i
  osnovni SEO za sve što je javno na webu.
- Greške se prikazuju korisniku razumljivo; ništa ne „pada tiho“.

---
## Dnevnik izmjena
- 1.0.0 (2026-12-24): početna verzija.
