'use strict';
/* Strava: lädt Marvins eigene Läufe direkt in die App, ohne Server.
   - Zugangsdaten bleiben nur auf diesem Gerät (nicht in der Sicherung, nicht auf GitHub).
   - Läufe werden bei jedem Öffnen neu geladen. Der Zwischenspeicher wird nach sieben Tagen gelöscht (Vorgabe von Strava). */
const STRAVA = (() => {
  const ZUGANG = 'marvin-berlin-strava', LAGER = 'marvin-berlin-strava-lager', TAGE7 = 7 * 864e5;
  const API = ['https://www.strava.com/api/v3', 'https://api-v3.strava.com']; // Strava zieht 2027 auf die zweite Adresse um
  const hol = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const leg = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { /* ohne Speicher geht es bis zum Schließen */ } };
  let z = hol(ZUGANG) || {}, lager = hol(LAGER), laeuft = null, fehler = '';
  if (!lager || !(Date.now() - lager.zeit < TAGE7) || !Array.isArray(lager.liste)) { lager = null; leg(LAGER, null); }
  const merke = () => leg(ZUGANG, Object.keys(z).length ? z : null);
  const adresse = () => location.origin + location.pathname.replace(/index\.html$/, '');
  class Fehler extends Error {}

  async function token(werte) {
    let r;
    try { r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', body: new URLSearchParams({ client_id: z.id, client_secret: z.secret, ...werte }) }); } catch (e) { throw new Fehler('Keine Verbindung zu Strava. Versuch es später noch einmal.'); }
    if (r.status === 429) throw new Fehler('Strava braucht eine kurze Pause. Versuch es in 15 Minuten noch einmal.');
    if (!r.ok) { const neu = r.status === 400 || r.status === 401; if (neu && werte.grant_type === 'refresh_token') { delete z.access; delete z.refresh; merke(); } throw new Fehler(neu ? 'Strava hat die Anmeldung abgelehnt. Prüf Client-ID und Clientschlüssel und verbinde neu.' : 'Strava antwortet gerade nicht richtig. Versuch es später noch einmal.'); }
    const t = await r.json(); z.access = t.access_token; z.refresh = t.refresh_token; z.bis = t.expires_at; merke();
  }
  async function lade() {
    if (!z.refresh) return [];
    if (!z.access || z.bis * 1000 < Date.now() + 12e4) await token({ grant_type: 'refresh_token', refresh_token: z.refresh });
    const nach = Math.floor(datum(START).getTime() / 1000) - 43200; let alle = [];
    for (let seite = 1; seite <= 5; seite++) {
      let r = null;
      for (const a of API) { try { r = await fetch(`${a}/athlete/activities?after=${nach}&per_page=200&page=${seite}`, { headers: { Authorization: 'Bearer ' + z.access } }); } catch (e) { r = null; } if (r && r.status !== 404 && r.status !== 410) break; }
      if (!r) throw new Fehler('Keine Verbindung zu Strava. Deine Läufe kommen beim nächsten Öffnen.');
      if (r.status === 401) { delete z.access; merke(); throw new Fehler('Strava kennt die Verbindung nicht mehr. Verbinde die App neu.'); }
      if (r.status === 402 || r.status === 403) throw new Fehler('Strava gibt die Läufe nicht frei. Ist dein Abo aktiv?');
      if (r.status === 429) throw new Fehler('Strava braucht eine kurze Pause. Versuch es in 15 Minuten noch einmal.');
      if (!r.ok) throw new Fehler('Strava antwortet gerade nicht richtig. Versuch es später noch einmal.');
      const l = await r.json(); if (!Array.isArray(l)) break; alle = alle.concat(l); if (l.length < 200) break;
    }
    return alle.filter((l) => /Run$/.test(l.sport_type || l.type || '') && l.distance >= 300 && /^\d{4}-\d{2}-\d{2}T/.test(l.start_date_local || ''))
      .map((l) => ({ km: Math.round(l.distance / 10) / 100, sek: Math.max(0, Math.round(Number(l.moving_time) || 0)), am: l.start_date_local.slice(0, 10), t: Math.floor(Date.parse(l.start_date) / 1000) || 0 })).sort((a, b) => a.t - b.t);
  }
  return {
    get verbunden() { return !!z.refresh; }, get fehler() { return fehler; }, get liste() { return lager ? lager.liste : []; }, get zeit() { return lager ? lager.zeit : 0; }, get id() { return z.id || ''; }, adresse,
    // Schritt 1: Zugangsdaten merken und zur Anmeldung bei Strava gehen
    anmelden(id, secret) { z = { id, secret, state: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('') }; merke(); return 'https://www.strava.com/oauth/authorize?' + new URLSearchParams({ client_id: id, redirect_uri: adresse(), response_type: 'code', approval_prompt: 'auto', scope: 'read,activity:read', state: z.state }); },
    // Schritt 2: Strava schickt mit ?code=… zurück
    rueckkehr() { const p = new URLSearchParams(location.search); if (!p.has('state') || !(p.has('code') || p.has('error'))) return null; history.replaceState(null, '', adresse()); return { code: p.get('code') || '', state: p.get('state'), scope: p.get('scope') || '', fehler: p.get('error') || '', hier: !!z.state && p.get('state') === z.state }; },
    async einloesen(code, scope) { if (scope && !/activity:read/.test(scope)) throw new Fehler('Lass bei Strava den Haken bei deinen Aktivitäten an und verbinde noch einmal.'); await token({ grant_type: 'authorization_code', code }); delete z.state; merke(); },
    abgleich(sofort) {
      if (!z.refresh) return Promise.resolve(false);
      if (laeuft) return laeuft;
      if (!sofort && lager && Date.now() - lager.zeit < 12e4) return Promise.resolve(false);
      laeuft = lade().then((liste) => { lager = { zeit: Date.now(), liste }; leg(LAGER, lager); fehler = ''; return true; }).catch((e) => { fehler = e instanceof Fehler ? e.message : 'Beim Laden ist etwas schiefgegangen. Versuch es später noch einmal.'; return false; }).finally(() => { laeuft = null; });
      return laeuft;
    },
    async trennen() { const a = z.refresh || z.access; if (a) { try { await fetch('https://www.strava.com/oauth/revoke', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(z.id + ':' + z.secret) }, body: new URLSearchParams({ token: a }) }); } catch (e) { /* lokal wird trotzdem alles gelöscht */ } } z = {}; lager = null; fehler = ''; leg(ZUGANG, null); leg(LAGER, null); }
  };
})();
