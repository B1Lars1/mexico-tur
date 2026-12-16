/* Bunnen av skjermen i hjemskjerm-appen på iPhone (v26–v34).
   iOS-avvik i hjemskjerm-apper (Ben og Mari, iOS 27): bunnen av viewporten (innerHeight, 100dvh, position: fixed; bottom: 0)
   kan ligge ca. 59 pt (= statuslinja) for høyt, særlig når dokumentet ikke kan rulle (det er <main> som ruller, se .rull-inne
   i css/style.css) og etter at tastaturet har vært oppe. Rettelsen: mål hvor et usynlig position: fixed; bottom: 0-punkt havner
   og sammenlign med skjermhøyden. Mangler det noe, strekkes <main>, fanelinja, Spør, arket og fullskjermkartet ned så mye
   (--vp-fix). Dokumentet er like høyt som skjermen (--scr-h), og med tastaturet oppe i Spør følger rammen visualViewport (kb-open). */
(function () {
  'use strict';
  const root = document.documentElement;
  const log = { fix: 0 };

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
  window.addEventListener('scroll', () => { if (indre() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }, { passive: true });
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
  }
  function kb(on) {
    on = !!on && coarse();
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

  function start() {
    measure();
    setTimeout(measure, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.TripVP = { measure, kb };
})();
