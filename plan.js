// Trainingsplan: eine Zeile je Woche, letzter Wert ist der lange Lauf
const START = "2026-12-28", RENNEN = "2027-09-26";
const PLAN = [
  [3, 4],
  [4, 5],
  [4, 6],
  [3, 3, 5],
  [4, 3, 7],
  [4, 4, 8],
  [5, 4, 9],
  [4, 3, 7],
  [5, 4, 10],
  [5, 5, 11],
  [6, 5, 12],
  [5, 4, 9],
  [4, 5, 4, 12],
  [5, 5, 4, 14],
  [5, 6, 4, 15],
  [5, 4, 11],
  [6, 6, 4, 16],
  [6, 6, 5, 17],
  [5, 5, 4, 12],
  [6, 7, 5, 18],
  [5, 4, 11],
  [4, 3, 21.1],
  [5, 5, 10],
  [7, 7, 5, 19],
  [7, 8, 5, 21],
  [8, 8, 5, 23],
  [6, 6, 4, 16],
  [8, 8, 5, 25],
  [8, 9, 5, 26],
  [9, 9, 5, 28],
  [6, 7, 4, 18],
  [9, 9, 6, 28],
  [9, 10, 5, 30],
  [7, 7, 4, 20],
  [9, 10, 5, 32],
  [8, 9, 5, 24],
  [7, 7, 4, 16],
  [6, 6, 10],
  [4, 3, 42.2]
];
const PHASEN = [
  { name: 'Wieder reinkommen', von: 1, bis: 4, zeit: 'bis 24. Januar', km: 6, text: 'Erst mal wieder Rhythmus finden: kurze, langsame Läufe. Jeder Held fängt klein an.' },
  { name: 'Grundlage', von: 5, bis: 9, zeit: 'bis 28. Februar', km: 10, text: 'Drei ruhige Läufe pro Woche. Noch klatscht keiner, aber hier wird der Held gemacht.' },
  { name: 'Länger werden', von: 10, bis: 18, zeit: 'März und April', km: 17, text: 'Der lange Lauf am Wochenende wächst Stück für Stück. Langsam bleiben ist erlaubt.' },
  { name: 'Die erste Prüfung', von: 19, bis: 22, zeit: 'Mai', km: 21.1, text: 'Am Ende wartet ein Halbmarathon als Testlauf. Danach schaust du ehrlich auf dein Ziel.' },
  { name: 'Langer Atem', von: 23, bis: 31, zeit: 'Juni und Juli', km: 28, text: 'Jetzt wird es ernst. Teste auf den langen Läufen auch Trinken und Gels.' },
  { name: 'Finale in Berlin', von: 32, bis: 39, zeit: 'August und September', km: 42.2, text: 'Noch einmal richtig lang, dann drei ruhigere Wochen. Du willst frisch am Start stehen.' }
];
const ERHOLUNG = [8, 12, 16, 21, 23, 27, 31, 34];
// Kategorie: [Ausrede, Stufe, Antwort, Zusatz]
const AUSREDEN = {
  'Körper': [
    ['Krank', 'S', 'Dann ist Pause dein Training.', 'Berlin ist im September. Werd erst gesund.'],
    ['Verletzt oder Schmerzen', 'S', 'Stopp. Heute gewinnt, wer nicht läuft.', 'Wenn der Schmerz bleibt, lass ihn anschauen.'],
    ['Kaum geschlafen', 'A', 'Schlaf ist heute dein Training.', 'Der Lauf kann umziehen.'],
    ['Muskelkater', 'A', 'Heute spazieren, morgen laufen.', 'Dein Körper baut gerade um.'],
    ['Total müde', 'B', 'Dann nur 3 km.', 'Langsam zählt genauso.']],
  'Kopf': [
    ['Mir geht es nicht gut', 'S', 'Der Lauf ist heute egal.', 'Meld dich bei jemandem, der dir guttut.'],
    ['Extrem stressiger Tag', 'A', 'Durchatmen reicht für heute.', 'Der Lauf kann umziehen.'],
    ['Will zocken', 'D', 'Kein Held überspringt sein Training.', 'Das Spiel wartet. Berlin nicht.'],
    ['Morgen dafür doppelt', 'D', 'Das wird eine Filler-Folge.', 'Lauf lieber heute.']],
  'Wetter': [
    ['Glatteis oder Gewitter', 'S', 'Bleib drin.', 'Das hat nichts mit Mut zu tun.'],
    ['Es schüttet', 'B', 'Kurze Runde oder später.', 'Nass wirst du nur einmal.'],
    ['Zu kalt', 'C', 'Nach zehn Minuten ist dir warm.', 'Danach darfst du umdrehen.'],
    ['Nieselregen', 'D', 'Arda lief durch die Wüste.', 'Du schaffst ein bisschen Nieselregen.']],
  'Alltag': [
    ['Freunde sind da', 'B', '3 km, duschen, wieder da.', 'Die merken das kaum.'],
    ['BVB spielt gleich', 'C', 'Der Lauf passt vor den Anpfiff.', 'Zehn Minuten, dann darfst du umdrehen.'],
    ['Darts läuft', 'C', 'Die werfen auch ohne dich.', 'Zehn Minuten, dann darfst du umdrehen.'],
    ['Schon spät', 'C', 'In einer Stunde bist du stolz.', 'Zehn Minuten, dann darfst du umdrehen.'],
    ['Watch ist leer', 'D', 'Deine Beine zählen auch so mit.', 'Trag die Kilometer einfach nach.']]
};
const STUFEN = {
  S: ['#7FD6A2', '100 % gerechtfertigt'], A: ['#8FC1F2', 'Völlig verständlich'], B: ['#C9AEF3', 'Kann man gelten lassen'],
  C: ['#FFA95C', 'Schon ziemlich schwach'], D: ['#FF7A66', 'Absolute Ehrenlosigkeit']
};
const SPRUECHE = [
  '„Every day is day one“, Arda Saatçi',
  'Wieder ein Stück näher am Brandenburger Tor.',
  'Heute hast du gegen dich gewonnen.',
  'Arda lief 2025 rund 3.000 km durch Japan. Auch er lief immer nur den nächsten Kilometer.',
  'Kein Publikum, keine Medaille. Genau solche Läufe zählen.',
  'Das war kein Zufall. Das warst du.'
];
