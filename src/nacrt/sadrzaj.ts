// Tekst o kuhinji: isti izbor, spisak i cijena na ekranu, u PDF-u i u poređenju (FR-061).
import { materijali } from '../firma/materijali.ts'
import { oprema } from '../firma/uredjaji.ts'
import { cijena, na50, POLJA, type Polje } from '../kuhinja/cijena.ts'
import type { Kuhinja } from '../kuhinja/model.ts'
import { spisak } from '../kuhinja/spisak.ts'
import { brojevi } from '../tekst/brojevi.ts'
import { type Jezik, tekst } from '../tekst/index.ts'
import { popuni, recenice, slijeva } from '../tekst/recenice.ts'

export type Red = [ime: string, vrijednost: string]
export type Tabela = { naslov: string; redovi: [string, string, string][] }

export const imeIzbora = (j: Jezik, f: Polje, id: string) =>
  (f === 'front' || f === 'rucka' || f === 'sudopera' || f === 'slavina'
    ? oprema[f].find((x) => x.id === id)
    : materijali.find((x) => x.id === id)
  )?.ime[j] ?? id

const glavnaDuzina = (k: Kuhinja) => k.nizovi.find((n) => n.mjesto !== 'ostrvo')?.duzina ?? 0
/** „Orah, 4,20 m“ */
export const imeKuhinje = (k: Kuhinja, j: Jezik) =>
  `${imeIzbora(j, 'boja', k.izbor.boja)}, ${brojevi(j).metar(glavnaDuzina(k))}`

export function sadrzaj(k: Kuhinja, j: Jezik) {
  const t = tekst(j)
  const b = brojevi(j)
  const r = recenice(j)
  const c = cijena(k)
  const klasa = oprema.klase.find((x) => x.id === k.uredjaji.klasa)?.ime[j] ?? ''
  const redovi = spisak(k)
  const tacka = (x: Kuhinja['voda']) => popuni(t.moja.odUgla, { zid: r.mjesto(x.zid), cm: x.od })
  return {
    ime: imeKuhinje(k, j),
    raspon: b.raspon(c),
    cijena: c,
    /** Šta je u toj cijeni. */
    uCijeni: k.uredjaji.uCijeni ? t.moja.saUredjajima : t.moja.bezUredjaja,
    stavke: c.stavke.map((s): Red => [t.stavke[s.kod], b.evra(na50(s.iznos))]),
    uredjaji: [popuni(t.konf.klasaRed, { klasa: r.malo(klasa) }), b.evra(c.uredjaji)] as Red,
    izbor: [
      ...POLJA.map((f): Red => [t.polja[f], imeIzbora(j, f, k.izbor[f])]),
      [t.polja.led, k.izbor.led ? t.konf.traka : t.konf.bezSvjetla],
    ] as Red[],
    prostor: [
      [t.moja.sirina, b.metar(k.prostor.sirina)],
      [t.moja.dubina, b.metar(k.prostor.dubina)],
      [t.moja.visina, b.metar(k.prostor.visina)],
      [t.moja.voda, tacka(k.voda)],
      [t.moja.struja, tacka(k.struja)],
    ] as Red[],
    nizovi: k.nizovi.map((n) => ({ mjesto: n.mjesto, naslov: `${r.mjesto(n.mjesto)}, ${b.metar(n.duzina)}` })),
    spisak: k.nizovi.map(
      (n): Tabela => ({
        naslov: `${r.mjesto(n.mjesto)}, ${n.duzina} cm`,
        redovi: redovi
          .filter((q) => q.mjesto === n.mjesto)
          .map((q) => [
            // ime već kaže gdje element stoji, osim za popunu i praznine
            q.vrsta === 'popuna' || q.vrsta === 'praznina'
              ? `${r.element(q.vrsta)}, ${q.gore ? t.konf.gore : t.konf.dolje}`
              : r.element(q.vrsta),
            q.dubina ? `${q.sirina} × ${q.dubina} cm` : `${q.sirina} cm`,
            String(q.komada),
          ]),
      }),
    ),
  }
}
export type Sadrzaj = ReturnType<typeof sadrzaj>

/** Samo ono po čemu se dvije kuhinje razlikuju; prazno kad su iste (FR-063). */
export function razlikeDvije(a: Kuhinja, b: Kuhinja, j: Jezik): [string, string, string][] {
  const t = tekst(j)
  const r = recenice(j)
  const m = brojevi(j)
  const opis = (k: Kuhinja) => {
    const s = sadrzaj(k, j)
    const red = (gore: boolean) => (n: Kuhinja['nizovi'][number]) => {
      const e = gore ? n.gornji : slijeva(k, n.mjesto)
      const vidi = e.filter((x) => x.vrsta !== 'popuna' && x.vrsta !== 'praznina')
      return vidi.map((x) => `${r.malo(r.element(x.vrsta))} ${x.sirina}`).join(', ')
    }
    return new Map<string, string>([
      [t.moja.oblik, t.oblici[k.oblik]],
      ...k.nizovi.map((n): Red => [popuni(t.upo.duzina, { zid: r.mjesto(n.mjesto) }), m.metar(n.duzina)]),
      ...s.izbor,
      ...k.nizovi.map((n): Red => [popuni(t.upo.dolje, { zid: r.mjesto(n.mjesto) }), red(false)(n)]),
      ...k.nizovi.map((n): Red => [popuni(t.upo.gore, { zid: r.mjesto(n.mjesto) }), red(true)(n)]),
      ...s.prostor,
      [t.konf.uredjaji, s.uredjaji[0]],
      [t.moja.cijenaUkljucuje, s.uCijeni],
    ])
  }
  const [x, y] = [opis(a), opis(b)]
  return [...new Set([...x.keys(), ...y.keys()])]
    .map((ime): [string, string, string] => [ime, x.get(ime) || t.konf.nema, y.get(ime) || t.konf.nema])
    .filter(([, p, d]) => p !== d)
}
