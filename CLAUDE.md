# kuhinje-po-mjeri

Projekat se vodi spec-driven procesom. Prije bilo kakvog rada pročitaj:
1. `.sd/ustav.md`: pravila koja važe uvijek
2. `.sd/projekat.json`: moduli, trenutna faza, šta je odobreno
3. `specs/brief.md`: zajedničko razumijevanje projekta
4. dokumente aktivne cjeline u `specs/NNN-ime/` (spec, dizajn, plan, zadaci)

## Tok
`/sd-novi` → `/sd-spec` → (`/sd-razjasni`) → `/sd-dizajn`* → `/sd-plan` → `/sd-zadaci`
→ (`/sd-analiza`) → `/sd-gradi` → `/sd-provjeri` → `/sd-isporuka`. `/sd-ponuda` pravi nacrt
ponude za klijenta. `/sd-status` kaže gdje smo i šta je sljedeće.
Hook `kapija` (`.claude/settings.json`) blokira pisanje koda dok plan nije odobren.
\* samo kad projekat ima korisnički interfejs.

## Pravila za ovaj projekat
- Ne piši kod aplikacije dok `cjeline[aktivnaCjelina].odobrenja.plan` u `.sd/projekat.json`
  nije popunjeno (izuzetak: prototip u `specs/*/dizajn/prototip/` tokom faze dizajna).
- Kad se odluka promijeni, ažuriraj dokument (spec/plan), ne samo kod.
- Ovdje dodaj pravila specifična za ovaj projekat (nadjačavaju podrazumijevana):
