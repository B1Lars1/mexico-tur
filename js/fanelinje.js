/* Fanelinja nederst i hjemskjerm-appen på iPhone (v26).
   Feilen (Ben, iOS 27.3, standalone): i Spør ligger fanelinja ca. 59 pt (= statuslinja) for høyt, med tom flate under.
   Kjent iOS-avvik i hjemskjerm-apper: etter at tastaturet har vært oppe, krymper viewporten (innerHeight, 100dvh,
   position: fixed; bottom: 0) med statuslinjas høyde og blir ikke større igjen før appen lukkes. Ikke bekreftet hos oss ennå.
   Rettelsen her: mål hvor bunnen av viewporten faktisk er (et usynlig position: fixed; bottom: 0-punkt) og sammenlign
   med skjermhøyden. Mangler det noe, flyttes fanelinja og Spør ned så mye (--vp-fix). Midlertidig testbryter «Fanelinja»
   under Mer → Nyttig og diagnoseside (#diagnose, eller trykk 5 ganger på en overskrift). */
(function () {
  'use strict';
  const KEY = 'mexico-tur:fanelinje';
  const DIAG_KEY = 'mexico-tur:diagnose';
  const STRATS = [['auto', 'Mål og rett'], ['fast', 'Fast ramme'], ['rull', 'Rullbar'], ['v25', 'Som v25']];
  const root = document.documentElement;
  const log = { maxH: 0, fix: 0, runs: 0, last: '' };

  function get() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '"auto"'); return STRATS.some(([k]) => k === v) ? v : 'auto'; } catch (e) { return 'auto'; }
  }
  function set(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* privat modus */ }
    apply();
  }
  function apply() {
    const v = get();
    STRATS.forEach(([k]) => root.classList.remove('fl-' + k));
    root.classList.add('fl-' + v);
    measure('bytte');
  }
  const standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  const portrait = () => window.innerHeight >= window.innerWidth;
  const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };

  let probe = null;
  function getProbe() {
    if (probe && probe.isConnected) return probe;
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;visibility:hidden;pointer-events:none;';
    // Retten skal ikke flytte målepunktet selv
    document.body.appendChild(probe);
    return probe;
  }
  // v30: «Indre rulling» (html.top-indre). Dokumentet kan ikke rulle, og da er bunnen av viewporten for høy hos Ben (iOS 27).
  // På iPhone som hjemskjerm-app (navigator.standalone, finnes bare på iOS) rettes det alltid, uansett hva innerHeight sier.
  const indre = () => root.classList.contains('top-indre') && navigator.standalone === true;
  // Hvor mye bunnen av viewporten mangler i forhold til skjermen (bare hjemskjerm-app, stående, uten tastatur)
  function missing() {
    if (!standalone() || !portrait() || typing() || !window.screen) return 0;
    const expect = Math.max(screen.width, screen.height);
    const bottom = getProbe().getBoundingClientRect().bottom;
    // Bare når innerHeight også er krympet (det kjente iOS-avviket); ellers kan målingen være feil, og da rettes ingenting
    if (!indre() && Math.abs(window.innerHeight - bottom) > 2) return 0;
    const d = Math.round(expect - bottom);
    return d >= 8 && d <= 140 ? d : 0;
  }
  // v31: dokumentets høyde i «Indre rulling» = skjermhøyden (fast tall, så målingen under ikke kan gå i ring)
  function scrH() {
    const v = indre() && portrait() && window.screen ? Math.max(screen.width, screen.height) + 'px' : '';
    if (root.style.getPropertyValue('--scr-h') !== v) { if (v) root.style.setProperty('--scr-h', v); else root.style.removeProperty('--scr-h'); }
  }
  function measure(why) {
    scrH();
    if (!document.body || typing()) return; // med tastaturet oppe beholdes forrige retting
    log.runs++; log.last = why || '';
    log.maxH = Math.max(log.maxH, window.innerHeight);
    const fix = get() === 'auto' || indre() ? missing() : 0;
    if (fix !== log.fix) { log.fix = fix; root.style.setProperty('--vp-fix', fix + 'px'); }
  }
  // Som i kjente omveier: tving iOS til å regne ut viewporten på nytt når tastaturet er lukket
  function nudge() {
    if (get() !== 'auto' || typing()) return;
    const y = window.scrollY;
    window.scrollTo(0, y + 1); window.scrollTo(0, y);
    measure('etter-tastatur');
  }
  let t1 = 0;
  const later = (why, ms) => { clearTimeout(t1); t1 = setTimeout(() => measure(why), ms); };
  window.addEventListener('resize', () => later('resize', 120));
  // «Indre rulling»: dokumentet er høyere enn viewporten, men skal aldri rulle (bare <main> ruller)
  window.addEventListener('scroll', () => { if (indre() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }, { passive: true });
  window.addEventListener('orientationchange', () => later('rotasjon', 400));
  window.addEventListener('pageshow', () => later('pageshow', 50));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later('tilbake', 300); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => later('vv-resize', 150));

  // v28: tastaturet oppe i Spør (fokus i skrivefeltet, bare berøringsskjerm, strategi «Mål og rett» eller «Fast ramme»):
  // html.kb-open skjuler fanelinja og modell-linja, og rammen følger visualViewport (--vv-top, --vv-h).
  const inChat = (el) => !!(el && el.closest && el.closest('.chat') && /^(TEXTAREA|INPUT)$/.test(el.tagName));
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  let kbOn = false;
  function vvVars() {
    const vv = window.visualViewport;
    root.style.setProperty('--vv-top', Math.round(vv ? vv.offsetTop : 0) + 'px');
    root.style.setProperty('--vv-h', Math.round(vv ? vv.height : window.innerHeight) + 'px');
  }
  function kb(on) {
    on = !!on && coarse() && (get() === 'auto' || get() === 'fast');
    if (on) vvVars();
    if (on === kbOn) return;
    kbOn = on;
    root.classList.toggle('kb-open', on);
    if (on) requestAnimationFrame(() => { const l = document.getElementById('chat-log'); if (l) l.scrollTop = l.scrollHeight; });
  }
  document.addEventListener('focusin', (e) => { if (inChat(e.target)) kb(true); });
  document.addEventListener('focusout', (e) => {
    if (!e.target || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    setTimeout(() => { if (!inChat(document.activeElement)) kb(false); }, 100);
    setTimeout(nudge, 350);
  });
  if (window.visualViewport) {
    // Lå samtalen nederst, blir den liggende nederst når rammen krymper (tastaturet kommer opp)
    const follow = () => {
      if (!kbOn) return;
      const l = document.getElementById('chat-log');
      const atEnd = l && l.scrollHeight - l.scrollTop - l.clientHeight < 80;
      vvVars();
      if (atEnd) requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; });
    };
    window.visualViewport.addEventListener('resize', follow);
    window.visualViewport.addEventListener('scroll', follow);
  }

  // ---------- Diagnose (midlertidig) ----------
  function mk(css) {
    const d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;top:0;left:0;width:1px;visibility:hidden;pointer-events:none;' + css;
    document.body.appendChild(d);
    return d;
  }
  const r0 = (n) => (n == null || isNaN(n) ? '–' : Math.round(n * 10) / 10);
  function rect(sel) {
    const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) return '–';
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return 'skjult';
    return `${r0(r.top)}–${r0(r.bottom)} (h ${r0(r.height)})`;
  }
  function numbers() {
    const vv = window.visualViewport;
    const ps = [mk('height:100svh'), mk('height:100dvh'), mk('height:100lvh'), mk('height:100vh'), mk('height:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)')];
    const [svh, dvh, lvh, vh, env] = ps;
    const cs = getComputedStyle(env);
    const de = document.documentElement;
    const rows = [
      ['Fane', document.body.dataset.tab + ' · strategi ' + get()],
      ['Hjemskjerm', standalone() ? 'ja' : 'nei'],
      ['--vp-fix', getComputedStyle(de).getPropertyValue('--vp-fix').trim() || '0'],
      ['Mangler nå', missing() + ' px'],
      ['inner', `${window.innerWidth} × ${window.innerHeight} (maks sett ${log.maxH})`],
      ['screen', `${screen.width} × ${screen.height}`],
      ['visualVP', vv ? `h ${r0(vv.height)} · offTop ${r0(vv.offsetTop)} · pageTop ${r0(vv.pageTop)} · skala ${r0(vv.scale)}` : '–'],
      ['html client', `${de.clientWidth} × ${de.clientHeight}`],
      ['scrollH / Y', `${de.scrollHeight} / ${r0(window.scrollY)}`],
      ['--scr-h', getComputedStyle(root).getPropertyValue('--scr-h').trim() || '–'],
      ['toppvisning', (Array.from(root.classList).find((c) => c.startsWith('top-')) || 'top-luft') + (root.classList.contains('top-indre') ? ` · main ${document.getElementById('main').scrollHeight} / ${r0(document.getElementById('main').scrollTop)}` : '')],
      ['svh dvh lvh vh', `${r0(svh.offsetHeight)} · ${r0(dvh.offsetHeight)} · ${r0(lvh.offsetHeight)} · ${r0(vh.offsetHeight)}`],
      ['safe top/bunn', `${cs.paddingTop} / ${cs.paddingBottom}`],
      ['fixed bunn=0', rect(getProbe())],
      ['.tabbar', rect('#tabbar')],
      ['.chat', rect('.chat')],
      ['.chat-form', rect('.chat-form')],
      ['.sb-cover', rect('.sb-cover')],
      ['body', rect(document.body)],
      ['tastatur', kbOn ? `oppe (vv-top ${getComputedStyle(root).getPropertyValue('--vv-top').trim()}, vv-h ${getComputedStyle(root).getPropertyValue('--vv-h').trim()})` : 'nede'],
      ['aktivt felt', document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? '#' + document.activeElement.id : '') : '–'],
      ['målinger', `${log.runs} (sist: ${log.last})`],
      ['iOS', (navigator.userAgent.match(/OS (\d+[_\d]*)/) || ['', '?'])[1].replace(/_/g, '.')],
    ];
    ps.forEach((p) => p.remove());
    return rows;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function showDiag() {
    hideDiag();
    const rows = numbers();
    const o = document.createElement('div');
    o.id = 'diag';
    o.className = 'diag';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Måletall');
    o.innerHTML = `<div class="diag-in"><p class="diag-h">Måletall (v31) – ta skjermbilde, trykk for å lukke</p><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>`;
    o.addEventListener('click', hideDiag);
    document.body.appendChild(o);
  }
  function hideDiag() { const o = document.getElementById('diag'); if (o) o.remove(); }
  function diagOn() { try { return JSON.parse(localStorage.getItem(DIAG_KEY) || 'false'); } catch (e) { return false; } }
  function setDiagOn(on) {
    try { localStorage.setItem(DIAG_KEY, JSON.stringify(!!on)); } catch (e) { /* */ }
    diagButton();
  }
  // Liten knapp øverst til høyre i alle faner når «Vis måleknapp» er på
  function diagButton() {
    let b = document.getElementById('diag-btn');
    if (!diagOn()) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'diag-btn'; b.className = 'diag-btn'; b.textContent = 'Mål';
    b.setAttribute('aria-label', 'Vis måletall');
    b.addEventListener('click', (e) => { e.stopPropagation(); showDiag(); });
    document.body.appendChild(b);
  }
  // Fem trykk på en overskrift innen to sekunder
  let taps = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest('h1, .page-head, .chat-head, .hero-title')) return;
    const now = Date.now();
    taps = taps.filter((t) => now - t < 2000).concat(now);
    if (taps.length >= 5) { taps = []; showDiag(); }
  });
  function fromHash() { if (location.hash === '#diagnose') { history.replaceState(null, '', location.pathname + location.search); setTimeout(showDiag, 300); } }

  function start() {
    apply();
    diagButton();
    fromHash();
    setTimeout(() => measure('start'), 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.TripVP = { STRATS, get, set, measure, showDiag, diagOn, setDiagOn, kb };
})();
