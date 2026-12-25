// Dijelovi koje dijele obje verzije. Izlaz je čist HTML u ../web; ovdje nema ničega što bi trebalo pregledaču.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export * as K from '../web/kuhinja.js'
import * as K from '../web/kuhinja.js'
export { MATERIJALI, GRUPE, NIVO, OBLICI } from '../web/podaci.js'
const WEB = fileURLToPath(new URL('../web/', import.meta.url))
const PISMO = { a: 'Sofia+Sans+Semi+Condensed:wght@400;600;700', b: 'Hanken+Grotesk:wght@300;400;500;600' }
const IKONA = { a: "%3Crect width='32' height='32' fill='%23f7f9f8'/%3E%3Cpath d='M4 16h24' stroke='%232B50C8' stroke-width='3'/%3E", b: "%3Crect width='32' height='32' rx='8' fill='%231B1A18'/%3E%3Cpath d='M6 16h20' stroke='%23fff' stroke-width='3'/%3E" }
export const MENI = [['kuhinje', 'Kuhinje'], ['materijali', 'Materijali'], ['kako', 'Kako radimo'], ['moja', 'Moja kuhinja']]

export const zaglavlje = (v, s = '') => `<a class="na-sadrzaj" href="#sadrzaj">Na sadržaj</a><header class="vrh"><a class="znak" href="${v}.html">Taman</a><nav aria-label="Glavni meni">${MENI.map(([f, t]) => `<a href="${v}-${f}.html"${f === s ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button class="jezik" type="button" data-en lang="en" aria-label="Switch to English">EN</button><a class="dug" href="${v}-kuhinja.html">Napravite svoju</a><button class="men" type="button" data-meni>Meni</button></header>
<dialog id="meni" aria-label="Meni"><div class="men-v"><span class="znak">Taman</span><button type="button" data-zatvori>Zatvorite</button></div><nav aria-label="Meni">${MENI.map(([f, t]) => `<a href="${v}-${f}.html">${t}</a>`).join('')}<a href="${v}-koraci.html">Četiri koraka</a></nav><button type="button" data-en lang="en" class="veza">English</button></dialog>`

export const dno = v => v === 'a'
  ? `<footer class="sastavnica"><div><small>Projekat</small><b>Taman, kuhinje po mjeri</b><small>Ogledni sajt. Kuhinje i cijene su primjeri. <a href="a-privatnost.html">Privatnost</a></small></div><div><small>Razmjera</small><b>prema vašem zidu</b></div><div><small>Cijena</small><b>od 1.800 €</b></div><a class="dug" href="a-kuhinja.html">Napravite svoju</a></footer>`
  : `<footer class="dno"><span>Taman, kuhinje po mjeri</span><span>Ogledni sajt. Kuhinje i cijene su primjeri.</span><a href="b-privatnost.html">Privatnost</a></footer>`

export function stranica(v, ime, { naslov, s = ime, opis = 'Ogledni sajt za kuhinje po mjeri.', tijelo, klasa = '', bez = false, css = '', skripte = '<script type="module" src="stranice.js"></script>', html = '' }) {
  writeFileSync(`${WEB}${v}-${ime}.html`, `<!doctype html>
<html lang="sr-Latn-ME"${html}>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="description" content="${opis}">
<title>${naslov} | Taman</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E${IKONA[v]}%3C/svg%3E">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${PISMO[v]}&display=swap">
<link rel="stylesheet" href="${v}-tokeni.css"><link rel="stylesheet" href="${v}.css"><link rel="stylesheet" href="${v}-ekrani.css">${css}
<body data-v="${v}" data-strana="${ime}" class="str ${klasa}">
${bez ? '' : zaglavlje(v, s)}
${tijelo}
${bez ? '' : dno(v)}
${skripte}
</body>
</html>
`)
}

export const cm = x => K.metar(x)
export const slika = (n, alt, w = 1600, h = 900, jos = 'loading="lazy"') => `<img src="slike/${n}.webp" alt="${alt}" width="${w}" height="${h}" ${jos}>`
export const dan = (id, i1, i2) => `<div class="dan-ok" data-dan-okvir><div class="dan-sl">${i1}${i2}</div><label class="dan-kl"><span class="dan-im">Dan u kuhinji</span><input type="range" min="0" max="100" value="0" data-mijesaj aria-label="Doba dana"><b data-sat>7:00</b></label></div>`
export const prijePoslije = (a, b, opisA = 'Prije', opisB = 'Poslije', p = 50) => `<div class="pp" data-pp style="--p:${p / 100}">${b}<div class="pp-a">${a}</div><i class="pp-l" aria-hidden="true"></i><span class="pp-t l">${opisA}</span><span class="pp-t d">${opisB}</span><input type="range" min="0" max="100" value="${p}" data-prije aria-label="Koliko se vidi: ${opisA.toLowerCase()} i ${opisB.toLowerCase()}"></div>`

// ---------- izbori u konfiguratoru ----------
const fr = (dno, ruc = '') => `<i class="cr"><svg viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true"><rect width="60" height="40" fill="#dcd8cf"/>${dno}${ruc}</svg></i>`
const slav = b => `<i class="cr"><svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#e6ddd0"/><path d="M24 38V17a7 7 0 0 1 14 0v5" fill="none" stroke="${b}" stroke-width="3.4" stroke-linecap="round"/><path d="M24 30h7" stroke="${b}" stroke-width="2.6" stroke-linecap="round"/></svg></i>`
const m = n => `<i style="background-image:url(slike/m-${n}.webp)"></i>`, bo = b => `<i style="background:${b}"></i>`
const TAMNA = '<i style="background-image:linear-gradient(#0000 50%,#2c2f31 50%),url(slike/m-orah.webp)"></i>'
const M_BOJA = { orah: m('orah'), hrast: m('hrast'), maslina: m('maslina'), plava: m('plava'), kreda: m('kreda'), tamna: TAMNA }, M_PLOCA = { kamen: m('kamen'), travertin: m('travertin'), tamni: m('tamni'), hrast: m('dekor') }
export const IZBORI = [
  ['boja', 'Frontovi', 'Front', K.FRONT, M_BOJA, true],
  ['rucka', 'Otvaranje', 'Ručka', K.RUCKA, { zlijeb: fr('<path d="M0 20h60" stroke="#1d1a18" stroke-width="3.5"/>'), crna: fr('<path d="M0 20h60" stroke="#b9b4aa" stroke-width="1"/>', '<path d="M17 9h26M17 29h26" stroke="#1d1a18" stroke-width="3"/>'), mesing: fr('<path d="M0 20h60" stroke="#b9b4aa" stroke-width="1"/>', '<path d="M17 9h26M17 29h26" stroke="#a17c45" stroke-width="3"/>') }, true],
  ['ploca', 'Radna ploča', 'Ploča', K.PLOCA, M_PLOCA, true],
  ['obloga', 'Zidna obloga', 'Obloga', K.OBLOGA, { kamen: m('kamen'), travertin: m('travertin'), tamni: m('tamni'), plocice: m('plocice') }, true],
  ['slavina', 'Slavina', 'Slavina', K.SLAVINA, { bronza: slav('#8f6b42'), crna: slav('#211f1d'), celik: slav('#8d9194') }, true],
  ['zid', 'Boja zida', 'Zid', K.ZID, { bijela: bo('#e9e5de'), pijesak: bo('#d9c5a4'), siva: bo('#b4b9bc'), zelena: bo('#b4c0a7') }, false],
  ['pod', 'Pod', 'Pod', K.POD, { hrast: m('pod'), tamni: m('podtamni'), sivi: '<i style="background-image:linear-gradient(#8f9fb340,#8f9fb340),url(slike/m-pod.webp)"></i>' }, false],
]
export const dugmad = (a, izb, sl, cijene, k) => Object.entries(izb).map(([id, q]) => `<button class="${k}" type="button" role="radio" data-${a}="${id}" aria-checked="false">${sl[id]}<span><b>${id === 'tamna' ? 'Tamna i orah' : q.ime}</b>${cijene ? `<em data-razlika-${a}="${id}"></em>` : ''}</span></button>`).join('')
export const par = (a, ime, da, ne) => `<div class="par" role="radiogroup" aria-label="${ime}"><button type="button" role="radio" data-${a}="1" aria-checked="true">${da}</button><button type="button" role="radio" data-${a}="0" aria-checked="false">${ne}</button></div>`
export const klase = (atr = 'klasa') => `<div class="klase" role="radiogroup" aria-label="Klasa uređaja">${Object.entries(K.KLASA).map(([id, q]) => `<button type="button" role="radio" data-${atr}="${id}" aria-checked="false"><b>${q.ime}</b><span data-razlika-klasa="${id}">${K.broj(q.c)} €</span></button>`).join('')}</div>`

export const scena = v => `<h1 class="skriv">Napravite svoju kuhinju</h1><canvas id="platno" aria-label="Kuhinja u 3D prikazu. Povucite da je okrenete, dodirnite ladicu da je otvorite."></canvas>
  <svg class="mj" aria-hidden="true"><path id="kota"/><path id="obris"/></svg><div id="mjera" class="mj"></div>
  <button id="rucka" class="mj" role="slider" aria-label="Dužina zida u centimetrima" aria-valuemin="270" aria-valuemax="420" aria-valuenow="420"></button>
  <button id="tacka" class="mj" type="button" hidden aria-label="Ovdje nešto nije u redu"><span>!</span></button>
  <div id="stanje" role="status">Učitavam kuhinju</div>
  <div class="gore-l"><button type="button" data-vrati disabled>Vrati</button><button type="button" data-ponovi disabled>Ponovi</button></div>
  <div id="upozorenje" role="alert" hidden><p></p><button type="button" class="dug" data-ispravi>Ispravi</button></div>
  <div id="alat" role="group" aria-label="Izabrani element" hidden><b data-el-ime></b><button type="button" data-radi="lijevo">Lijevo</button><button type="button" data-radi="desno">Desno</button><button type="button" data-radi="zamijeni">U vrata</button><button type="button" data-radi="podijeli">Podijeli</button><button type="button" data-radi="zatvori">Gotovo</button></div>
  <div class="hod" role="group" aria-label="Hodanje"><button type="button" data-hod="n">Naprijed</button><button type="button" data-hod="l">Lijevo</button><button type="button" data-hod="z">Nazad</button><button type="button" data-hod="d">Desno</button><button type="button" class="dosta" data-setnja>Dosta</button></div>`
export const pogledi = '<div class="pogledi" role="group" aria-label="Pogled"><button type="button" data-pogled="cijela" aria-pressed="true">Cijela</button><button type="button" data-pogled="izbliza" aria-pressed="false">Izbliza</button><button type="button" data-pogled="ladica" aria-pressed="false">U ladici</button><button type="button" data-setnja>Prošetajte</button></div>'
export const danKlizac = '<label class="dan-kl"><span class="dan-im">Dan</span><input type="range" min="0" max="100" value="0" data-dan aria-label="Doba dana"><b data-sat>7:00</b></label>'
export const racun = '<div id="racun" hidden><dl data-stavke></dl><label><input type="checkbox" data-sa-uredjajima><span data-klasa-ime></span><span data-uredjaji></span></label><h2>Šta najviše mijenja cijenu</h2><ul data-razlike></ul><p>Okvirna i ogledna cijena, sa montažom.</p></div>'
export const savjet = v => `<aside id="savjet" aria-label="Savjetnik" hidden><div class="s-vrh"><h2>Savjetnik</h2><button type="button" data-zatvori>Zatvorite</button></div><div class="poruke" data-poruke role="log" aria-live="polite"><div class="odg"><p>Napišite kakvu kuhinju želite, svojim riječima.</p></div><div class="primjeri"><button type="button" data-primjer>Imamo dvoje djece i mrzim otiske</button><button type="button" data-primjer>Topla, sa drvetom</button><button type="button" data-primjer>Ista, ali povoljnija</button></div></div><form><label for="poruka">Vaša poruka</label><div><input id="poruka" name="poruka" autocomplete="off" maxlength="240"><button class="dug">Pošaljite</button></div><small><span data-ostalo-poruka>još 10 poruka danas</span>. U prototipu odgovara spisak pravila, ne AI.</small></form><a hidden data-koraci-veza href="${v}-koraci.html"></a></aside>`
export const SK_KONF = '<script type="module">import { povezi } from \'./kuhinja.js\'; import { pokreni } from \'./savjetnik.js\'; povezi(); pokreni()</script>\n<script type="module" src="uzivo.js"></script>'

// ---------- vođeni put ----------
export const korakOblik = (ob) => Object.entries(ob).map(([id, t]) => `<button type="button" role="radio" class="obl" data-oblik="${id}" aria-checked="false"><svg aria-hidden="true"></svg><b>${t}</b><span data-razlog></span></button>`).join('')
export const prijedlog = i => `<article class="pred" data-prijedlog><div class="pred-sl ceka"><img alt="Prijedlog kuhinje" width="1280" height="720"></div><div class="pred-t"><h3 data-s="p-ime"></h3><p class="pred-c"><b data-s="p-cijena"></b><small>okvirno, sa montažom i uređajima</small></p><svg data-p-nacrt data-kote data-poravnaj="lijevo" role="img" aria-label="Izgled zida sa širinama elemenata"></svg><h4>Šta je pomjereno</h4><ul data-p-pomjereno></ul><details><summary>Spisak elemenata</summary><ul data-p-spisak></ul></details><a class="${i ? 'veza' : 'dug'}" data-otvori-k href="#">Otvorite ovu kuhinju</a></div></article>`

// ---------- koraci posla ----------
export const POSAO = [
  ['Mjerenje', 'oko sat vremena', 'Oslobodite zid i kažete šta vam smeta u sadašnjoj kuhinji.', 'Mjerimo zid, uglove, vodu, odvod i struju.'],
  ['Nacrt', '3 do 5 dana', 'Pregledate crtež i potvrdite mjere i materijale.', 'Crtamo svaki element i dajemo tačnu cijenu.'],
  ['Izrada', '4 do 6 sedmica', 'Vaš majstor pripremi vodu i struju prema nacrtu.', 'Krojimo ploče, sklapamo elemente i provjeravamo ih u radionici.'],
  ['Montaža', '1 do 2 dana', 'Obezbijedite pristup i malo mjesta za alat.', 'Sklapamo, niveliramo, ugrađujemo uređaje i odnosimo otpad.'],
]
export const PITANJA = [
  ['Da li je cijena sa sajta konačna?', 'Nije. Sajt daje raspon. Tačnu cijenu dobijate uz nacrt, poslije mjerenja.'],
  ['Šta ako zid nije prav?', 'Skoro nijedan nije. Zato uz zid ide popuna, koju na montaži isječemo prema zidu.'],
  ['Mogu li da promijenim nešto poslije nacrta?', 'Možete dok se ploče ne iskroje. Poslije toga promjena znači novi komad.'],
]

// ---------- primjer upita ----------
export const upit = `<div class="upit"><p class="demo">Ovo je ogledni sajt. Ništa se ne šalje i ništa se ne čuva.</p><h3>Kad da dođemo na mjerenje?</h3><div class="termini" role="radiogroup" aria-label="Termin mjerenja" data-termini></div><h3>Šta firma dobija</h3><div class="pismo"><p><b>Nova kuhinja: Ana P., Podgorica</b><span>izmišljen kupac</span></p><dl><div><dt>Kuhinja</dt><dd><span data-izabrano="boja"></span>, <span data-duzina></span></dd></div><div><dt>Radna ploča</dt><dd data-izabrano="ploca"></dd></div><div><dt>Okvirno</dt><dd data-cijena></dd></div><div><dt>Mjerenje</dt><dd data-s="termin"></dd></div></dl><p>Uz poruku idu nacrt i link kuhinje.</p></div><button type="button" class="dug" data-posalji>Pokažite kako izgleda poslato</button><p class="poslato" data-poslato tabindex="-1" hidden>Ovdje bi pisalo: „Primili smo vašu kuhinju. Javljamo se da potvrdimo termin.“ U ogledu ništa nije poslato.</p></div>`
export const linkQr = '<div class="link"><label for="veza">Link vaše kuhinje</label><div class="link-r"><input id="veza" readonly><button type="button" data-kopiraj="#veza">Kopirajte</button></div><div class="qr-r"><div id="qr"></div><p>Skenirajte telefonom i ista kuhinja se otvara tamo. Bez naloga, i bez ličnih podataka u linku.</p></div></div>'

// ---------- nacrt A4 ----------
export const nacrt = v => `<div class="alatna"><a class="veza" href="${v}-moja.html">Nazad</a><p>U prozoru za štampu izaberite „Sačuvaj kao PDF“.</p><button type="button" class="dug" data-stampaj>Preuzmite PDF</button></div>
<main id="sadrzaj" class="listovi">
<section class="a4"><header><b class="znak">Taman</b><span>Nacrt kuhinje</span><span data-s="datum"></span></header><div class="n-slika ceka"><img data-moja="jutro" alt="Slika kuhinje" width="1600" height="900"></div><div class="n-dno"><div><h1><span data-izabrano="boja"></span>, <span data-duzina></span></h1><p>Okvirno, sa montažom, bez uređaja</p></div><b class="n-cij" data-cijena></b></div></section>
<section class="a4"><header><b class="znak">Taman</b><span>Mjere</span><span>2 / 3</span></header><div class="n-dva"><div class="n-slika ceka"><img data-moja="mjere" alt="3D pogled sa mjerama" width="1600" height="900"><svg id="mjere-3d" viewBox="0 0 1600 900" aria-hidden="true"></svg></div><div><h2>Tlocrt</h2><svg data-tlocrt role="img" aria-label="Tlocrt kuhinje"></svg></div></div><h2>Izgled zida</h2><svg class="n-zid" data-nacrt data-kote role="img" aria-label="Izgled zida sa širinama elemenata u centimetrima"></svg><p class="n-nap">Mjere su u centimetrima. Nacrt nije za izradu bez mjerenja na licu mjesta.</p></section>
<section class="a4"><header><b class="znak">Taman</b><span>Spisak i cijena</span><span>3 / 3</span></header><div class="n-dva"><div><h2>Elementi</h2><table><thead><tr><th>Element</th><th>Širina</th><th>Broj</th></tr></thead><tbody data-spisak></tbody></table></div><div><h2>Izbor</h2><dl data-izbori></dl><h2>Cijena</h2><dl data-stavke></dl><p class="n-cij" data-cijena></p><p class="n-nap">Cijena je okvirna i ogledna dok je firma ne potvrdi. Uređaji se računaju posebno: <span data-uredjaji></span>.</p></div></div></section>
</main>`

// ---------- fotografija ----------
export const fotografija = v => `<section data-stanje="izbor" class="fo"><div class="fo-sl">${slika('ai-prije', 'Primjer: stara kuhinja prije renoviranja', 1536, 1024)}</div><div class="fo-t"><h2 tabindex="-1">Vaša fotografija</h2><p>Slikajte cijeli zid, vodoravno i po danu. Kuhinja koju ste napravili zamijeni staru, a soba ostaje ista.</p><label class="fajl"><input type="file" id="foto" accept="image/jpeg,image/png,image/webp,image/heic"><span>Izaberite fotografiju</span></label><p class="greska" data-greska="foto" role="status"></p><label class="sagl"><input type="checkbox" id="saglasnost"><span>Slažem se da se fotografija pošalje servisu OpenAI, u SAD, da bi se napravila slika. Kod njih se može zadržati do 30 dana. Mi je ne čuvamo, a prije slanja brišemo podatak o mjestu snimanja.</span></label><button type="button" class="dug" data-napravi>Napravite sliku</button><p class="sit">Dvije slike dnevno. U prototipu se ništa ne šalje, nego se prikazuje gotov primjer.</p></div></section>
<section data-stanje="pravi" class="fo" hidden><div class="fo-sl radi">${slika('ai-prije', 'Fotografija koja se obrađuje', 1536, 1024)}</div><div class="fo-t"><h2 tabindex="-1">Pravimo sliku</h2><p role="status">Obično traje do jednog minuta. Možete ostaviti stranicu otvorenu i raditi nešto drugo.</p><button type="button" class="veza" data-odustani>Odustanite</button></div></section>
<section data-stanje="gotovo" class="fo siroka" hidden>${prijePoslije(slika('ai-prije', 'Stara kuhinja', 1536, 1024), slika('ai-poslije', 'Ista soba sa novom maslinastom kuhinjom', 1536, 1024), 'Prije', 'Poslije')}<div class="fo-t"><h2 tabindex="-1">Nova kuhinja u istoj sobi</h2><p><b class="ai">Sliku je napravio AI.</b> Mjere na njoj nisu tačne. Tačne su u vašem nacrtu.</p><p data-s="ostalo"></p><div class="dva-d"><a class="dug" href="${v}-kuhinja.html?boja=maslina&ploca=kamen&zid=420&ostrvo=0">Otvorite ovu kuhinju u 3D-u</a><button type="button" class="veza" data-ponovo>Napravite još jednu</button></div></div></section>
<section data-stanje="greska" class="fo" hidden><div class="fo-t"><h2 tabindex="-1">Slika nije uspjela</h2><p>Na fotografiji ne vidimo zid kuhinje. Slikajte sa suprotne strane sobe, tako da se vide i pod i plafon.</p><p>Ovaj pokušaj vam se ne računa.</p><button type="button" class="dug" data-ponovo>Izaberite drugu fotografiju</button></div></section>
<section data-stanje="limit" class="fo" hidden><div class="fo-sl ceka"><img alt="Vaša kuhinja" width="1280" height="720"></div><div class="fo-t"><h2 tabindex="-1">Za danas je dosta slika</h2><p>Sutra možete ponovo. Do tada, ovaj tekst i sliku svoje kuhinje možete dati AI alatu koji već koristite.</p><label for="zahtjev">Tekst zahtjeva</label><textarea id="zahtjev" readonly rows="7"></textarea><button type="button" class="dug" data-kopiraj="#zahtjev">Kopirajte tekst</button></div></section>`

export const PRIVATNOST = [
  ['Vaša kuhinja', 'Izbor materijala i mjera pamti se samo u vašem pregledaču, da možete da nastavite. Obrišete li podatke pregledača, nestaje i kuhinja.'],
  ['Link i kod', 'U linku su samo mjere i materijali. Nema imena, adrese ni broja telefona.'],
  ['Fotografija prostora', 'Šalje se tek kad pristanete. Prije slanja je smanjimo i obrišemo podatak o mjestu snimanja. Prima je servis OpenAI, u SAD, i može je zadržati do 30 dana. Mi je ne čuvamo.'],
  ['Savjetnik', 'Poruke idu istom servisu da bi se napravio odgovor. Ne čuvamo ih. Nemojte upisivati lične podatke.'],
  ['Upit i mjerenje', 'Ovo je ogledni sajt. Upit je prikazan na izmišljenom kupcu i ništa se ne šalje.'],
  ['Praćenje', 'Nema kolačića za reklame ni praćenja posjetilaca.'],
]
