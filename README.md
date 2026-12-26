# Taman, kuhinje po mjeri

Demo sajt za proizvođača kuhinja po mjeri: 3D konfigurator sa cijenom, nacrtom i PDF-om, AI slika nove kuhinje na
fotografiji kupca, kuhinja sa slike složena u 3D i AI savjetnik. Brend, kuhinje i cijene su izmišljeni primjeri.

Astro 7, TypeScript, three.js, OpenAI API, bez baze (kuhinja je zapisana u linku).

## Pokretanje
```
pnpm install
cp .env.example .env   # bez ključa sajt radi, AI dijelovi nude tekst zahtjeva
pnpm dev               # http://localhost:4670
pnpm provjeri          # stil, tipovi, testovi, build
pnpm e2e               # u pregledaču; prije toga pnpm build i pnpm preview
```

## Druga firma
Ime, materijali, uređaji, cjenovnik i gotove kuhinje su u `src/firma/`; nepotpuno podešavanje prekida build.

## Objava
Sajt se izgradi na računaru, a na serveru pakuje u kontejner iza Caddy-ja:
1. DNS A zapis i `/opt/taman/.env` (po `.env.example`; ključ upisuje vlasnik).
2. `SERVER=korisnik@adresa bash objava/objavi.sh`
3. Blok iz `objava/caddy-blok.txt`: kopija starog fajla, `caddy validate`, reload, provjera ostalih sajtova.

Povratak na prethodnu verziju: `cd /opt/taman && VERZIJA=$(cat .prethodna) docker compose up -d`.

## Dokumenti
Spec, dizajn, plan i zadaci su u `specs/`.
