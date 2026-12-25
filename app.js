'use strict';
const app = document.getElementById('app');
const SPEICHER = 'marvin-berlin-1';
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const TAGELANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/* ---------- Datum: alles als Text JJJJ-MM-TT, gerechnet wird mittags ---------- */
const datum = (s) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
const text = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (s, n) => { const d = datum(s); d.setDate(d.getDate() + n); return text(d); };
const abstand = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);
const wtag = (s) => (datum(s).getDay() + 6) % 7;
const kurz = (s) => { const d = datum(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const lang = (s) => { const d = datum(s); return `${TAGELANG[wtag(s)]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`; };
const test = /[?&]heute=(\d{4}-\d{2}-\d{2})/.exec(location.search);
const heute = () => (test ? test[1] : text(new Date()));

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- Zahlen ---------- */
const km = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
const zahl = (s) => parseFloat(String(s).trim().replace(',', '.'));
const uhr = (sek) => { const h = Math.floor(sek / 3600), m = Math.floor(sek % 3600 / 60), s = Math.round(sek % 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
const tempo = (sek, k) => uhr(Math.round(sek / k));
function sekunden(s) {
  s = String(s).trim(); if (!s) return 0;
  const t = s.split(/[:.,]/).map(Number);
  if (t.some((x) => !Number.isFinite(x) || x < 0) || t.length > 3) return NaN;
  if (t.length === 1) return t[0] * 60;
  if (t.slice(1).some((x) => x > 59)) return NaN;
  return t.length === 2 ? t[0] * 60 + t[1] : t[0] * 3600 + t[1] * 60 + t[2];
}

/* ---------- Gespeicherte Daten ---------- */
const TEMPO = /^\d{1,2}:\d{2}(–\d{1,2}:\d{2})?$/;
const UMFANG = { 80: 'Deutlich weniger', 90: 'Etwas weniger', 100: 'Wie vorgeschlagen', 110: 'Etwas mehr' };
const LEER = () => ({ v: 1, dabei: false, tage: [1, 3, 4, 6], ziel: 14399, laeufe: {}, extra: [], ausreden: [], unterwegs: null, phasenGesehen: 0, hinweisWeg: false, gefeiert: 0, umfang: 100, hoechstens: 4 });
let D = LEER(), speichert = true;
function pruefe(r) { // nimmt nur an, was die App selbst schreibt
  const d = LEER(), tag = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s), n = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
  if (!r || typeof r !== 'object') return d;
  d.dabei = !!r.dabei; d.hinweisWeg = !!r.hinweisWeg;
  if (Array.isArray(r.tage) && r.tage.length === 4 && new Set(r.tage).size === 4 && r.tage.every((x) => Number.isInteger(x) && x >= 0 && x <= 6)) d.tage = r.tage.slice();
  if (n(r.ziel, 7200, 28800)) d.ziel = r.ziel;
  if (UMFANG[r.umfang]) d.umfang = r.umfang;
  if ([2, 3, 4].includes(r.hoechstens)) d.hoechstens = r.hoechstens;
  if (n(r.gefeiert, 0, 1e11)) d.gefeiert = r.gefeiert;
  if (n(r.phasenGesehen, 0, 6)) d.phasenGesehen = r.phasenGesehen;
  for (const [k, l] of Object.entries(r.laeufe || {})) {
    if (!/^\d{1,2}-\d$/.test(k) || !l || typeof l !== 'object') continue;
    const o = {};
    if (l.status === 'fertig' && n(l.km, .1, 100) && tag(l.am)) { o.status = 'fertig'; o.km = l.km; o.sek = n(l.sek, 0, 86400) ? l.sek : 0; o.am = l.am; }
    if (l.status === 'aus') o.status = 'aus';
    if (tag(l.auf)) o.auf = l.auf;
    if (n(l.statt, 1, 50)) o.statt = l.statt;
    if (l.weg === true) o.weg = true;
    if (o.statt) { if (typeof l.titel === 'string') o.titel = l.titel.slice(0, 40); if (typeof l.notiz === 'string') o.notiz = l.notiz.slice(0, 200); if (typeof l.tempo === 'string' && TEMPO.test(l.tempo)) o.tempo = l.tempo; }
    if (l.neu === true && o.statt && o.auf) o.neu = true;
    if (Object.keys(o).length) d.laeufe[k] = o;
  }
  if (Array.isArray(r.extra)) d.extra = r.extra.filter((l) => l && n(l.km, .1, 100) && tag(l.am)).map((l) => ({ km: l.km, sek: n(l.sek, 0, 86400) ? l.sek : 0, am: l.am }));
  const namen = Object.fromEntries(Object.values(AUSREDEN).flat().map((a) => [a[0], a[1]]));
  if (Array.isArray(r.ausreden)) d.ausreden = r.ausreden.filter((a) => a && namen[a.was] && tag(a.am)).map((a) => ({ was: a.was, am: a.am }));
  if (r.unterwegs && /^\d{1,2}-\d$/.test(r.unterwegs.key) && tag(r.unterwegs.am)) d.unterwegs = { key: r.unterwegs.key, am: r.unterwegs.am };
  return d;
}
try { D = pruefe(JSON.parse(localStorage.getItem(SPEICHER))); } catch (e) { D = LEER(); }
function sichern() { zuordnung = null; try { localStorage.setItem(SPEICHER, JSON.stringify(D)); speichert = true; } catch (e) { speichert = false; } }

/* ---------- Plan ---------- */
const woche = (s) => Math.floor(abstand(START, s) / 7) + 1;
const phaseVon = (w) => { const i = PHASEN.findIndex((p) => w <= p.bis); return w < 1 ? 1 : i < 0 ? 6 : i + 1; };
let zuordnung = null; // Strava-Läufe auf den Plan verteilen; eigene Einträge haben Vorrang
function strava() {
  if (zuordnung) return zuordnung;
  zuordnung = { plan: {}, extra: [] };
  const z = zuordnung, eigene = [...Object.values(D.laeufe).filter((l) => l.status === 'fertig'), ...D.extra].map((l) => l.am);
  const rest = STRAVA.liste.filter((s) => { const i = eigene.indexOf(s.am); if (i < 0) return true; eigene.splice(i, 1); return false; });
  const offen = (w) => (w >= 1 && w <= 39 ? grundplan(w).filter((l) => l.status !== 'fertig' && !z.plan[l.key]) : []);
  const spaeter = [];
  for (const s of rest) { const l = offen(woche(s.am)).find((x) => x.am === s.am && (!x.rennen || s.km > 30)); if (l) z.plan[l.key] = s; else spaeter.push(s); }
  for (const s of spaeter) { // an einem Nachbartag gelaufen? Dann zählt es für den nächstliegenden offenen Lauf
    const l = offen(woche(s.am)).filter((x) => !x.rennen && Math.abs(abstand(x.am, s.am)) <= 2 && s.km >= x.km * .5).sort((a, b) => Math.abs(abstand(a.am, s.am)) - Math.abs(abstand(b.am, s.am)))[0];
    if (l) z.plan[l.key] = s; else z.extra.push(s);
  }
  return z;
}
function wochenlaeufe(w) {
  const z = strava().plan;
  return grundplan(w).map((l) => (z[l.key] ? { ...l, status: 'fertig', e: { ...l.e, status: 'fertig', km: z[l.key].km, sek: z[l.key].sek, am: z[l.key].am, strava: true } } : l));
}
const extras = () => D.extra.concat(strava().extra);
/* Eigene Anpassungen: D.umfang und D.hoechstens gelten für alle Wochen, je Lauf gibt es
   statt (eigene Kilometer), weg (entfernt) und neu (selbst ergänzt, Nummern 5 bis 9). */
function grundplan(w) {
  const p = PLAN[w - 1]; if (!p) return [];
  const mo = plus(START, (w - 1) * 7), liste = [];
  p.forEach((k, i) => {
    const lg = i === p.length - 1, key = w + '-' + i, e = D.laeufe[key] || {}, rennen = w === 39 && lg, fest = rennen || (w === 22 && lg);
    if (e.weg || (!lg && i >= D.hoechstens - 1 && !e.status && !e.statt)) return;
    const plan = fest ? k : Math.max(Math.min(k, 3), Math.round(k * D.umfang / 100));
    liste.push({ key, w, plan, km: e.statt || plan, lang: lg, rennen, am: rennen ? RENNEN : e.auf || plus(mo, D.tage[lg ? 3 : i]), status: e.status || '', e, name: rennen ? 'Berlin-Marathon' : e.titel ? esc(e.titel) : fest && !e.statt ? 'Testlauf Halbmarathon' : lg ? 'Langer Lauf' : 'Lockerer Lauf' });
  });
  for (let i = 5; i <= 9; i++) { const key = w + '-' + i, e = D.laeufe[key]; if (e && e.neu) liste.push({ key, w, plan: e.statt, km: e.statt, lang: false, rennen: false, am: e.auf, status: e.status || '', e, name: e.titel ? esc(e.titel) : 'Eigener Lauf' }); }
  return liste.sort((a, b) => (a.am < b.am ? -1 : a.am > b.am ? 1 : 0));
}
const summe = (w) => wochenlaeufe(w).reduce((a, l) => a + (l.status === 'fertig' ? l.e.km : l.status === 'aus' ? 0 : l.km), 0);
/* ---------- Wochenplan aus ChatGPT einlesen ---------- */
const VORLAGE = `Schreib mir ab jetzt am Ende jedes Wochenplans zusätzlich einen Block für meine Lauf-App. Eine Zeile pro Lauf, ohne Ruhetage und ohne Krafttraining, genau in diesem Format:

LAUF | JJJJ-MM-TT | Kilometer | Art | Tempo pro km | kurzer Hinweis

Beispiel:
LAUF | 2026-12-29 | 5 | Lockerer Lauf | 7:15-7:45 | Ruhig bleiben

Ist ein Lauf nach Zeit geplant, schätze die Kilometer. Setz den Block in ein Codefeld, damit ich ihn mit einem Tipp kopieren kann. Merk dir das für alle künftigen Wochenpläne.`;
function liesPlan(t) {
  const h = heute(), aus = new Map(), ohneKm = [], echt = (s) => text(datum(s)) === s;
  // nur ein Wochentag angegeben: ab Samstag ist die nächste Woche gemeint
  const mo = plus(h, (wtag(h) >= 5 ? 7 : 0) - wtag(h));
  let ohneDatum = false, tagDavor = '';
  const zeilen = String(t).slice(0, 20000).split(/\r?\n/).map((z) => z.replace(/[*_`#>]/g, '').trim()).filter(Boolean), fest = zeilen.filter((z) => /^\|?\s*LAUF\s*\|/i.test(z) && /\d{4}-\d{2}-\d{2}/.test(z));
  for (const z of fest.length ? fest : zeilen) {
    let am = '', m;
    if ((m = /(20\d{2})-(\d{2})-(\d{2})/.exec(z))) am = m[0];
    else if ((m = /\b(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(20\d{2}))?/.exec(z))) { const j = m[3] || (h.slice(5, 7) === '12' && +m[2] < 6 ? +h.slice(0, 4) + 1 : h.slice(0, 4)); am = `${j}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    else if ((m = /(?:^|[^a-zäöü])(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr|sa|so)(?=[\s.:,|(–-]|$)/i.exec(z)) && (m[1].length > 2 || m.index < 4)) { am = plus(mo, TAGE.findIndex((x) => x.toLowerCase() === m[1].slice(0, 2).toLowerCase())); ohneDatum = true; }
    if (am && !echt(am)) am = '';
    const spalten = z.replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    let k = NaN, titel = '', notiz = '', tp = '';
    if (fest.length) { k = zahl(spalten[2]); titel = spalten[3] || ''; tp = spalten[4] || ''; notiz = spalten.slice(5).join(' ').trim(); }
    else {
      const rest = z.replace(/\d+\s?[x×]\s?\d+(?:[.,]\d+)?\s?k?m\b/gi, ' '), kms = /(\d+(?:[.,]\d+)?)(?:\s?[–-]\s?(\d+(?:[.,]\d+)?))?\s?(?:km|kilometer)\b(?!\s?\/)/i.exec(rest);
      if (kms) k = zahl(kms[2] || kms[1]);
      const a = /intervall|tempolauf|tempodauerlauf|langer lauf|longrun|long run|steigerung|regeneration|fahrtspiel|halbmarathon|locker|leistungstest/i.exec(z);
      titel = a ? { intervall: 'Intervalle', tempolauf: 'Tempolauf', tempodauerlauf: 'Tempolauf', 'langer lauf': 'Langer Lauf', longrun: 'Langer Lauf', 'long run': 'Langer Lauf', steigerung: 'Steigerungen', regeneration: 'Regenerationslauf', fahrtspiel: 'Fahrtspiel', halbmarathon: 'Halbmarathon', locker: 'Lockerer Lauf', leistungstest: 'Leistungstest' }[a[0].toLowerCase()] : 'Lauf'; tp = z;
      if (!am && tagDavor && kms && !aus.has(tagDavor)) am = tagDavor; // Datum steht in der Zeile darüber
      if (am) tagDavor = am;
    }
    const tm = /(\d{1,2}:\d{2})(?:\s?(?:min)?\s?[–-]\s?(\d{1,2}:\d{2}))?/.exec(tp);
    if (!am) continue;
    if (!(k >= 1 && k <= 50)) { if (/\b(lauf|laufen|joggen|dauerlauf)\b/i.test(z) && !/ruhetag|kein lauf/i.test(z)) ohneKm.push(z.slice(0, 60)); continue; }
    if (aus.has(am)) { const x = aus.get(am); if (k > x.km && !fest.length) x.km = k; continue; }
    aus.set(am, { am, km: Math.round(k * 10) / 10, titel: titel.slice(0, 40), notiz: notiz.replace(/^[-–]$/, '').slice(0, 200), tempo: tm && +tm[1].split(':')[0] >= 3 && +tm[1].split(':')[0] <= 12 ? tm[1] + (tm[2] ? '–' + tm[2] : '') : '' });
  }
  const alle = [...aus.values()].sort((a, b) => (a.am < b.am ? -1 : 1)), gut = [], raus = [];
  for (const l of alle) {
    const w = woche(l.am);
    if (w < 1 || w > 39 || l.am === RENNEN) raus.push([l, l.am === RENNEN ? 'Marathontag bleibt' : 'außerhalb des Plans']);
    else if (l.am < h) raus.push([l, 'liegt in der Vergangenheit']);
    else if (wochenlaeufe(w).some((x) => x.status === 'fertig' && x.e.am === l.am)) raus.push([l, 'schon gelaufen']);
    else gut.push(l);
  }
  return { gut, raus, ohneKm: ohneKm.filter((z) => z), ohneDatum };
}
function setzePlan(liste) { // ersetzt in den betroffenen Wochen alle offenen Läufe ab heute
  const h = heute();
  for (const w of new Set(liste.map((l) => woche(l.am)))) {
    const neu = liste.filter((l) => woche(l.am) === w), lg = neu.reduce((a, l) => (l.km > a.km ? l : a)), alt = PLAN[w - 1].map((_, i) => w + '-' + i), lk = alt[alt.length - 1], sicht = grundplan(w), rennen = w === 39;
    const frei = (k) => { const l = sicht.find((x) => x.key === k), e = D.laeufe[k] || {}; return l ? !l.status && l.am >= h && !strava().plan[k] : !e.status; };
    const slots = alt.filter((k, i) => !(rennen && i === alt.length - 1) && frei(k));
    for (const k of Object.keys(D.laeufe)) if (k.startsWith(w + '-') && D.laeufe[k].neu && !D.laeufe[k].status && D.laeufe[k].auf >= h && !strava().plan[k]) delete D.laeufe[k];
    slots.forEach((k) => { D.laeufe[k] = { weg: true }; });
    const leicht = slots.filter((k) => k !== lk);
    for (const l of neu) {
      const e = { statt: l.km, auf: l.am, titel: l.titel || 'Lauf' }; if (l.notiz) e.notiz = l.notiz; if (l.tempo) e.tempo = l.tempo;
      let k = l === lg && slots.includes(lk) ? lk : leicht.shift();
      if (!k) { let i = 5; while (i <= 9 && D.laeufe[w + '-' + i]) i++; if (i > 9) continue; k = w + '-' + i; e.neu = true; }
      D.laeufe[k] = e;
    }
  }
}
function warnung(w) { // großer Sprung gegenüber den drei Wochen davor?
  if (w >= 37) return '';
  const vor = [1, 2, 3].map((n) => w - n).filter((n) => n >= 1).map((n) => Math.max(summe(n), 0)), hier = summe(w), max = Math.max(0, ...vor);
  if (!vor.length || hier <= 12 || hier <= max * 1.3) return '';
  return `Großer Sprung: ${km(hier)} km, in den Wochen davor waren es höchstens ${km(max)}. Steiger lieber langsamer, das schützt vor Verletzungen.`;
}
const spanne = (p) => { const l = []; for (let w = p.von; w <= p.bis; w++) l.push(wochenlaeufe(w)); const z = l.map((x) => x.length), lo = Math.min(...z), hi = Math.max(...z); return { km: Math.max(0, ...l.flat().map((x) => (x.status === 'fertig' ? x.e.km : x.km))), je: lo === hi ? String(lo) : lo + '–' + hi }; };
const alleLaeufe = () => PLAN.flatMap((_, i) => wochenlaeufe(i + 1));
const finde = (key) => wochenlaeufe(+key.split('-')[0]).find((l) => l.key === key);
const gelaufen = () => alleLaeufe().filter((l) => l.status === 'fertig').map((l) => ({ km: l.e.km, sek: l.e.sek, am: l.e.am })).concat(extras()).sort((a, b) => (a.am < b.am ? -1 : a.am > b.am ? 1 : 0));
function vorschlag(l) { // nie ein zu großer Sprung, nach Pausen sanft wieder einsteigen
  const g = gelaufen(), h = heute(), bis = l.am > h ? l.am : h;
  if (l.rennen || l.e.statt || !g.length) return { km: l.km, sanft: false };
  const pause = abstand(g[g.length - 1].am, bis), letzte = g.filter((x) => abstand(x.am, bis) <= 28);
  let k = Math.min(l.km, letzte.length ? Math.max(5, Math.floor(Math.max(...letzte.map((x) => x.km))) + 4) : 5);
  if (pause >= 10) k = Math.min(k, Math.max(3, Math.round(l.km * .6)));
  return { km: k, sanft: k < l.km };
}
function minuten(k) { // Schnitt der letzten Läufe, sonst 7:30
  const g = gelaufen().filter((l) => l.sek).slice(-5), s = g.length ? g.reduce((a, l) => a + l.sek, 0) / g.reduce((a, l) => a + l.km, 0) : 450;
  const m = Math.round(k * s / 60 / 5) * 5; return m < 90 ? m + ' Min.' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Std.`;
}

/* ---------- Bausteine ---------- */
const ic = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  haus: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', weg: '<path d="M5 20c0-6 14-4 14-10a4 4 0 0 0-8 0"/><circle cx="5" cy="20" r="1.3"/>',
  du: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.500-6s6.500 2 7.500 6"/>', zurueck: '<path d="M15 5l-7 7 7 7"/>', los: '<path d="M9 5l7 7-7 7"/>',
  kal: '<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4"/>',
  zeit: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.500 2"/>', blatt: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>', ok: '<path d="M5 13l5 5 9-11"/>',
  'Körper': '<path d="M3 12h4l3-7 4 14 3-7h4"/>', Kopf: '<path d="M9 20v-3H7a2 2 0 0 1-2-2v-2l-1.500-1L5 9a7 7 0 1 1 11.500 6V20"/>',
  Wetter: '<path d="M7 15a4 4 0 1 1 .8-7.900A5.500 5.500 0 0 1 18 8.500a3.300 3.300 0 0 1 0 6.500zM8 18l-1 2.500M12.500 18l-1 2.500M17 18l-1 2.500"/>', Alltag: '<path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 9V6a3 3 0 0 1 6 0v3"/>'
};
const bild = (n, kl = '') => `<div class="bild ${kl}">${BILD[n].replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</div>`;
const zurueck = (ziel, arg = '') => `<button class="rund glas" data-a="zurueck" data-v="${ziel}" data-w="${arg}" aria-label="Zurück">${ic(I.zurueck)}</button>`;
const tabs = (an) => `<nav class="tabs glas" aria-label="Bereiche">${[['heute', 'Heute', 'haus'], ['weg', 'Weg', 'weg'], ['du', 'Du', 'du']].map(([z, t, i]) => `<button data-a="zeig" data-v="${z}" class="${z === an ? 'an' : ''}"${z === an ? ' aria-current="page"' : ''}>${ic(I[i], 21)}${t}</button>`).join('')}</nav>`;
const wann = (s) => { const n = abstand(heute(), s); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n > 1 && n < 7 ? TAGELANG[wtag(s)] : `${TAGE[wtag(s)]}, ${kurz(s)}`; };

const regler = (l) => `<div style="display:flex;align-items:center;gap:6px"><button class="rund pan" data-a="mehr" data-v="${l.key}" data-w="-1" aria-label="1 km weniger" ${l.km <= 1 ? 'disabled style="opacity:.3"' : ''}>${ic('<path d="M6 12h12"/>', 20)}</button><b style="min-width:66px;text-align:center;font-size:18px">${km(l.km)} km</b><button class="rund pan" data-a="mehr" data-v="${l.key}" data-w="1" aria-label="1 km mehr" ${l.km >= 50 ? 'disabled style="opacity:.3"' : ''}>${ic('<path d="M6 12h12M12 6v12"/>', 20)}</button></div>`;

/* ---------- Bildschirme ---------- */
const S = {};
S.start = () => `<div class="voll">${bild('start', 'rise')}<div class="inhalt" style="color:#141416"><div class="k" style="right:22px;top:calc(var(--ob) + 24px);font-size:42px" lang="ja" aria-hidden="true">伯林</div>
<h1 style="font-size:44px;letter-spacing:-1.6px;line-height:1.02;padding:6px 12px">Marvin läuft<br>Berlin.</h1>
<div class="unten glas" style="border-radius:34px;padding:22px;color:#fff"><p style="font-size:17px;margin-bottom:18px">42,195 km am 26. September 2027. Bis dahin zählt jeder einzelne Lauf.</p><button class="btn" data-a="dabei">Los geht’s</button></div></div></div>`;

S.heute = () => {
  const h = heute(), w = woche(h), rest = abstand(h, RENNEN), alle = alleLaeufe();
  const dran = alle.find((l) => l.am === h && !l.status), fertig = alle.find((l) => l.status === 'fertig' && l.e.am === h) || extras().find((l) => l.am === h);
  const naechster = alle.find((l) => l.am > h && !l.status);
  const offen = alle.filter((l) => l.am < h && !l.status && abstand(l.am, h) <= 14 && !l.rennen).pop();
  const ph = phaseVon(w);
  let karte;
  if (rest < 0) {
    const r = finde('39-2');
    karte = `<div style="color:#D6D7DA;font-size:14px">Berlin-Marathon</div><h2>${r.status === 'fertig' ? 'Du hast es geschafft.' : 'Wie war Berlin?'}</h2><p style="margin:12px 0 16px">${r.status === 'fertig' ? `${km(r.e.km)} km${r.e.sek ? ' in ' + uhr(r.e.sek) : ''}. Das nimmt dir keiner mehr.` : 'Trag deinen Marathon ein.'}</p>${r.status === 'fertig' ? '' : `<button class="btn" data-a="zeig" data-v="eintragen" data-w="39-2">Marathon eintragen</button>`}`;
  } else if (dran) {
    const v = vorschlag(dran), unterwegs = D.unterwegs && D.unterwegs.key === dran.key;
    karte = `<div style="color:#D6D7DA;font-size:14px">${dran.rennen ? 'Heute ist Berlin' : `Tagesquest, Phase ${ph}`}</div><h2>${dran.name}</h2><div class="fakt"><div>${ic(I.weg, 19)}<b>${km(v.km)} km</b><small>Strecke</small></div><div>${ic(I.zeit, 19)}<b>${dran.rennen ? uhr(D.ziel) : minuten(v.km)}</b><small>${dran.rennen ? 'Ziel' : 'ungefähr'}</small></div><div>${ic(I.blatt, 19)}<b>${dran.rennen ? 'Dein Tag' : dran.e.tempo || 'Leicht'}</b><small>${dran.rennen ? 'genieß ihn' : dran.e.tempo ? 'pro km' : 'Tempo'}</small></div></div>${dran.e.notiz ? `<p style="margin:-4px 0 14px;font-size:15px;color:#E2E3E6">${esc(dran.e.notiz)}</p>` : ''}${v.sanft ? `<p style="margin:-4px 0 14px;font-size:15px;color:#E2E3E6">Kürzer als im Plan (${km(dran.km)} km), damit der Sprung nicht zu groß wird.</p>` : ''}<button class="btn" data-a="${unterwegs ? 'zeig' : 'loslaufen'}" data-v="${unterwegs ? 'eintragen' : dran.key}" data-w="${dran.key}">${unterwegs ? 'Ich bin zurück' : 'Loslaufen'}</button>`;
  } else {
    const f = fertig && (fertig.e || fertig);
    karte = `<div style="color:#D6D7DA;font-size:14px">${f ? 'Tagesquest geschafft' : 'Heute frei'}</div><h2>${f ? `${km(f.km)} km gelaufen` : 'Beine hoch.'}</h2><p style="margin:10px 0 16px;color:#E2E3E6">${naechster ? `Nächster Lauf: ${wann(naechster.am)}, ${km(vorschlag(naechster).km)} km` : 'Kein weiterer Lauf geplant.'}</p><button class="btn" style="background:#3A3C42" data-a="zeig" data-v="eintragen" data-w="extra">Extra-Lauf eintragen</button>`;
  }
  const ww = Math.min(39, Math.max(1, w)), mo = plus(START, (ww - 1) * 7), wl = wochenlaeufe(ww);
  const tage = TAGE.map((t, i) => {
    const s = plus(mo, i), l = wl.find((x) => x.am === s), kl = [s === h ? 'h' : '', l ? (l.status === 'fertig' ? 'd' : l.status === 'aus' ? 'x' : 'p') : ''].join(' ');
    return l ? `<button class="${kl}" data-a="zeig" data-v="lauf" data-w="${l.key}" aria-label="${TAGELANG[i]}, ${km(l.km)} km${l.status === 'fertig' ? ', geschafft' : l.status === 'aus' ? ', ausgefallen' : ''}">${t}<span>${l.status === 'fertig' ? ic(I.ok, 18) : Math.round(l.km)}</span></button>` : `<div class="${kl}">${t}<span><i></i></span></div>`;
  }).join('');
  const hinweis = !D.hinweisWeg && !test && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches) && /iPhone|iPad/.test(navigator.userAgent);
  return `<div class="seite"><div class="kopf" style="display:flex;justify-content:space-between;align-items:center;padding-right:2px"><div><h1 style="font-size:28px">${rest === 0 ? 'Dein Tag, Marvin!' : rest < 0 ? 'Hey Marvin' : 'Bereit, Marvin?'}</h1><div class="soft" style="font-size:15px;margin-top:4px">${lang(h)}</div></div>${rest > 0 ? `<div class="pan" style="height:50px;border-radius:25px;padding:0 18px;display:flex;align-items:center;gap:7px;font-size:14px;color:#D6D7DA;flex:none"><b style="font-size:20px;color:#fff">${rest}</b>${rest === 1 ? 'Tag' : 'Tage'}</div>` : ''}</div>
${hinweis ? `<div class="hin pan"><b>Als App speichern</b><p style="font-size:15px;color:#E2E3E6;margin-top:4px">Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Trag deine Läufe erst danach ein.</p><button class="btn2" data-a="hinweisweg">Verstanden</button></div>` : ''}
${speichert ? '' : '<div class="hin pan"><b>Deine Läufe werden gerade nicht gespeichert.</b><p style="font-size:15px;margin-top:4px">Öffne die App nicht im privaten Modus.</p></div>'}
<section class="held">${bild('heute' + ph)}<div class="glas">${karte}</div></section>
${dran && !dran.rennen && rest >= 0 ? `<button class="btn2" data-a="zeig" data-v="ausreden" data-w="${dran.key}">Heute passt es nicht</button>` : ''}
${offen && rest > 0 ? `<div class="hin pan"><b>${wann(offen.am)}: ${km(offen.km)} km</b><p style="font-size:15px;color:#E2E3E6;margin-top:3px">Bist du gelaufen? Nachholen musst du nichts.</p><div class="zwei"><button class="kl" data-a="zeig" data-v="eintragen" data-w="${offen.key}">Ja, eintragen</button><button class="kl" data-a="aus" data-v="${offen.key}">Nein, abhaken</button></div></div>` : ''}
<div style="display:flex;justify-content:space-between;align-items:center;margin:${dran ? 4 : 14}px 10px 0"><h2 style="font-size:16px">${rest < 0 ? 'Dein Weg' : w < 1 ? 'Erste Woche' : 'Diese Woche'}</h2><button data-a="zeig" data-v="kalender" style="display:flex;align-items:center;gap:7px;min-height:44px;font-weight:700;font-size:15px;color:var(--rot2)">${ic(I.kal, 19)}Kalender</button></div>${rest < 0 ? '' : `<div class="woche" style="margin-top:6px">${tage}</div>`}</div>${tabs('heute')}`;
};

S.kalender = (arg) => {
  const h = heute(), erst = START.slice(0, 7), letzt = RENNEN.slice(0, 7), mm = arg || (h.slice(0, 7) < erst ? erst : h.slice(0, 7) > letzt ? letzt : h.slice(0, 7));
  const [j, m] = mm.split('-').map(Number), eins = `${mm}-01`, tage = new Date(j, m, 0).getDate(), nach = (n) => { const d = new Date(j, m - 1 + n, 1, 12); return text(d).slice(0, 7); };
  const plan = {}; for (const l of alleLaeufe()) if (l.am.startsWith(mm)) (plan[l.am] = plan[l.am] || []).push(l);
  const extra = {}; for (const l of extras()) if (l.am.startsWith(mm)) extra[l.am] = (extra[l.am] || 0) + l.km;
  let felder = '<div></div>'.repeat(wtag(eins));
  for (let t = 1; t <= tage; t++) {
    const s = `${mm}-${String(t).padStart(2, '0')}`, l = (plan[s] || [])[0], ex = extra[s], kl = [s === h ? 'h' : '', l ? (l.status === 'fertig' ? 'd' : l.status === 'aus' ? 'x' : 'p') : ex ? 'd' : '', l && l.rennen ? 'r' : ''].join(' ');
    felder += l ? `<button class="${kl}" data-a="zeig" data-v="lauf" data-w="${l.key}" aria-label="${lang(s)}, ${l.name}, ${km(l.status === 'fertig' ? l.e.km : l.km)} km${l.status === 'fertig' ? ', geschafft' : l.status === 'aus' ? ', ausgefallen' : ''}">${t}<span>${Math.round(l.status === 'fertig' ? l.e.km : l.km)}</span></button>` : `<div class="${kl}">${t}${ex ? `<span>${Math.round(ex)}</span>` : '<span><i></i></span>'}</div>`;
  }
  const fertig = gelaufen().filter((l) => l.am.startsWith(mm)).reduce((a, l) => a + l.km, 0), offen = Object.values(plan).flat().filter((l) => !l.status && l.am >= h).reduce((a, l) => a + l.km, 0);
  const pfeil = (n, t, weg) => `<button class="rund pan" data-a="monat" data-v="${nach(n)}" aria-label="${t}" ${weg ? 'disabled style="opacity:.3"' : ''}>${ic(n < 0 ? I.zurueck : I.los)}</button>`;
  return `<div class="seite">${zurueck('heute')}<div style="display:flex;align-items:center;justify-content:space-between;margin:20px 6px 14px"><h1 style="font-size:28px">${MONATE[m - 1]} ${j}</h1><div style="display:flex;gap:8px">${pfeil(-1, 'Vorheriger Monat', mm <= erst)}${pfeil(1, 'Nächster Monat', mm >= letzt)}</div></div>
<div class="woche" style="margin:0" aria-hidden="true">${TAGE.map((t) => `<b style="text-align:center;font-size:13px;color:#A9ABB1">${t}</b>`).join('')}</div><div class="woche monat">${felder}</div>
<div class="drei" style="grid-template-columns:1fr 1fr;margin-top:18px"><div class="pan"><b>${km(fertig)} km</b>gelaufen</div><div class="pan"><b>${km(offen)} km</b>noch geplant</div></div><p class="soft" style="margin:16px 6px 0;font-size:15px">Tippe auf einen Lauf, um ihn einzutragen oder zu verschieben.</p></div>${tabs('heute')}`;
};

S.lauf = (key) => {
  const l = finde(key), h = heute(), mo = plus(START, (l.w - 1) * 7), belegt = wochenlaeufe(l.w).filter((x) => x.key !== key).map((x) => x.am);
  const frei = [0, 1, 2, 3, 4, 5, 6].map((i) => plus(mo, i)).filter((s) => s >= h && s !== l.am && !belegt.includes(s));
  return `<div class="seite">${zurueck('heute')}<div class="kopf" style="padding:0 6px"><h1 style="margin-top:22px">${l.name}</h1><p class="soft" style="margin-top:6px">${lang(l.am)}</p>
<div class="drei" style="margin:22px 0"><div class="pan"><b>${km(l.status === 'fertig' ? l.e.km : l.km)} km</b>${l.status === 'fertig' ? 'gelaufen' : 'geplant'}</div><div class="pan"><b>${l.e.sek ? uhr(l.e.sek) : minuten(l.km)}</b>${l.e.sek ? 'Zeit' : 'ungefähr'}</div><div class="pan"><b>${l.e.sek ? tempo(l.e.sek, l.e.km) : l.e.tempo || 'Leicht'}</b>${l.e.sek || l.e.tempo ? 'pro km' : 'Tempo'}</div></div>${l.e.notiz ? `<p style="margin:-6px 0 18px;color:#E2E3E6">${esc(l.e.notiz)}</p>` : ''}
${l.e.strava ? '<p class="soft">Von Strava übernommen. Ändern oder löschen kannst du den Lauf dort.</p>' : l.am <= h || l.status === 'fertig' ? `<button class="btn" data-a="zeig" data-v="eintragen" data-w="${key}">${l.status === 'fertig' ? 'Lauf ändern' : 'Lauf eintragen'}</button>` : ''}
${l.status && !l.e.strava ? `<button class="btn2" data-a="offen" data-v="${key}">${l.status === 'fertig' ? 'Eintrag löschen' : 'Doch wieder einplanen'}</button>` : ''}
${!l.status && !l.rennen ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:22px"><h2>Strecke</h2>${regler(l)}</div>${warnung(l.w) ? `<p class="fehl">${warnung(l.w)}</p>` : ''}` : ''}
${!l.status && !l.rennen && frei.length ? `<h2 style="margin:28px 0 10px">Verschieben auf</h2><div class="zwei">${frei.map((s) => `<button class="kl" data-a="schieb" data-v="${key}" data-w="${s}">${wann(s)}</button>`).join('')}</div>` : ''}</div></div>${tabs('heute')}`;
};

S.los = (key) => { const l = finde(key), v = vorschlag(l); return `<div class="voll">${bild('los')}<div class="inhalt" style="color:#141416">${zurueck('heute')}<div class="k" style="right:18px;top:36%;font-size:54px" lang="ja" aria-hidden="true">走れ</div><h1 style="font-size:40px;letter-spacing:-1.3px;padding:18px 8px 0">${km(v.km)} km.<br>Los, Marvin!</h1><p style="padding:10px 8px;font-size:17px;font-weight:500">Starte den Lauf auf deiner Watch.${STRAVA.verbunden ? '<br>Danach kommt er von selbst hierher.' : ''}</p><div class="unten glas" style="border-radius:34px;padding:14px 14px 6px;color:#fff"><button class="btn" data-a="zeig" data-v="eintragen" data-w="${key}">Ich bin zurück</button><button class="btn2" data-a="zeig" data-v="heute">Später eintragen</button></div></div></div>`; };

S.eintragen = (key) => {
  const ex = key === 'extra', l = ex ? null : finde(key), h = heute(), k = ex ? '' : km(l.status === 'fertig' ? l.e.km : l.am === h ? vorschlag(l).km : l.km);
  const am = ex ? h : l.status === 'fertig' ? l.e.am : l.am < h ? l.am : h;
  return `<div class="seite">${zurueck('heute')}<form id="form" data-key="${key}" class="kopf" style="padding:0 6px" novalidate><h1 style="margin-top:22px">${ex ? 'Extra-Lauf eintragen' : 'Wie lief es?'}</h1><p class="soft" style="margin-top:6px">Die Werte stehen auf deiner Watch oder in Strava.</p>
<label for="fkm">Kilometer</label><input id="fkm" inputmode="decimal" autocomplete="off" value="${k}" placeholder="4,0"><label for="fzeit">Zeit, wenn du magst</label><input id="fzeit" inputmode="text" autocomplete="off" value="${l && l.e.sek ? uhr(l.e.sek) : ''}" placeholder="30:01"><label for="fam">Tag</label><input id="fam" type="date" value="${am}" max="${h}">
<p class="fehl" id="fehl" role="alert"></p><button class="btn" type="submit" style="margin-top:6px">Speichern</button></form></div>`;
};

S.geschafft = (arg) => {
  const l = JSON.parse(arg), n = alleLaeufe().find((x) => x.am > heute() && !x.status), g = gelaufen(), best = g.length > 1 && g.every((x) => x.km <= l.km) && g.filter((x) => x.km === l.km).length === 1;
  return `<div style="position:relative;aspect-ratio:390/500;max-height:62vh;width:100%;overflow:hidden">${bild('manga')}<div class="k pop" style="right:12px;top:calc(var(--ob) + 14px);font-size:26px;color:#141416" lang="ja" aria-hidden="true">やった</div><h1 class="pop" style="position:absolute;left:20px;top:calc(var(--ob) + 40px);width:62%"><span class="titel">${km(l.km)} km<br>geschafft!</span></h1></div>
<div style="padding:16px 14px calc(var(--un) + 18px)"><div class="drei" style="padding:0 8px"><div class="pan"><b>${km(l.km)} km</b>Strecke</div><div class="pan"><b>${l.sek ? tempo(l.sek, l.km) : '–'}</b>pro km</div><div class="pan"><b>${l.sek ? uhr(l.sek) : '–'}</b>Zeit</div></div>
<p style="padding:18px 12px;color:#E2E3E6">${best ? 'Dein längster Lauf in dieser App. Stark!' : SPRUECHE[(g.length - 1 + SPRUECHE.length) % SPRUECHE.length]}</p>
<div class="pan" style="border-radius:34px;padding:14px">${n ? `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 10px 14px"><div><div class="soft" style="font-size:14px">Nächster Lauf, ${wann(n.am)}</div><h2 style="margin-top:3px">${n.name}</h2></div><b style="font-size:22px;white-space:nowrap">${km(n.km)} km</b></div>` : ''}<button class="btn" data-a="zeig" data-v="heute">Weiter</button></div></div>`;
};

let kat = 'Körper';
S.ausreden = (key) => `<div class="seite" style="padding-bottom:40px">${zurueck('heute')}<div style="padding:0 6px"><h1 style="margin-top:22px">Was hält dich heute auf?</h1><p class="soft" style="margin-top:8px">Ein guter Grund ist völlig okay.</p><div class="kat">${Object.keys(AUSREDEN).map((k) => `<button data-a="kat" data-v="${k}" data-w="${key}" class="${k === kat ? 'an' : ''}" aria-pressed="${k === kat}">${ic(I[k], 25)}${k}</button>`).join('')}</div><div class="liste" style="margin-top:14px">${AUSREDEN[kat].map((a) => `<button data-a="ausrede" data-v="${a[0]}" data-w="${key}">${a[0]}${ic(I.los, 20)}</button>`).join('')}</div></div></div>`;

S.urteil = (arg) => {
  const [was, key] = arg.split('|'), a = Object.values(AUSREDEN).flat().find((x) => x[0] === was), st = a[1], ruhig = st === 'S' || st === 'A', l = finde(key), w = wochenlaeufe(l.w), mo = plus(START, (l.w - 1) * 7);
  const ziel = [1, 2, 3, 4, 5, 6].map((i) => plus(l.am, i)).find((s) => s > heute() && s <= plus(mo, 6) && !w.some((x) => x.am === s));
  const schieb = ziel ? [`Auf ${wann(ziel).replace('Morgen', 'morgen')} verschieben`, 'schieb', key, ziel] : null, weg = ['Lauf streichen', 'aus', key, ''], trotz = ['Trotzdem ausfallen lassen', 'aus', key, ''], geh = (t) => [t, 'loslaufen', key, ''];
  const [x, y] = { S: [weg, geh('Doch laufen')], A: schieb ? [schieb, weg] : [weg, geh('Doch laufen')], B: [l.km > 3 ? ['3 km laufen', 'kurz', key, ''] : geh('Ganz langsam laufen'), schieb || weg], C: [geh('Zehn Minuten laufen'), trotz], D: [geh('Schuhe an'), trotz] }[st];
  return `<div class="voll">${bild(ruhig ? 'ruhe' : 'los')}<div class="inhalt" style="color:${ruhig ? '#fff' : '#141416'}">${zurueck('ausreden', key)}<div class="k" style="${ruhig ? 'right:26px;top:56%;font-size:66px;color:#C9503D' : 'right:18px;top:36%;font-size:54px'}" lang="ja" aria-hidden="true">${ruhig ? '休' : '走れ'}</div><h1 style="font-size:36px;letter-spacing:-1.1px;padding:16px 8px 0">${a[2]}</h1><p style="padding:10px 8px;font-size:17px;font-weight:500">${a[3]}</p>
<div class="unten glas" style="border-radius:34px;padding:14px 14px 6px;color:#fff"><button class="btn" data-a="${x[1]}" data-v="${x[2]}" data-w="${x[3]}">${x[0]}</button><div style="display:flex;align-items:center;gap:8px;padding:0 6px"><button class="btn2" style="justify-content:flex-start;flex:1" data-a="${y[1]}" data-v="${y[2]}" data-w="${y[3]}">${y[0]}</button><button style="width:44px;height:52px;display:flex;align-items:center;justify-content:center" data-a="zeig" data-v="tierlist" data-w="${arg}" aria-label="Stufe ${st}, Tierlist ansehen"><span class="stufe" style="background:${STUFEN[st][0]}">${st}</span></button></div></div></div></div>`;
};

S.tierlist = (arg) => `<div class="seite" style="padding-bottom:40px">${arg ? zurueck('urteil', arg) : zurueck('du')}<div style="padding:0 6px"><h1 style="margin:22px 0">Ausreden-Tierlist</h1>${Object.entries(STUFEN).map(([k, [f, t]]) => `<div style="display:grid;grid-template-columns:44px 1fr;gap:16px;padding:16px 0;border-top:1px solid var(--line)"><div class="stufe" style="background:${f};width:44px;height:44px;border-radius:16px;font-size:23px">${k}</div><div><h2 style="font-size:17px">${t}</h2><p style="margin-top:4px;font-size:15px;color:#D0D1D5">${Object.values(AUSREDEN).flat().filter((a) => a[1] === k).map((a) => a[0]).join(', ')}</p></div></div>`).join('')}</div></div>`;

S.weg = () => { const w = woche(heute()), jetzt = phaseVon(w); return `<div class="seite"><div class="kopf"><h1>Dein Weg nach Berlin</h1><p class="soft" style="margin:6px 0 18px;font-size:15px">Die Kilometer sind dein längster Lauf der Phase.</p></div>${PHASEN.map((p, i) => { const n = i + 1, vorbei = w > p.bis; return `<button class="zeile ${n === 4 || n === 5 ? 'dkl' : ''}" data-a="zeig" data-v="phase" data-w="${n}">${bild('zeile' + n)}<div><small>Phase ${n}, ${vorbei ? 'geschafft' : p.zeit}</small><h2>${p.name}</h2>${n === jetzt ? '<b class="hier">Du bist hier</b>' : `<b>${km(spanne(p).km)} km</b>`}</div></button>`; }).join('')}</div>${tabs('weg')}`; };

S.phase = (arg) => {
  const n = +arg, p = PHASEN[n - 1], w = woche(heute()), ww = Math.min(p.bis, Math.max(p.von, w)), h = heute(), sp = spanne(p);
  const arda = { 1: 'Arda lief 2025 rund 70 km am Tag durch Japan. Dein ganzer Januar ist kürzer als einer seiner Tage.', 5: 'Arda war 2026 über fünf Tage am Stück unterwegs. Du bist heute Abend wieder auf dem Sofa.' }[n];
  return `<div style="position:relative;aspect-ratio:390/420;border-radius:0 0 40px 40px;overflow:hidden">${bild('phase' + n)}<div style="position:absolute;left:18px;top:calc(var(--ob) + 22px)">${zurueck('weg')}</div></div><div style="padding:22px 20px calc(var(--un) + 118px)"><div class="soft" style="font-size:15px">Phase ${n}</div><h1>${p.name}</h1><p style="margin:8px 0 18px;color:#E2E3E6">${p.text}</p><div class="drei" style="margin-bottom:20px"><div class="pan"><b>${km(sp.km)} km</b>längster Lauf</div><div class="pan"><b>${sp.je}</b>Läufe je Woche</div><div class="pan"><b>${kurz(plus(START, p.bis * 7 - 1))}</b>Ende der Phase</div></div><h2 style="margin-bottom:12px">Woche ab ${kurz(plus(START, (ww - 1) * 7))}</h2>${wochenlaeufe(ww).map((l) => `<button class="lauf ${l.status === 'fertig' ? 'ok' : l.am === h ? 'an' : ''}" data-a="zeig" data-v="lauf" data-w="${l.key}"><span>${l.status === 'fertig' ? ic(I.ok, 20) : TAGE[wtag(l.am)]}</span><span><b>${l.name}</b><small>${l.status === 'aus' ? 'Ausgefallen' : wann(l.am)}</small></span><b>${km(l.status === 'fertig' ? l.e.km : l.km)} km</b></button>`).join('')}${arda ? `<p style="border-top:1px solid var(--line);margin-top:6px;padding-top:16px;font-size:15px;color:#D6D7DA">${arda}</p>` : ''}</div>${tabs('weg')}`;
};

S.aufstieg = (arg) => { const n = +arg, p = PHASEN[n - 1], l = alleLaeufe().filter((x) => x.w >= p.von && x.w <= p.bis && x.status === 'fertig'); return `<div class="voll">${bild('auf' + n, 'rise')}<div class="inhalt"><div class="k pop" style="left:20px;top:calc(var(--ob) + 40px);font-size:50px;color:#F4F2EF" lang="ja" aria-hidden="true">覚醒</div><div class="unten glas pop" style="border-radius:34px;padding:24px 22px 22px"><div style="font-size:15px;color:#D6D7DA">Phase ${n} abgeschlossen</div><h1 style="font-size:34px;margin-top:4px">Neue Stärke freigeschaltet</h1><div style="display:grid;grid-template-columns:1fr auto;row-gap:10px;margin:18px 0"><span class="soft">Läufe</span><b>${l.length}</b><span class="soft">Längster Lauf</span><b>${km(Math.max(...l.map((x) => x.e.km)))} km</b><span class="soft">Als Nächstes</span><b>Phase ${n + 1}, ${PHASEN[n].name}</b></div><button class="btn" data-a="aufgestiegen" data-v="${n}">Phase ${n + 1} öffnen</button></div></div></div>`; };

S.du = () => {
  const g = gelaufen(), l5 = g.slice(-5), max = Math.max(4, ...l5.map((l) => l.km)), h = heute(), ges = g.reduce((a, l) => a + l.km, 0);
  const pause = g.length && abstand(g[g.length - 1].am, h) >= 10, m = h.slice(0, 7), au = D.ausreden.filter((a) => a.am.startsWith(m)), gut = au.filter((a) => 'SA'.includes(Object.values(AUSREDEN).flat().find((x) => x[0] === a.was)[1])).length;
  return `<div class="seite"><div class="kopf"><h1>Du gegen dich</h1></div><button data-a="zeig" data-v="ziel" style="position:relative;display:block;width:100%;height:210px;margin-top:18px;border-radius:34px;overflow:hidden" aria-label="Ziel ändern">${bild('ziel')}<span style="position:absolute;left:22px;top:22px;font-weight:600;font-size:15px">Dein Ziel in Berlin<b style="display:block;font-size:44px;line-height:1.15;letter-spacing:-1.6px;font-weight:800">${uhr(D.ziel)}</b>${tempo(D.ziel, 42.195)} pro km</span></button>
<div class="pan" style="margin-top:12px;padding:20px"><h2>Deine letzten Läufe in km</h2>${l5.length ? `<div class="balken" style="${l5.length < 5 ? `grid-template-columns:repeat(${l5.length},56px)` : ''}">${l5.map((l) => `<div><b>${km(l.km)}</b><i style="height:${Math.round(l.km / max * 100)}px"></i>${kurz(l.am)}</div>`).join('')}</div><p style="margin-top:14px;font-size:15px;color:#D6D7DA">${pause ? 'Kleine Pause? Kein Drama. Arda brauchte 123 statt 96 Stunden und kam trotzdem an.' : `Zusammen schon ${km(ges)} km.`}</p>` : '<p style="margin-top:8px;color:#D6D7DA">Hier wächst dein erster Balken, sobald du einen Lauf einträgst.</p>'}</div>
<div class="pan menu" style="margin-top:12px;overflow:hidden">${[['plan', 'Trainingsplan', 'Ansehen und selbst anpassen'], ['tage', 'Lauftage', D.tage.slice().sort().map((t) => TAGE[t]).join(', ')], ['tierlist', 'Ausreden', au.length ? `${au.length} diesen Monat, ${gut === 1 ? 'eine davon' : gut + ' davon'} gut` : 'Diesen Monat noch keine'], ['strava', 'Strava', STRAVA.verbunden ? (STRAVA.fehler ? 'Schau kurz nach' : 'Verbunden') : 'Läufe automatisch übernehmen'], ['sichern', 'Sicherung', 'Läufe sichern oder zurückholen']].map(([z, t, s]) => `<button data-a="zeig" data-v="${z}"><span><b>${t}</b><small>${s}</small></span>${ic(I.los, 20)}</button>`).join('')}</div></div>${tabs('du')}`;
};

S.ziel = () => `<div class="seite">${zurueck('du')}<form id="zielform" style="padding:0 6px" novalidate><h1 style="margin-top:22px">Dein Ziel</h1><p class="soft" style="margin-top:6px">Nach dem Testlauf Ende Mai weißt du besser, was realistisch ist. Ankommen ist auch ein Ziel.</p><label for="fziel">Zeit in Stunden, Minuten, Sekunden</label><input id="fziel" autocomplete="off" value="${uhr(D.ziel)}"><p class="fehl" id="fehl" role="alert"></p><button class="btn">Speichern</button></form></div>`;

S.tage = () => `<div class="seite">${zurueck('du')}<form id="tageform" style="padding:0 6px" novalidate><h1 style="margin-top:22px">Deine Lauftage</h1><p class="soft" style="margin-top:6px">Lauf 2 startet am 18. Januar, Lauf 3 Ende März.</p>${['Lauf 1', 'Lauf 2', 'Lauf 3', 'Langer Lauf'].map((n, i) => `<label for="t${i}">${n}</label><select id="t${i}">${TAGELANG.map((t, j) => `<option value="${j}"${D.tage[i] === j ? ' selected' : ''}>${t}</option>`).join('')}</select>`).join('')}<p class="fehl" id="fehl" role="alert"></p><button class="btn">Speichern</button></form></div>`;

S.plan = () => {
  const jetzt = woche(heute());
  return `<div class="seite" style="padding-bottom:40px">${zurueck('du')}<div style="padding:0 6px"><h1 style="margin-top:22px">Trainingsplan</h1><p class="soft" style="margin:8px 0 16px;font-size:15px">Läufe pro Woche in km, der lange Lauf ist rot. Tippe auf eine Woche, um sie zu ändern.</p><button class="btn" style="background:#3A3C42" data-a="zeig" data-v="anpassen">Ganzen Plan anpassen</button><button class="btn" style="margin-top:8px" data-a="zeig" data-v="chatgpt">Wochenplan aus ChatGPT</button>${PHASEN.map((p, i) => `<h2 style="margin:26px 0 10px">Phase ${i + 1}: ${p.name}</h2>${Array.from({ length: p.bis - p.von + 1 }, (_, j) => { const w = p.von + j, l = wochenlaeufe(w).sort((a, b) => a.lang - b.lang), eigen = l.some((x) => x.e.statt || x.e.neu) || PLAN[w - 1].some((_, q) => (D.laeufe[w + '-' + q] || {}).weg); return `<button class="pw" style="width:100%"${w === jetzt ? ' id="jetzt"' : ''} data-a="zeig" data-v="woche" data-w="${w}"><span class="soft">${kurz(plus(START, (w - 1) * 7))}</span><span style="font-weight:600">${l.map((x) => { const t = x.status === 'fertig' ? `<s>${km(x.e.km)}</s>` : x.status === 'aus' ? '–' : km(x.km); return x.lang ? `<em>${t}</em>` : t; }).join(' + ') || 'frei'}</span><span style="font-size:14px;${w === jetzt || w === 22 || w === 39 ? 'color:var(--rot2);font-weight:700' : 'color:var(--soft)'}">${w === jetzt ? 'Diese Woche' : w === 39 ? 'Marathon' : eigen ? 'Angepasst' : w === 22 ? 'Testlauf' : ERHOLUNG.includes(w) ? 'Erholung' : km(Math.round(summe(w))) + ' km'}</span></button>`; }).join('')}`).join('')}<p class="soft" style="margin-top:24px;font-size:15px">Der Plan ist ein Vorschlag und ersetzt keinen Trainer. Bei Schmerzen geht Pause vor.</p></div></div>`;
};

S.woche = (arg) => {
  const w = +arg, l = wochenlaeufe(w), mo = plus(START, (w - 1) * 7), h = heute(), vorbei = plus(mo, 6) < h, p = phaseVon(w), warn = warnung(w);
  return `<div class="seite" style="padding-bottom:40px">${zurueck('plan')}<div style="padding:0 6px"><h1 style="margin-top:22px">Woche ab ${kurz(mo)}</h1><p class="soft" style="margin:6px 0 18px">Phase ${p}, zusammen ${km(summe(w))} km</p>${l.map((x) => `<div style="padding:14px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b style="display:block;font-size:17px">${TAGELANG[wtag(x.am)]}</b><small class="soft" style="font-size:14px">${x.status === 'fertig' ? 'Geschafft' : x.status === 'aus' ? 'Ausgefallen' : x.name}</small></div>${x.status || x.rennen ? `<b style="font-size:18px">${km(x.status === 'fertig' ? x.e.km : x.km)} km</b>` : regler(x)}</div>${x.status || x.rennen ? '' : `<div style="display:flex;gap:22px"><button data-a="zeig" data-v="lauf" data-w="${x.key}" style="min-height:44px;font-weight:600;font-size:15px;color:#E2E3E6">Tag ändern</button><button data-a="entferne" data-v="${x.key}" style="min-height:44px;font-weight:600;font-size:15px;color:var(--rot2)">Entfernen</button></div>`}</div>`).join('') || '<p style="padding:14px 0">In dieser Woche ist kein Lauf geplant.</p>'}
${warn ? `<p class="fehl" role="status" style="margin:4px 0 12px">${warn}</p>` : ''}${!vorbei && neuerTag(w) ? `<button class="btn" style="background:#3A3C42;margin-top:8px" data-a="ergaenze" data-v="${w}">Lauf hinzufügen</button>` : ''}${Object.keys(D.laeufe).some((k) => k.startsWith(w + '-') && !D.laeufe[k].status) ? `<button class="btn2" data-a="wocheneu" data-v="${w}">Woche auf Vorschlag zurücksetzen</button>` : ''}</div></div>`;
};

let entwurf = '';
S.chatgpt = (arg) => `<div class="seite" style="padding-bottom:40px">${zurueck('plan')}<form id="gptform" style="padding:0 6px" novalidate><h1 style="margin-top:22px">Wochenplan aus ChatGPT</h1><div class="pan" style="padding:18px;margin-top:18px"><b>Nur beim ersten Mal</b><p style="margin:4px 0 14px;font-size:15px;color:#E2E3E6">Schick ChatGPT diese Vorlage in dem Chat, in dem dein Plan entsteht. Danach liefert es die Läufe passend für die App.</p><button type="button" class="btn" style="background:#3A3C42" data-a="vorlage">Vorlage kopieren</button><p class="soft" id="vorl" role="status" style="font-size:15px;margin-top:8px"></p></div><h2 style="margin-top:26px">Jede Woche</h2><p style="margin-top:4px;font-size:15px;color:#E2E3E6">Kopier den Block bei ChatGPT und füg ihn hier ein.</p><button type="button" class="btn" style="margin-top:14px" data-a="einfuegen">Aus Zwischenablage einfügen</button><textarea id="gpt" aria-label="Wochenplan" autocapitalize="none" spellcheck="false" placeholder="LAUF | 2026-12-29 | 5 | Lockerer Lauf | 7:15-7:45 | Ruhig bleiben">${esc(entwurf)}</textarea><p class="fehl" id="fehl" role="alert">${arg || ''}</p><button class="btn" style="background:#3A3C42">Läufe ansehen</button></form></div>`;

S.vorschau = () => {
  const p = liesPlan(entwurf), wochen = [...new Set(p.gut.map((l) => woche(l.am)))], alt = D; let warn = [];
  D = pruefe(JSON.parse(JSON.stringify(D))); zuordnung = null; setzePlan(p.gut); zuordnung = null; warn = wochen.map(warnung).filter(Boolean); D = alt; zuordnung = null;
  return `<div class="seite" style="padding-bottom:40px">${zurueck('chatgpt')}<div style="padding:0 6px"><h1 style="margin-top:22px">Stimmt das so?</h1><p class="soft" style="margin:6px 0 16px">Die offenen Läufe ${wochen.length > 1 ? 'dieser Wochen' : 'dieser Woche'} werden ersetzt. Gelaufenes bleibt.</p>${p.gut.map((l) => `<div class="lauf"><span>${TAGE[wtag(l.am)]}</span><span><b>${esc(l.titel || 'Lauf')}</b><small>${kurz(l.am)}${l.tempo ? `, ${l.tempo} pro km` : ''}${l.notiz ? '<br>' + esc(l.notiz) : ''}</small></span><b>${km(l.km)} km</b></div>`).join('')}${p.ohneDatum ? '<p style="margin-top:12px;font-size:15px;color:#E2E3E6">Im Text stehen nur Wochentage. Prüf bitte, ob die Woche stimmt.</p>' : ''}${p.raus.length || p.ohneKm.length ? `<div class="pan" style="padding:16px 18px;margin-top:14px;font-size:15px"><b>Nicht übernommen</b>${p.raus.map(([l, g]) => `<p style="margin-top:4px;color:#D6D7DA">${TAGE[wtag(l.am)]}, ${kurz(l.am)}, ${km(l.km)} km: ${g}</p>`).join('')}${p.ohneKm.map((z) => `<p style="margin-top:4px;color:#D6D7DA">${esc(z)}: Kilometer fehlen</p>`).join('')}</div>` : ''}${warn.map((x) => `<p class="fehl" role="status">${x}</p>`).join('')}<button class="btn" style="margin-top:18px" data-a="uebernimm">${p.gut.length === 1 ? 'Lauf' : p.gut.length + ' Läufe'} übernehmen</button><button class="btn2" data-a="zurueck" data-v="chatgpt" data-w="">Text ändern</button></div></div>`;
};

S.anpassen = () => `<div class="seite">${zurueck('plan')}<form id="planform" style="padding:0 6px" novalidate><h1 style="margin-top:22px">Plan anpassen</h1><p class="soft" style="margin-top:6px">Gilt für alle Wochen. Der Testlauf, der Marathon und einzeln geänderte Läufe bleiben, wie sie sind.</p><label for="pmax">Läufe pro Woche</label><select id="pmax">${[[2, 'Höchstens 2'], [3, 'Höchstens 3'], [4, 'Bis zu 4, wie vorgeschlagen']].map(([v, t]) => `<option value="${v}"${D.hoechstens === v ? ' selected' : ''}>${t}</option>`).join('')}</select><label for="pumf">Kilometer</label><select id="pumf">${Object.entries(UMFANG).map(([v, t]) => `<option value="${v}"${D.umfang === +v ? ' selected' : ''}>${t}${v === '100' ? '' : ` (${v} %)`}</option>`).join('')}</select><p style="margin-top:16px;font-size:15px;color:#D6D7DA">Weniger zu laufen ist völlig okay. Für ein Ziel unter vier Stunden hilft es, wenn du die langen Läufe schaffst.</p><p class="fehl" id="fehl" role="alert"></p><button class="btn">Speichern</button></form></div>`;

S.sichern = (arg) => `<div class="seite">${zurueck('du')}<div style="padding:0 6px"><h1 style="margin-top:22px">Sicherung</h1><p style="margin:8px 0 20px;color:#E2E3E6">Was du selbst einträgst, liegt nur auf diesem iPhone. Speichere ab und zu eine Datei, zum Beispiel in iCloud. Läufe aus Strava kommen nach dem Verbinden von allein zurück.</p><button class="btn" data-a="export">Sicherung speichern</button><label class="btn2" for="datei" style="margin-top:4px;cursor:pointer">Sicherung zurückholen</label><input id="datei" type="file" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none"><p class="fehl" id="fehl" role="status">${arg || ''}</p></div></div>`;

S.strava = (arg) => {
  if (STRAVA.verbunden) { const n = STRAVA.liste.length, d = STRAVA.zeit ? new Date(STRAVA.zeit) : null; return `<div class="seite">${zurueck('du')}<div style="padding:0 6px"><h1 style="margin-top:22px">Mit Strava verbunden</h1><p style="margin:8px 0 20px;color:#E2E3E6">Beende den Lauf auf der Watch und öffne danach diese App. Sobald er bei Strava ist, erscheint er hier.</p><div class="drei" style="grid-template-columns:1fr 1fr;margin-bottom:20px"><div class="pan"><b>${n}</b>${n === 1 ? 'Lauf' : 'Läufe'} seit ${kurz(START)}</div><div class="pan"><b>${d ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '–'}</b>${d && text(d) !== text(new Date()) ? 'zuletzt am ' + kurz(text(d)) : 'zuletzt geladen'}</div></div><button class="btn" data-a="abgleich">Jetzt laden</button><p class="fehl" role="status">${arg || STRAVA.fehler}</p><button class="btn2" data-a="trennen">Verbindung trennen</button></div></div>`; }
  return `<div class="seite">${zurueck('du')}<form id="stravaform" style="padding:0 6px" novalidate><h1 style="margin-top:22px">Mit Strava verbinden</h1><p class="soft" style="margin-top:8px">Einmal einrichten, danach kommen deine Läufe von selbst. Du brauchst dafür dein Strava-Abo.</p><ol style="padding-left:22px;margin:18px 0 0;color:#E2E3E6"><li style="margin-bottom:12px">Öffne <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener" style="color:var(--rot2);font-weight:700">strava.com/settings/api</a> und melde dich an.</li><li style="margin-bottom:12px">Leg eine Anwendung an. Name: <b>Berlin 2027</b>. Webseite: <b style="overflow-wrap:anywhere">${STRAVA.adresse()}</b></li><li style="margin-bottom:12px">Bei „Authorization Callback Domain“ trägst du ein: <b>${location.hostname}</b><button type="button" class="kl" data-a="kopiere" data-v="${location.hostname}" style="display:block;padding:0 18px;margin-top:8px">Adresse kopieren</button></li><li>Kopier Client-ID und Clientschlüssel (Client Secret) hier hinein. Beides bleibt nur auf deinem iPhone.</li></ol><label for="sid">Client-ID</label><input id="sid" inputmode="numeric" autocomplete="off" value="${/^\d+$/.test(STRAVA.id) ? STRAVA.id : ''}"><label for="ssec">Clientschlüssel</label><input id="ssec" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"><p class="fehl" id="fehl" role="alert">${arg || STRAVA.fehler}</p><button class="btn">Weiter zu Strava</button></form>${STRAVA.id ? `<form id="codeform" style="padding:0 6px" novalidate><h2 style="margin-top:34px">Code von Strava bekommen?</h2><p class="soft" style="margin-top:6px">Falls sich Safari statt der App geöffnet hat, füg den Code hier ein.</p><input id="scode" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Code von Strava"><button class="btn" style="margin-top:12px;background:#3A3C42">Code einlösen</button></form>` : ''}</div>`;
};
S.code = (c) => `<div class="seite" style="padding-bottom:40px"><div style="padding:0 6px"><h1 style="margin-top:22px">Fast geschafft</h1><p style="margin:8px 0 18px;color:#E2E3E6">Kopier diesen Code, öffne die App über ihr Symbol und füg ihn unter Du, Strava ein. Er gilt nur kurz.</p><input id="codezeile" readonly value="${c}" aria-label="Code"><button class="btn" style="margin-top:14px" data-a="kopiere" data-v="${c}">Code kopieren</button><p class="fehl" id="fehl" role="status"></p></div></div>`;

/* ---------- Steuerung ---------- */
let sicht = 'heute', wert = '';
let stelle = (history.state && history.state.i) || 0, geladen = false;
function male(n, a, y) {
  if (!D.dabei && n !== 'code') n = 'start';
  if (n === 'heute') { const fertig = PHASEN.findIndex((p) => woche(heute()) <= p.bis), bis = fertig < 0 ? 5 : fertig; for (let i = D.phasenGesehen + 1; i <= bis; i++) { if (alleLaeufe().some((l) => l.w >= PHASEN[i - 1].von && l.w <= PHASEN[i - 1].bis && l.status === 'fertig')) { n = 'aufstieg'; a = String(i); break; } } }
  if (n === 'vorschau' && !entwurf) { n = 'plan'; a = ''; }
  if (['lauf', 'los', 'eintragen', 'ausreden', 'urteil'].includes(n) && a !== 'extra' && !finde(a.split('|').pop())) { n = 'heute'; a = ''; }
  sicht = n; wert = a; app.innerHTML = S[n](a); scrollTo(0, y || 0);
  if (n === 'plan' && !y) { const j = document.getElementById('jetzt'); if (j) j.scrollIntoView({ block: 'center' }); }
}
/* Jeder Bildschirm bekommt einen Eintrag im Verlauf, damit Zurückwischen in der App bleibt. */
function zeig(n, a = '', ersetzen) {
  const z = { n, a: n === 'strava' ? '' : a, i: stelle };
  try {
    if (!geladen || ersetzen || sicht === n || (n === 'heute' && sicht === 'aufstieg')) history.replaceState(z, '');
    else if (n === 'heute' && stelle > 0) { const k = stelle; stelle = 0; male(n, a); history.go(-k); return; }
    else if (n !== 'heute') { history.replaceState({ ...history.state, y: Math.round(scrollY) }, ''); z.i = ++stelle; history.pushState(z, ''); }
  } catch (e) { /* ohne Verlauf läuft die App trotzdem */ }
  geladen = true; male(n, a);
}
addEventListener('popstate', (e) => {
  const z = e.state; if (!z || !S[z.n]) return;
  stelle = z.i || 0;
  if (z.n === 'heute' && sicht === 'heute' && stelle === 0) return; // schon gezeichnet
  if (z.n === 'geschafft' || z.n === 'code') { z.n = 'heute'; z.a = ''; }
  male(z.n, z.a || '', z.y);
});
function zurueckZu(v, w) { if (stelle > 0) history.back(); else zeig(v, w, true); }
const setz = (key, o) => { D.laeufe[key] = o; if (!Object.keys(o).length) delete D.laeufe[key]; if (D.unterwegs && D.unterwegs.key === key && o.status) D.unterwegs = null; sichern(); };
function neuerTag(w) { const mo = plus(START, (w - 1) * 7), b = wochenlaeufe(w).map((l) => l.am); return [3, 1, 4, 5, 2, 0, 6].map((i) => plus(mo, i)).find((s) => s >= heute() && !b.includes(s) && s < RENNEN); }
const T = {
  mehr: (k, d) => { const l = finde(k); if (!l) return; const neu = Math.min(50, Math.max(1, (Number.isInteger(l.km) ? l.km : d > 0 ? Math.floor(l.km) : Math.ceil(l.km)) + +d)), e = { ...D.laeufe[k] }; if (neu === l.plan && !e.neu && !e.titel) delete e.statt; else e.statt = neu; if (!e.statt) { delete e.titel; delete e.notiz; delete e.tempo; } setz(k, e); const y = scrollY; zeig(sicht, wert); scrollTo(0, y); const b = app.querySelector(`[data-a="mehr"][data-v="${k}"][data-w="${d}"]`); if (b) b.focus({ preventScroll: true }); },
  vorlage: async () => { const o = document.getElementById('vorl'); try { await navigator.clipboard.writeText(VORLAGE); o.textContent = 'Kopiert. Füg sie jetzt bei ChatGPT ein.'; } catch (e) { document.getElementById('gpt').value = VORLAGE; o.textContent = 'Kopieren hat nicht geklappt. Die Vorlage steht unten im Feld, kopier sie von Hand.'; } },
  einfuegen: async () => { const f = document.getElementById('gpt'); try { const t = await navigator.clipboard.readText(); if (!t.trim()) throw 0; f.value = t; pruefePlan(); } catch (e) { document.getElementById('fehl').textContent = 'Halte das Feld gedrückt und tippe auf „Einsetzen“.'; f.focus(); } },
  uebernimm: () => { const p = liesPlan(entwurf); if (!p.gut.length) return; setzePlan(p.gut); entwurf = ''; sichern(); zeig('heute'); },
  entferne: (k) => { setz(k, (D.laeufe[k] || {}).neu ? {} : { weg: true }); const y = scrollY; zeig('woche', k.split('-')[0]); scrollTo(0, y); },
  ergaenze: (w) => { const t = neuerTag(+w); let i = 5; while (i <= 9 && D.laeufe[w + '-' + i]) i++; if (!t || i > 9) return; setz(w + '-' + i, { neu: true, statt: 3, auf: t }); zeig('woche', w); },
  wocheneu: (w) => { for (const k of Object.keys(D.laeufe)) if (k.startsWith(w + '-') && !D.laeufe[k].status) delete D.laeufe[k]; sichern(); zeig('woche', w); },
  zeig: (v, w) => zeig(v, w, (v === 'weg' || v === 'du') && stelle > 0 && !document.querySelector('.held')),
  zurueck: zurueckZu,
  monat: (v) => zeig('kalender', v),
  dabei: () => { D.dabei = true; sichern(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); zeig('heute'); },
  hinweisweg: () => { D.hinweisWeg = true; sichern(); zeig('heute'); },
  loslaufen: (k) => { D.unterwegs = { key: k, am: heute() }; sichern(); zeig('los', k, sicht === 'urteil'); },
  kurz: (k) => { setz(k, { ...D.laeufe[k], statt: 3, tempo: undefined }); T.loslaufen(k); },
  schieb: (k, s) => { setz(k, { ...D.laeufe[k], auf: s }); zeig('heute'); },
  aus: (k) => { const e = { ...D.laeufe[k] }; delete e.km; delete e.sek; delete e.am; e.status = 'aus'; setz(k, e); zeig('heute'); },
  offen: (k) => { const e = { ...D.laeufe[k] }; delete e.status; delete e.km; delete e.sek; delete e.am; setz(k, e); zeig('lauf', k); },
  kat: (v, w) => { kat = v; zeig('ausreden', w); },
  ausrede: (v, w) => { const h = heute(); if (!D.ausreden.some((a) => a.was === v && a.am === h)) { D.ausreden.push({ was: v, am: h }); sichern(); } zeig('urteil', v + '|' + w); },
  aufgestiegen: (n) => { D.phasenGesehen = +n; sichern(); sicht = 'heute'; zeig('phase', String(+n + 1)); },
  abgleich: async () => { zeig('strava', 'Wird geladen …'); await STRAVA.abgleich(true); zuordnung = null; if (sicht === 'strava') zeig('strava', STRAVA.fehler || 'Alles auf dem neuesten Stand.'); },
  trennen: async () => { await STRAVA.trennen(); zuordnung = null; zeig('strava', 'Verbindung getrennt.'); },
  kopiere: async (v) => { const b = document.activeElement; try { await navigator.clipboard.writeText(v); if (b && b.dataset && b.dataset.a === 'kopiere') b.textContent = 'Kopiert'; } catch (e) { const f = document.getElementById('fehl'); if (f) f.textContent = 'Kopieren hat nicht geklappt. Halte den Text gedrückt und kopier ihn von Hand.'; } },
  export: async () => {
    const name = `lauf-sicherung-${heute()}.json`, inhalt = JSON.stringify(D), datei = new File([inhalt], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const u = URL.createObjectURL(datei), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5e3);
  }
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) T[b.dataset.a](b.dataset.v, b.dataset.w); });
function pruefePlan() { entwurf = document.getElementById('gpt').value; const p = liesPlan(entwurf); if (p.gut.length) { zeig('vorschau'); return; } document.getElementById('fehl').textContent = !entwurf.trim() ? 'Füg zuerst den Plan von ChatGPT ein.' : p.raus.length ? 'Alle Läufe in diesem Text sind vorbei oder schon gelaufen.' : 'Ich finde keine Läufe mit Tag und Kilometern. Schick ChatGPT die Vorlage und kopier den Block noch einmal.'; }
app.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, $ = (i) => document.getElementById(i), fehl = (t, i) => { $('fehl').textContent = t; if (i) $(i).focus(); };
  if (f.id === 'form') {
    const k = zahl($('fkm').value), s = sekunden($('fzeit').value), am = $('fam').value, key = f.dataset.key;
    if (!(k >= .1 && k <= 100)) return fehl('Trag die Kilometer ein, zum Beispiel 4,0.', 'fkm');
    if (!Number.isFinite(s) || s > 86400) return fehl('Schreib die Zeit so: 30:01 oder 1:05:20.', 'fzeit');
    if (s && (s / k < 120 || s / k > 1500)) return fehl('Zeit und Kilometer passen nicht zusammen. Schau noch mal nach.', 'fzeit');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(am) || am > heute()) return fehl('Wähl einen Tag, der nicht in der Zukunft liegt.', 'fam');
    if (key === 'extra') { D.extra.push({ km: k, sek: s, am }); sichern(); } else setz(key, { ...D.laeufe[key], status: 'fertig', km: k, sek: s, am });
    zeig('geschafft', JSON.stringify({ km: k, sek: s }), true);
  }
  if (f.id === 'stravaform') {
    const id = $('sid').value.trim(), sec = $('ssec').value.trim();
    if (!/^\d{1,12}$/.test(id)) return fehl('Die Client-ID besteht nur aus Ziffern.', 'sid');
    if (!/^[a-z0-9]{20,80}$/i.test(sec)) return fehl('Der Clientschlüssel fehlt oder ist unvollständig.', 'ssec');
    location.href = STRAVA.anmelden(id, sec); return;
  }
  if (f.id === 'codeform') { const c = $('scode').value.trim(); if (!/^[a-z0-9]{10,100}$/i.test(c)) return fehl('Der Code sieht nicht richtig aus.', 'scode'); verbinde(c, ''); return; }
  if (f.id === 'gptform') { pruefePlan(); return; }
  if (f.id === 'planform') { D.hoechstens = +$('pmax').value; D.umfang = +$('pumf').value; sichern(); zurueckZu('plan', ''); return; }
  if (f.id === 'zielform') { const t = $('fziel').value.trim(), s = t.split(':').length === 2 ? sekunden(t + ':00') : sekunden(t); if (!(s >= 7200 && s <= 28800)) return fehl('Schreib die Zeit so: 3:59:59.', 'fziel'); D.ziel = s; sichern(); zurueckZu('du', ''); }
  if (f.id === 'tageform') { const t = [0, 1, 2, 3].map((i) => +$('t' + i).value); if (new Set(t).size < 4) return fehl('Jeder Lauf braucht einen eigenen Tag.'); D.tage = t; sichern(); zurueckZu('du', ''); }
});
app.addEventListener('change', (e) => {
  if (e.target.id !== 'datei' || !e.target.files[0]) return;
  e.target.files[0].text().then((t) => { const r = JSON.parse(t); if (!r || r.v !== 1 || !r.laeufe) throw 0; D = pruefe(r); D.dabei = true; sichern(); zeig('sichern', 'Deine Läufe sind wieder da.'); }).catch(() => { document.getElementById('fehl').textContent = 'Das ist keine Sicherung dieser App.'; });
});
async function verbinde(code, scope) {
  zeig('strava', 'Einen Moment …');
  try { await STRAVA.einloesen(code, scope); await STRAVA.abgleich(true); D.gefeiert = Math.max(0, ...STRAVA.liste.map((l) => l.t)); sichern(); zeig('strava', STRAVA.fehler || 'Verbunden. Deine Läufe sind da.'); } catch (e) { zeig('strava', e.message); }
}
async function aktualisiere() { // beim Öffnen: neue Läufe holen und den neuesten feiern
  if (!STRAVA.verbunden) return;
  const vorher = STRAVA.fehler, neu = await STRAVA.abgleich(false);
  if (!neu) { if (STRAVA.fehler !== vorher && sicht === 'du') zeig('du'); return; }
  zuordnung = null;
  const l = STRAVA.liste[STRAVA.liste.length - 1], frisch = l && l.t > D.gefeiert && abstand(l.am, heute()) <= 1 && !Object.values(D.laeufe).concat(D.extra).some((x) => x.km && x.am === l.am);
  if (l && l.t > D.gefeiert) D.gefeiert = l.t;
  if (D.unterwegs) { const u = finde(D.unterwegs.key); if (u && u.status === 'fertig') D.unterwegs = null; }
  sichern();
  if (frisch && (sicht === 'heute' || sicht === 'los')) zeig('geschafft', JSON.stringify({ km: l.km, sek: l.sek }));
  else if (['heute', 'weg', 'du', 'plan', 'kalender', 'woche'].includes(sicht)) { const y = scrollY; zeig(sicht, wert); scrollTo(0, y); }
}
let tagJetzt = heute();
document.addEventListener('visibilitychange', () => { if (!document.hidden) aktualisiere(); if (!document.hidden && heute() !== tagJetzt) { tagJetzt = heute(); if (sicht === 'heute' || sicht === 'weg' || sicht === 'du') zeig(sicht); } });
if ('serviceWorker' in navigator && /\.github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
const zurueckVonStrava = STRAVA.rueckkehr();
if (!zurueckVonStrava) { zeig('heute'); aktualisiere(); }
else if (zurueckVonStrava.fehler) zeig('strava', 'Du hast bei Strava abgebrochen. Du kannst es jederzeit noch einmal versuchen.');
else if (zurueckVonStrava.hier) verbinde(zurueckVonStrava.code, zurueckVonStrava.scope);
else zeig('code', /^[a-z0-9]{10,100}$/i.test(zurueckVonStrava.code) ? zurueckVonStrava.code : '');
