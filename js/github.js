/* Mexico-tur: lagrer endringer i data/plan.json (og lenke-innboksen data/lenker.json) på main via GitHub sitt
   REST API (contents-endepunktet). opts.path velger fila; standard er planen.
   Nøkkelen (fine-grained PAT med bare «Contents: Read and write» på repoet) ligger i localStorage på telefonen
   og sendes bare til api.github.com i Authorization-headeren. Den skal aldri i URL-er, logger eller feilmeldinger.
   Virker i nettleseren (window.TripGitHub) og i Node (require) for testene. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TripGitHub = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const API = 'https://api.github.com';
  const OWNER = 'B1Lars1';
  const REPO = 'mexico-tur';
  const PATH = 'data/plan.json';
  const BRANCH = 'main';
  const TOKEN_KEY = 'mexico-tur:github-nokkel';
  const TRIES = 4;

  // ---------- Base64 med UTF-8 (atob/btoa tar bare latin1) ----------
  function b64decode(b64) {
    const bin = atob(String(b64).replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }
  function b64encode(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  // ---------- Nøkkelen ----------
  // Ser nøkkelen ut som en GitHub-nøkkel? (fine-grained: github_pat_…, klassisk: ghp_…)
  const looksLikeToken = (t) => /^(github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{30,})$/.test(String(t || '').trim());
  function getToken(storage) {
    try { return (storage || localStorage).getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function setToken(t, storage) {
    try {
      const s = storage || localStorage;
      if (t) s.setItem(TOKEN_KEY, String(t).trim()); else s.removeItem(TOKEN_KEY);
      return true;
    } catch (e) { return false; }
  }

  // ---------- Feil ----------
  // Meldingene er skrevet for Ben og Mari. De tar aldri med nøkkelen eller svaret fra GitHub ordrett.
  class SaveError extends Error {
    constructor(code, msg) { super(msg); this.code = code; }
  }
  function httpError(status, what) {
    if (status === 401) return new SaveError('auth', 'GitHub godtok ikke nøkkelen. Den kan være utløpt eller trukket tilbake. Lag en ny (se veiledningen) og legg den inn under Mer → Nyttig.');
    if (status === 403) return new SaveError('forbidden', `Nøkkelen har ikke lov til å ${what}. Sjekk at den gjelder repoet mexico-tur med «Contents: Read and write».`);
    if (status === 404) return new SaveError('notfound', 'Fant ikke planen på GitHub. Sjekk at nøkkelen gjelder repoet B1Lars1/mexico-tur.');
    if (status === 422) return new SaveError('invalid', 'GitHub avviste endringen.');
    if (status === 429) return new SaveError('rate', 'GitHub sier at det er for mange forespørsler akkurat nå. Vent litt og prøv igjen.');
    return new SaveError('http', `GitHub svarte med feil (${status}). Prøv igjen om litt.`);
  }

  function headers(token, extra) {
    return Object.assign({
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    }, extra || {});
  }
  const contentsUrl = (path) => `${API}/repos/${OWNER}/${REPO}/contents/${path || PATH}`;

  async function call(fetchFn, url, init, what) {
    let res;
    try {
      res = await fetchFn(url, Object.assign({ cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }, init));
    } catch (e) {
      throw new SaveError('offline', 'Fikk ikke kontakt med GitHub. Er du på nett?');
    }
    if (!res.ok) throw Object.assign(httpError(res.status, what), { status: res.status });
    return res;
  }

  // Siste versjon av planen på main, med sha (trengs for å lagre uten å overskrive andres endringer)
  async function load(token, opts) {
    const o = opts || {};
    const res = await call(o.fetch || fetch, `${contentsUrl(o.path)}?ref=${BRANCH}`, { headers: headers(token) }, 'lese planen');
    const j = await res.json();
    if (!j || typeof j.content !== 'string' || !j.sha) throw new SaveError('format', 'Uventet svar fra GitHub.');
    const text = b64decode(j.content);
    let plan;
    try { plan = JSON.parse(text); } catch (e) { throw new SaveError('format', `${o.path && o.path !== PATH ? o.path : 'Planen'} på GitHub er ikke gyldig JSON. Be Claude rette den.`); }
    return { plan, sha: j.sha, text };
  }

  // Les planen, gjør endringen (change: plan -> ny plan) og lagre. Har noen andre lagret i mellomtiden
  // (409/422 på sha), hentes planen på nytt og endringen gjøres på den nye versjonen.
  async function save(token, change, message, opts) {
    const o = opts || {};
    const fetchFn = o.fetch || fetch;
    if (!token) throw new SaveError('auth', 'Ingen GitHub-nøkkel er lagt inn på denne telefonen.');
    let last;
    for (let i = 0; i < TRIES; i++) {
      const cur = await load(token, { fetch: fetchFn, path: o.path });
      const next = change(cur.plan); // kaster ved ugyldig endring
      const text = JSON.stringify(next, null, 2) + '\n';
      if (text === cur.text) return { plan: next, sha: cur.sha, unchanged: true };
      let res;
      try {
        res = await fetchFn(contentsUrl(o.path), {
          method: 'PUT', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
          headers: headers(token, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ message, content: b64encode(text), sha: cur.sha, branch: BRANCH }),
        });
      } catch (e) {
        throw new SaveError('offline', 'Fikk ikke kontakt med GitHub. Er du på nett? Endringen er ikke lagret.');
      }
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        return { plan: next, sha: j && j.content && j.content.sha, commit: j && j.commit && j.commit.sha };
      }
      // Konflikt: noen andre har lagret. Prøv igjen på den nye versjonen.
      if (res.status === 409 || (res.status === 422 && i < TRIES - 1)) {
        last = httpError(res.status, 'lagre');
        if (o.onRetry) o.onRetry(i + 1);
        await new Promise((r) => setTimeout(r, (o.retryDelay == null ? 700 : o.retryDelay) * (i + 1)));
        continue;
      }
      throw Object.assign(httpError(res.status, 'lagre i repoet'), { status: res.status });
    }
    throw last || new SaveError('conflict', 'Planen ble endret av noen andre samtidig. Prøv igjen.');
  }

  // Sjekk nøkkelen ved å lese planen (skrivetilgang kan bare sjekkes ved å lagre)
  async function check(token, opts) {
    const r = await load(token, opts);
    return { items: Array.isArray(r.plan.items) ? r.plan.items.length : 0 };
  }

  return { API, OWNER, REPO, PATH, BRANCH, TOKEN_KEY, b64decode, b64encode, looksLikeToken, getToken, setToken, load, save, check, SaveError };
});
