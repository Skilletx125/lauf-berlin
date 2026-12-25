// Marvin läuft Berlin: Widget für die App Scriptable (Größe: Mittel)
// Lauftage: 0 = Montag bis 6 = Sonntag. Reihenfolge: Lauf 1, Lauf 2, Lauf 3, langer Lauf.
const LAUFTAGE = [1, 3, 4, 6];
// false zeigt nur den Countdown, zum Beispiel wenn dein Plan aus ChatGPT kommt.
const NAECHSTER_LAUF = true;
const SEITE = 'https://skilletx125.github.io/lauf-berlin/';
// Kurzbefehl, der beim Antippen die App öffnet. Scriptable kann sie nicht direkt öffnen.
const KURZBEFEHL = 'Berlin';
const RENNEN = '2027-09-26';

const datum = (s) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
const abstand = (a, b) => Math.round((b - a) / 864e5);
const mittag = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const km = (v) => String(v).replace('.', ',');

// Lädt eine Datei und merkt sie sich, damit das Widget auch ohne Internet klappt.
async function hole(name, art) {
  const fm = FileManager.local(), pfad = fm.joinPath(fm.documentsDirectory(), 'berlin-' + name.replace('/', '-'));
  try {
    const r = new Request(SEITE + name); r.timeoutInterval = 8;
    const x = art === 'bild' ? await r.loadImage() : await r.loadString();
    if (r.response && r.response.statusCode && r.response.statusCode !== 200) throw new Error('Status ' + r.response.statusCode);
    if (art === 'bild') fm.writeImage(pfad, x); else { if (!x.includes('const PLAN')) throw new Error('Plan fehlt'); fm.writeString(pfad, x); }
    return x;
  } catch (e) {
    if (!fm.fileExists(pfad)) return null;
    return art === 'bild' ? fm.readImage(pfad) : fm.readString(pfad);
  }
}

function lies(text) {
  const start = /START = "(\d{4}-\d{2}-\d{2})"/.exec(text)[1];
  const plan = JSON.parse(/const PLAN = (\[[\s\S]*?\n\]);/.exec(text)[1]);
  const laeufe = [];
  plan.forEach((woche, w) => woche.forEach((k, i) => {
    const lang = i === woche.length - 1, d = datum(start);
    d.setDate(d.getDate() + w * 7 + LAUFTAGE[lang ? 3 : i]);
    if (!(w === plan.length - 1 && lang)) laeufe.push({ am: d, km: k });
  }));
  return laeufe.sort((a, b) => a.am - b.am);
}

function inhalt(heute, laeufe) {
  const rest = abstand(heute, datum(RENNEN));
  if (rest < 0) return { gross: 'Fertig', klein: 'Berlin geschafft', unten: 'Stark, Marvin!' };
  if (rest === 0) return { gross: 'Heute', klein: 'ist Berlin', unten: 'Lauf, Marvin!' };
  const l = laeufe && laeufe.find((x) => abstand(heute, x.am) >= 0);
  let unten = 'Dein Tag kommt.';
  if (l) {
    const n = abstand(heute, l.am), tag = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][l.am.getDay()];
    unten = `${n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n < 7 ? tag : `${tag}, ${l.am.getDate()}.${l.am.getMonth() + 1}.:`} ${km(l.km)} km`;
  }
  return { gross: String(rest), klein: rest === 1 ? 'Tag' : 'Tage', unten };
}

async function baue() {
  const heute = mittag(new Date()), text = await hole('plan.js', 'text'), bild = await hole('icons/widget.png', 'bild');
  let laeufe = null;
  try { laeufe = lies(text); } catch (e) { console.warn('Plan nicht lesbar: ' + e); }
  const t = inhalt(heute, laeufe), w = new ListWidget();
  w.backgroundColor = new Color('#1F2023');
  if (bild) w.backgroundImage = bild;
  w.setPadding(16, 18, 16, 18);
  const zeile = (s, f, farbe) => { const x = w.addText(s); x.font = f; x.textColor = new Color(farbe); x.lineLimit = 1; x.minimumScaleFactor = 0.6; return x; };
  zeile(t.gross, Font.heavySystemFont(t.gross.length > 3 ? 30 : 46), '#FFFFFF');
  zeile(t.klein, Font.semiboldSystemFont(15), '#D6D7DA');
  w.addSpacer();
  if (NAECHSTER_LAUF || t.klein.slice(0, 3) !== 'Tag') zeile(t.unten, Font.boldSystemFont(16), '#FFFFFF');
  const morgen = new Date(heute); morgen.setDate(morgen.getDate() + 1); morgen.setHours(0, 1, 0, 0);
  w.refreshAfterDate = morgen;
  if (KURZBEFEHL) w.url = 'shortcuts://run-shortcut?name=' + encodeURIComponent(KURZBEFEHL);
  return w;
}

const widget = await baue();
if (config.runsInWidget) Script.setWidget(widget); else await widget.presentMedium();
Script.complete();
