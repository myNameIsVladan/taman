// Verzija A, „Radni list“: node izrada/a.mjs
import * as Z from './zajednicko.mjs'
const { K, MATERIJALI, GRUPE, NIVO, slika, stranica } = Z, v = 'a', M = Object.fromEntries(MATERIJALI.map(m => [m.id, m]))
const S = K.SEST, JED = [...new Set(S.map(k => k.oblik))], NIV = [...new Set(S.map(k => k.nivo))]

// lenjir: jedan metar je 100 jedinica
const lenjir = (max, korak = 10) => { let d = '', t = ''; for (let c = 0; c <= max; c += korak) { d += `M${c},0V${c % 100 ? c % 50 ? 7 : 12 : 20}`; } return `<svg class="len" viewBox="0 0 ${max} 20" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>` }

// ---------- kuhinje: zajednička osa ----------
stranica(v, 'kuhinje', { naslov: 'Kuhinje', opis: 'Šest kuhinja u istoj razmjeri, od 1.800 €.', tijelo: `<main id="sadrzaj" class="osa-s">
<div class="glava"><h1>Šest kuhinja, ista razmjera</h1><p>Širina slike je dužina zida. Pomjerite oznaku na metru i ostaju samo kuhinje koje staju kod vas.</p></div>
<div class="filteri"><div role="group" aria-label="Nivo"><span>Nivo</span><button type="button" data-f="nivo" data-w="" aria-pressed="true">Svi</button>${NIV.map(n => `<button type="button" data-f="nivo" data-w="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
<div role="group" aria-label="Oblik"><span>Oblik</span><button type="button" data-f="oblik" data-w="" aria-pressed="true">Svi</button>${JED.map(n => `<button type="button" data-f="oblik" data-w="${n}" aria-pressed="false">${n}</button>`).join('')}</div></div>
<div class="osa"><div class="osa-l">${lenjir(450)}${[1, 2, 3, 4].map(n => `<span style="--n:${n}">${n} m</span>`).join('')}<input type="range" data-f="do" min="270" max="420" step="5" value="420" aria-label="Najduži zid u centimetrima"></div>
<p class="osa-b"><b data-s="broj" role="status"></b>, zid do <b data-s="do"></b></p>
<ul>${S.map(k => `<li data-stavka data-nivo="${k.nivo}" data-oblik="${k.oblik}" data-zid="${Math.round(k.W * 100)}" style="--m:${k.W}"><a href="a-stranica.html?k=${k.id}"><img src="slike/sest-${k.id}.webp" alt="" width="${Math.round((k.W + .15) * 300)}" height="820"${k.W < 3 ? '' : ' loading="lazy"'}><div><h2>${k.ime}</h2><p>${k.opis}</p><dl><div><dt>Zid</dt><dd>${K.metar(k.W)}</dd></div><div><dt>Oblik</dt><dd>${k.oblik}</dd></div><div><dt>Cijena</dt><dd>${K.odCijene(k)}</dd></div></dl></div></a></li>`).join('')}</ul>
<div class="prazno" data-prazno hidden><h2>Nijedna ne odgovara svemu</h2><p>Uklonite jedan uslov, ili napravite kuhinju prema svom zidu.</p><button type="button" class="dug" data-sve>Prikažite svih šest</button><a class="veza" href="a-koraci.html">Napravite svoju u četiri koraka</a></div></div>
<p class="nap">Ogledni projekti, nacrtani za ovaj sajt. Slika pokazuje glavni zid.</p></main>` })

// ---------- jedna kuhinja ----------
stranica(v, 'stranica', { naslov: 'Kuhinja', s: 'kuhinje', tijelo: `<main id="sadrzaj" class="jedna">
<section class="j-vrh"><div class="j-t"><p class="pec">Ogledni projekat</p><h1 data-s="ime"></h1><p data-s="opis"></p><dl class="red"><div><dt>Dužina zida</dt><dd data-duzina></dd></div><div><dt>Oblik</dt><dd data-s="oblik"></dd></div><div><dt>Nivo</dt><dd data-s="nivo"></dd></div></dl><p class="velika-c"><small>Okvirno, sa montažom</small><b data-cijena></b></p><a class="dug" data-veza="a-kuhinja.html" href="a-kuhinja.html">Krenite od ove</a></div>
${Z.dan('', '<img data-slika="jutro" alt="Kuhinja ujutru" width="1600" height="900">', '<img class="vece" data-slika="vece" alt="" width="1600" height="900">')}</section>
<section class="list-m"><h2>Mjere</h2><div class="m-dva"><svg data-nacrt data-kote data-poravnaj="lijevo" role="img" aria-label="Izgled zida sa širinama elemenata"></svg><div><svg data-oblik-k role="img" aria-label="Tlocrt"></svg><p class="nap">Tlocrt cijele kuhinje. Slika i izgled pokazuju glavni zid.</p></div></div></section>
<section class="j-pp"><h2>Isti zid, prije i poslije</h2>${Z.prijePoslije('<img data-slika="prazno" alt="Prazna soba" width="1600" height="900" loading="lazy">', '<img data-slika="jutro" alt="Ista soba sa kuhinjom" width="1600" height="900" loading="lazy">', 'Prazan zid', 'Kuhinja', 42)}</section>
<section class="j-dva"><img data-slika="blizu" alt="Radna ploča izbliza" width="1600" height="1100" loading="lazy"><div><h2>Od čega je</h2><dl class="red" data-izbori></dl><details><summary>Spisak elemenata</summary><table><thead><tr><th>Element</th><th>Širina</th><th>Broj</th></tr></thead><tbody data-spisak></tbody></table></details></div></section>
<a class="j-dalje" data-dalje-k href="#"><span>Sljedeća kuhinja</span><b data-s="dalje"></b></a></main>` })

// ---------- materijali ----------
const PROSTOR = [['p-orah-blizu', [['orah', 48, 78], ['kamen', 14, 76]]], ['p-hrast-blizu', [['hrast', 51, 80], ['travertin', 14, 79]]], ['p-tamna-blizu', [['tamna', 45, 84], ['tamni', 9, 79]]], ['p-plava-blizu', [['plava', 46, 81]]], ['p-maslinasta-blizu', [['maslina', 52, 88]]], ['p-bijela-blizu', [['kreda', 55, 88], ['dekor', 12, 78]]], ['p-plocice', [['plocice', 35, 31]]], ['p-maslinasta-red', [['pod', 40, 91]]], ['p-podtamni', [['podtamni', 42, 90]]]]
export const uzorak = `<dialog id="uzorak" aria-label="Uzorak materijala"><div class="uz-sl">${['izbliza', 'kuhinja', 'ruka'].map((k, i) => `<img data-kadar="${k}"${i ? '' : ' class="da"'} alt="">`).join('')}<div class="kako" role="group" aria-label="Kako gledate"><button type="button" data-kako="izbliza" aria-pressed="true">Izbliza</button><button type="button" data-kako="kuhinja" aria-pressed="false">Na kuhinji</button><button type="button" data-kako="ruka" aria-pressed="false">U ruci</button></div></div><div class="uz-t"><button type="button" class="veza" data-zatvori>Zatvorite</button><h2 data-s="m-ime"></h2><p data-s="m-opis"></p><dl class="red"><div><dt>Vrsta</dt><dd data-s="m-vrsta"></dd></div><div><dt>Nivo cijene</dt><dd data-s="m-nivo"></dd></div></dl><a class="dug" data-dodaj href="a-kuhinja.html">Dodajte u moju kuhinju</a></div></dialog>`
stranica(v, 'materijali', { naslov: 'Materijali', tijelo: `<main id="sadrzaj" class="mat">
<div class="glava"><h1>Materijali</h1><p>Dodirnite oznaku da vidite uzorak izbliza i u ruci.</p><div class="par" role="group" aria-label="Prikaz"><button type="button" data-prikaz="prostor" aria-pressed="true">Prostor</button><button type="button" data-prikaz="mreza" aria-pressed="false">Mreža</button></div></div>
<div class="prostor" data-pogled-m="prostor">${PROSTOR.map(([n, t], i) => `<figure class="${n.includes('red') || n.includes('podtamni') ? 'sira' : ''}">${slika(n, t.map(x => M[x[0]].ime).join(' i '), 1600, n.includes('red') || n.includes('podtamni') ? 900 : 1100, i > 1 ? 'loading="lazy"' : '')}${t.map(([id, x, y]) => `<button type="button" class="ozn" data-m="${id}" style="left:${x}%;top:${y}%"><i></i><span>${M[id].ime}</span></button>`).join('')}</figure>`).join('')}</div>
<div class="legenda" data-pogled-m="mreza" hidden><div class="filteri"><div role="group" aria-label="Grupa"><button type="button" data-grupa="" aria-pressed="true">Sve</button>${Object.entries(GRUPE).map(([id, t]) => `<button type="button" data-grupa="${id}" aria-pressed="false">${t}</button>`).join('')}</div></div>
<ul>${MATERIJALI.map(m => `<li data-m-grupa="${m.grupa}"><button type="button" data-m="${m.id}"><img src="slike/uz-${m.id}.webp" alt="" width="820" height="1100" loading="lazy"><span><b>${m.ime}</b><span>${m.vrsta}</span></span><span>${m.nivo}<span class="skriv"> ${NIVO[m.nivo]}</span></span></button></li>`).join('')}</ul></div>
${uzorak}</main>` })

// ---------- kako radimo ----------
stranica(v, 'kako', { naslov: 'Kako radimo', tijelo: `<main id="sadrzaj" class="kako-s">
<div class="glava"><h1>Od mjere do montaže</h1><p>Šta radite vi, a šta mi. Rokovi su primjer, svaka firma upisuje svoje.</p></div>
<ol class="posao"><li class="zg" aria-hidden="true"><span></span><b>Vi</b><b>Mi</b></li>${Z.POSAO.map(([t, r, vi, mi]) => `<li><div><h2>${t}</h2><span>${r}</span></div><p><b class="skriv-d">Vi: </b>${vi}</p><p><b class="skriv-d">Mi: </b>${mi}</p></li>`).join('')}</ol>
<section class="pit"><h2>Česta pitanja</h2><div>${Z.PITANJA.map(([p, o]) => `<details><summary>${p}</summary><p>${o}</p></details>`).join('')}</div></section></main>` })

// ---------- četiri koraka: jedan list, crtež je stalno u sredini ----------
const KOR = ['Oblik', 'Zidovi', 'Oprema', 'Voda i struja', 'Prijedlozi']
stranica(v, 'koraci', { naslov: 'Četiri koraka', s: 'moja', bez: true, klasa: 'kor', tijelo: `<header class="vrh"><a class="znak" href="a.html">Taman</a><ol class="tok-k" aria-label="Koraci">${KOR.map((t, i) => `<li><button type="button" data-idi="${i + 1}"><span>${i < 4 ? i + 1 : ''}</span>${t}</button></li>`).join('')}</ol><a class="veza" href="a.html">Izađite</a></header>
<main id="sadrzaj" class="k-list">
<div class="k-lijevo">
<h1 class="skriv">Kuhinja u četiri koraka</h1><section data-korak="1"><h2 tabindex="-1">Koji oblik?</h2><div class="obl-m" role="radiogroup" aria-label="Oblik kuhinje">${Z.korakOblik(Z.OBLICI)}</div></section>
<section data-korak="2" hidden><h2 tabindex="-1">Koliki je prostor?</h2><form data-mjere novalidate>${[['A', 'Glavni zid'], ['B', 'Dubina sobe'], ['H', 'Visina']].map(([k, t]) => `<label><span>${t}</span><input name="${k}" inputmode="numeric" maxlength="3" autocomplete="off"><i>cm</i></label><p class="greska" data-greska="${k}" role="status"></p>`).join('')}<button class="skriv" tabindex="-1">Dalje</button></form><p class="greska" data-s="ne-staje" role="status"></p><button type="button" class="veza" data-na-zid hidden>Pređite na jedan zid</button><button type="button" class="veza" data-tipicno>Ne znam svoje mjere</button><h3>Vrata i prozori</h3><ul class="otv" data-otvori></ul><div class="dva-d"><button type="button" class="veza" data-dodaj-o="vrata">Dodajte vrata</button><button type="button" class="veza" data-dodaj-o="prozor">Dodajte prozor</button></div></section>
<section data-korak="3" hidden><h2 tabindex="-1">Koji uređaji?</h2>${Z.klase('klasa-k')}<label class="kvac"><input type="checkbox" data-opr="masina"><span>Mašina za suđe</span></label><p class="nap">Rerna, ploča za kuvanje, napa i frižider su uvijek u prijedlogu. Uređaji su prikazani bez marke.</p></section>
<section data-korak="4" hidden><h2 tabindex="-1">Gdje su voda i struja?</h2><p>Izaberite šta označavate, pa dodirnite zid na crtežu.</p><div class="par" role="group" aria-label="Šta označavate"><button type="button" data-sta="voda" aria-pressed="true">Voda</button><button type="button" data-sta="struja" aria-pressed="false">Struja za rernu</button></div>${[['voda', 'Voda, od lijevog ugla'], ['struja', 'Struja, od lijevog ugla']].map(([k, t]) => `<label class="kl"><span>${t}</span><input type="range" min="0" max="335" step="5" data-vs="${k}"></label>`).join('')}</section>
</div>
<div class="k-crt"><div class="crt-p"><svg id="prostor" role="img" aria-label="Tlocrt prostora sa mjerama"></svg><button type="button" id="ruc-a" class="ruc-k" role="slider" aria-label="Dužina glavnog zida u centimetrima" aria-valuemin="150" aria-valuemax="600"></button></div><svg id="zid-vs" role="img" aria-label="Glavni zid. Dodirnite mjesto za vodu ili struju."></svg></div>
<section data-korak="5" class="k-pred" hidden><h2 tabindex="-1">Dva prijedloga za vaš zid</h2><div class="pred-m">${Z.prijedlog(0)}${Z.prijedlog(1)}</div></section>
</main>
<footer class="k-dno"><button type="button" class="veza" data-nazad>Nazad</button><dl><div><dt>Oblik</dt><dd data-s="sazetak-oblik"></dd></div><div><dt>Prostor</dt><dd data-s="sazetak-zid"></dd></div><div><dt>Uređaji</dt><dd data-s="sazetak-oprema"></dd></div><div><dt>Instalacije</dt><dd data-s="sazetak-voda"></dd></div></dl><button type="button" class="dug" data-dalje>Dalje</button></footer>` })

// ---------- konfigurator ----------
stranica(v, 'kuhinja', { naslov: 'Vaša kuhinja', bez: true, html: ' class="radni"', skripte: Z.SK_KONF, tijelo: `<header class="vrh"><a class="znak" href="a.html">Taman</a><nav aria-label="Alati"><button type="button" data-savjet aria-expanded="false" aria-controls="savjet">Pitajte savjetnika</button><a href="a-koraci.html">Četiri koraka</a></nav><a class="veza nazad" href="a.html">Nazad na početnu</a></header>
<main class="sto">
  <section id="scena" aria-label="Kuhinja">${Z.scena(v)}<div class="traka-d">${Z.pogledi}${Z.danKlizac}</div></section>
  <section class="crtez" aria-label="Nacrt"><svg data-nacrt data-bira data-poravnaj="lijevo" role="img" aria-label="Izgled zida sa širinama elemenata"></svg><dl class="podaci"><div><dt>Dužina zida</dt><dd data-duzina></dd></div><div><dt>Elemenata</dt><dd data-elemenata></dd></div><div><dt>Popuna uz zid</dt><dd data-popuna></dd></div><div><dt>Redoslijed</dt><dd><button type="button" data-mijenjaj>Mijenjajte</button></dd></div></dl><svg data-tlocrt role="img" aria-label="Tlocrt sa mjestom sa kog gledate"></svg></section>
  <section class="izbor" aria-label="Izbor"><div class="lista">
    <fieldset class="f-w"><legend>Dužina zida</legend><label><input id="upisW" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Dužina zida u centimetrima"><i>cm</i></label><p class="greska" data-greska="W" role="status"></p></fieldset>
    ${Z.IZBORI.map(([a, t, , izb, sl, c]) => `<fieldset><legend>${t}</legend><div class="mreza${a === 'ploca' || a === 'obloga' || a === 'zid' ? ' dvije' : ''}" role="radiogroup" aria-label="${t}">${Z.dugmad(a, izb, sl, c, 'uz')}</div></fieldset>`).join('\n    ')}
    <fieldset><legend>Ostrvo</legend>${Z.par('ostrvo', 'Ostrvo', 'Sa ostrvom', 'Bez ostrva')}</fieldset>
    <fieldset><legend>Svjetlo ispod visećih</legend>${Z.par('led', 'Svjetlo ispod visećih elemenata', 'LED traka', 'Bez svjetla')}</fieldset>
    <fieldset><legend>Uređaji</legend>${Z.klase()}</fieldset>
    <a class="dug tel" data-veza="a-moja.html" href="a-moja.html">Moja kuhinja</a></div>
    <div class="racun-okvir">${Z.racun}<button class="cij" type="button" data-otvori-cijenu aria-expanded="false" aria-controls="racun"><small><span>Okvirno, sa montažom</span><u>Stavke</u></small><b data-cijena>…</b></button><a class="dug" data-veza="a-moja.html" href="a-moja.html">Moja kuhinja</a></div></section>
</main>
${Z.savjet(v)}<div id="javi" role="status"></div>` })

// ---------- moja kuhinja ----------
stranica(v, 'moja', { naslov: 'Moja kuhinja', tijelo: `<main id="sadrzaj" class="moja">
<div class="mo-list"><div class="mo-gl"><h1><span data-izabrano="boja"></span>, <span data-duzina></span></h1><p><b data-cijena></b> <small>okvirno, sa montažom</small></p></div>
<div class="mo-sl"><figure class="ceka"><img data-moja="jutro" alt="Vaša kuhinja ujutru" width="1600" height="900"></figure><figure class="ceka"><img data-moja="vece" alt="Vaša kuhinja uveče" width="1600" height="900"></figure></div>
<div class="mo-n"><svg data-nacrt data-kote data-poravnaj="lijevo" role="img" aria-label="Izgled zida sa širinama elemenata"></svg><svg data-tlocrt role="img" aria-label="Tlocrt"></svg></div>
<div class="mo-tab"><div><h2>Izbor</h2><dl class="red" data-izbori></dl></div><div><h2>Elementi</h2><table><thead><tr><th>Element</th><th>Širina</th><th>Broj</th></tr></thead><tbody data-spisak></tbody></table><h2>Cijena</h2><dl class="red" data-stavke></dl><label class="kvac"><input type="checkbox" data-sa-uredjajima><span data-klasa-ime></span><b data-uredjaji></b></label></div></div></div>
<aside class="mo-r"><a class="dug" data-veza="a-nacrt.html" href="a-nacrt.html">Preuzmite PDF</a><a class="veza" data-veza="a-kuhinja.html" href="a-kuhinja.html">Mijenjajte dalje</a><a class="veza" data-veza="a-uporedi.html" href="a-uporedi.html">Uporedite sa drugom</a><a class="veza" href="a-fotografija.html">Pogledajte je na fotografiji svog prostora</a>${Z.linkQr}</aside>
<section class="mo-u"><h2>Upit i mjerenje</h2>${Z.upit}</section></main>` })

// ---------- nacrt, poređenje, fotografija, privatnost ----------
stranica(v, 'nacrt', { naslov: 'Nacrt', bez: true, klasa: 'nac', tijelo: Z.nacrt(v) })
stranica(v, 'uporedi', { naslov: 'Poređenje', s: 'moja', tijelo: `<main id="sadrzaj" class="upo"><div class="glava"><h1>Dvije kuhinje, samo razlike</h1><p data-s="razlika" role="status"></p></div>
<div class="up-m">${['Prva', 'Druga'].map(t => `<article data-verzija><figure class="ceka"><img alt="${t} kuhinja" width="1280" height="720"></figure><h2 data-s="v-ime"></h2><p data-s="v-cijena"></p><a class="veza" data-otvori-k href="#">Otvorite</a></article>`).join('')}</div>
<table class="razl"><thead><tr><th></th><th>Prva</th><th>Druga</th></tr></thead><tbody data-razlika-tabela></tbody></table><p data-iste hidden>Ove dvije kuhinje su iste.</p>
<form class="up-f" novalidate><label for="link">Uporedite sa drugim linkom</label><div><input id="link" name="link" autocomplete="off" placeholder="Zalijepite link kuhinje"><button class="dug">Uporedite</button></div><p class="greska" data-greska="link" role="status"></p></form></main>` })
stranica(v, 'fotografija', { naslov: 'Na vašoj fotografiji', s: 'moja', tijelo: `<main id="sadrzaj" class="foto"><div class="glava"><h1>Nova kuhinja na vašoj fotografiji</h1></div>${Z.fotografija(v)}</main>` })
stranica(v, 'privatnost', { naslov: 'Privatnost', tijelo: `<main id="sadrzaj" class="priv"><div class="glava"><h1>Šta se dešava sa vašim podacima</h1></div><dl>${Z.PRIVATNOST.map(([t, o]) => `<div><dt>${t}</dt><dd>${o}</dd></div>`).join('')}</dl></main>` })

// ---------- sistem ----------
const BOJE = [['papir', '#E9EDEB', 'pozadina'], ['list', '#F7F9F8', 'crtež, tabela'], ['slovo', '#15181B', 'tekst'], ['tiho', '#525A5F', 'pomoćni tekst'], ['crta', '#BCC4C1', 'podjela'], ['kreda', '#2B50C8', 'mjera, izbor, pomjeranje'], ['kreda-t', '#2243AD', 'link'], ['greska', '#A3281C', 'greška']]
stranica(v, 'sistem', { naslov: 'Dizajn sistem A', tijelo: `<main id="sadrzaj" class="sis"><div class="glava"><h1>Dizajn sistem A</h1><p>Vrijednosti su u fajlu a-tokeni.css. Ovdje se vide sva stanja.</p></div>
<h2>Boje</h2><ul class="sis-b">${BOJE.map(([n, h, o]) => `<li><i style="background:var(--${n})"></i><b>${n}</b><span>${h}</span><span>${o}</span></li>`).join('')}</ul>
<h2>Slova</h2><div class="sis-s"><p style="font-size:var(--t6);font-weight:600;line-height:1">Naslov uvoda</p><p style="font-size:var(--t5);font-weight:600;line-height:1">Naslov odjeljka</p><p style="font-size:var(--t4);font-weight:600">Podnaslov</p><p style="font-size:var(--t3)">Cijena i mjera 4,20 m</p><p>Običan tekst, 19 px na računaru i 18 px na telefonu.</p><p style="font-size:var(--t1);color:var(--tiho)">Pomoćni tekst, 16 px</p></div>
<h2>Komponente</h2>${sistem()}</main>`, skripte: '<script type="module" src="stranice.js"></script>' })
function sistem() { return `<div class="sis-k"><div><h3>Dugme</h3><p><a class="dug" href="#sadrzaj">Glavno</a> <a class="dug f-fokus" href="#sadrzaj">Fokus</a> <button class="dug" disabled>Isključeno</button> <a class="veza" href="#sadrzaj">Sporedno</a></p></div>
<div><h3>Polje</h3><label class="polje"><span>Glavni zid</span><input value="335" aria-label="Primjer polja"><i>cm</i></label><label class="polje"><span>Glavni zid</span><input value="90" aria-invalid="true" aria-label="Primjer polja sa greškom"><i>cm</i></label><p class="greska">Zid može biti od 150 do 600 cm.</p></div>
<div><h3>Izbor</h3><div class="par"><button type="button" aria-checked="true">Sa ostrvom</button><button type="button" aria-checked="false">Bez ostrva</button></div></div>
<div><h3>Uzorak</h3><div class="mreza"><button type="button" class="uz" aria-checked="true"><i style="background-image:url(slike/m-orah.webp)"></i><span><b>Orah</b><em>izabrano</em></span></button><button type="button" class="uz" aria-checked="false"><i style="background-image:url(slike/m-hrast.webp)"></i><span><b>Svijetli hrast</b><em>+250 €</em></span></button></div></div>
<div><h3>Učitavanje</h3><figure class="ceka" style="aspect-ratio:16/9"></figure></div>
<div><h3>Prazno</h3><div class="prazno"><h2>Nijedna ne odgovara svemu</h2><p>Uklonite jedan uslov.</p><button type="button" class="dug">Prikažite svih šest</button></div></div></div>
<h2>Granična stanja</h2><ul class="sis-g"><li><b>3D ne radi</b><span>„3D se ne može prikazati na ovom uređaju. Pogledajte slike kuhinje.“ Izbor, nacrt i cijena rade dalje.</span></li><li><b>Oštećen link</b><span>Prenese se ono što je ispravno, a poruka nabraja ostalo. <a href="${v}-kuhinja.html?boja=xx&zid=900&ploca=kamen">Isprobajte</a></span></li><li><b>Prekratak zid</b><span>Oblik ostaje vidljiv, sa razlogom. <a href="${v}-koraci.html?zid=170">Isprobajte</a></span></li><li><b>AI nije uspio</b><span>Razlog i šta dalje, pokušaj se ne računa. <a href="${v}-fotografija.html?stanje=greska">Isprobajte</a></span></li><li><b>Potrošen dnevni broj</b><span>Vaša kuhinja i tekst za drugi alat. <a href="${v}-fotografija.html?stanje=limit">Isprobajte</a></span></li><li><b>Nema interneta</b><span>„Nema veze. Vaša kuhinja je sačuvana u ovom uređaju.“ Ništa se ne briše.</span></li></ul>` }
console.log('A gotovo')
