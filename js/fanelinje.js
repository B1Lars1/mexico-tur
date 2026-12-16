/* Bunnen av skjermen i hjemskjerm-appen på iPhone (v26–v34).
   iOS-avvik i hjemskjerm-apper (Ben og Mari, iOS 27): bunnen av viewporten (innerHeight, 100dvh, position: fixed; bottom: 0)
   kan ligge ca. 59 pt (= statuslinja) for høyt, særlig når dokumentet ikke kan rulle (det er <main> som ruller, se .rull-inne
   i css/style.css) og etter at tastaturet har vært oppe. Rettelsen: mål hvor et usynlig position: fixed; bottom: 0-punkt havner
   og sammenlign med skjermhøyden. Mangler det noe, strekkes <main>, fanelinja, Spør, arket og fullskjermkartet ned så mye
   (--vp-fix). Dokumentet er like høyt som skjermen (--scr-h), og med tastaturet oppe følger Spør (kb-open) og <main> og arkene
   (kb-up, v35) visualViewport. */
(function () {
  'use strict';
  const root = document.documentElement;
  const log = { fix: 0 };
  let baseH = window.innerHeight;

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
  // v30: dokumentet kan ikke rulle (det er <main> som ruller, se .rull-inne i css/style.css), og da er bunnen av viewporten for høy
  // hos Ben (iOS 27). På iPhone som hjemskjerm-app (navigator.standalone, finnes bare på iOS) rettes det alltid, uansett hva innerHeight sier.
  const indre = () => navigator.standalone === true;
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
  // v31: dokumentets høyde i hjemskjerm-appen = skjermhøyden (fast tall, så målingen under ikke kan gå i ring)
  function scrH() {
    const v = indre() && portrait() && window.screen ? Math.max(screen.width, screen.height) + 'px' : '';
    if (root.style.getPropertyValue('--scr-h') !== v) { if (v) root.style.setProperty('--scr-h', v); else root.style.removeProperty('--scr-h'); }
  }
  function measure() {
    scrH();
    if (!document.body || typing()) return; // med tastaturet oppe beholdes forrige retting
    baseH = window.innerHeight; // høyden uten tastatur (se kbVisible)
    const fix = missing();
    if (fix !== log.fix) { log.fix = fix; root.style.setProperty('--vp-fix', fix + 'px'); }
  }
  // Som i kjente omveier: tving iOS til å regne ut viewporten på nytt når tastaturet er lukket
  function nudge() {
    if (typing()) return;
    const y = window.scrollY;
    window.scrollTo(0, y + 1); window.scrollTo(0, y);
    measure();
  }
  let t1 = 0;
  const later = (ms) => { clearTimeout(t1); t1 = setTimeout(measure, ms); };
  window.addEventListener('resize', () => later(120));
  // Dokumentet kan være høyere enn viewporten (--scr-h), men skal aldri rulle (bare <main> ruller)
  // Med tastaturet oppe får iOS flytte siden (v35), ellers kjemper vi mot den når den viser feltet.
  window.addEventListener('scroll', () => { if (indre() && !typing() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }, { passive: true });
  window.addEventListener('orientationchange', () => later(400));
  window.addEventListener('pageshow', () => later(50));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(300); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => later(150));

  // v28: tastaturet oppe i Spør (fokus i skrivefeltet, bare berøringsskjerm):
  // html.kb-open skjuler fanelinja og modell-linja, og rammen følger visualViewport (--vv-top, --vv-h).
  const inChat = (el) => !!(el && el.closest && el.closest('.chat') && /^(TEXTAREA|INPUT)$/.test(el.tagName));
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  let kbOn = false;
  function vvVars() {
    const vv = window.visualViewport;
    root.style.setProperty('--vv-top', Math.round(vv ? vv.offsetTop : 0) + 'px');
    root.style.setProperty('--vv-h', Math.round(vv ? vv.height : window.innerHeight) + 'px');
    // v36: hvor mye av bunnen av layout-viewporten tastaturet (og autofyll-linja) dekker
    root.style.setProperty('--kb', Math.max(0, Math.round(window.innerHeight - (vv ? vv.height + vv.offsetTop : window.innerHeight))) + 'px');
  }
  function kb(on) {
    on = !!on && coarse();
    if (on) vvVars();
    if (on === kbOn) return;
    kbOn = on;
    root.classList.toggle('kb-open', on);
    if (on) requestAnimationFrame(() => { const l = document.getElementById('chat-log'); if (l) l.scrollTop = l.scrollHeight; });
  }
  // v35: tastaturet oppe i et tekstfelt utenfor Spør (søk og skjema i arkene, nøkler i Mer o.l.). html.kb-up: fanelinja bort,
  // <main> og arket følger den synlige delen av skjermen (visualViewport), og feltet rulles inn øverst i det synlige
  // (så forslagslista under søkefeltet også synes). Dokumentet er låst (det er <main> og arkene som ruller), så iOS klarer ikke dette selv.
  const NO_KB = /^(checkbox|radio|button|submit|reset|range|color|file|hidden|image)$/;
  const textField = (el) => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !NO_KB.test(el.type))) && !inChat(el);
  // Bare når tastaturet faktisk er oppe (den synlige delen er klart lavere enn siden), ellers endres ingenting
  // (iOS krymper noen ganger innerHeight også; derfor sammenlignes det med høyden uten tastatur, baseH)
  const kbVisible = () => !!window.visualViewport && window.visualViewport.height < Math.max(window.innerHeight, baseH) * 0.85;
  let upEl = null, upOn = false, revealT = [];
  function up(on, el) {
    upEl = on && coarse() ? el || upEl : null;
    upSync();
  }
  function upSync() {
    const on = !!upEl && kbVisible();
    if (on) vvVars();
    if (on !== upOn) {
      upOn = on;
      root.classList.toggle('kb-up', on);
      revealT.forEach(clearTimeout); revealT = [];
      if (on) { const el = upEl; revealT = [0, 300, 600].map((ms) => setTimeout(() => reveal(el), ms)); }
      else setTimeout(() => { if (indre() && !typing() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }, 50);
    }
  }
  // Rull feltet inn i den synlige delen av beholderen (arket eller <main>): helt synlig over arkets bunnrad og under stripa.
  // Søkefeltet for ny idé legges øverst, så forslagslista under synes.
  function reveal(el) {
    if (!upOn || !el || !el.isConnected || document.activeElement !== el) return;
    const box = el.closest('.sheet-body') || el.closest('#main');
    if (!box) return;
    const vv = window.visualViewport;
    const vTop = vv ? vv.offsetTop : 0, vBot = vTop + (vv ? vv.height : window.innerHeight);
    const cover = document.querySelector('.sb-cover');
    const b = box.getBoundingClientRect();
    let top = Math.max(b.top, vTop + (cover ? cover.offsetHeight : 0));
    let bot = Math.min(b.bottom, vBot);
    // Kartet står fast øverst i <main> på Plan og Idéer
    const pane = box.id === 'main' && document.getElementById('map-pane');
    if (pane && pane.offsetHeight) { const pr = pane.getBoundingClientRect(); if (pr.bottom > top && pr.top <= top + 1) top = pr.bottom; }
    // Arkets bunnrad (Avbryt/Lagre) står fast nederst i arket
    const foot = box.classList.contains('sheet-body') && box.querySelector('.sheet-foot');
    if (foot && foot.offsetHeight) bot = Math.min(bot, foot.getBoundingClientRect().top);
    const e = el.getBoundingClientRect();
    // Med etiketten hvis det er plass, ellers bare selve feltet
    const fr = (el.closest('.field') || el).getBoundingClientRect();
    const r = fr.bottom - fr.top <= bot - top - 12 ? fr : e;
    let d = 0;
    if (el.closest('#idea-search') || r.bottom - r.top > bot - top - 12) d = r.top - (top + 6);
    else if (r.top < top + 6) d = r.top - (top + 6);
    else if (r.bottom > bot - 6) d = r.bottom - (bot - 6);
    if (Math.abs(d) >= 1) box.scrollTop += d;
  }
  document.addEventListener('focusin', (e) => {
    if (inChat(e.target)) kb(true);
    else if (textField(e.target)) up(true, e.target);
  });
  document.addEventListener('focusout', (e) => {
    if (!e.target || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    setTimeout(() => {
      if (!inChat(document.activeElement)) kb(false);
      if (!textField(document.activeElement)) up(false);
    }, 100);
    setTimeout(nudge, 350);
  });
  if (window.visualViewport) {
    // Lå samtalen nederst, blir den liggende nederst når rammen krymper (tastaturet kommer opp)
    let rf = 0;
    const follow = () => {
      upSync();
      if (upOn) {
        vvVars();
        cancelAnimationFrame(rf);
        rf = requestAnimationFrame(() => reveal(document.activeElement));
      }
      if (!kbOn) return;
      const l = document.getElementById('chat-log');
      const atEnd = l && l.scrollHeight - l.scrollTop - l.clientHeight < 80;
      vvVars();
      if (atEnd) requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; });
    };
    window.visualViewport.addEventListener('resize', follow);
    window.visualViewport.addEventListener('scroll', follow);
  }

  // MIDLERTIDIG (v36): skjult diagnose for tastaturet. Trykk 5 ganger fort på tittelen i et ark (f.eks. «Ny idé»).
  // Viser tallene i et lite felt øverst; trykk på feltet for å lukke. Fjernes når tastaturet er kalibrert på iPhone.
  let taps = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('#sheet-title')) return;
    const t = Date.now();
    taps = taps.filter((x) => t - x < 2500).concat(t);
    if (taps.length < 5) return;
    taps = [];
    const vv = window.visualViewport, cs = getComputedStyle(root);
    const rr = (sel) => { const el = document.querySelector(sel); if (!el || !el.offsetHeight) return '–'; const r = el.getBoundingClientRect(); return Math.round(r.top) + '–' + Math.round(r.bottom); };
    const lines = [
      'v36 tastatur',
      `vv h ${vv ? Math.round(vv.height) : '–'} top ${vv ? Math.round(vv.offsetTop) : '–'} pageTop ${vv ? Math.round(vv.pageTop) : '–'}`,
      `inner ${window.innerHeight} screen ${screen.height} scrollY ${Math.round(window.scrollY)}`,
      `--kb ${cs.getPropertyValue('--kb').trim()} --vp-fix ${cs.getPropertyValue('--vp-fix').trim()}`,
      `klasser ${['kb-up', 'kb-open'].filter((c) => root.classList.contains(c)).join(' ') || '–'}`,
      `ark ${rr('.sheet-panel')} bunnrad ${rr('#sheet .sheet-foot')}`,
      `main ${rr('#main')} fokus ${document.activeElement && document.activeElement !== document.body ? (() => { const r = document.activeElement.getBoundingClientRect(); return Math.round(r.top) + '–' + Math.round(r.bottom); })() : '–'}`,
    ];
    let d = document.getElementById('kb-diag');
    if (!d) { d = document.createElement('pre'); d.id = 'kb-diag'; d.addEventListener('click', () => d.remove()); document.body.appendChild(d); }
    d.style.cssText = `position:fixed;left:8px;right:8px;top:${Math.round((vv ? vv.offsetTop : 0)) + 50}px;z-index:9999;margin:0;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.88);color:#fff;font:12px/1.4 ui-monospace,Menlo,monospace;white-space:pre-wrap;`;
    d.textContent = lines.join('\n');
  });

  function start() {
    measure();
    setTimeout(measure, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.TripVP = { measure, kb, up };
})();
