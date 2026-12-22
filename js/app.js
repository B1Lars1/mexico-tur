/* Mexico-tur: reiseplan med tidslinje, kart som følger rullingen, huskeliste, pakkeliste,
   budsjett og nyttig info. Leser data/plan.json (+ airports, routes, klima).
   Alle tider i planen er lokal tid på stedet. */
'use strict';

(function () {
  const C = window.TripCore;

  // ---------- Ikoner (SVG, ingen emoji) ----------
  const SVG = {
    fly: 'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z',
    hotell: 'M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z',
    restaurant: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
    kafe: 'M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.9 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM4 19h16v2H4z',
    bar: 'M21 5V3H3v2l8 9v5H6v2h12v-2h-5v-5l8-9zM7.43 7L5.66 5h12.69l-1.78 2H7.43z',
    marked: 'M17.21 9l-4.38-6.56c-.19-.28-.51-.42-.83-.42-.32 0-.64.14-.83.43L6.79 9H2c-.55 0-1 .45-1 1 0 .09.01.18.04.27l2.54 9.27c.23.84 1 1.46 1.92 1.46h13c.92 0 1.69-.62 1.93-1.46l2.54-9.27L23 10c0-.55-.45-1-1-1h-4.79zM9 9l3-4.4L15 9H9zm3 8c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
    aktivitet: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    transport: 'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z',
    annet: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
    oppgave: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
    map: 'M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z',
    link: 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    out: 'M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z',
    land: 'M2.5 19h19v2h-19v-2zm19.57-9.36c-.21-.8-1.04-1.28-1.84-1.06L14.92 10l-6.9-6.43-1.93.51 4.14 7.17-4.97 1.33-1.97-1.54-1.45.39 2.59 4.49s7.12-1.9 16.57-4.43c.81-.23 1.28-1.05 1.07-1.85z',
    walk: 'M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7',
    car: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
    moon: 'M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
    clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
    plan: 'M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z',
    bag: 'M17 6h-2V3c0-.55-.45-1-1-1h-4c-.55 0-1 .45-1 1v3H7c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2 0 .55.45 1 1 1s1-.45 1-1h6c0 .55.45 1 1 1s1-.45 1-1c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM9.5 18H8V9h1.5v9zm3.25 0h-1.5V9h1.5v9zm.75-12h-3V3.5h3V6zM16 18h-1.5V9H16v9z',
    money: 'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    taxi: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5H15V3H9v2H6.5c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
    chevron: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
    radar: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
    near: 'M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0013 3.06V1h-2v2.06A8.994 8.994 0 003.06 11H1v2h2.06A8.994 8.994 0 0011 20.94V23h2v-2.06A8.994 8.994 0 0020.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    sunrise: 'M12 6l-4 4h3v4h2v-4h3zM3 18h18v2H3z',
    sunset: 'M12 14l4-4h-3V6h-2v4H8zM3 18h18v2H3z',
    cal: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 002 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm-7-8h5v5h-5z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 000-1.41l-2.34-2.34a.996.996 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    bulb: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z',
    chat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM9 11H7V9h2v2zm4 0h-2V9h2v2zm4 0h-2V9h2v2z',
    send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
    stop: 'M6 6h12v12H6z',
    undo: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
    key: 'M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
    arrow: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
  };
  const WX = {
    sun: '<circle cx="12" cy="12" r="4.2"/><g stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>',
    part: '<circle cx="9" cy="9" r="3.6"/><g stroke-width="1.8" stroke-linecap="round"><path d="M9 2.4v1.6M2.4 9h1.6M4.3 4.3l1.1 1.1M13.7 4.3l-1.1 1.1"/></g><path d="M8 20h9.5a3.5 3.5 0 000-7 5 5 0 00-9.6 1.2A2.9 2.9 0 008 20z" class="wx-cloud"/>',
    cloud: '<path d="M6.5 19h11a4 4 0 00.4-8 6 6 0 00-11.6 1.6A3.2 3.2 0 006.5 19z" class="wx-cloud"/>',
    rain: '<path d="M6.5 15h11a4 4 0 00.4-8 6 6 0 00-11.6 1.6A3.2 3.2 0 006.5 15z" class="wx-cloud"/><g stroke-width="1.8" stroke-linecap="round" class="wx-rain"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g>',
    storm: '<path d="M6.5 14h11a4 4 0 00.4-8 6 6 0 00-11.6 1.6A3.2 3.2 0 006.5 14z" class="wx-cloud"/><path d="M12.5 14l-2.5 4.5h2.4L11 23l4.5-6h-2.6l1.6-3z" class="wx-bolt"/>',
    fog: '<g stroke-width="1.8" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></g>',
  };
  const TYPES = C.TYPES;
  const TYPE_KEYS = C.TYPE_KEYS.filter((t) => t !== 'oppgave');
  const WD_SHORT = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  const WD_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const MON_SHORT = ['jan.', 'feb.', 'mars', 'apr.', 'mai', 'juni', 'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.'];
  const MON_LONG = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
  const REPO = 'https://github.com/B1Lars1/mexico-tur';
  const APP_URL = 'https://b1lars1.github.io/mexico-tur/';
  const KEY = { done: 'mexico-tur:gjort', packed: 'mexico-tur:pakket', theme: 'mexico-tur:tema', wx: 'mexico-tur:vaer', tiles: 'mexico-tur:kart-lagret', bigMap: 'mexico-tur:stort-kart', saved: 'mexico-tur:sist-lagret', ideaSort: 'mexico-tur:ide-sortering', ideaCat: 'mexico-tur:ide-kategori', ideaCity: 'mexico-tur:ide-by' };
  const GH = window.TripGitHub;

  const $ = (id) => document.getElementById(id);
  const ico = (name, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[name]}"/></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat modus */ } },
  };

  // ---------- Tid ----------
  // ?nå=2027-02-27T19:30-06:00 lar deg se appen som om det var et annet tidspunkt (for testing).
  const NOW_OVERRIDE = (() => { const v = new URLSearchParams(location.search).get('nå') || new URLSearchParams(location.search).get('naa'); const t = v ? Date.parse(v) : NaN; return isNaN(t) ? null : t - Date.now(); })();
  const now = () => Date.now() + (NOW_OVERRIDE || 0);
  const parts = (s) => { const d = new Date(C.utc(s)); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; };
  const fmtShort = (s) => { const p = parts(s); return `${WD_SHORT[p.wd]} ${p.d}. ${MON_SHORT[p.m]}`; };
  const fmtLong = (s) => { const p = parts(s); return `${WD_LONG[p.wd]} ${p.d}. ${MON_LONG[p.m]}`; };
  const fmtDay = (s) => { const p = parts(s); return `${p.d}. ${MON_SHORT[p.m]}`; };
  // «I dag» der man er etter planen: tidssonen til det siste som har startet (eller landet).
  // Før og etter turen: telefonens tidssone.
  function tzNow() {
    const t = now(), r = state.model && state.model.range;
    const phone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!r || t < C.zoned(r.start, '00:00', C.HOME_TZ) || t >= C.zoned(C.addDays(r.end, 1), '00:00', C.HOME_TZ)) return phone;
    let best = null, bestAt = -Infinity;
    state.model.items.forEach((it) => {
      if (it.type === 'oppgave' || !it.tz) return;
      if (it.type === 'fly' && it.endAt <= t && it.endAt > bestAt) { best = it.endTz; bestAt = it.endAt; }
      else if (it.startAt <= t && it.startAt > bestAt) { best = it.tz; bestAt = it.startAt; }
    });
    return best || phone;
  }
  function today() { return C.wall(now(), tzNow()).date; }
  function fmtDur(min) {
    const m = Math.round(min);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    if (h < 48) return r ? `${h} t ${r} min` : `${h} t`;
    return `${Math.round(m / 1440)} dager`;
  }
  // «13 min gange» / «ca. 1 t 40 min med taxi»
  const travelText = (t, min) => (t.mode === 'foot' ? `${fmtDur(min)} gange` : `ca. ${fmtDur(min)} med taxi`);
  function untilText(ms) {
    if (ms <= 0) return 'nå';
    const min = ms / 60000;
    if (min < 1) return 'om under ett minutt';
    if (min < 36 * 60) return `om ${fmtDur(min)}`;
    return `om ${Math.round(min / 1440)} dager`;
  }
  // Hjemme-tid (Norge) for et lokalt klokkeslett
  function homeTime(date, time, tz) {
    if (!date || !time || !tz || tz.startsWith('Europe/')) return '';
    const e = C.zoned(date, time, tz);
    const w = C.wall(e, C.HOME_TZ);
    const shift = C.diffDays(date, w.date);
    return `${w.time}${shift > 0 ? ' +1' : shift < 0 ? ' −1' : ''}`;
  }
  function fmtKm(k) {
    if (k < 1) return `${Math.max(50, Math.round(k * 20) * 50)} m`;
    if (k < 10) return `${k.toFixed(1).replace('.', ',')} km`;
    return `${Math.round(k).toLocaleString('nb-NO')} km`;
  }
  const nok = (v) => `${Math.round(v).toLocaleString('nb-NO').replace(/ /g, ' ')} kr`;

  const ASSET_V = 57; // samme som ?v= i index.html

  // ---------- Tilstand ----------
  const state = {
    model: null, routes: {}, klima: {}, wx: {},
    q: '', types: new Set(TYPE_KEYS),
    tab: 'plan', map: null, focusEl: null, nearPos: null,
    day: null, // valgt dag i dagvelgeren: tidslinjen viser bare den (nullstilles ved omlasting)
    autoDay: null, // kalenderdagen appen sist valgte dag automatisk (v55), så det skjer én gang per dag
    open: new Set(), // kort som er åpnet
    plan: null, airports: {}, planText: '', // råplanen slik den ble lest (til lagring og sammenligning)
  };

  // ---------- Etappe-tekst ----------
  function legInfo(target) {
    const leg = state.model.legFor(target);
    if (!leg) return null;
    const t = C.legTravel(leg, state.routes);
    const min = C.roundTravel(t);
    let leave = '';
    if (leg.arriveBy) leave = C.fromMin(C.toMin(leg.arriveBy.time) - min);
    return { leg, t, min, leave };
  }
  function legHtml(target) {
    const L = legInfo(target);
    if (!L) return '';
    const { leg, t, min, leave } = L;
    const fromName = leg.from.airport ? `flyplassen (${leg.from.airport})` : leg.from.title;
    const how = travelText(t, min);
    const what = leg.arriveBy && leg.arriveBy.what === 'avgang'
      ? `Vær på flyplassen ${leg.arriveBy.buffer >= 180 ? '3 timer' : '1½ time'} før avgang`
      : '';
    return `<div class="leg mode-${t.mode}">
      ${ico(t.mode === 'foot' ? 'walk' : 'car')}
      <span class="leg-main"><strong>${esc(how)}</strong> fra ${esc(fromName)} · ${esc(fmtKm(t.km))}${t.estimated ? ' (anslag)' : ''}</span>
      ${leave ? `<span class="leave">Dra senest <strong>${esc(leave)}</strong>${what ? `<small>${esc(what)}</small>` : ''}</span>` : ''}
    </div>`;
  }

  // ---------- Filter ----------
  function matches(it) {
    if (it.type !== 'oppgave' && !state.types.has(it.type)) return false;
    if (!state.q) return true;
    return C.fold(state.q).split(/\s+/).every((w) => it.search.includes(w));
  }
  const filtering = () => state.q !== '' || state.types.size !== TYPE_KEYS.length;

  // ---------- Gjort-markering (localStorage) ----------
  const doneMap = () => store.get(KEY.done, {});
  const isDone = (it) => it.status === 'gjort' || !!doneMap()[it.id];
  function deadlineClass(it) {
    if (isDone(it) || !it.date) return '';
    const due = C.zoned(it.date, it.time || '23:59', taskTz(it));
    const days = (due - now()) / 864e5;
    if (days < -1) return 'is-expired'; // gått ut for over et døgn siden: ikke lenger noe å gjøre med
    if (days < 0) return 'is-overdue';
    if (days <= C.DEADLINE_DAYS.urgent) return 'is-urgent';
    if (days <= C.DEADLINE_DAYS.soon) return 'is-soon';
    return '';
  }
  function taskTz(it) {
    const rel = state.model.byId.get(it.about);
    if (rel) return rel.tz;
    return state.model.range && it.date < state.model.range.start ? C.HOME_TZ : it.tz;
  }
  function dueText(it) {
    if (!it.date) return 'Uten frist';
    const due = C.zoned(it.date, it.time || '23:59', taskTz(it));
    const ms = due - now();
    const when = `${fmtShort(it.date)}${it.time ? ' kl. ' + it.time : ''}`;
    if (isDone(it)) return when;
    if (ms < 0) return `${when} · fristen er ute`;
    const d = Math.floor(ms / 864e5);
    return `${when} · ${d === 0 ? 'i dag' : d === 1 ? 'i morgen' : `om ${d} dager`}`;
  }

  // ---------- Tegnforklaring ----------
  // Merket for booket/planlagt. «– ikke booket» vises bare i åpne kort og i tegnforklaringen (.st-more).
  const statusChip = (s) => (s === 'booket' ? `<span class="st-chip is-booked">${ico('check')}Booket</span>`
    : s === 'planlagt' ? '<span class="st-chip is-planned">Planlagt<span class="st-more"> – ikke booket</span></span>' : '');
  // Det samme merket som på kortene: H for hotell, ellers ikonet
  const typeMark = (t) => (t === 'hotell' ? 'H' : ico(t));
  // Typen med ikon og ord, likt på lukkede (.ty) og åpne kort (.kind)
  const typeLabel = (t, extra) => `${ico(t)}<span>${esc(TYPES[t])}${extra || ''}</span>`;
  // Vises i arket (trykk på typen i et åpent kort) og under Mer → Nyttig. Tekstene for typene står i TYPE_HELP i core.js.
  function legendHtml() {
    const row = (mark, name, text) => `<li><span class="lg-mark">${mark}</span><span>${name ? `<strong>${esc(name)}</strong> ` : ''}${esc(text)}</span></li>`;
    const D = C.DEADLINE_DAYS;
    return `<div class="legend">
      <ul>${C.TYPE_KEYS.map((t) => row(`<span class="node t-${t}">${typeMark(t)}</span>`, TYPES[t], C.TYPE_HELP[t])).join('')}</ul>
      <h3>På kartet</h3>
      <ul>
        ${row('<span class="node t-annet">1</span>', 'Tall', 'Samme tall på kortet og på kartet, i den rekkefølgen dagen går.')}
        ${row('<span class="node t-hotell">H</span>', 'H', 'Hotellet.')}
        ${row('<span class="node lg-idea t-annet"></span>', 'Hult punkt', 'En idé uten dato. Fargen viser typen.')}
      </ul>
      <h3>Booket eller ikke</h3>
      <ul class="lg-wide">
        ${row(statusChip('booket'), '', 'Bestilt og bekreftet.')}
        ${row(statusChip('planlagt'), '', 'Dagen er valgt, men ingenting er bestilt.')}
      </ul>
      <h3>Frister</h3>
      <ul class="lg-wide">
        ${row('<span class="lg-due is-soon">Oransje</span>', '', `${D.soon} dager eller mindre igjen.`)}
        ${row('<span class="lg-due is-urgent">Rød</span>', '', `${D.urgent} dager eller mindre igjen, eller fristen er ute.`)}
      </ul>
    </div>`;
  }

  // ---------- Kort i tidslinjen ----------
  function flightStatusUrl(it) {
    const f = it.flight;
    return f && f.no ? `https://www.flightradar24.com/data/flights/${f.carrier.toLowerCase()}${f.number}` : '';
  }
  function gSearch(it) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(it.hasPos ? `${it.lat},${it.lng}` : [it.title, it.place].filter(Boolean).join(', '));
  }
  function relatedTasks(it) {
    return state.model.items.filter((x) => x.type === 'oppgave' && x.about === it.id && !isDone(x));
  }

  // Tekst på lenkeknappen: hotell har nettside, bookingsider er bestillingen
  function urlLabel(it) {
    if (it.type === 'hotell') return 'Hotellets nettside';
    if (/booking\.com|opentable|resy\.com|airbnb|expedia|hotels\.com|getyourguide|viator|exploretock|covermanager|thefork/i.test(it.url)) return 'Bestillingen';
    return 'Nettside';
  }
  function card(it, o) {
    const opt = o || {};
    const f = it.flight;
    const tz = it.tz;
    const time = opt.time != null ? opt.time : it.time;
    const home = homeTime(opt.date || it.date, time, tz);
    const marker = opt.num ? `<span class="node num t-${it.type}">${opt.num}</span>` : opt.atHotel ? '<span class="node t-hotell">H</span>' : `<span class="node t-${it.type}">${typeMark(it.type)}</span>`;
    let meta = '';
    if (it.type === 'fly' && f) {
      const dur = !isNaN(it.endAt) ? fmtDur((it.endAt - it.startAt) / 60000) : '';
      const plus = it.arrDate !== it.date ? ` <span class="plus">+${C.diffDays(it.date, it.arrDate)}</span>` : '';
      meta = `<div class="flight">
        <div class="fl-end"><span class="fl-code">${esc(f.from || '')}</span><span class="fl-time">${esc(it.time || '')}</span><span class="fl-city">${esc(f.fromAp ? f.fromAp.city : '')}${f.fromTerminal ? ` · T${esc(f.fromTerminal)}` : ''}</span></div>
        <div class="fl-mid"><span class="fl-line"></span>${ico('fly')}<span class="fl-dur">${esc(dur)}</span></div>
        <div class="fl-end r"><span class="fl-code">${esc(f.to || '')}</span><span class="fl-time">${esc(it.endTime || '–')}${plus}</span><span class="fl-city">${esc(f.toAp ? f.toAp.city : '')}${f.toTerminal ? ` · T${esc(f.toTerminal)}` : ''}</span></div>
      </div>`;
    } else if (it.type === 'hotell') {
      const n = C.diffDays(it.date, it.checkout);
      const bits = [`${n} ${n === 1 ? 'natt' : 'netter'}`];
      if (it.time) bits.push(`innsjekk fra ${it.time}`);
      bits.push(`utsjekk ${fmtShort(it.checkout)}${it.endTime ? ' kl. ' + it.endTime : ''}`);
      meta = `<p class="meta">${esc(cap(bits.join(' · ')))}</p>`;
      if (opt.late) meta += `<p class="meta late">Sen ankomst: dere lander ${esc(opt.late.endTime)} med ${esc(opt.late.flight.no || opt.late.title)}. Rommet er booket fra ${esc(fmtShort(it.date).replace(/\.$/, ""))}.</p>`;
    } else if (it.end && it.end !== it.date) {
      meta = `<p class="meta">Til ${esc(fmtShort(it.end))}${it.endTime ? ' kl. ' + esc(it.endTime) : ''}</p>`;
    } else if (it.endTime) {
      meta = `<p class="meta">${esc(it.time)}–${esc(it.endTime)}</p>`;
    }
    const legTarget = it.type === 'fly' ? `${it.id}:avgang` : it.type === 'hotell' ? `${it.id}:innsjekk` : it.id;
    const leg = opt.leg === false ? '' : legHtml(legTarget);
    const facts = [];
    if (it.ref) facts.push(`Ref. <code>${esc(it.ref)}</code>`);
    if (it.cost) facts.push(costHtml(it.cost));
    const tasks = relatedTasks(it);
    const actions = [];
    if (it.hasPos || it.place) actions.push(`<a href="${esc(gSearch(it))}" target="_blank" rel="noopener">${ico('map')}Google Maps</a>`);
    const dest = driverTarget(it);
    if (dest) actions.push(`<button type="button" data-driver="${esc(it.id)}">${ico('taxi')}Vis til sjåføren</button>`);
    if (it.type === 'fly' && flightStatusUrl(it)) actions.push(`<a href="${esc(flightStatusUrl(it))}" target="_blank" rel="noopener">${ico('radar')}Flystatus</a>`);
    if (it.url) actions.push(`<a href="${esc(it.url)}" target="_blank" rel="noopener">${ico('link')}${esc(urlLabel(it))}</a>`);
    const cls = ['card', 't-' + it.type];
    if (it.status === 'ide') cls.push('is-idea');
    if (it.status === 'planlagt') cls.push('is-planned');
    const view = opt.view || viewFor(it, opt.date || it.date);
    // Kort: bare tid, type, tittel og sted. Resten ligger i detaljene, som åpnes ved trykk på kortet.
    // Gateadressen står kort på kortet og byttes med hele adressen når kortet åpnes (aldri to ganger).
    const short = [];
    if (opt.showDate && it.date) short.push(esc(fmtShort(it.date) + (it.time ? ' kl. ' + it.time : '')));
    if (it.place && it.type !== 'fly') {
      const st0 = it.place.split(',')[0];
      short.push(st0 !== it.place ? `<span class="pl-s">${esc(st0)}</span><span class="pl-f">${esc(it.place)}</span>` : esc(it.place));
    }
    if (it.type === 'fly' && f && f.from) short.push(esc(`${f.from} → ${f.to}${it.endTime ? ` · lander ${it.endTime}${it.arrDate !== it.date ? ' (+1)' : ''}` : ''}`));
    if (it.status === 'ide' && !opt.idea) short.push('<span class="st">Idé</span>');
    // Booket eller bare planlagt: lite merke på kortet (ikke på idéer, oppgaver eller avledede linjer som «Sover på»)
    const chip = opt.idea || it.type === 'oppgave' ? '' : statusChip(it.status);
    if (opt.dist) short.push(esc(opt.dist));
    const edit = editActions(it, opt);
    // Lukket kort: typen først i undertittelen, på én linje (stedet kuttes). Bare tekst, så trykk åpner kortet som ellers.
    // Ikke på fly og oppgaver (sees av tittelen) eller i Idéer (der er det én fane per type). Skjules når kortet er åpent (.kind).
    const ty = opt.idea || it.type === 'fly' || it.type === 'oppgave' ? '' : `<span class="ty">${typeLabel(it.type)}</span>`;
    const sub = short.join('<span class="sep"> · </span>');
    // Åpent kort: hva dette er, med ord. Trykk åpner tegnforklaringen.
    const kind = `<button type="button" class="kind" data-legend aria-haspopup="dialog">${typeLabel(it.type, opt.idea && it.status === 'ide' ? ' · Idé' : '')}<span class="kind-q" aria-hidden="true">?</span><span class="sr">Hva betyr fargene?</span></button>`;
    const detail = [
      kind, meta, leg,
      home ? `<p class="meta muted">Klokka i Norge: ${esc(home.replace(' +1', ' (dagen etter)').replace(' −1', ' (dagen før)'))}</p>` : '',
      it.note ? `<p class="note">${esc(it.note)}</p>` : '',
      it.pack.length ? `<p class="packnote">${ico('bag')}<span>Husk: ${esc(it.pack.join(', '))}</span></p>` : '',
      tasks.map((t) => `<p class="tasknote ${deadlineClass(t)}">${ico('oppgave')}<span>${esc(t.title)} <small>· ${esc(dueText(t))}</small></span></p>`).join(''),
      facts.length ? `<div class="facts">${facts.map((x) => `<span>${x}</span>`).join('')}</div>` : '',
      actions.length ? `<div class="actions">${actions.join('')}</div>` : '',
      edit.more,
    ].join('');
    const key = (opt.anchor === false ? 'n:' : '') + it.id + (opt.date ? '@' + opt.date : '');
    const open = state.open.has(key);
    if (open) cls.push('is-open');
    const did = `more-${key.replace(/[^a-z0-9-]/gi, '-')}`;
    return `<article class="${cls.join(' ')}" id="${esc(opt.anchor === false ? '' : it.id)}" data-id="${esc(it.id)}" data-key="${esc(key)}" data-view='${esc(JSON.stringify(view))}'>
      <div class="rail">${opt.showTime === false ? '' : `<span class="t">${esc(time || '')}</span>`}${marker}</div>
      <div class="card-body">
        <div class="card-top">
          ${opt.showTime === false ? `<span class="t-ico t-${it.type}" title="${esc(TYPES[it.type])}">${ico(it.type)}</span>` : ''}
          <h3>${esc(it.title)}</h3>
          <button type="button" class="more-btn" aria-expanded="${open}" aria-controls="${esc(did)}"><span class="sr">${open ? 'Skjul detaljer' : 'Vis detaljer'}</span>${ico('chevron')}</button>
        </div>
        ${ty || sub || chip ? `<p class="place${ty ? ' has-ty' : ''}">${ty}${ty && sub ? `<span class="pl">${sub}</span>` : sub}${sub && chip ? ' ' : ''}${chip}</p>` : ''}
        <div class="more" id="${esc(did)}"${open ? '' : ' hidden'}>${detail}</div>
      </div>
    </article>`;
  }

  const nokOf = (c, v) => { const n = C.toNOK({ amount: v, currency: c.currency }, state.model.rates); return n != null ? nok(n) : C.fmtMoney(v, c.currency); };
  function toggleCard(el) {
    if (!el) return;
    const btn = el.querySelector('.more-btn'), box = el.querySelector('.more');
    if (!btn || !box) return;
    const open = !el.classList.contains('is-open');
    el.classList.toggle('is-open', open);
    box.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.sr').textContent = open ? 'Skjul detaljer' : 'Vis detaljer';
    if (open) state.open.add(el.dataset.key); else state.open.delete(el.dataset.key);
  }

  // Pris i kroner (avrundet). Originalbeløpet står i liten skrift når valutaen er en annen.
  function costHtml(c) {
    if (!c) return '';
    if (c.text) return esc(c.text);
    const rates = state.model.rates;
    const kr = (v) => {
      if (v == null) return '';
      const n = C.toNOK({ amount: v, currency: c.currency }, rates);
      return n != null ? nok(n) : C.fmtMoney(v, c.currency);
    };
    const orig = (v) => (c.currency && c.currency !== 'NOK' && v != null ? ` <small class="orig">(${esc(C.fmtMoney(v, c.currency))})</small>` : '');
    const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    const amt = c.amount != null ? `<strong>${esc(kr(c.amount))}</strong>${orig(c.amount)}` : '';
    const status = c.paid ? 'betalt'
      : c.paidAmount ? `${esc(kr(c.paidAmount))} betalt${c.amount ? `, ${esc(kr(c.amount - c.paidAmount))} gjenstår` : ''}`
      : c.note ? '' : 'ikke betalt';
    const rest = [c.note ? esc(low(c.note)) : '', status].filter(Boolean).join(', ');
    return amt ? [amt, rest].filter(Boolean).join(', ') : cap(rest);
  }

  // Hvilket kartutsnitt hører til en oppføring
  function viewFor(it, day) {
    if (it.type === 'fly') return { type: 'flight', id: it.id, day };
    if (it.type === 'hotell') return { type: 'hotel', id: it.id, day, leg: `${it.id}:innsjekk` };
    if (it.type === 'oppgave') return null;
    if (!it.hasPos) return { type: 'day', day };
    return { type: 'stop', id: it.id, day, leg: it.id };
  }

  function line(kind, it, d, text, time, view) {
    const icon = kind === 'end-fly' ? 'land' : kind === 'end-hotell' ? 'out' : kind === 'night' ? (text.plane ? 'fly' : 'moon') : 'clock';
    return `<button type="button" class="line ${kind} t-${it.type}" data-id="${esc(it.id)}" data-view='${esc(JSON.stringify(view))}'>
      <span class="lt">${esc(time || '')}</span>
      <span class="lx">${ico(icon)}<span>${text.html}</span></span>
    </button>`;
  }

  // ---------- Vær ----------
  function wxIcon(code) {
    const k = code == null ? null : code <= 1 ? 'sun' : code <= 2 ? 'part' : code <= 3 ? 'cloud' : code <= 48 ? 'fog' : code <= 67 || (code >= 80 && code <= 82) ? 'rain' : code >= 95 ? 'storm' : code <= 77 ? 'cloud' : 'rain';
    return k ? `<svg class="wx" viewBox="0 0 24 24" aria-hidden="true">${WX[k]}</svg>` : '';
  }
  const WX_TEXT = (c) => (c == null ? '' : c <= 1 ? 'Sol' : c === 2 ? 'Lettskyet' : c === 3 ? 'Skyet' : c <= 48 ? 'Tåke' : c <= 57 ? 'Yr' : c <= 67 ? 'Regn' : c <= 77 ? 'Snø' : c <= 82 ? 'Regnbyger' : c >= 95 ? 'Torden' : 'Byger');
  function dayPlace(d) {
    const m = state.model;
    const n = m.night(d);
    const h = (n.hotel && !n.onPlane ? n.hotel : null) || m.night(C.addDays(d, -1)).hotel;
    return h && h.hasPos ? h : null;
  }
  // Rolig variant til dagsoverskriften: bare temperatur (varsel eller normal)
  function weatherText(d) {
    const h = dayPlace(d);
    if (!h) return '';
    const fc = state.wx[h.id] && state.wx[h.id].days && state.wx[h.id].days[d];
    const kl = state.klima[h.id] && state.klima[h.id].days && state.klima[h.id].days[d.slice(5)];
    if (fc) return `<span title="${esc(WX_TEXT(fc.code))}, varsel fra Open-Meteo">${wxIcon(fc.code)}${Math.round(fc.max)}°</span>`;
    if (kl) return `<span title="Normalt for årstiden (snitt 2016–2025): ${kl[0]}° / ${kl[1]}°">ca. ${kl[0]}°</span>`;
    return '';
  }
  async function loadWeather() {
    const m = state.model;
    if (!m.range) return;
    const startMs = C.zoned(m.range.start, '00:00', C.MX_TZ);
    const endMs = C.zoned(m.range.end, '23:59', C.MX_TZ);
    if (now() < startMs - 16 * 864e5 || now() > endMs) return; // utenfor varselvinduet
    const cache = store.get(KEY.wx, {});
    const hotels = m.hotels.filter((h) => h.hasPos);
    let changed = false;
    await Promise.all(hotels.map(async (h) => {
      const hit = cache[h.id];
      if (hit && Date.now() - hit.at < 3 * 3600e3 && hit.lat === h.lat) { state.wx[h.id] = hit; return; }
      try {
        const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
          latitude: h.lat.toFixed(3), longitude: h.lng.toFixed(3), timezone: h.tz, forecast_days: '16',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        });
        const ctl = new AbortController();
        const tm = setTimeout(() => ctl.abort(), 8000);
        const res = await fetch(url, { signal: ctl.signal });
        clearTimeout(tm);
        if (!res.ok) throw new Error(res.status);
        const j = await res.json();
        const days = {};
        j.daily.time.forEach((t, i) => { days[t] = { code: j.daily.weather_code[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[i] : null }; });
        cache[h.id] = state.wx[h.id] = { at: Date.now(), lat: h.lat, days };
        changed = true;
      } catch (e) {
        if (hit) state.wx[h.id] = hit; // gammelt varsel er bedre enn ingenting
      }
    }));
    if (changed) store.set(KEY.wx, cache);
    document.querySelectorAll('.day[data-day]').forEach((sec) => {
      const box = sec.querySelector('.day-wx');
      if (box) box.innerHTML = weatherText(sec.dataset.day);
    });
    renderNow();
  }

  // ---------- Tidslinje ----------
  function renderDay(d) {
    const m = state.model;
    const range = m.range;
    const isToday = d === today();
    const out = [];
    let num = 0;
    m.entries(d).forEach((e) => {
      const it = e.it;
      if (!matches(it)) return;
      if (e.kind === 'task') { // frister står på huskelista, men vises når man ser på én dag
        if (state.day === d && !isDone(it)) out.push(`<button type="button" class="line deadline t-oppgave" data-tab-target="huskeliste" data-view='${esc(JSON.stringify({ type: 'day', day: d }))}'><span class="lt">${esc(it.time || '')}</span><span class="lx">${ico('oppgave')}<span><span class="lbl">Frist</span><strong>${esc(it.title)}</strong></span></span></button>`);
        return;
      }
      if (e.kind === 'end') {
        if (it.type === 'fly') {
          out.push(line('end-fly', it, d, { html: `Lander i ${esc(it.flight && it.flight.toAp ? it.flight.toAp.city : 'ankomstbyen')} · <strong>${esc(it.title)}</strong>` }, it.endTime, { type: 'arrival', id: it.id, day: d }));
          return;
        }
        if (it.type === 'hotell') {
          out.push(line('end-hotell', it, d, { html: `Utsjekk · <strong>${esc(it.title)}</strong>` }, e.early ? '' : it.endTime, { type: 'checkout', id: it.id, day: d }));
          return;
        }
        out.push(line('end-other', it, d, { html: `Slutt · <strong>${esc(it.title)}</strong>` }, it.endTime, { type: 'day', day: d }));
        return;
      }
      const atHotel = C.hotelAt(m, it, d);
      const isStop = it.hasPos && !['hotell', 'fly'].includes(it.type) && !atHotel;
      out.push(card(it, { num: isStop ? ++num : null, atHotel: !!atHotel, date: d, time: e.time, late: e.late ? { endTime: e.time, flight: e.late.flight || {}, title: e.late.title } : null }));
    });
    const hasContent = out.length > 0;
    if (!hasContent && filtering()) return '';
    const n = m.night(d);
    if (d < range.end || n.hotel) {
      if (n.onPlane && n.flight) out.push(line('night', n.flight, d, { plane: true, html: `Natt på flyet · <strong>${esc(n.flight.title)}</strong>` }, '', { type: 'flight', id: n.flight.id, day: d }));
      else if (n.hotel) out.push(line('night', n.hotel, d, { html: `Sover på <strong>${esc(n.hotel.title)}</strong>` }, '', { type: 'night', id: n.hotel.id, day: d }));
    }
    const dayNo = d >= range.start && d <= range.end ? `Dag ${C.diffDays(range.start, d) + 1}` : '';
    // (sjekk av tom dag under ser bort fra frister)
    const place = dayPlace(d);
    const city = place ? cityOf(place) : '';
    return `<section class="day${isToday ? ' is-today' : ''}" data-day="${d}" id="dag-${d}">
      <header class="day-head" data-view='${esc(JSON.stringify({ type: 'day', day: d }))}'>
        <div class="dh-top">
          <h2>${esc(cap(fmtLong(d)))}</h2>
          ${isToday ? '<span class="today-pill">I dag</span>' : ''}
        </div>
        <div class="dh-sub">${dayNo ? `<span>${dayNo}</span>` : ''}${city ? `<span>${esc(city)}</span>` : ''}<span class="day-wx">${weatherText(d)}</span></div>
      </header>
      <div class="entries">
        ${hasContent ? '' : `<p class="day-empty">${filtering() ? 'Ingen treff denne dagen.' : 'Fri dag. Ingenting planlagt ennå.'}</p>`}
        ${out.join('')}
      </div>
    </section>`;
  }
  // Flere frie dager etter hverandre på samme hotell
  function renderFreeDays(ds) {
    const m = state.model;
    const a = ds[0], b = ds[ds.length - 1];
    const pa = parts(a), pb = parts(b);
    const title = pa.m === pb.m ? `${cap(WD_LONG[pa.wd])} ${pa.d}. – ${WD_LONG[pb.wd]} ${pb.d}. ${MON_LONG[pb.m]}` : `${cap(fmtLong(a))} – ${fmtLong(b)}`;
    const n = m.night(a);
    const place = dayPlace(a);
    const city = place ? cityOf(place) : '';
    const no = (d) => C.diffDays(m.range.start, d) + 1;
    return `<section class="day day-range" data-day="${a}" id="dag-${a}">
      ${ds.slice(1).map((d) => `<span class="day-anchor" id="dag-${d}" aria-hidden="true"></span>`).join('')}
      <header class="day-head" data-view='${esc(JSON.stringify({ type: 'day', day: a }))}'>
        <div class="dh-top"><h2>${esc(title)}</h2></div>
        <div class="dh-sub"><span>Dag ${no(a)}–${no(b)}</span>${city ? `<span>${esc(city)}</span>` : ''}<span class="day-wx">${weatherText(a)}</span></div>
      </header>
      <div class="entries">
        <p class="day-empty">${ds.length} frie dager. Ingenting planlagt ennå.</p>
        ${line('night', n.hotel, a, { html: `Sover på <strong>${esc(n.hotel.title)}</strong>` }, '', { type: 'night', id: n.hotel.id, day: a })}
      </div>
    </section>`;
  }
  function cityOf(it) {
    const s = it.place || '';
    if (/Ciudad de México|CDMX|Mexico by/i.test(s)) return 'Mexico by';
    if (/Puerto Escondido/i.test(s)) return 'Puerto Escondido';
    if (/Oaxaca/i.test(s)) return 'Oaxaca';
    const parts2 = s.split(',').map((x) => x.trim()).filter(Boolean);
    return parts2.length ? parts2[parts2.length - 1].replace(/^\d{4,5}\s*/, '') : '';
  }

  function renderTimeline() {
    const m = state.model;
    const tl = $('timeline');
    if (!m.days.length) {
      tl.innerHTML = emptyState();
      return;
    }
    // Påfølgende frie dager på samme hotell blir én blokk («3.–8. mars: fri, sover på …»), ikke seks like
    const td = today();
    const freeKey = (d) => {
      if (d === td || d === m.range.start || d === m.range.end) return null;
      if (m.entries(d).some((e) => e.kind !== 'task')) return null;
      const n = m.night(d);
      return n.hotel && !n.onPlane ? n.hotel.id : null;
    };
    const parts2 = [];
    m.days.forEach((d) => {
      const k = freeKey(d);
      const last = parts2[parts2.length - 1];
      if (k && last && last.key === k && C.addDays(last.days[last.days.length - 1], 1) === d) last.days.push(d);
      else parts2.push({ key: k, days: [d] });
    });
    if (state.day && !m.days.includes(state.day)) { state.day = null; syncMapDay(); }
    if (state.day) {
      // Én dag valgt i dagvelgeren: bare den dagen, med en tydelig linje om at filteret er på
      const p = parts(state.day);
      const day = renderDay(state.day);
      const label = `${WD_LONG[p.wd]} ${p.d}. ${MON_SHORT[p.m]}`;
      // Byen kartet viser (der man sover). Ligger noe av dagen i en annen by (reisedag), står det at kartet viser denne.
      const fk = C.dayMapKeys(m, state.day);
      const city = fk.anchor ? cityOf(fk.anchor) : '';
      const where = city ? ` · ${fk.away ? 'kartet viser ' : ''}${esc(city)}.` : (label.endsWith('.') ? '' : '.');
      tl.innerHTML = `<div class="day-filter" role="status"><p>Viser <strong>${esc(label)}</strong>${where} Trykk på dagen igjen for å se alt.</p><button type="button" class="day-filter-all" data-jump="${state.day}">Vis alt</button></div>`
        + (day || `<p class="day-empty">Ingen treff denne dagen.</p>`);
      observeFocus();
      return;
    }
    const html = parts2.map((g) => (g.key && g.days.length > 1 ? renderFreeDays(g.days) : g.days.map(renderDay).join(''))).join('');
    tl.innerHTML = html || '<p class="day-empty">Ingen avtaler passer filteret.</p>';
    observeFocus();
  }


  function emptyState() {
    return `<div class="empty">
      <h2>Planen er tom ennå</h2>
      <p>Her samles fly, hotell, restauranter og aktiviteter for turen, med tidslinje dag for dag og kart.</p>
      <ol>
        <li>Åpne <a href="https://claude.ai/code" target="_blank" rel="noopener">Claude Code</a> (fungerer også på mobilen) med repoet <strong>B1Lars1/mexico-tur</strong>.</li>
        <li>Lim inn bekreftelses-e-posten, eller skriv for eksempel: <span class="example">middag på Restaurante X fredag kl. 20</span></li>
        <li>Claude finner adresse og koordinater, legger det inn i planen og publiserer. Siden oppdateres etter et par minutter.</li>
      </ol>
      <p class="small">Du kan også <a href="${REPO}/edit/main/data/plan.json" target="_blank" rel="noopener">redigere data/plan.json direkte på GitHub</a>.</p>
    </div>`;
  }

  // ---------- Toppen: nedtelling, klokker og «I dag» ----------
  function renderHero() {
    const m = state.model;
    const name = m.trip.name || 'Mexico-tur';
    $('trip-name').textContent = name;
    document.title = name;
    const r = m.range;
    if (r) {
      const total = C.diffDays(r.start, r.end) + 1;
      const pa = parts(r.start), pb = parts(r.end);
      $('trip-dates').textContent = `${pa.d}. ${MON_SHORT[pa.m]} – ${pb.d}. ${MON_SHORT[pb.m]} ${pb.y} · ${total} dager`;
    } else $('trip-dates').textContent = 'Datoene er ikke lagt inn ennå';
    renderNow();
  }
  function nextItems() {
    const t = now();
    return state.model.items
      .filter((it) => it.date && C.isPlanned(it) && it.type !== 'oppgave' && !isNaN(it.startAt))
      .map((it) => {
        // Hotell med sen ankomst: tidspunktet man faktisk kommer
        if (it.type === 'hotell' && it.arrive && it.arrive.late) return { it, at: C.zoned(it.arrive.date, it.arrive.time, it.tz) };
        return { it, at: it.startAt };
      })
      .filter((x) => x.at > t - 15 * 60000)
      .sort((a, b) => a.at - b.at);
  }
  function renderNow() {
    const m = state.model;
    const box = $('now');
    const r = m.range;
    if (!r) { box.innerHTML = ''; return; }
    const t = now();
    const start = C.zoned(r.start, m.flights[0] && m.flights[0].date === r.start ? m.flights[0].time || '00:00' : '00:00', m.flights[0] ? m.flights[0].tz : C.HOME_TZ);
    const end = C.zoned(C.addDays(r.end, 1), '00:00', C.HOME_TZ);
    const total = C.diffDays(r.start, r.end) + 1;
    const td = today();
    let status;
    if (t < C.zoned(r.start, '00:00', C.HOME_TZ)) {
      const days = C.diffDays(C.wall(t, C.HOME_TZ).date, r.start);
      status = `<span class="big">${days}</span><span>${days === 1 ? 'dag' : 'dager'} til avreise</span>`;
    } else if (t < end) {
      status = `<span class="big">Dag ${Math.min(total, C.diffDays(r.start, td) + 1)}</span><span>av ${total}${dayPlace(td) ? ` · ${esc(cityOf(dayPlace(td)))}` : ''}</span>`;
    } else status = '<span class="big">Velkommen hjem</span><span>Turen er over</span>';

    const next = nextItems()[0];
    let nextHtml = '';
    // «Neste» bare når det er nær (under turen, eller de siste dagene før), ellers holder nedtellingen
    if (next && next.at - t < 3 * 864e5) {
      const it = next.it;
      const target = it.type === 'fly' ? `${it.id}:avgang` : it.type === 'hotell' ? `${it.id}:innsjekk` : it.id;
      const L = legInfo(target);
      const d = it.type === 'hotell' && it.arrive.late ? it.arrive.date : it.date;
      const tm = it.type === 'hotell' && it.arrive.late ? it.arrive.time : it.time;
      const when = `${d === td ? 'i dag' : d === C.addDays(td, 1) ? 'i morgen' : fmtShort(d)}${tm ? ' kl. ' + tm : ''}`;
      let leave = '';
      if (L && L.leave && t > start - 864e5) {
        const leaveAt = C.zoned(it.date, L.leave, it.tz);
        const ms = leaveAt - t;
        leave = `<div class="now-leave ${ms < 30 * 60000 ? 'is-urgent' : ''}">${ico(L.t.mode === 'foot' ? 'walk' : 'car')}<span>Dra senest <strong>${esc(L.leave)}</strong> (${esc(ms > 0 ? untilText(ms) : 'nå')}) · ${esc(travelText(L.t, L.min))}</span></div>`;
      }
      nextHtml = `<button type="button" class="now-next" data-goto="${esc(it.id)}">
          <span class="lbl">Neste · ${esc(untilText(next.at - t))}</span>
          <span class="what">${esc(it.title)}</span>
          <span class="when">${esc(cap(when))}${it.place ? ` · ${esc(it.type === 'fly' ? (it.flight && it.flight.fromAp ? it.flight.fromAp.name : it.place) : it.place.split(',')[0])}` : ''}</span>
        </button>${leave}`;
    }
    const urgent = m.items.filter((it) => it.type === 'oppgave' && ['is-overdue', 'is-urgent'].includes(deadlineClass(it)));
    const taskHtml = urgent.length ? `<button type="button" class="now-tasks is-urgent" data-tab-target="huskeliste">${ico('oppgave')}<span>${urgent.length === 1 ? esc(urgent[0].title) : `${urgent.length} frister`} · ${esc(dueText(urgent[0]).split(' · ').pop())}</span></button>` : '';
    box.innerHTML = `<div class="now-status">${status}</div>${nextHtml}${taskHtml}`;
  }

  // ---------- Dagvelger ----------
  function renderDayNav() {
    const m = state.model;
    const nav = $('day-nav');
    if (!m.days.length) { nav.hidden = true; return; }
    nav.hidden = false;
    const td = today();
    const busy = new Set(m.items.filter((it) => it.date && it.type !== 'oppgave').map((it) => it.date));
    nav.innerHTML = `<button type="button" class="chip-day all" data-jump="top">Hele turen</button>` + m.days.map((d) => {
      const p = parts(d);
      return `<button type="button" class="chip-day${busy.has(d) ? ' has' : ''}${d === td ? ' today' : ''}${d === state.day ? ' is-picked' : ''}" data-jump="${d}" aria-pressed="${d === state.day}" aria-label="${esc(fmtLong(d))}${d === td ? ', i dag' : ''}"><span class="wd">${WD_SHORT[p.wd]}</span><span class="dm">${p.d}.</span></button>`;
    }).join('');
    if (state.day) requestAnimationFrame(() => markDayNav(state.day));
  }
  function markDayNav(d) {
    const nav = $('day-nav');
    nav.querySelectorAll('[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
    if (state.day) d = state.day; // valgt dag: den står markert uansett hvor man ruller
    const b = nav.querySelector(`[data-jump="${d || 'top'}"]`);
    if (b) {
      if (!state.day) b.setAttribute('aria-current', 'true');
      const r = b.getBoundingClientRect(), nr = nav.getBoundingClientRect();
      if (r.left < nr.left + 40 || r.right > nr.right - 40) nav.scrollTo({ left: nav.scrollLeft + (r.left - nr.left) - nr.width / 2 + r.width / 2, behavior: reduced() ? 'auto' : 'smooth' });
    }
  }
  // Hvor toppen av et kort skal ligge etter et hopp: rett under kartet (mobil) eller litt ned (PC)
  // Kartets høyde i lista (i fullskjerm: høyden det har når det ligger i lista)
  const paneH = () => (state.dockH && document.body.classList.contains('map-full') ? state.dockH : $('map-pane').offsetHeight);
  const landingY = () => (isWide() ? Math.round(window.innerHeight * 0.2) : paneH() + 14 + (document.querySelector('.sb-cover')?.offsetHeight || 0)); // kartet står under statuslinja
  // Det som ruller, er <main>, ikke dokumentet (v29–v33, se .rull-inne i css/style.css)
  const scrollY = () => $('main').scrollTop;
  function scrollToY(top, smooth) { $('main').scrollTo({ top, behavior: smooth && !reduced() ? 'smooth' : 'auto' }); }
  function scrollToEl(el, smooth) {
    const y = el.getBoundingClientRect().top + scrollY() - landingY();
    scrollToY(Math.max(0, y), smooth);
  }
  // Trykk på en dag: tidslinjen viser bare den dagen. Samme dag igjen (eller «Hele turen»): alt.
  function jumpTo(d) {
    if (d === 'top') {
      state.leftTop = false; state.toTop = true; // oversikten igjen når den jevne rullingen er oppe
      if (state.day) setDay(null);
      scrollToY(0, true);
      return;
    }
    setDay(state.day === d ? null : d);
  }
  // Kartet viser bare den valgte dagen, men bare i Plan (Idéer bruker samme kart)
  function syncMapDay() {
    if (state.map && state.map.setFilter) state.map.setFilter(state.tab === 'plan' ? state.day : null);
  }
  function setDay(d) {
    const prev = state.day;
    state.day = d;
    state.leftTop = false;
    syncMapDay();
    state.focusEl = null; state.focusDay = undefined;
    renderDayNav();
    renderTimeline();
    const sec = d && document.getElementById(`dag-${d}`);
    if (sec) {
      // Rull så linja «Viser …» og dagen står rett under kartet (eller så langt det går)
      const top = document.querySelector('#timeline .day-filter') || sec;
      const y = top.getBoundingClientRect().top + scrollY() - landingY();
      scrollToY(Math.max(0, y), false);
      // Kartet viser hele dagen (alle punktene) til man ruller videre
      setFocus(sec.querySelector('.day-head'));
      state.holdFocus = performance.now() + 700;
      return;
    }
    if (prev) {
      const back = document.getElementById(`dag-${prev}`);
      if (back) scrollToEl(back, false);
    }
    requestAnimationFrame(pickFocus);
  }

  // v55: under turen er dagens dag valgt automatisk: ved oppstart, og når appen kommer tilbake til forgrunnen
  // en ny kalenderdag (hjemskjerm-appen står ofte åpen over natta). Bare én gang per dag, så «Hele turen»
  // eller trykk på dagen igjen blir stående. Er man i en annen fane, settes dagen stille uten rulling.
  function autoPickDay(startup) {
    const td = today();
    if (state.autoDay === td) return;
    const prev = state.autoDay;
    state.autoDay = td;
    const m = state.model;
    const quiet = state.tab !== 'plan' || document.body.classList.contains('map-full');
    if (!m || !m.days.includes(td)) {
      // Turen er over (eller ikke begynt): fjern bare et valg appen selv satte
      if (!startup && prev && state.day === prev) {
        if (quiet) { state.day = null; syncMapDay(); renderDayNav(); renderTimeline(); scrollPos.plan = 0; }
        else setDay(null);
      }
      return;
    }
    if (state.day === td) return;
    if (quiet) {
      state.day = td; state.leftTop = false; state.focusEl = null;
      syncMapDay(); renderDayNav(); renderTimeline();
      scrollPos.plan = 0;
      return;
    }
    setDay(td);
  }

  // ---------- Kart som følger rullingen ----------
  const isWide = () => window.matchMedia('(min-width: 960px)').matches;
  // v50: PC (bred layout) med valgt dag i Plan: kartet følger ikke rullingen, bare trykk på kort (og punkter på kartet).
  // Trykk på dagens overskrift (eller velg dagen på nytt) viser hele dagen igjen. Mobil er uendret.
  const dayLocked = () => isWide() && state.tab === 'plan' && !!state.day;
  function focusLine() {
    // Linjen i vinduet som avgjør hvilket kort som er «i fokus»
    if (isWide()) return Math.round(window.innerHeight * 0.32);
    const bottom = $('map-pane').getBoundingClientRect().top + paneH();
    const tabs = $('tabbar').getBoundingClientRect().height || 0;
    return Math.round(bottom + (window.innerHeight - tabs - bottom) * 0.28);
  }
  // v51/v52: fokuslinja står fast midt i feltet, men lista kan ikke rulles forbi endene. Uten justering fikk de første og
  // de siste kortene aldri fokus. Nær toppen flyttes linja derfor jevnt opp til toppen av første kort (helt øverst har
  // første kort fokus), og nær bunnen jevnt ned mot bunnen av det synlige feltet (helt nederst har siste kort fokus).
  // Linja beveger seg 1 px per rullet px, så alle kort får sin tur. Toppen bare i Plan (Idéer har sin oversikt øverst).
  function focusEnd(y) {
    const m = $('main'), s = m.scrollTop;
    let top = null;
    if (state.tab === 'plan') {
      const first = [...document.querySelectorAll(listSel())].find((c) => c.dataset.view !== 'null');
      if (first) {
        const d = first.getBoundingClientRect().top + s - y; // første korts topp ved scrollTop 0, målt fra linja
        if (s < Math.abs(d)) top = y + Math.sign(d) * (Math.abs(d) - s);
      }
    }
    const bottom = isWide() ? window.innerHeight : window.innerHeight - ($('tabbar').getBoundingClientRect().height || 0);
    const span = bottom - 40 - y;
    const left = m.scrollHeight - m.clientHeight - s;
    const low = span > 0 && left < span ? y + span - Math.max(0, left) : null;
    // Kort liste der begge gjelder: den enden man er nærmest
    if (top != null && (low == null || s <= left)) return Math.round(top);
    return Math.round(low != null ? low : y);
  }
  let io = null, focusTimer = 0;
  function observeFocus() {
    if (io) io.disconnect();
    const y = focusLine();
    io = new IntersectionObserver(() => scheduleFocus(), { rootMargin: `-${y}px 0px -${Math.max(0, window.innerHeight - y - 2)}px 0px`, threshold: 0 });
    document.querySelectorAll('#timeline [data-view], #hero, #ideas [data-view]').forEach((el) => io.observe(el));
  }
  const listSel = () => (state.tab === 'ideer' ? '#ideas [data-view]' : '#timeline [data-view]');
  function scheduleFocus() {
    clearTimeout(focusTimer);
    focusTimer = setTimeout(pickFocus, 110);
  }
  function pickFocus() {
    if (state.tab !== 'plan' && state.tab !== 'ideer') return;
    // Rett etter at kartet har byttet størrelse: behold det man så på
    if (state.focusEl && performance.now() < (state.holdFocus || 0)) return;
    // v49: kortet man trykket på, styrer kartet så lenge det er synlig. Uten dette tok kortet ved fokuslinja over
    // igjen ved minste rulling (eller når kortet vokste), og kartet pendlet fram og tilbake.
    if (pinned()) return;
    if (dayLocked()) {
      // Bare når kartet ikke viser noe fra lista (f.eks. etter at den er tegnet på nytt): dagens oversikt
      if (!state.focusEl || !state.focusEl.isConnected) {
        const h = document.querySelector(`#dag-${state.day} .day-head`);
        if (h) setFocus(h);
      }
      return;
    }
    const y = focusEnd(focusLine());
    // Øverst på siden: hele turen (idélista: alle idéene)
    const hero = $('hero').getBoundingClientRect();
    let el = null;
    // Mobil: toppen ligger over kartet og når aldri fokuslinja, så helt øverst gjelder også som «hele turen»
    // v52: bare til man har rullet bort fra toppen (etter oppstart, «Hele turen» eller valg av dag). Ruller man opp igjen,
    // har første kort fokus.
    if (state.toTop && scrollY() < 8) state.toTop = false;
    if (state.tab === 'plan' && scrollY() >= 8 && !state.toTop) state.leftTop = true;
    if (state.tab === 'plan' && !state.leftTop && (hero.bottom > y || scrollY() < 8)) el = $('hero');
    else {
      const cands = document.querySelectorAll(listSel());
      for (const c of cands) {
        if (c.dataset.view === 'null') continue;
        const r = c.getBoundingClientRect();
        if (r.top <= y + 1) el = c; else break;
      }
      if (!el) el = state.tab === 'ideer' ? $('ideas') : $('hero');
    }
    if (!el || el === state.focusEl) return;
    setFocus(el);
  }
  // Kortet man sist trykket på (state.pin). Slippes når det er rullet ut av lista som vises, eller lista tegnes på nytt.
  function pinned() {
    const el = state.pin;
    if (!el) return false;
    if (el !== state.focusEl || !el.isConnected || !el.closest(state.tab === 'ideer' ? '#ideas' : '#timeline')) { state.pin = null; return false; }
    const r = el.getBoundingClientRect();
    const top = isWide() ? 0 : $('map-pane').getBoundingClientRect().top + paneH();
    const bottom = isWide() ? window.innerHeight : window.innerHeight - ($('tabbar').getBoundingClientRect().height || 0);
    if (Math.min(r.bottom, bottom) - Math.max(r.top, top) >= 24) return true;
    state.pin = null;
    return false;
  }
  function pinFocus(el) {
    setFocus(el);
    state.pin = el;
  }
  function setFocus(el) {
    if (state.focusEl) state.focusEl.classList.remove('is-focus');
    state.focusEl = el;
    let view;
    if (el.id === 'hero') view = state.day ? { type: 'day', day: state.day } : { type: 'trip' };
    else if (el.id === 'ideas') view = { type: 'ideas', ids: shownIdeas().filter((x) => x.hasPos).map((x) => x.id) };
    else { el.classList.add('is-focus'); view = JSON.parse(el.dataset.view); }
    // Dagfilteret: fly, landing og steder utenfor dagens by vises på kartet som dagen (samme regel som i kartene)
    if (state.day && state.tab === 'plan' && view && view.type !== 'day' && view.type !== 'trip') {
      const fk = C.dayMapKeys(state.model, state.day);
      if (['flight', 'arrival'].includes(view.type) || (view.id && !fk.keys.has(view.id))) view = { type: 'day', day: state.day };
    }
    const sec = el.closest && el.closest('.day');
    const d = sec ? sec.dataset.day : state.day;
    if (d !== state.focusDay) {
      state.focusDay = d;
      markDayNav(d);
    }
    if (state.map && view) state.map.show(view);
    updateCaption(el, view);
  }
  function updateCaption(el, view) {
    const cap2 = $('map-caption');
    if (view && view.type === 'ideas') {
      const n = view.ids ? view.ids.length : ideaItems().filter((x) => x.hasPos).length;
      cap2.innerHTML = `<strong>${esc(el.classList.contains('group-head') ? el.firstChild.textContent.trim() : ideaCityChoice() === 'alle' ? 'Idéer' : ideaCityChoice())}</strong><span>${n} ${n === 1 ? 'idé' : 'idéer'} på kartet</span>`;
      return;
    }
    if (!view || view.type === 'trip') {
      const n = state.model.hotels.length;
      cap2.innerHTML = `<strong>Hele turen</strong><span>${n} hotell · ${state.model.flights.length} flyetapper</span>`;
      return;
    }
    const it = view.id ? state.model.byId.get(view.id) : null;
    if (view.type === 'day') {
      const anchor = state.day === view.day && state.tab === 'plan' ? C.dayAnchor(state.model, view.day) : null; // dagfilteret: byen kartet viser
      cap2.innerHTML = `<strong>${esc(cap(fmtLong(view.day)))}</strong><span>${esc(cityOf(anchor || dayPlace(view.day) || { place: '' }) || 'Reisedag')}</span>`;
    } else if (view.type === 'flight' && it) {
      const f = it.flight || {};
      cap2.innerHTML = `<strong>${esc(f.no || 'Fly')} · ${esc(f.from || '')} → ${esc(f.to || '')}</strong><span>${!isNaN(it.endAt) ? esc(fmtDur((it.endAt - it.startAt) / 60000)) + ' · ' : ''}${f.fromAp && f.toAp ? esc(fmtKm(C.km(f.fromAp, f.toAp))) : ''}</span>`;
    } else if (it) {
      let L = view.leg ? legInfo(view.leg) : null;
      if (L && state.day && state.tab === 'plan' && !C.dayMapKeys(state.model, state.day).legs.has(L.leg.target)) L = null; // ruten vises ikke på kartet
      const nh = view.type === 'point' && it.hasPos ? nearestHotel(it) : null;
      const sub = L ? `${travelText(L.t, L.min)} · ${fmtKm(L.t.km)}` : view.type === 'night' ? 'Sover her' : view.type === 'checkout' ? 'Utsjekk' : view.type === 'arrival' ? 'Ankomst' : nh ? `${fmtKm(nh.km)} fra ${nh.hotel.title}` : '';
      cap2.innerHTML = `<strong>${esc(it.title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    }
  }

  // Har nettleseren WebGL? Uten det (f.eks. PC med maskinvareakselerasjon av) brukes reservekartet.
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
    } catch (e) { return false; }
  }
  function loadAsset(tag, attrs) {
    return new Promise((resolve, reject) => {
      const n = document.createElement(tag);
      Object.assign(n, attrs);
      n.onload = resolve;
      n.onerror = () => reject(new Error('kunne ikke laste ' + (attrs.src || attrs.href)));
      document.head.appendChild(n);
    });
  }
  async function liteMap(el, mapOpts) {
    if (!window.L) {
      await Promise.all([
        loadAsset('link', { rel: 'stylesheet', href: 'vendor/leaflet-1.9.4/leaflet.css' }),
        loadAsset('script', { src: 'vendor/leaflet-1.9.4/leaflet.js' }),
      ]);
    }
    if (!window.TripMapLite) await loadAsset('script', { src: `js/map-lite.js?v=${ASSET_V}` });
    el.innerHTML = '';
    return TripMapLite.create(el, mapOpts);
  }

  async function initMap() {
    const el = $('map');
    const mapOpts = {
      dark: isDark(),
      onMarker: (key) => {
        const id = key.startsWith('flyplass-') ? null : key;
        const card2 = id && document.querySelector(`${state.tab === 'ideer' ? '#ideas' : '#timeline'} .card[data-id="${CSS.escape(id)}"]`);
        // I fullskjerm blas lista bak kartet med en gang, så kartet går rett til stedet
        if (card2) scrollToEl(card2, !document.body.classList.contains('map-full'));
      },
    };
    try {
      if (window.maplibregl && window.TripMap && hasWebGL()) {
        try {
          if (maplibregl.setMaxParallelImageRequests) maplibregl.setMaxParallelImageRequests(8);
          state.map = TripMap.create(el, mapOpts);
        } catch (e) {
          state.map = null; // WebGL finnes, men virker ikke: bruk reservekartet
        }
      }
      if (!state.map) state.map = await liteMap(el, mapOpts);
      state.map.setData(state.model, state.routes);
      syncMapDay();
      const v = state.focusEl ? (state.focusEl.id === 'hero' ? (state.day ? { type: 'day', day: state.day } : { type: 'trip' }) : JSON.parse(state.focusEl.dataset.view)) : { type: 'trip' };
      state.map.show(v);
    } catch (e) {
      el.innerHTML = '<p class="map-error">Kartet kunne ikke vises. Sjekk nettforbindelsen og last siden på nytt.</p>';
    }
  }

  // ---------- Sjåførkort ----------
  function driverTarget(it) {
    if (it.type === 'fly') {
      const f = it.flight;
      if (!f || !f.fromAp || f.fromAp.country !== 'MX') return null;
      return { name: f.fromAp.name, addr: f.fromTerminal ? `Terminal ${f.fromTerminal}` : f.fromAp.city };
    }
    if (it.type === 'oppgave' || !it.place) return null;
    if (it.hasPos && !C.inMexico(it)) return null;
    const name = it.title.replace(/^(Middag|Lunsj|Frokost) på /i, '');
    return { name, addr: it.place };
  }
  let lastFocus = null, wakeLock = null;
  function openDriver(dest) {
    const d = $('driver');
    d.querySelector('.dr-name').textContent = dest.name;
    d.querySelector('.dr-addr').textContent = dest.addr || '';
    lastFocus = document.activeElement;
    d.hidden = false;
    document.body.classList.add('no-scroll');
    d.querySelector('.dr-close').focus();
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
  }
  function closeDriver() {
    $('driver').hidden = true;
    document.body.classList.remove('no-scroll');
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    if (lastFocus) lastFocus.focus();
  }

  // ---------- Idéer: liste, søk, skjema og lagring til GitHub ----------
  const canEdit = () => !!(GH && GH.getToken());
  const ideaItems = () => state.model.items.filter((it) => it.status === 'ide' && it.type !== 'oppgave');
  const plannedFromIdeas = () => state.model.items.filter((it) => it.status === 'planlagt');
  // Byene på turen (fra hotellene), i rekkefølge
  function tripCities() {
    const out = [];
    state.model.hotels.filter((h) => h.hasPos).slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((h) => {
      const name = cityOf(h);
      if (name && !out.some((c) => c.name === name)) out.push({ name, lat: h.lat, lng: h.lng, hotel: h });
    });
    return out;
  }
  function nearestHotel(p) {
    let best = null, bestKm = Infinity;
    state.model.hotels.forEach((h) => { if (h.hasPos) { const k = C.km(p, h); if (k < bestKm) { best = h; bestKm = k; } } });
    return best ? { hotel: best, km: bestKm } : null;
  }
  // Gruppe for en idé: byen på turen hvis den er innen 60 km fra et hotell, ellers byen i adressen
  function ideaGroup(it) {
    if (!it.hasPos) return { key: 'zz', name: 'Uten sted på kartet' };
    const n = nearestHotel(it);
    if (n && n.km <= 60) {
      const cities = tripCities();
      const name = cityOf(n.hotel);
      const i = cities.findIndex((c) => c.name === name);
      return { key: `${String(i).padStart(2, '0')}`, name, near: n };
    }
    const last = (it.place || '').split(',').map((x) => x.trim()).filter(Boolean).pop() || 'Andre steder';
    return { key: `y-${last}`, name: last.replace(/^\d{4,5}\s*/, ''), near: n };
  }
  function ideaCard(it, dist) {
    return card(it, { showTime: false, showDate: true, leg: false, dist, idea: true, view: it.hasPos ? { type: 'point', id: it.id } : null });
  }
  // Kategori valgt i idélista («alle» eller en type), huskes på telefonen
  const ideaCat = () => store.get(KEY.ideaCat, 'alle');
  // By for en idé: byen på turen med nærmeste hotell (uten sted: byen i adressen, hvis den er på turen)
  function ideaCity(it) {
    if (it.hasPos) { const n = nearestHotel(it); return n ? cityOf(n.hotel) : ''; }
    const c = cityOf(it);
    return tripCities().some((x) => x.name === c) ? c : '';
  }
  // Under turen er standard byen man bor i (hotellet i dag), ellers «alle» (også når byen ikke har noen idéer)
  function cityDefault() {
    const td = today(), r = state.model.range;
    const h = r && td >= r.start && td <= r.end ? dayPlace(td) : null;
    const c = h ? cityOf(h) : '';
    return c && ideaItems().some((it) => ideaCity(it) === c) ? c : 'alle';
  }
  // Valgt by. Valget huskes bare så lenge man er i samme by; flytter man videre, gjelder den nye byen.
  function ideaCityChoice() {
    const def = cityDefault();
    const s = store.get(KEY.ideaCity, null);
    if (!s || s.at !== def) return def;
    return s.v === 'alle' || tripCities().some((c) => c.name === s.v) ? s.v : def;
  }
  function shownIdeas() {
    const cat = ideaCat(), city = ideaCityChoice();
    return ideaItems().filter((it) => (cat === 'alle' || it.type === cat) && (city === 'alle' || ideaCity(it) === city));
  }
  // Hvor avstanden kan måles fra: min posisjon, så hotellet i dag (under turen)
  function ideaOrigins() {
    const out = [];
    if (state.nearPos) out.push({ ...state.nearPos, label: 'deg' });
    const td = today();
    const h = state.model.days.includes(td) ? dayPlace(td) : null;
    if (h) out.push({ lat: h.lat, lng: h.lng, label: h.title });
    return out;
  }
  const NEAR_KM = 100; // lenger unna gir avstand ingen mening
  function duringTrip() {
    const r = state.model.range, td = today();
    return !!r && td >= C.addDays(r.start, -1) && td <= r.end;
  }
  function renderIdeas() {
    const box = $('ideas');
    if (!state.model) return;
    const all = ideaItems();
    const cat = ideaCat();
    const city = ideaCityChoice();
    const ideas = shownIdeas();
    const editable = canEdit();
    const cats = C.TYPE_KEYS.filter((t) => all.some((it) => it.type === t));
    const cities = tripCities();
    const inCat = all.filter((it) => cat === 'alle' || it.type === cat);
    const count = (name) => inCat.filter((it) => ideaCity(it) === name).length;
    const origins = ideaOrigins();
    let body = '', nearUsed = null;
    // Uten idéer på kartet er kartet bare i veien (mobil)
    document.body.classList.toggle('no-idea-map', !ideas.some((it) => it.hasPos));
    if (!all.length) {
      body = `<div class="empty"><h2>Ingen idéer ennå</h2><p>Samle steder dere har lyst til å besøke. Når dere bestemmer dere, legger dere dem i tidslinjen.</p></div>`;
    } else if (!ideas.length) {
      body = `<p class="day-empty">Ingen idéer${cat !== 'alle' ? ' i denne kategorien' : ''}${city !== 'alle' ? ` i ${esc(city)} ennå. <button type="button" class="link-btn inline" data-idea-city="alle">Vis alle byer</button>` : '.'}</p>`;
    } else {
      // Gruppert etter by i reiserekkefølge. Er man i nærheten av byen, står det nærmeste først med avstand.
      const groups = new Map();
      ideas.forEach((it) => {
        const g = ideaGroup(it);
        if (!groups.has(g.key)) groups.set(g.key, { ...g, items: [] });
        groups.get(g.key).items.push({ it, near: g.near });
      });
      const list = [...groups.values()].sort((a, b) => a.key.localeCompare(b.key));
      body = list.map((g) => {
        const c = cities.find((x) => x.name === g.name);
        const center = c || (g.items.find((x) => x.it.hasPos) || {}).it;
        // Avstand gir bare mening i nærheten: posisjonen eller hotellet må være innen 100 km fra byen
        const origin = center ? origins.find((o) => C.km(o, center) <= NEAR_KM) : null;
        const useOrigin = !!origin;
        if (useOrigin && !nearUsed) nearUsed = origin;
        const d = (x) => (useOrigin ? (x.it.hasPos ? C.km(origin, x.it) : 1e9) : (x.near ? x.near.km : 1e9));
        g.items.sort((a, b) => d(a) - d(b) || a.it.title.localeCompare(b.it.title, 'nb'));
        const ids = g.items.filter((x) => x.it.hasPos).map((x) => x.it.id);
        const head = list.length > 1 || city === 'alle'
          ? `<h2 class="group-head" data-view='${esc(JSON.stringify(ids.length ? { type: 'ideas', ids } : null))}'>${esc(g.name)}</h2>` : '';
        return `<section class="idea-group">${head}
          <div class="entries">${g.items.map((x) => ideaCard(x.it, useOrigin && x.it.hasPos ? fmtKm(C.km(origin, x.it)) : '')).join('')}</div>
        </section>`;
      }).join('');
    }
    const cityPick = cities.length > 1 && all.length ? `<label class="city-pick">
        <span class="sr">By</span>
        <span class="city-cur" aria-hidden="true"><span class="city-txt">${esc(city === 'alle' ? 'Alle byer' : city)}</span>${ico('chevron')}</span>
        <select id="idea-city">
          <option value="alle" ${city === 'alle' ? 'selected' : ''}>Alle byer (${inCat.length})</option>
          ${cities.map((c) => `<option value="${esc(c.name)}" ${city === c.name ? 'selected' : ''}>${esc(c.name)} (${count(c.name)})</option>`).join('')}
        </select>
      </label>` : '';
    const showLocate = ideas.length && 'geolocation' in navigator && duringTrip();
    box.innerHTML = `<header class="ideas-head">
        <h1 id="ideas-title">Idéer</h1>
        ${cityPick}
        ${editable ? `<button type="button" class="btn-main" data-new-idea>${ico('plus')}Ny idé</button>` : ''}
      </header>
      ${cats.length > 1 ? `<div class="cat-tabs" role="tablist" aria-label="Kategori">
        <button type="button" role="tab" data-idea-cat="alle" aria-selected="${cat === 'alle'}">Alle</button>
        ${cats.map((t) => `<button type="button" role="tab" class="t-${t}" data-idea-cat="${t}" aria-selected="${cat === t}">${ico(t)}${esc(C.TYPES_PL[t])}</button>`).join('')}
      </div>` : ''}
      ${showLocate || (nearUsed && ideas.length) ? `<div class="near-row">
        ${nearUsed && ideas.length ? `<p class="hint near-note">Nærmest ${esc(nearUsed.label)} først.</p>` : ''}
        ${showLocate ? `<button type="button" class="link-btn" id="idea-locate">${ico('near')}${state.nearPos ? 'Oppdater posisjonen' : 'Sorter etter hvor jeg er'}</button>` : ''}
      </div>` : ''}
      ${body}
      ${editable ? '' : `<p class="hint">Bare lesing på denne telefonen. <button type="button" class="link-btn inline" data-tab-target="nyttig" data-scroll="gh-panel">Legg inn nøkkel</button></p>`}`;
    if (state.tab === 'ideer') observeFocus();
  }
  function setIdeaCity(v) {
    store.set(KEY.ideaCity, { v, at: cityDefault() });
  }
  function locate() {
    const b = $('idea-locate');
    if (b) { b.disabled = true; b.textContent = 'Finner posisjonen …'; }
    navigator.geolocation.getCurrentPosition((p) => {
      state.nearPos = { lat: p.coords.latitude, lng: p.coords.longitude, title: 'Din posisjon' };
      renderIdeas();
    }, () => { const bb = $('idea-locate'); if (bb) { bb.disabled = false; bb.textContent = 'Fikk ikke posisjonen. Prøv igjen'; } }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  // Knapper for idéer og planlagte avtaler. Bookinger kan ikke endres fra appen.
  function editActions(it, opt) {
    if (!C.isAppEditable(it) || !canEdit()) return { face: '', more: '' };
    const id = esc(it.id);
    const face = '';
    const more = `<div class="actions edit-actions">
      ${it.status === 'ide' ? `<button type="button" class="primary" data-idea-when="${id}">${ico('cal')}Legg i tidslinjen</button>` : ''}
      ${it.status === 'planlagt' ? `<button type="button" data-idea-when="${id}">${ico('clock')}Endre tid</button><button type="button" data-idea-back="${id}">${ico('undo')}Tilbake til idélista</button>` : ''}
      <button type="button" data-idea-edit="${id}">${ico('edit')}Endre</button>
      <button type="button" class="danger" data-idea-del="${id}">${ico('trash')}Slett</button>
    </div>`;
    return { face, more };
  }

  // ---------- Ark (bunnark på mobil, dialog på PC) ----------
  let sheetReturn = null;
  function openSheet(title, html) {
    const sh = $('sheet');
    $('sheet-title').textContent = title;
    $('sheet-body').innerHTML = html;
    if (sh.hidden) sheetReturn = document.activeElement;
    if (!$('toast').classList.contains('busy')) $('toast').hidden = true;
    sh.hidden = false;
    document.body.classList.add('no-scroll');
    const first = $('sheet-body').querySelector('[autofocus]') || sh.querySelector('.sheet-close');
    if (first) setTimeout(() => first.focus(), 30);
  }
  function closeSheet() {
    const sh = $('sheet');
    if (sh.hidden) return;
    sh.hidden = true;
    document.body.classList.remove('no-scroll');
    if (sheetReturn && document.body.contains(sheetReturn)) sheetReturn.focus();
    if (linkWaiting.length) setTimeout(showWaitingLink, 350);
  }
  let toastTimer = 0;
  function toast(html, kind, ms) {
    const t = $('toast');
    t.className = `toast ${kind || ''}`;
    t.innerHTML = html;
    t.hidden = false;
    clearTimeout(toastTimer);
    if (ms !== 0) toastTimer = setTimeout(() => { t.hidden = true; }, ms || 6000);
  }

  // ---------- Søk etter sted (OpenStreetMap Nominatim, fra telefonen) ----------
  let lastSearch = 0;
  async function timedFetch(url, ms, init) {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), ms || 8000);
    try { return await fetch(url, Object.assign({ signal: ctl.signal, credentials: 'omit', cache: 'no-store' }, init)); } finally { clearTimeout(tm); }
  }
  async function searchPlaces(q, near) {
    // Nominatim tillater maks ett søk i sekundet, og ikke søk mens man skriver
    const wait = lastSearch + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastSearch = Date.now();
    const params = { format: 'jsonv2', q, countrycodes: 'mx', limit: '8', addressdetails: '1', extratags: '1', dedupe: '1', 'accept-language': 'es,en' };
    if (near) Object.assign(params, { viewbox: [near.lng - 0.45, near.lat + 0.35, near.lng + 0.45, near.lat - 0.35].map((v) => v.toFixed(3)).join(','), bounded: '0' });
    const res = await timedFetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams(params), 10000);
    if (!res.ok) throw new Error(res.status === 429 ? 'For mange søk. Vent litt.' : 'Søket feilet.');
    const list = (await res.json()).filter((r) => r && r.lat && r.lon && C.inMexico({ lat: +r.lat, lng: +r.lon }));
    return list.map((r, i) => ({ r, i, km: near ? C.km(near, { lat: +r.lat, lng: +r.lon }) : 0 }))
      .sort((a, b) => C.osmRank(a.r) - C.osmRank(b.r) || (near ? (a.km > 60) - (b.km > 60) : 0) || a.i - b.i);
  }
  // Kort beskrivelse og lenke fra Wikipedia (via Wikidata). Feiler stille: da blir feltene bare stående.
  async function wikiInfo(info) {
    try {
      let lang = '', title = '';
      if (info.wikidata) {
        const u = 'https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetentities', ids: info.wikidata, props: 'sitelinks', sitefilter: 'nowiki|nbwiki|enwiki|eswiki', format: 'json', origin: '*' });
        const j = await (await timedFetch(u, 6000)).json();
        const sl = (j.entities && j.entities[info.wikidata] && j.entities[info.wikidata].sitelinks) || {};
        const pick = ['nowiki', 'enwiki', 'eswiki'].find((k) => sl[k]);
        if (pick) { lang = pick.replace('wiki', ''); title = sl[pick].title; }
      }
      if (!title && /^[a-z]{2,3}:.+/.test(info.wikipedia || '')) { lang = info.wikipedia.split(':')[0]; title = info.wikipedia.slice(lang.length + 1); }
      if (!title || !/^[a-z]{2,3}$/.test(lang)) return null;
      const res = await timedFetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, 6000);
      if (!res.ok) return null;
      const j = await res.json();
      const page = j && j.content_urls && j.content_urls.mobile && j.content_urls.mobile.page;
      return { desc: C.shortExtract(j && j.extract), url: C.httpsUrl(page) };
    } catch (e) { return null; }
  }

  // ---------- Skjema ----------
  const TYPE_CHOICES = C.APP_TYPES.map((t) => [t, TYPES[t]]);
  function dayOptions(sel) {
    const r = state.model.range;
    const days = r ? state.model.days.filter((d) => d >= r.start && d <= r.end) : [];
    return days.map((d) => `<option value="${d}" ${d === sel ? 'selected' : ''}>${esc(cap(fmtShort(d)))}</option>`).join('');
  }
  function whenFields(f, required) {
    return `<div class="when">
      <label class="field"><span>Dag</span><select name="date" ${required ? 'required' : ''}>${required ? '' : '<option value="">Ingen dato (idé)</option>'}${dayOptions(f.date || (required ? (state.focusDay || '') : ''))}</select></label>
      <div class="row2">
        <label class="field"><span>Fra kl.</span><input type="time" name="time" value="${esc(f.time || '')}"></label>
        <label class="field"><span>Til kl. <small>(valgfritt)</small></span><input type="time" name="endTime" value="${esc(f.endTime || '')}"></label>
      </div>
    </div>`;
  }
  function formHtml(f, isNew) {
    const pos = f.lat != null && f.lng != null;
    return `<form class="idea-form" id="idea-form" novalidate>
      <label class="field"><span>Navn</span><input name="title" required maxlength="120" value="${esc(f.title || '')}" autocomplete="off" ${isNew && !f.title ? 'autofocus' : ''}></label>
      <fieldset class="field"><legend>Kategori</legend><div class="seg">${TYPE_CHOICES.map(([v, l]) => `<label><input type="radio" name="type" value="${v}" ${f.type === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      <label class="field"><span>Adresse</span><input name="place" maxlength="200" value="${esc(f.place || '')}" autocomplete="off"></label>
      <div class="pos ${pos ? '' : 'none'}" id="pos-box">
        ${pos ? `${ico('annet')}<span>På kartet: ${esc(f.lat.toFixed(5))}, ${esc(f.lng.toFixed(5))}</span>
          <a href="https://www.openstreetmap.org/?mlat=${f.lat}&mlon=${f.lng}#map=18/${f.lat}/${f.lng}" target="_blank" rel="noopener">Sjekk</a>
          <button type="button" class="link-btn inline" data-pos-clear>Fjern</button>` : `<span>Ikke på kartet.</span>`}
        <button type="button" class="link-btn inline" data-research>${pos ? 'Søk på nytt' : 'Søk etter stedet'}</button>
      </div>
      <label class="field"><span>Lenke <small>(valgfritt)</small></span><input name="url" type="url" inputmode="url" maxlength="500" placeholder="https://" value="${esc(f.url || '')}" autocomplete="off"></label>
      <label class="field"><span>Beskrivelse og notat</span><textarea name="note" rows="4" maxlength="1500" placeholder="Hva er det, hvorfor dra dit, åpningstider …">${esc(f.note || '')}</textarea></label>
      <p class="hint" id="enrich-status" aria-live="polite"></p>
      <details class="when-box" ${f.date ? 'open' : ''}><summary>Legg rett i tidslinjen <small>(valgfritt)</small></summary>${whenFields(f, false)}</details>
      <p class="form-err" id="form-err" role="alert" hidden></p>
      <div class="sheet-foot">
        <button type="button" class="btn-soft" data-close-sheet>Avbryt</button>
        <button type="submit" class="btn-main">${isNew ? 'Lagre idé' : 'Lagre'}</button>
      </div>
      <p class="hint small-print">Lagres i planen på GitHub. Repoet er offentlig: ikke skriv telefonnumre, e-post, koder eller passord.</p>
    </form>`;
  }
  // Skjemaet holder et utkast (koordinater og id ligger ikke i feltene)
  let draft = null;
  function readForm(form) {
    const fd = new FormData(form);
    const g = (k) => String(fd.get(k) || '').trim();
    return { ...draft, title: g('title'), type: g('type') || draft.type || 'annet', place: g('place'), url: g('url'), note: String(fd.get('note') || '').trim(), date: g('date'), time: g('time'), endTime: g('endTime') };
  }
  function showFormErr(msg) {
    const el = $('form-err');
    if (!el) { toast(esc(msg), 'error'); return; }
    $('toast').hidden = true;
    el.textContent = msg;
    el.hidden = !msg;
    if (msg) el.scrollIntoView({ block: 'nearest' });
  }
  function openIdeaForm(f, isNew) {
    draft = { ...f };
    openSheet(isNew ? 'Ny idé' : 'Endre', formHtml(draft, isNew));
  }
  function openSearch(q, keep) {
    const cities = tripCities();
    const cur = (state.focusDay && dayPlace(state.focusDay)) || (state.model.days.includes(today()) && dayPlace(today())) || null;
    const def = keep && keep.near !== undefined ? keep.near : cur ? cities.findIndex((c) => c.name === cityOf(cur)) : 0;
    resetSuggest();
    openSheet(keep && keep.edit ? 'Søk etter stedet' : 'Ny idé', `<form class="idea-search" id="idea-search" role="search">
        <div class="field"><label class="lbl" for="search-q">Hva vil dere gjøre eller besøke?</label>
          <div class="search-row"><input id="search-q" name="q" value="${esc(q || '')}" placeholder="F.eks. Museo Frida Kahlo, Hierve el Agua" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"
            role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-suggest" aria-describedby="suggest-status" autofocus>
          <button type="submit" class="btn-main">${ico('search')}<span>Søk</span></button></div>
          <ul id="search-suggest" class="suggest" role="listbox" aria-label="Forslag" hidden></ul>
          <p id="suggest-status" class="hint suggest-status" aria-live="polite"></p>
        </div>
        <fieldset class="field"><legend>Nær</legend><div class="chips-near">${cities.map((c, i) => `<label><input type="radio" name="near" value="${i}" ${i === def ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}<label><input type="radio" name="near" value="-1" ${def === -1 ? 'checked' : ''}><span>Hele Mexico</span></label></div></fieldset>
      </form>
      <div id="search-results" class="results" aria-live="polite"></div>
      <p class="hint">Forslag mens du skriver kommer fra Photon, og «Søk» bruker Nominatim. Begge bygger på OpenStreetMap. Finner du ikke stedet, prøv et annet navn eller <button type="button" class="link-btn inline" data-manual>fyll ut selv</button>.</p>`);
    draft = keep && keep.edit ? keep.edit : null;
    if (q) setTimeout(() => { const f = $('idea-search'); if (f) f.requestSubmit(); }, 50);
  }
  let results = [];
  async function runSearch(form) {
    const q = String(new FormData(form).get('q') || '').trim();
    const nearIdx = +new FormData(form).get('near');
    const near = nearIdx >= 0 ? tripCities()[nearIdx] : null;
    const box = $('search-results');
    const photonHits = sg.q === suggestKey(q, nearIdx) ? sg.photon : [];
    closeSuggest(true);
    if (q.length < 2) { box.innerHTML = '<p class="hint">Skriv minst to bokstaver.</p>'; return; }
    // Kort Google Maps-lenke: send den til lenke-innboksen (GitHub Action henter stedet)
    const shortUrl = (q.match(/https?:\/\/\S+/) || [])[0];
    if (shortUrl && LK.isShort(shortUrl)) {
      box.innerHTML = '<p class="hint">Sender lenken …</p>';
      const entry = await submitLink(shortUrl, { kategori: '', by: '' }, false); // «Nær» er bare et forvalg, ikke byen til stedet
      box.innerHTML = entry
        ? `<p class="link-sent">${ico('map')}<span><strong>Henter stedet fra lenken.</strong> Om ca. 1–2 minutter får du et forslag her som du kan rette før det lagres. Holder du appen åpen, kommer det av seg selv; ellers neste gang du åpner Idéer.</span></p>`
        : '<p class="hint error">Fikk ikke sendt lenken. Prøv igjen, eller skriv navnet på stedet.</p>';
      return;
    }
    box.innerHTML = '<p class="hint">Søker …</p>';
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      results = await searchPlaces(q, near);
      // Nominatim tåler ikke skrivefeil. Fant forslagene (Photon) noe, vis dem i stedet.
      if (!results.length && photonHits.length) results = photonHits;
      if (!results.length) box.innerHTML = `<p class="hint">Fant ingenting for «${esc(q)}»${near ? ` nær ${esc(near.name)}` : ''}. Prøv et annet navn, velg «Hele Mexico», eller <button type="button" class="link-btn inline" data-manual>fyll ut selv</button>.</p>`;
      else renderResults(results, near);
    } catch (e) {
      if (photonHits.length) { results = photonHits; renderResults(results, near); btn.disabled = false; return; }
      box.innerHTML = `<p class="hint error">${navigator.onLine === false ? 'Du er uten nett. Søket trenger nett.' : `Søket virket ikke (${esc(e.name === 'AbortError' ? 'tok for lang tid' : e.message)}). Prøv igjen, eller`} <button type="button" class="link-btn inline" data-manual>fyll ut selv</button>.</p>`;
    }
    btn.disabled = false;
  }
  function renderResults(list, near) {
    $('search-results').innerHTML = `<ul class="result-list">${list.map((x, i) => {
      const r = x.r;
      const kind = C.osmKind(r);
      return `<li><button type="button" class="result" data-pick="${i}"><strong>${esc(C.osmName(r))}</strong><small>${esc([kind, C.osmPlace(r)].filter(Boolean).join(' · '))}</small>${near ? `<span class="km">${esc(fmtKm(x.km))}</span>` : ''}</button></li>`;
    }).join('')}</ul>`;
  }

  // ---------- Forslag mens man skriver (Photon) ----------
  // Nominatim forbyr søk mens man skriver, så forslagene kommer fra Photon (komoot), som er laget for det
  // og tåler skrivefeil. Idéer og avtaler som allerede ligger i planen vises først.
  const sg = { timer: 0, ctl: null, q: '', photon: [], plan: [], opts: [], active: -1, cache: new Map(), state: '' };
  const bare = (t) => C.fold(t || '').replace(/[^a-z0-9]+/g, '');
  const suggestKey = (q, nearIdx) => `${C.fold(q).replace(/\s+/g, ' ')}|${nearIdx}`;
  function resetSuggest() {
    clearTimeout(sg.timer);
    if (sg.ctl) sg.ctl.abort();
    Object.assign(sg, { timer: 0, ctl: null, q: '', photon: [], plan: [], opts: [], active: -1, state: '' });
  }
  function closeSuggest(stop) {
    if (stop) { clearTimeout(sg.timer); if (sg.ctl) { sg.ctl.abort(); sg.ctl = null; } sg.state = ''; }
    sg.opts = []; sg.active = -1;
    const ul = $('search-suggest'), inp = $('search-q'), st = $('suggest-status');
    if (ul) { ul.hidden = true; ul.innerHTML = ''; }
    if (inp) { inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); }
    if (st && stop) st.textContent = '';
  }
  function searchNear(form) {
    const nearIdx = +new FormData(form).get('near');
    return { nearIdx, near: nearIdx >= 0 ? tripCities()[nearIdx] || null : null };
  }
  function onSearchInput(form) {
    clearTimeout(sg.timer);
    const q = String(new FormData(form).get('q') || '').trim();
    const { nearIdx, near } = searchNear(form);
    const key = suggestKey(q, nearIdx);
    sg.plan = q.length >= 2 ? C.planMatches(state.model.items, q, 3) : [];
    if (q.length < 3) {
      if (sg.ctl) { sg.ctl.abort(); sg.ctl = null; }
      sg.photon = []; sg.q = ''; sg.state = '';
      renderSuggest();
      return;
    }
    if (sg.cache.has(key)) {
      if (sg.ctl) { sg.ctl.abort(); sg.ctl = null; }
      sg.photon = sg.cache.get(key); sg.q = key; sg.state = '';
      renderSuggest();
      return;
    }
    sg.state = 'loading';
    renderSuggest(); // planen med en gang; gamle forslag står til de nye kommer
    sg.timer = setTimeout(() => fetchSuggest(q, near, key), 300);
  }
  async function fetchSuggest(q, near, key) {
    if (sg.ctl) sg.ctl.abort();
    const ctl = new AbortController();
    sg.ctl = ctl;
    const tm = setTimeout(() => ctl.abort(), 6000);
    try {
      const res = await fetch(C.photonUrl(q, near, 10), { signal: ctl.signal, credentials: 'omit' });
      if (!res.ok) throw new Error(String(res.status));
      const list = C.photonResults(await res.json(), near).slice(0, 6);
      if (sg.cache.size > 60) sg.cache.clear();
      sg.cache.set(key, list);
      if (sg.ctl !== ctl) return; // et nyere søk er på vei
      sg.photon = list; sg.q = key; sg.state = list.length ? '' : 'empty';
    } catch (e) {
      if (sg.ctl !== ctl) return; // avbrutt av et nyere søk
      sg.photon = []; sg.q = ''; sg.state = 'failed';
    } finally {
      clearTimeout(tm);
      if (sg.ctl === ctl) sg.ctl = null;
    }
    renderSuggest();
  }
  function renderSuggest() {
    const ul = $('search-suggest'), inp = $('search-q'), st = $('suggest-status');
    if (!ul || !inp) return;
    const nearIdx = $('idea-search') ? searchNear($('idea-search')).nearIdx : -1;
    sg.opts = [
      ...sg.plan.map((it) => ({ plan: it })),
      // Et forslag som er det samme stedet som noe i planen (samme navn, under 300 m unna), vises bare én gang
      ...sg.photon.filter((x) => !sg.plan.some((it) => {
        const a = bare(it.title), b = bare(C.osmName(x.r));
        return it.hasPos && a && b && (a.includes(b) || b.includes(a)) && C.km(it, { lat: +x.r.lat, lng: +x.r.lon }) < 0.3;
      })).map((x) => ({ place: x })),
    ];
    if (sg.active >= sg.opts.length) sg.active = -1;
    ul.innerHTML = sg.opts.map((o, i) => {
      const sel = i === sg.active;
      if (o.plan) {
        const it = o.plan;
        const what = it.status === 'ide' ? 'Idé' : it.status === 'planlagt' ? 'Planlagt' : it.status === 'booket' ? 'Booket' : '';
        const when = it.date ? fmtShort(it.date) : cityOf(it);
        return `<li role="option" id="sg-${i}" class="sg sg-plan" data-sg="${i}" aria-selected="${sel}"><strong>${esc(it.title)}</strong><small><span class="sg-tag">I planen</span>${esc([what, when].filter(Boolean).join(' · '))}</small></li>`;
      }
      const r = o.place.r;
      return `<li role="option" id="sg-${i}" class="sg" data-sg="${i}" aria-selected="${sel}"><strong>${esc(C.osmName(r))}</strong><small>${esc([C.osmKind(r), C.osmPlace(r)].filter(Boolean).join(' · '))}</small>${nearIdx >= 0 ? `<span class="km">${esc(fmtKm(o.place.km))}</span>` : ''}</li>`;
    }).join('');
    ul.hidden = !sg.opts.length;
    inp.setAttribute('aria-expanded', String(!!sg.opts.length));
    if (sg.active >= 0) inp.setAttribute('aria-activedescendant', `sg-${sg.active}`); else inp.removeAttribute('aria-activedescendant');
    if (st) {
      const n = sg.opts.length;
      st.textContent = sg.state === 'failed' ? 'Forslagene virker ikke akkurat nå. Trykk «Søk».'
        : sg.state === 'loading' && !n ? 'Henter forslag …'
        : sg.state === 'empty' && !n ? 'Ingen forslag. Prøv et annet navn, eller trykk «Søk».'
        : n ? `${n} forslag. Bruk piltastene eller trykk på et.` : '';
      st.classList.toggle('sr', !!n && sg.state !== 'failed'); // antallet er bare for skjermlesere
    }
  }
  function moveSuggest(d) {
    if (!sg.opts.length) return;
    const n = sg.opts.length;
    sg.active = sg.active < 0 ? (d > 0 ? 0 : n - 1) : (sg.active + d + n) % n;
    renderSuggest();
    const el = $(`sg-${sg.active}`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function chooseSuggest(i) {
    const o = sg.opts[i];
    if (!o) return;
    closeSuggest(true);
    if (o.plan) { showExisting(o.plan.id); return; }
    pickPlace(o.place.r, true);
  }
  // Finnes fra før: vis kortet (idéer i idélista, resten i tidslinjen)
  function showExisting(id) {
    closeSheet();
    const it = state.model.byId.get(id);
    if (!it || it.status !== 'ide') { gotoItem(id); return; }
    store.set(KEY.ideaCat, 'alle');
    setIdeaCity('alle');
    setTab('ideer');
    renderIdeas();
    const el = document.querySelector(`#ideas .card[data-id="${CSS.escape(id)}"]`);
    if (!el) return;
    if (!el.classList.contains('is-open')) toggleCard(el);
    requestAnimationFrame(() => {
      scrollToEl(el, true);
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1600);
    });
  }
  // Detaljer (nettside, åpningstider, Wikidata) for ett valgt Photon-treff: ett kall til Nominatim lookup
  async function lookupOsm(r) {
    const id = C.osmLookupId(r);
    if (!id) return null;
    try {
      const wait = lastSearch + 1100 - Date.now();
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      lastSearch = Date.now();
      const res = await timedFetch('https://nominatim.openstreetmap.org/lookup?' + new URLSearchParams({ osm_ids: id, format: 'jsonv2', addressdetails: '1', extratags: '1', 'accept-language': 'es,en' }), 6000);
      if (!res.ok) return null;
      const j = await res.json();
      const hit = Array.isArray(j) && j.find((x) => x && x.lat && C.osmLookupId(x) === id);
      return hit || null;
    } catch (e) { return null; }
  }

  function pickResult(i) {
    const x = results[i];
    if (x) pickPlace(x.r, !x.r.place_id);
  }
  function pickPlace(r, fromPhoton) {
    const info = C.ideaFromOsm(r);
    const keepEdit = draft && draft.id;
    const base = keepEdit ? draft : { type: info.type, note: '', url: '', title: '' };
    const f = { ...base, title: keepEdit ? base.title : info.title, place: info.place, lat: info.lat, lng: info.lng,
      type: keepEdit ? base.type : info.type,
      url: base.url || info.url,
      note: base.note || info.note };
    openIdeaForm(f, !keepEdit);
    enrichForm(info, f, fromPhoton ? r : null);
  }
  // Fyller inn mer etter at skjemaet er åpnet, men bare felt brukeren ikke har rørt i mellomtiden:
  // detaljer fra Nominatim (bare for forslag fra Photon), så en kort beskrivelse fra Wikipedia.
  async function enrichForm(info, f, photonHit) {
    const form = $('idea-form');
    const st = $('enrich-status');
    if (!form) return;
    let noteNow = f.note, urlNow = f.url, placeNow = f.place;
    if (photonHit) {
      if (st) st.textContent = 'Henter detaljer om stedet …';
      const full = await lookupOsm(photonHit);
      if ($('idea-form') !== form) return;
      if (full) {
        const more = C.ideaFromOsm(full);
        const n = form.elements.note, u = form.elements.url, pl = form.elements.place;
        if (more.place && pl.value.trim() === placeNow.trim() && !(draft && draft.id)) { pl.value = more.place; placeNow = more.place; }
        if (more.url && !u.value.trim() && !urlNow) { u.value = more.url; urlNow = more.url; }
        if (more.note && n.value.trim() === noteNow.trim() && !(draft && draft.id && noteNow)) { n.value = more.note; noteNow = more.note; }
        info = { ...info, wikidata: info.wikidata || more.wikidata, wikipedia: info.wikipedia || more.wikipedia };
      }
      if (st) st.textContent = '';
    }
    if (!info.wikidata && !info.wikipedia) return;
    if (st) st.textContent = 'Henter kort beskrivelse fra Wikipedia …';
    const w = await wikiInfo(info);
    if ($('idea-form') !== form) return;
    const stt = $('enrich-status');
    if (stt) stt.textContent = w && (w.desc || w.url) ? 'Beskrivelse og lenke er hentet automatisk. Rett gjerne.' : '';
    if (!w) return;
    const n = form.elements.note, u = form.elements.url;
    if (w.desc && n.value.trim() === noteNow.trim()) n.value = [w.desc, noteNow].filter(Boolean).join('\n');
    if (w.url && !u.value.trim() && !urlNow) u.value = w.url;
  }

  // ---------- Lagring ----------
  const shortTitle = (t) => String(t).replace(/[\r\n"«»]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  async function saveOp(op, message, done) {
    const token = GH.getToken();
    if (!token) { toast('Ingen GitHub-nøkkel på denne telefonen. Legg den inn under Mer → Nyttig.', 'error'); return false; }
    const foot = document.querySelector('#sheet:not([hidden]) .sheet-foot .btn-main, #sheet:not([hidden]) .confirm .btn-main');
    if (foot) { foot.disabled = true; foot.dataset.label = foot.textContent; foot.textContent = 'Lagrer …'; }
    toast('Lagrer …', 'busy', 0);
    try {
      const res = await GH.save(token, (plan) => C.applyOp(plan, op), `${message}\n\nLagret fra appen.`, {
        onRetry: () => toast('Planen ble endret samtidig. Prøver igjen med den nyeste versjonen …', 'busy', 0),
      });
      store.set(KEY.saved, { at: Date.now(), plan: res.plan });
      applyPlan(res.plan);
      closeSheet();
      toast(`${ico('check')}<span><strong>Lagret.</strong> Det tar 1–2 minutter før alle ser endringen.</span>`, 'ok', 7000);
      if (done) done(res.plan);
      return true;
    } catch (e) {
      const msg = e && e.message ? e.message : 'Noe gikk galt.';
      if (document.querySelector('#sheet:not([hidden]) #form-err')) { showFormErr(`Ikke lagret: ${msg}`); $('toast').hidden = true; }
      else toast(`<span><strong>Ikke lagret.</strong> ${esc(msg)}</span>`, 'error', 9000);
      return false;
    } finally {
      if (foot && document.body.contains(foot)) { foot.disabled = false; foot.textContent = foot.dataset.label; }
    }
  }
  // Ny plan (etter lagring eller ny versjon fra GitHub): tegn alt på nytt, men behold der man er
  function applyPlan(plan) {
    const text = C.planText(plan);
    if (text === state.planText) return;
    state.plan = plan;
    state.planText = text;
    const y = scrollY();
    const focusId = state.focusEl && state.focusEl.dataset && state.focusEl.dataset.key;
    state.model = C.build(plan, state.airports);
    state.focusEl = null;
    renderHero(); renderDayNav(); renderTimeline(); updateBadges();
    if (state.tab === 'ideer') renderIdeas();
    if (state.tab === 'huskeliste') renderTasks();
    if (state.tab === 'budsjett') renderBudget();
    if (state.map) state.map.setData(state.model, state.routes);
    scrollToY(y);
    if (focusId) { const el = document.querySelector(`[data-key="${CSS.escape(focusId)}"]`); if (el) setFocus(el); }
    scheduleFocus();
  }
  function submitIdea(form) {
    const f = readForm(form);
    const isNew = !f.id;
    if (!f.title) { showFormErr('Skriv et navn.'); form.elements.title.focus(); return; }
    if (f.url && !/^https?:\/\//i.test(f.url)) f.url = 'https://' + f.url;
    if (/^http:\/\//i.test(f.url)) f.url = f.url.replace(/^http:/i, 'https:');
    if (!f.date && (f.time || f.endTime)) { showFormErr('Velg en dag, eller ta bort klokkeslettet.'); return; }
    const old = isNew ? null : state.model.byId.get(f.id);
    const raw = old && state.plan.items.find((x) => x.id === f.id);
    const item = C.makeAppItem({
      ...f,
      id: isNew ? C.newId(f.title, state.plan) : f.id,
      ref: raw ? raw.ref : '', cost: raw ? raw.cost : '',
      end: raw && f.date === raw.date ? raw.end : '',
    });
    const errs = C.checkAppItem(item, state.plan);
    if (errs.length) { showFormErr(errs.join(' ')); return; }
    const t = shortTitle(item.title);
    const msg = isNew ? `Idé: legg til «${t}»${item.date ? ` ${fmtDay(item.date)}` : ''}`
      : raw && raw.date !== item.date ? (item.date ? `Idé: legg «${t}» i tidslinjen ${fmtDay(item.date)}` : `Idé: flytt «${t}» tilbake til idélista`)
      : `Idé: endre «${t}»`;
    saveOp({ kind: 'upsert', item }, msg, () => { if (item.date) setTimeout(() => gotoItem(item.id), 80); });
  }
  function rawItem(id) { return state.plan && state.plan.items.find((x) => x && x.id === id); }
  function openWhen(id) {
    const raw = rawItem(id);
    if (!raw) return;
    draft = { ...raw };
    openSheet(raw.status === 'planlagt' ? 'Endre tid' : 'Legg i tidslinjen', `<form class="idea-form" id="when-form" novalidate>
      <p class="lead"><strong>${esc(raw.title)}</strong></p>
      ${whenFields(raw, true)}
      <p class="form-err" id="form-err" role="alert" hidden></p>
      <div class="sheet-foot"><button type="button" class="btn-soft" data-close-sheet>Avbryt</button><button type="submit" class="btn-main">${raw.status === 'planlagt' ? 'Lagre' : 'Legg i tidslinjen'}</button></div>
    </form>`);
  }
  function submitWhen(form) {
    const fd = new FormData(form);
    const raw = rawItem(draft.id);
    if (!raw) { showFormErr('Fant ikke idéen. Last siden på nytt.'); return; }
    const date = String(fd.get('date') || '');
    if (!date) { showFormErr('Velg en dag.'); return; }
    const item = C.makeAppItem({ ...raw, date, time: String(fd.get('time') || ''), endTime: String(fd.get('endTime') || ''), end: raw.date === date ? raw.end : '' });
    const errs = C.checkAppItem(item, state.plan);
    if (errs.length) { showFormErr(errs.join(' ')); return; }
    saveOp({ kind: 'upsert', item }, `Idé: legg «${shortTitle(item.title)}» i tidslinjen ${fmtDay(date)}`, () => setTimeout(() => gotoItem(item.id), 80));
  }
  function moveBack(id) {
    const raw = rawItem(id);
    if (!raw) return;
    const item = C.makeAppItem({ ...raw, date: '' });
    confirmSheet('Tilbake til idélista?', `«${raw.title}» tas ut av tidslinjen og blir en idé uten dato igjen.`, 'Flytt', () => saveOp({ kind: 'upsert', item }, `Idé: flytt «${shortTitle(raw.title)}» tilbake til idélista`));
  }
  function deleteIdea(id) {
    const raw = rawItem(id);
    if (!raw) return;
    confirmSheet('Slette?', `«${raw.title}» slettes fra planen for alle. Det kan ikke angres i appen.`, 'Slett', () => saveOp({ kind: 'delete', id }, `Idé: slett «${shortTitle(raw.title)}»`), true);
  }
  let confirmFn = null;
  function confirmSheet(title, text, label, fn, danger) {
    confirmFn = fn;
    openSheet(title, `<div class="confirm"><p>${esc(text)}</p><div class="sheet-foot"><button type="button" class="btn-soft" data-close-sheet>Avbryt</button><button type="button" class="btn-main${danger ? ' danger' : ''}" data-confirm>${esc(label)}</button></div></div>`);
  }
  function newIdea() {
    if (!canEdit()) { setTab('nyttig'); setTimeout(() => { const p = $('gh-panel'); if (p) p.scrollIntoView({ block: 'start' }); }, 50); return; }
    openSearch('');
  }
  function editIdea(id) {
    const raw = rawItem(id);
    if (!raw) return;
    openIdeaForm({ ...raw }, false);
  }

  // Har noen andre lagret? Med nøkkel kan appen lese planen rett fra GitHub (nyere enn Pages de første minuttene).
  let lastRemote = 0;
  async function refreshFromGitHub(force) {
    const token = GH && GH.getToken();
    if (!token || (!force && Date.now() - lastRemote < 60000) || navigator.onLine === false) return;
    lastRemote = Date.now();
    try {
      const r = await GH.load(token);
      if (r && r.plan && Array.isArray(r.plan.items)) applyPlan(r.plan);
    } catch (e) { /* stille: da gjelder planen fra siden */ }
  }

  // ---------- Innstilling: GitHub-nøkkel ----------
  function ghPanel() {
    const has = canEdit();
    return `<section class="panel" id="gh-panel">
      <h2>${ico('key')} Idéer fra appen</h2>
      <p>${has ? '<strong>Denne telefonen kan legge inn og endre idéer.</strong> Nøkkelen er lagret bare her.' : 'For å legge inn idéer fra telefonen trengs en GitHub-nøkkel. Den legges inn én gang per telefon og lagres bare på telefonen. Uten nøkkel kan du se alt, men ikke endre.'}</p>
      ${has ? '' : `<form id="gh-form" class="idea-form" autocomplete="off">
        <label class="field"><span>GitHub-nøkkel</span><input name="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" required></label>
        <div class="actions"><button type="submit" class="primary">${ico('check')}Lagre nøkkelen</button></div>
      </form>`}
      ${has ? `<div class="actions"><button type="button" id="gh-test">${ico('check')}Test nøkkelen</button><button type="button" id="gh-remove" class="danger">${ico('trash')}Fjern fra telefonen</button></div>` : ''}
      <p class="hint" id="gh-status" aria-live="polite"></p>
      <p class="hint">Slik lager du nøkkelen: se <a href="${REPO}#idéer-fra-appen-github-nøkkel" target="_blank" rel="noopener">veiledningen i README</a>. Nøkkelen sendes bare til api.github.com.</p>
    </section>`;
  }
  async function testToken(token, status) {
    status.textContent = 'Sjekker …';
    try {
      const r = await GH.check(token);
      status.textContent = `Nøkkelen virker: planen har ${r.items} oppføringer. Skrivetilgangen sjekkes første gang du lagrer.`;
      return true;
    } catch (e) {
      status.textContent = e.message || 'Nøkkelen virket ikke.';
      return false;
    }
  }

  // ---------- Huskeliste ----------
  function renderTasks() {
    const m = state.model;
    const tasks = m.items.filter((it) => it.type === 'oppgave');
    const byDue = (a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || '');
    const notDone = tasks.filter((t) => !isDone(t)).sort(byDue);
    // Frister som gikk ut for over et døgn siden står for seg selv nederst, uten rødt
    const expired = notDone.filter((t) => deadlineClass(t) === 'is-expired');
    const open = notDone.filter((t) => deadlineClass(t) !== 'is-expired');
    const done = tasks.filter(isDone);
    const row = (t) => {
      const rel = m.byId.get(t.about);
      const locked = t.status === 'gjort';
      return `<li class="task ${deadlineClass(t)}${isDone(t) ? ' is-done' : ''}">
        <label class="check">
          <input type="checkbox" data-task="${esc(t.id)}" ${isDone(t) ? 'checked' : ''} ${locked ? 'disabled' : ''}>
          <span class="box">${ico('check')}</span>
          <span class="task-text">
            <span class="task-title">${esc(t.title)}</span>
            <span class="task-due">${esc(dueText(t))}${locked ? ' · markert som gjort i planen' : ''}</span>
            ${t.note ? `<span class="task-note">${esc(t.note)}</span>` : ''}
          </span>
        </label>
        ${rel ? `<button type="button" class="link-btn" data-goto="${esc(rel.id)}">${esc(rel.title)} →</button>` : ''}
      </li>`;
    };
    $('view-huskeliste').innerHTML = `<div class="page">
      ${subnav('huskeliste')}<header class="page-head"><h1 class="sr">Huskeliste</h1><p>${open.length ? `${open.length} ting igjen.` : expired.length ? 'Ingen frister igjen.' : 'Alt er gjort.'}</p></header>
      ${open.length ? `<ul class="tasks">${open.map(row).join('')}</ul>` : ''}
      ${expired.length ? `<h2 class="sub-h">Fristen er ute</h2><ul class="tasks">${expired.map(row).join('')}</ul>` : ''}
      ${done.length ? `<h2 class="sub-h">Gjort</h2><ul class="tasks">${done.map(row).join('')}</ul>` : ''}
      <p class="hint">Avhukingen lagres på denne telefonen. Nye frister legges inn via Claude.</p>
    </div>`;
  }

  // ---------- Pakkeliste ----------
  function packList() {
    const m = state.model;
    const groups = [];
    const fromBookings = [];
    m.items.forEach((it) => it.pack.forEach((p, i) => fromBookings.push({ key: `b:${it.id}:${C.fold(p).slice(0, 40)}`, text: p, src: `${it.title}${it.date ? ' · ' + fmtDay(it.date) : ''}` })));
    // Avledet av klima og steder
    const derived = [];
    const kl = Object.values(state.klima);
    const minT = Math.min(...kl.flatMap((p) => Object.values(p.days).map((d) => d[1])));
    const maxT = Math.max(...kl.flatMap((p) => Object.values(p.days).map((d) => d[0])));
    if (isFinite(minT) && minT <= 10) {
      const cold = kl.find((p) => Object.values(p.days).some((d) => d[1] === minT));
      derived.push({ key: 'k:genser', text: 'Varm genser eller lett jakke til kveldene', src: `Ned mot ${minT} °C om natta${cold ? ' ved ' + cold.title : ''}` });
    }
    if (isFinite(maxT) && maxT >= 28) derived.push({ key: 'k:sol', text: 'Solhatt, solbriller og solkrem (høy faktor)', src: `Opp mot ${maxT} °C på dagtid` });
    if (m.hotels.some((h) => /Zicatela|Puerto Escondido|playa|beach/i.test(h.title + ' ' + h.place))) {
      derived.push({ key: 'k:bad', text: 'Badetøy, sandaler og strandhåndkle', src: 'Puerto Escondido' });
      derived.push({ key: 'k:mygg', text: 'Myggmiddel', src: 'Kysten' });
    }
    if (fromBookings.length) groups.push({ title: 'Fra bookingene', items: fromBookings });
    if (derived.length) groups.push({ title: 'Vær og steder', items: derived });
    groups.push({ title: 'Dokumenter og penger', items: [
      'Pass (gyldig hele reisen)', 'Bankkort, gjerne to ulike', 'Litt pesos i kontanter til tips og taxi', 'Reiseforsikringsbevis (på mobilen er greit)', 'Førerkort',
    ].map((t) => ({ key: 's:' + C.fold(t).slice(0, 30), text: t })) });
    groups.push({ title: 'Elektronikk', items: [
      'Mobil og lader', 'Strømadapter (Mexico bruker type A/B, 127 V)', 'Powerbank', 'Hodetelefoner til de lange flyene',
    ].map((t) => ({ key: 's:' + C.fold(t).slice(0, 30), text: t })) });
    groups.push({ title: 'Helse', items: [
      'Faste medisiner (i håndbagasjen)', 'Reiseapotek: smertestillende, plaster, magemedisin', 'Håndsprit', 'Vannflaske med filter eller kjøp flaskevann',
    ].map((t) => ({ key: 's:' + C.fold(t).slice(0, 30), text: t })) });
    groups.push({ title: 'Klær', items: [
      'Gode gåsko', 'Lette, luftige klær', 'Ett pent antrekk', 'Regnjakke eller paraply',
    ].map((t) => ({ key: 's:' + C.fold(t).slice(0, 30), text: t })) });
    // Standardting som en booking allerede ber om (f.eks. «Ett pent antrekk»), står bare én gang
    const fromText = C.fold(fromBookings.map((x) => x.text).join(' '));
    groups.forEach((g) => {
      if (g.title === 'Fra bookingene') return;
      g.items = g.items.filter((x) => !['antrekk', 'gasko', 'gåsko', 'regnjakke', 'paraply', 'solkrem', 'badetøy', 'myggmiddel', 'adapter'].some((v) => C.fold(x.text).includes(v) && fromText.includes(v)));
    });
    return groups;
  }
  function renderPack() {
    const packed = store.get(KEY.packed, {});
    const groups = packList();
    const all = groups.flatMap((g) => g.items);
    const n = all.filter((x) => packed[x.key]).length;
    $('view-pakking').innerHTML = `<div class="page">
      ${subnav('pakking')}<header class="page-head"><h1 class="sr">Pakkeliste</h1><p>${n} av ${all.length} pakket.</p>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${n}"><span style="width:${all.length ? (n / all.length) * 100 : 0}%"></span></div>
      </header>
      ${groups.map((g) => `<section class="pack-group"><h2 class="sub-h">${esc(g.title)}</h2><ul class="tasks">${g.items.map((x) => `<li class="task${packed[x.key] ? ' is-done' : ''}"><label class="check">
        <input type="checkbox" data-pack="${esc(x.key)}" ${packed[x.key] ? 'checked' : ''}>
        <span class="box">${ico('check')}</span>
        <span class="task-text"><span class="task-title">${esc(x.text)}</span>${x.src ? `<span class="task-due">${esc(x.src)}</span>` : ''}</span>
      </label></li>`).join('')}</ul></section>`).join('')}
      ${n ? '<p class="hint"><button type="button" class="link-btn" id="pack-reset">Nullstill pakkelista</button></p>' : ''}
    </div>`;
  }

  // ---------- Budsjett ----------
  function renderBudget() {
    const m = state.model;
    const rates = m.rates;
    const rows = m.items.filter((it) => it.cost).map((it) => ({ it, c: it.cost, nok: C.toNOK(it.cost, rates) }));
    const sum = (f) => rows.filter(f).reduce((s, r) => s + (r.nok || 0), 0);
    // Delvis betalt: paidAmount regnes som betalt, resten som gjenstående
    const part = (r) => (r.c.paid ? 1 : r.c.paidAmount && r.c.amount ? Math.min(1, r.c.paidAmount / r.c.amount) : 0);
    const paid = rows.reduce((s, r) => s + (r.nok || 0) * part(r), 0);
    const due = rows.reduce((s, r) => s + (r.nok || 0) * (1 - part(r)), 0);
    const unknown = rows.filter((r) => r.nok == null);
    const noCost = m.items.filter((it) => it.status === 'booket' && it.type !== 'oppgave' && !it.cost && ['fly', 'hotell', 'restaurant', 'aktivitet', 'transport'].includes(it.type));
    $('view-budsjett').innerHTML = `<div class="page">
      ${subnav('budsjett')}<header class="page-head"><h1 class="sr">Budsjett</h1><p>Det som står i bookingene, regnet om til kroner${rates ? ` (kurs per ${esc(rates.date.split('-').reverse().join('.'))})` : ''}.</p></header>
      <div class="stats">
        <div class="stat"><span class="lbl">Totalt</span><span class="val">${nok(paid + due)}</span></div>
        <div class="stat ok"><span class="lbl">Betalt</span><span class="val">${nok(paid)}</span></div>
        <div class="stat warn"><span class="lbl">Gjenstår</span><span class="val">${nok(due)}</span></div>
      </div>
      <div class="table-wrap"><table class="budget">
        <thead><tr><th scope="col">Hva</th><th scope="col" class="num">Kroner</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td><button type="button" class="link-btn" data-goto="${esc(r.it.id)}">${esc(r.it.title)}</button><small>${r.it.date ? esc(fmtShort(r.it.date)) : ''}</small><span class="pill ${r.c.paid ? 'ok' : 'warn'}">${r.c.paid ? 'Betalt' : r.c.paidAmount ? `Delvis betalt: ${esc(nokOf(r.c, r.c.paidAmount))}` : esc(r.c.note || 'Ikke betalt')}</span>${!r.c.paid && r.c.paidAmount && r.c.note ? `<small>${esc(r.c.note)}</small>` : ''}${r.c.paid && r.c.note ? `<small>${esc(r.c.note)}</small>` : ''}</td>
          <td class="num">${r.nok != null ? `<strong>${esc(nok(r.nok))}</strong>` : esc(r.c.text || '–')}${r.c.amount != null && r.c.currency !== 'NOK' ? `<small class="orig">${esc(C.fmtMoney(r.c.amount, r.c.currency))}</small>` : ''}</td>
        </tr>`).join('')}</tbody>
      </table></div>
      ${unknown.length ? `<p class="hint">Uten beløp: ${unknown.map((r) => esc(r.it.title)).join(', ')}.</p>` : ''}
      ${noCost.length ? `<p class="hint">Uten pris i planen: ${noCost.map((it) => esc(it.title)).join(', ')}.</p>` : ''}
      <p class="hint">${rates ? `Alle priser er regnet om til kroner med kursen fra ${esc(rates.source || 'Norges Bank')} per <strong>${esc(rates.date.split('-').reverse().join('.'))}</strong>: ${Object.entries(rates.toNOK || {}).map(([c, v]) => `1 ${esc(c)} = ${esc(String(v).replace('.', ','))} kr`).join(' · ')}. EuroBonus-poeng står som poeng i notatet.` : 'Ingen kurser i planen.'} Tips, mat og transport kommer i tillegg.</p>
    </div>`;
  }

  // ---------- Nyttig ----------
  const PHRASES = [
    ['Hola / Buenos días', 'Hei / God morgen'],
    ['Por favor · Gracias · De nada', 'Vær så snill · Takk · Bare hyggelig'],
    ['Una mesa para dos, por favor', 'Et bord for to'],
    ['Tengo una reservación a nombre de …', 'Jeg har et bord/rom på navnet …'],
    ['La cuenta, por favor', 'Regningen, takk'],
    ['¿Acepta tarjeta?', 'Tar dere kort?'],
    ['¿Cuánto cuesta?', 'Hva koster det?'],
    ['¿Dónde está el baño?', 'Hvor er toalettet?'],
    ['¿Pica mucho? · Sin picante, por favor', 'Er det sterkt? · Uten chili'],
    ['Agua sin gas / con gas', 'Vann uten / med kullsyre'],
    ['Soy alérgico/alérgica a …', 'Jeg er allergisk mot …'],
    ['¿Me puede pedir un taxi?', 'Kan du bestille en taxi til meg?'],
    ['Lléveme a esta dirección, por favor', 'Kjør meg til denne adressen'],
    ['No hablo mucho español', 'Jeg snakker lite spansk'],
    ['¡Salud!', 'Skål!'],
  ];
  function renderUseful() {
    const embassy = { name: 'Embajada de Noruega', addr: 'Boulevard de los Virreyes 1460, Lomas de Chapultepec V Sección, 11000 Ciudad de México' };
    const theme = store.get(KEY.theme, 'auto');
    const tiles = store.get(KEY.tiles, null);
    const webcal = APP_URL.replace(/^https:/, 'webcal:') + 'kalender.ics';
    $('view-nyttig').innerHTML = `<div class="page">
      ${subnav('nyttig')}<header class="page-head"><h1 class="sr">Nyttig</h1></header>
      <section class="panel emergency">
        <h2>Nødnummer</h2>
        <a class="big-call" href="tel:911">911</a>
        <p>Politi, ambulanse og brann i hele Mexico. Gratis fra alle telefoner.</p>
      </section>
      <section class="panel">
        <h2>Norges ambassade i Mexico by</h2>
        <p>${esc(embassy.addr)}</p>
        <div class="actions">
          <a href="${esc('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Embajada de Noruega, ' + embassy.addr))}" target="_blank" rel="noopener">${ico('map')}Google Maps</a>
          <button type="button" data-driver-raw='${esc(JSON.stringify(embassy))}'>${ico('taxi')}Vis til sjåføren</button>
          <a href="https://www.norway.no/es/mexico/" target="_blank" rel="noopener">${ico('link')}norway.no</a>
        </div>
        <p class="hint">Telefon og åpningstider står på ambassadens side. Utenfor åpningstid svarer UDs operative senter døgnet rundt: se <a href="https://www.regjeringen.no/no/tema/utenrikssaker/reiseinformasjon/id2414034/" target="_blank" rel="noopener">reiseinformasjon på regjeringen.no</a>.</p>
      </section>
      <section class="panel">
        <h2>Klokka</h2>
        <div class="clocks-big" id="clocks-big"></div>
        <p class="hint">Mexico by, Oaxaca og Puerto Escondido er på UTC−6 hele året (ingen sommertid). Norge er UTC+1 til 28. mars, altså 7 timer foran.</p>
      </section>
      <details class="panel fold">
        <summary><h2>Hva betyr fargene?</h2></summary>
        ${legendHtml()}
      </details>
      <details class="panel fold">
        <summary><h2>Tips og driks</h2></summary>
        <ul class="plain">
          <li><strong>Restaurant:</strong> 10–15 % er vanlig. Sjekk om regningen allerede har «servicio» eller «propina».</li>
          <li><strong>Kafé og bar:</strong> 10 %, eller litt småmynt per drink.</li>
          <li><strong>Hotell:</strong> 20–50 pesos per koffert til pikkoloen, litt per natt til renholdet.</li>
          <li><strong>Taxi og Uber:</strong> ikke forventet, men rund gjerne opp.</li>
          <li><strong>Guider og turer:</strong> 10–15 %.</li>
          <li>Driks gis helst i kontanter (pesos), også når du betaler med kort.</li>
        </ul>
      </details>
      <details class="panel fold">
        <summary><h2>Spanske fraser</h2></summary>
        <dl class="phrases">${PHRASES.map(([es, no]) => `<div><dt lang="es">${esc(es)}</dt><dd>${esc(no)}</dd></div>`).join('')}</dl>
      </details>
      <section class="panel">
        <h2>Kalender</h2>
        <p>Abonner på planen i Kalender-appen. Nye bookinger dukker opp av seg selv.</p>
        <div class="actions">
          <a href="${esc(webcal)}">${ico('cal')}Legg til i kalender</a>
          <a href="kalender.ics" download>${ico('download')}Last ned .ics</a>
        </div>
        <p class="hint">Tidene står i riktig tidssone, så kalenderen viser dem i den tiden telefonen står på. Bestillingskoder for fly er ikke med.</p>
      </section>
      <section class="panel">
        <h2>Uten nett</h2>
        <p id="offline-status">${navigator.serviceWorker && navigator.serviceWorker.controller ? 'Appen og planen er lagret på telefonen og virker uten dekning.' : 'Appen lagres på telefonen første gang den åpnes med nett.'}</p>
        <p>Kartet trenger nett, men du kan laste ned kartet for stedene dere skal til på forhånd (ca. 30 MB). Gjør det på wifi.</p>
        <div class="actions"><button type="button" id="dl-tiles">${ico('download')}${tiles ? 'Last ned kartet på nytt' : 'Last ned kartet'}</button></div>
        <p class="hint" id="dl-status">${tiles ? `Sist lastet ned ${esc(new Date(tiles.at).toLocaleDateString('nb-NO'))} (${tiles.n} kartfliser).` : ''}</p>
        <p class="hint">På iPhone: Del → «Legg til på Hjem-skjerm». Da åpnes planen som en egen app.</p>
      </section>
      ${ghPanel()}
      ${aiPanel()}
      <section class="panel">
        <h2>Utseende</h2>
        <div class="seg" role="radiogroup" aria-label="Tema">
          ${[['auto', 'Som telefonen'], ['light', 'Lyst'], ['dark', 'Mørkt']].map(([v, l]) => `<label><input type="radio" name="theme" value="${v}" ${theme === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}
        </div>
      </section>
      <details class="panel fold credits">
        <summary><h2>Kilder</h2></summary>
        <p>Kart: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, data fra © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-bidragsytere</a>. Ruter: OSRM på routing.openstreetmap.de. Vær: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0). Valutakurser: Norges Bank. Kartmotor: MapLibre GL JS.</p>
        <p>Planen ligger i <a href="${REPO}/blob/main/data/plan.json" target="_blank" rel="noopener">data/plan.json</a>. Bookinger legges inn via Claude, idéer rett i appen. Stedsøk: Photon (komoot) og OpenStreetMap Nominatim. Beskrivelser: Wikipedia (CC BY-SA).</p>
      </details>
    </div>`;
    renderBigClocks();
  }
  function renderBigClocks() {
    const el = $('clocks-big');
    if (!el) return;
    const t = now();
    el.innerHTML = [['Mexico', C.MX_TZ], ['Norge', C.HOME_TZ]].map(([n, tz]) => {
      const w = C.wall(t, tz);
      return `<div><span class="lbl">${n}</span><span class="val">${w.time}</span><span class="sub">${esc(fmtShort(w.date))}</span></div>`;
    }).join('');
  }

  // ---------- Last ned kartfliser ----------
  async function downloadTiles() {
    const btn = $('dl-tiles'), status = $('dl-status');
    if (!window.TripMap) { status.textContent = 'Kartmotoren er ikke lastet. Prøv igjen med nett.'; return; }
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) {
      status.textContent = 'Offline-lagring er ikke klar ennå. Last inn siden på nytt og prøv igjen.';
      return;
    }
    btn.disabled = true;
    try {
      const tj = await (await fetch(`${TripMap.OFM}/planet`)).json();
      const tmpl = tj.tiles[0];
      const list = TripMap.tileList(state.model);
      const fonts = [];
      ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic'].forEach((f) => ['0-255', '256-511', '8192-8447'].forEach((r) => fonts.push(`${TripMap.OFM}/fonts/${encodeURIComponent(f)}/${r}.pbf`)));
      const urls = fonts.concat(list.map((k) => { const [z, x, y] = k.split('/'); return tmpl.replace('{z}', z).replace('{x}', x).replace('{y}', y); }));
      let done = 0, failed = 0, bytes = 0;
      const queue = urls.slice();
      const worker = async () => {
        while (queue.length) {
          const u = queue.shift();
          try { const r = await fetch(u); if (!r.ok) throw new Error(); const b = await r.blob(); bytes += b.size; } catch (e) { failed++; }
          done++;
          if (done % 10 === 0 || done === urls.length) status.textContent = `Laster ned … ${done} av ${urls.length} (${(bytes / 1e6).toFixed(1).replace('.', ',')} MB)`;
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      store.set(KEY.tiles, { at: Date.now(), n: urls.length - failed });
      status.textContent = failed ? `Ferdig, men ${failed} av ${urls.length} feilet. Prøv igjen senere.` : `Ferdig: ${urls.length} kartfliser (${(bytes / 1e6).toFixed(1).replace('.', ',')} MB) er lagret.`;
    } catch (e) {
      status.textContent = 'Fikk ikke lastet ned kartet. Er du på nett?';
    }
    btn.disabled = false;
  }

  // ---------- Spør: AI-agent (Claude) ----------
  // Logikken (forespørsel, verktøy, forslag, kostnad) ligger i js/agent.js. Her er samtalen og visningen.
  // Samtalen ligger bare i minnet (forsvinner når appen lukkes). Ingenting lagres i planen uten «Lagre».
  const AG = window.TripAgent;
  const chat = { failedAt: null, msgs: [], view: [], busy: false, ctl: null, places: new Map(), placeNo: 1, linkNo: 1, props: new Map(), propNo: 1, events: [], cost: 0, last: '' };
  const usdNok = () => (state.plan && state.plan.rates && state.plan.rates.toNOK && state.plan.rates.toNOK.USD) || 10;
  const hasAiKey = () => !!(AG && AG.getKey());

  // Kontekst foran hvert spørsmål: når, hvor i turen og hotellet (holdes utenfor systemprompten så den bufres)
  function agentContext() {
    const tz = tzNow();
    const w = C.wall(now(), tz);
    const td = w.date;
    const p = parts(td);
    const r = state.model.range;
    const bits = [`${WD_LONG[p.wd]} ${td} kl. ${w.time} (${tz})`];
    if (r && td < r.start) bits.push(`Turen starter ${r.start}, om ${C.diffDays(td, r.start)} dager.`);
    else if (r && td > r.end) bits.push('Turen er over.');
    else if (r) {
      bits.push(`Dag ${C.diffDays(r.start, td) + 1} av ${C.diffDays(r.start, r.end) + 1} på turen.`);
      const n = state.model.night(td);
      if (n.onPlane) bits.push('I natt: på flyet.');
      else if (n.hotel) bits.push(`I natt: ${n.hotel.title} (id ${n.hotel.id}).`);
      const h = dayPlace(td);
      if (h && h !== n.hotel) bits.push(`Bodde i natt: ${h.title}.`);
    }
    const nx = nextItems().slice(0, 2).map((x) => `${x.it.title} ${x.it.date}${x.it.time ? ` ${x.it.time}` : ''}`);
    if (nx.length) bits.push(`Neste i planen: ${nx.join('; ')}.`);
    if (!canEdit()) bits.push('Telefonen har ingen GitHub-nøkkel, så forslag kan ikke lagres herfra.');
    return `[Nå: ${bits.join(' ')}]`;
  }

  // Svar fra modellen: litt markdown (avsnitt, lister, fet), alt annet som tekst
  // Kildemerker (fra answerParts) står i teksten som \uE000n,m\uE001 og blir små lenker til kildene
  const SRC_RE = /\uE000([\d,]+)\uE001/g;
  function mdLite(t, sources) {
    const cite = (s) => s.replace(SRC_RE, (_, ns) => ns.split(',').map((n) => {
      const so = sources && sources[Number(n) - 1];
      return so ? `<a class="cite" href="${esc(so.url)}" target="_blank" rel="noopener noreferrer" title="${esc(so.title)}">${esc(so.host || 'kilde')}</a>` : '';
    }).join(''));
    const inline = (s) => cite(esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '$1'));
    const out = [];
    let list = null, para = [];
    const flushP = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
    const flushL = () => { if (list) { out.push(`<ul>${list.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`); list = null; } };
    String(t || '').replace(/\r/g, '').split('\n').forEach((ln) => {
      const m = ln.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (m) { flushP(); (list = list || []).push(m[1]); return; }
      if (!ln.trim()) { flushP(); flushL(); return; }
      flushL();
      para.push(ln.replace(/^#+\s*/, ''));
    });
    flushP(); flushL();
    return out.join('');
  }

  const PROP_HEAD = { legg_til: 'Ny', endre: 'Endre', slett: 'Slett' };
  function propHtml(id) {
    const p = chat.props.get(id);
    if (!p) return '';
    const head = p.kind === 'legg_til' ? (p.item.date ? 'Ny avtale i tidslinjen' : 'Ny idé')
      : p.kind === 'slett' ? 'Slette'
      : p.before.date !== p.item.date ? (p.item.date ? 'Legg i tidslinjen' : 'Tilbake til idélista') : 'Endre';
    const t = (p.item || p.before).type;
    const show = (r, v) => (r.key === 'date' && C.isDate(v) ? cap(fmtShort(v)) : v);
    const rows = p.rows.filter((r) => !(p.kind === 'legg_til' && r.key === 'title')).map((r) => `<div><dt>${esc(r.label)}</dt><dd>${r.before ? `<del>${esc(show(r, r.before))}</del> ` : ''}<span>${esc(show(r, r.after) || '(tomt)')}</span></dd></div>`).join('');
    let foot;
    if (p.state === 'lagret') {
      const it = p.item;
      foot = `<p class="prop-done">${ico('check')}<span>${p.kind === 'slett' ? 'Slettet.' : 'Lagret.'}</span>${it && it.date ? `<button type="button" class="link-btn inline" data-goto="${esc(it.id)}">Vis i planen</button>` : it ? '<button type="button" class="link-btn inline" data-tab-target="ideer">Vis idéene</button>' : ''}</p>`;
    } else if (p.state === 'avvist') foot = '<p class="prop-done muted">Avvist. Ingenting er endret.</p>';
    else if (!canEdit()) foot = `<p class="hint">Kan ikke lagres fra denne telefonen. <button type="button" class="link-btn inline" data-tab-target="nyttig" data-scroll="gh-panel">Legg inn GitHub-nøkkel</button></p><div class="prop-btns"><button type="button" class="btn-soft" data-prop-no="${id}">Avvis</button></div>`;
    else foot = `<div class="prop-btns">
        <button type="button" class="btn-soft" data-prop-no="${id}" ${p.state === 'lagrer' ? 'disabled' : ''}>Avvis</button>
        <button type="button" class="btn-main${p.kind === 'slett' ? ' danger' : ''}" data-prop-ok="${id}" ${p.state === 'lagrer' ? 'disabled' : ''}>${p.state === 'lagrer' ? 'Lagrer …' : p.kind === 'slett' ? `${ico('trash')}Slett …` : `${ico('check')}Lagre`}</button>
      </div>`;
    return `<div class="prop t-${esc(t)}" data-prop="${id}">
      <p class="prop-head">${ico(C.TYPES[t] ? t : 'annet')}<span>Forslag: ${esc(head)}</span></p>
      <p class="prop-title">${esc(p.title)}</p>
      ${p.kind === 'slett' ? `<p class="hint">Slettes fra planen for alle.</p>` : `<dl class="prop-rows">${rows}</dl>`}
      ${foot}
    </div>`;
  }

  function chatLogHtml() {
    if (!chat.view.length) {
      const asks = ['Hva skjer i dag?', 'Når må vi dra til flyplassen neste gang?', 'Foreslå en god kafé nær hotellet'];
      return `<div class="chat-intro">
        <p>Spør om turen: tider, adresser, hva dere gjør i dag, eller be om forslag. Claude kan også foreslå endringer i idéene, men ingenting lagres før du trykker «Lagre».</p>
        <div class="chat-asks">${asks.map((q) => `<button type="button" class="ask" data-chat-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      </div>`;
    }
    return chat.view.map((v) => {
      if (v.kind === 'user') return `<div class="msg me"><p>${esc(v.text).replace(/\n/g, '<br>')}</p></div>`;
      if (v.kind === 'bot') {
        const src = v.sources && v.sources.length ? `<details class="msg-src"><summary>Kilder (${v.sources.length})</summary><ol>${v.sources.map((so) => `<li><a href="${esc(so.url)}" target="_blank" rel="noopener noreferrer">${esc(so.title)}</a> <span>${esc(so.host)}</span></li>`).join('')}</ol></details>` : '';
        const meta = [v.cost != null ? `ca. ${esc(AG.fmtCost(v.cost, usdNok()))}` : '', v.searches ? `${v.searches} nettsøk` : ''].filter(Boolean).join(' · ');
        const btn = v.btn ? `<p class="msg-btn"><button type="button" class="link-btn inline" data-tab-target="${esc(v.btn.tab)}">${esc(v.btn.label)}</button></p>` : '';
        return `<div class="msg bot">${mdLite(v.text, v.sources)}${btn}${src}${meta ? `<p class="msg-cost">${meta}</p>` : ''}</div>`;
      }
      if (v.kind === 'note') return `<p class="msg-note">${ico(v.icon || 'search')}<span>${esc(v.text)}</span></p>`;
      if (v.kind === 'prop') return propHtml(v.id);
      if (v.kind === 'lprop') return linkPropHtml(v.id);
      if (v.kind === 'error') return `<div class="msg err" role="alert">${esc(v.text).split(/\n{2,}/).map((t) => `<p>${t.replace(/\n/g, '<br>')}</p>`).join('')}${v.webOff && AG.getWeb() ? `<button type="button" class="link-btn inline" data-web-off>Slå av nettsøk og prøv igjen</button>` : v.retry ? `<button type="button" class="link-btn inline" data-chat-retry>Prøv igjen</button>` : ''}</div>`;
      return '';
    }).join('') + (chat.busy ? `<div class="msg bot typing" aria-label="Claude skriver"><span></span><span></span><span></span></div>` : '');
  }
  function renderLog(scroll) {
    const log = $('chat-log');
    if (!log) return;
    log.innerHTML = chatLogHtml();
    const b = $('chat-send');
    if (b) {
      b.innerHTML = chat.busy ? ico('stop') : ico('send');
      b.setAttribute('aria-label', chat.busy ? 'Stopp' : 'Send');
      b.classList.toggle('is-stop', chat.busy);
    }
    const sum = $('chat-sum');
    if (sum) { sum.textContent = chat.cost ? ` · ca. ${AG.fmtCost(chat.cost, usdNok())}` : ''; sum.title = chat.cost ? 'Denne økten' : ''; }
    const nw = $('chat-new');
    if (nw) nw.hidden = !chat.view.length;
    if (scroll !== false) requestAnimationFrame(() => { const last = log.lastElementChild; if (last) last.scrollIntoView({ block: 'end', behavior: reduced() ? 'auto' : 'smooth' }); });
  }

  function renderChat() {
    const box = $('view-sporsmal');
    if (!box || !AG) return;
    if (!hasAiKey()) {
      box.innerHTML = `<div class="page">
        <header class="page-head"><h1>Spør</h1><p>Still spørsmål om turen til Claude, en AI-assistent som kjenner hele planen.</p></header>
        <section class="panel">
          <h2>${ico('key')} Legg inn API-nøkkel</h2>
          <p>Claude trenger en API-nøkkel fra Anthropic. Den legges inn én gang per telefon og lagres bare her. Hvert spørsmål koster litt (som regel under 1 øre, ca. 10–35 øre når Claude søker på nettet).</p>
          <form id="ai-form" class="idea-form" autocomplete="off">
            <label class="field"><span>API-nøkkel</span><input name="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…" required></label>
            <div class="actions"><button type="submit" class="primary">${ico('check')}Lagre nøkkelen</button></div>
          </form>
          <p class="hint" id="ai-status" aria-live="polite"></p>
          <p class="hint">Slik lager du nøkkelen: se <a href="${REPO}#spør-claude-api-nøkkel" target="_blank" rel="noopener">veiledningen i README</a>. Nøkkelen sendes bare til api.anthropic.com.</p>
        </section>
      </div>`;
      return;
    }
    if (!$('chat-log')) {
      const m = AG.MODELS[AG.getModel()];
      box.innerHTML = `<div class="chat">
        <header class="chat-head">
          <h1>Spør</h1>
          <button type="button" class="link-btn" id="chat-new" hidden>${ico('plus')}Ny samtale</button>
        </header>
        <div class="chat-log" id="chat-log" aria-live="polite"></div>
        <p class="chat-foot hint"><span class="cf-txt"><span id="chat-model" title="${esc(m.name)}">${esc(m.label)}${AG.getWeb() ? ' · nettsøk på' : ''}</span><span id="chat-sum"></span></span><button type="button" class="link-btn inline" data-tab-target="nyttig" data-scroll="ai-panel">Innstillinger</button></p>
        <form id="chat-form" class="chat-form" autocomplete="off">
          <label class="sr" for="chat-q">Spørsmål</label>
          <textarea id="chat-q" name="q" rows="1" maxlength="2000" placeholder="Spør om turen …" enterkeyhint="send"></textarea>
          <button type="submit" id="chat-send" class="chat-send" aria-label="Send">${ico('send')}</button>
        </form>
      </div>`;
    } else {
      const m = AG.MODELS[AG.getModel()];
      { const cm = $('chat-model'); cm.textContent = `${m.label}${AG.getWeb() ? ' · nettsøk på' : ''}`; cm.title = m.name; }
    }
    renderLog(false);
  }

  // Søk for modellen: Photon (tåler skrivefeil), ellers Nominatim. Treffene får en sted_id.
  async function toolSearch(input) {
    const q = String((input && input.sporring) || '').trim();
    if (q.length < 2) return { text: 'Skriv minst to bokstaver i «sporring».', error: true };
    const cities = tripCities();
    const want = C.fold(String((input && input.naer) || ''));
    let near = want ? cities.find((c) => C.fold(c.name).includes(want) || want.includes(C.fold(c.name))) : null;
    if (!near && !want) {
      const td = today();
      const h = state.model.days.includes(td) ? dayPlace(td) : null;
      if (h) near = { name: cityOf(h), lat: h.lat, lng: h.lng };
    }
    chat.view.push({ kind: 'note', text: `Søker etter «${q}»${near ? ` nær ${near.name}` : ''} …` });
    renderLog();
    // Byen modellen ba om (naer): bare treff innen 40 km teller. Puerto Vallarta er ikke Puerto Escondido.
    const city = near && want;
    const inCity = (arr) => (city ? arr.filter((x) => x.km <= 40) : arr);
    let list = [], far = [], photonOk = false;
    try {
      const res = await timedFetch(C.photonUrl(q, near, 10), 8000);
      if (res.ok) { const all = C.photonResults(await res.json(), near); list = inCity(all); far = all; photonOk = true; }
    } catch (e) { /* prøv Nominatim */ }
    if (!list.length) {
      try { const all = await searchPlaces(q, near); list = inCity(all); far = far.concat(all); } catch (e) {
        if (!photonOk) return { text: navigator.onLine === false ? 'Telefonen er uten nett, så søket virket ikke.' : 'Søket virket ikke akkurat nå.', error: true };
      }
    }
    const info = (x) => ({ ...C.ideaFromOsm(x.r), km: near ? x.km : null });
    const infos = list.slice(0, 5).map(info);
    const inPlan = C.planMatches((state.plan && state.plan.items) || [], q, 3);
    const r = AG.placeResults(infos, chat.placeNo, { inPlan, near: near ? near.name : '', far: city ? far.map(info) : [] });
    chat.placeNo += infos.length;
    r.places.forEach(([id, info]) => chat.places.set(id, info));
    return { text: r.text };
  }
  // Google Maps-lenke: adresse, kategori og nettside fra OSM (Photon) for stedet i lenken. Koordinatene fra lenken
  // beholdes alltid. Først et navnesøk rundt punktet (treff innen 300 m), ellers nærmeste adresse.
  async function linkInfo(link) {
    const pos = { lat: link.lat, lng: link.lng };
    const info = { title: link.name, type: AG.guessType(link.name), place: '', lat: link.lat, lng: link.lng, url: '', note: '', fromLink: true };
    if (link.name) {
      try {
        const res = await timedFetch(C.photonUrl(link.name, pos, 10), 6000);
        const hit = res.ok ? C.photonResults(await res.json(), pos).find((x) => x.km <= 0.3 && C.osmRank(x.r) < 2) : null;
        if (hit) {
          const o = C.ideaFromOsm(hit.r);
          Object.assign(info, { place: o.place, type: o.type || info.type, url: o.url, note: o.note });
        }
      } catch (e) { /* adressen er ikke nødvendig */ }
    }
    if (!info.place) {
      try {
        const res = await timedFetch(`https://photon.komoot.io/reverse?${new URLSearchParams({ lat: link.lat.toFixed(6), lon: link.lng.toFixed(6), limit: '1' })}`, 6000);
        const f = res.ok ? ((await res.json()).features || [])[0] : null;
        const r = f ? C.photonToOsm(f) : null;
        if (r && C.km(pos, { lat: +r.lat, lng: +r.lon }) <= 0.3) info.place = C.osmPlace(r);
      } catch (e) { /* uten adresse */ }
    }
    return info;
  }
  // Leser Google Maps-lenkene i spørsmålet. Gir teksten som sendes til modellen (lenkene byttet ut med
  // korte merker) og beskjeden om hver lenke. Stedene får sted_id gm1, gm2 … så modellen kan bruke dem.
  async function readLinks(q, links, ctl) {
    let text = q;
    const notes = [];
    for (const link of links) {
      let info = null, id = '';
      if (link.short && link.inbox) {
        text = text.split(link.url).join('[Kort Google Maps-lenke: hentes av appen]');
        notes.push(AG.linkNote(link, '', null));
        continue;
      }
      if (!link.short && link.lat != null && link.mexico) {
        id = `gm${chat.linkNo++}`;
        info = await linkInfo(link);
        if (ctl && ctl.signal.aborted) break;
        chat.places.set(id, info);
        chat.view.push({ kind: 'note', icon: 'map', text: `Leste Google Maps-lenken: ${link.name ? `«${link.name}»` : 'uten navn'}${info.place ? `, ${info.place}` : ''}` });
      } else if (!link.short) {
        chat.view.push({ kind: 'note', icon: 'map', text: link.lat != null ? 'Google Maps-lenken peker utenfor Mexico.' : link.name ? `Leste Google Maps-lenken: «${link.name}» (uten plassering)` : 'Fant verken navn eller plassering i Google Maps-lenken.' });
      }
      text = text.split(link.url).join(id ? `[Google Maps-lenke ${id}]` : '[Google Maps-lenke]');
      notes.push(AG.linkNote(link, id, info));
    }
    renderLog();
    return { text, notes };
  }
  // ---------- Lenke-innboksen: korte Google Maps-lenker (maps.app.goo.gl) ----------
  // Nettleseren kan ikke følge omdirigeringen (CORS). Appen skriver lenken til data/lenker.json på main
  // (samme lagring som idéene, med 409-håndtering), og GitHub Action «Lenker» åpner den og skriver et
  // forslag tilbake (status «klar»). Appen spør GitHub hvert 12. sekund (i inntil ca. 3,5 minutter) om
  // oppføringen er klar, og viser da et forslagskort (Spør: i samtalen, Idéer: i et ark) der navn, kategori,
  // adresse, notat og lenke kan rettes før «Lagre». Spørringen stopper når appen er i bakgrunnen eller man
  // er på en annen fane enn Spør og Idéer, og fortsetter når man kommer tilbake. Forslag som ikke ble vist
  // (appen ble lukket), hentes når Spør eller Idéer åpnes neste gang. Ingen kall til Claude og ingen kostnad.
  const LK = window.TripLenker;
  const POLL_FIRST = 25000, POLL_EVERY = 12000, POLL_MAX = 210000;
  const linkJobs = new Map(); // id → { id, note, chat, started }
  let pollTimer = 0, polling = false;
  const pollWanted = () => linkJobs.size > 0 && !document.hidden && (state.tab === 'sporsmal' || state.tab === 'ideer');
  function schedulePoll(ms) {
    clearTimeout(pollTimer);
    pollTimer = linkJobs.size ? setTimeout(pollLinks, ms) : 0;
  }
  function resumePoll() {
    if (linkJobs.size && !pollTimer && !polling && pollWanted()) schedulePoll(800);
  }
  async function sendToInbox(url, hint) {
    const nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    let entry = null;
    await GH.save(GH.getToken(), (doc) => { const r = LK.add(doc, { url, ...hint }, nowIso); entry = r.entry; return r.doc; },
      `Lenke: hent sted fra ${LK.clean(url).replace(/^https:\/\//, '')}\n\nLagret fra appen.`, { path: LK.PATH });
    return entry;
  }
  // Sender én kort lenke. inChat: vis status og svar i Spør (ellers som melding nederst på skjermen).
  async function submitLink(url, hint, inChat) {
    const note = { kind: 'note', icon: 'map', text: 'Sender lenken …' };
    if (inChat) { chat.view.push(note); renderLog(); }
    try {
      const entry = await sendToInbox(url, hint);
      note.text = 'Henter stedet fra lenken … (tar ca. 1–2 minutter)';
      linkJobs.set(entry.id, { id: entry.id, note: inChat ? note : null, chat: inChat, started: Date.now() });
      schedulePoll(POLL_FIRST);
      return entry;
    } catch (e) {
      note.text = 'Fikk ikke sendt lenken.';
      if (inChat) chat.view.push({ kind: 'error', text: `Fikk ikke sendt lenken: ${(e && e.message) || 'ukjent feil'}` });
      else toast(`<span><strong>Fikk ikke sendt lenken.</strong> ${esc((e && e.message) || '')}</span>`, 'error', 9000);
      return null;
    } finally { if (inChat) renderLog(); }
  }
  function linkDone(job, e) {
    const r = e ? LK.resultText(e) : { ok: false, text: 'Det tar lengre tid enn vanlig å hente stedet fra lenken. Forslaget dukker opp her eller under Idéer når det er klart. Ser du det ikke om noen minutter, skriv navnet på stedet og byen i stedet.' };
    if (job.note) job.note.text = !e ? 'Venter fortsatt på lenken …' : e.status === 'feil' ? 'Fikk ikke hentet stedet fra lenken.' : 'Hentet stedet fra lenken.';
    if (e && e.status === 'klar') { showLinkProp(e, job.chat); if (job.chat) renderLog(); return; }
    if (e && e.status === 'ferdig' && e.fantes) chat.events.push(`Stedet i Google Maps-lenken («${e.navn}») fantes fra før [id ${e.ide}].`);
    if (job.chat) {
      chat.view.push(e && e.status === 'feil' ? { kind: 'error', text: r.text } : { kind: 'bot', text: r.text, btn: r.ok ? { tab: 'ideer', label: 'Vis idéene' } : null });
      renderLog();
    } else if (r.ok) toast(`${ico('check')}<span><strong>${esc(r.text)}</strong></span>`, 'ok', 9000);
    else toast(`<span><strong>Fikk ikke hentet stedet fra lenken.</strong> ${esc(e ? e.melding || '' : 'Det tar lengre tid enn vanlig.')} Skriv heller navnet og byen.</span>`, 'error', 12000);
  }
  async function pollLinks() {
    pollTimer = 0;
    if (!linkJobs.size || polling || !pollWanted()) return; // fortsetter i resumePoll
    const token = GH.getToken();
    if (!token) { linkJobs.clear(); return; }
    polling = true;
    try {
      const r = await GH.load(token, { path: LK.PATH });
      inboxCheckedAt = Date.now();
      const done = [];
      for (const job of linkJobs.values()) {
        const e = LK.find(r.plan, job.id);
        if (e && e.status !== 'ny') done.push([job, e]);
        else if (Date.now() - job.started > POLL_MAX) done.push([job, null]);
      }
      done.forEach(([job, e]) => { linkJobs.delete(job.id); linkDone(job, e); });
    } catch (e) { /* nettet eller GitHub: prøv igjen neste runde */ } finally { polling = false; }
    if (linkJobs.size) schedulePoll(POLL_EVERY);
  }

  // ---------- Forslagskortet for en lenke (status «klar») ----------
  // Samme utseende som forslagene i Spør («Forslag: ny idé», Avvis/Lagre), men feltene kan rettes.
  // Lagre: idéen inn i planen (TripGitHub.save med checkAppItem, nekter duplikat), så «ferdig» i innboksen.
  // Avvis: «avvist» i innboksen. Koordinatene kommer alltid fra Action.
  const linkProps = new Map(); // id i innboksen → { id, entry, f, state: ny|lagrer|lagret|avvist, err, where: chat|sheet }
  const linkWaiting = [];      // forslag som venter på at et annet ark lukkes
  let inboxCheckedAt = 0, inboxChecking = false;
  const lpFields = (it) => ({ title: it.title || '', type: it.type || 'annet', place: it.place || '', note: it.note || '', url: it.url || '' });
  const chatReady = () => !!$('chat-log');
  function showLinkProp(e, inChat) {
    if (!e || !e.forslag || linkProps.has(e.id)) return;
    const lp = { id: e.id, entry: e, f: lpFields(e.forslag), state: 'ny', err: '', where: inChat && chatReady() && state.tab === 'sporsmal' ? 'chat' : 'sheet' };
    linkProps.set(e.id, lp);
    if (lp.where === 'chat') { chat.view.push({ kind: 'lprop', id: e.id }); return; }
    linkWaiting.push(e.id);
    showWaitingLink();
  }
  // Ark i Idéer (og i Spør uten API-nøkkel). Står et annet ark åpent (ikke søket der lenken ble sendt), vent.
  function showWaitingLink() {
    const sh = $('sheet');
    if (!linkWaiting.length || (!sh.hidden && (!$('search-results') || sh.querySelector('[data-lprop]')))) return;
    const id = linkWaiting.shift();
    if (!linkProps.has(id)) return;
    openSheet('Forslag fra lenken', linkPropHtml(id));
  }
  function lpCheck(lp) { return LK.proposalItem(lp.entry, lp.f, state.plan); }
  function linkPropHtml(id) {
    const lp = linkProps.get(id);
    if (!lp) return '';
    const e = lp.entry, f = lp.f, fs0 = e.forslag;
    const sub = [e.by, fs0.lat != null ? 'på kartet' : 'ikke på kartet'].filter(Boolean).join(' · ');
    const head = `<p class="prop-head">${ico(C.TYPES[f.type] ? f.type : 'annet')}<span>Forslag: ny idé</span></p>
      <p class="prop-sub">Fra Google Maps-lenken${sub ? ` · ${esc(sub)}` : ''}</p>`;
    if (lp.state === 'lagret' || lp.state === 'avvist') {
      const foot = lp.state === 'lagret'
        ? `<p class="prop-done">${ico('check')}<span>Lagret.</span><button type="button" class="link-btn inline" data-tab-target="ideer">Vis idéene</button></p>`
        : '<p class="prop-done muted">Avvist. Ingenting er lagret.</p>';
      return `<div class="prop t-${esc(f.type)}" data-lprop="${esc(id)}">${head}<p class="prop-title">${esc(f.title)}</p>${foot}</div>`;
    }
    const chk = lpCheck(lp);
    const busy = lp.state === 'lagrer';
    return `<div class="prop lprop t-${esc(f.type)}" data-lprop="${esc(id)}">${head}
      <form class="lprop-form" data-lprop-form="${esc(id)}" novalidate autocomplete="off">
        <p class="prop-warn" data-lprop-dup ${chk.dup ? '' : 'hidden'}>${chk.dup ? lpDupText(chk.dup) : ''}</p>
        <label class="field"><span>Navn</span><input name="title" required maxlength="120" value="${esc(f.title)}"></label>
        <fieldset class="field"><legend>Kategori</legend><div class="seg">${TYPE_CHOICES.map(([v, l]) => `<label><input type="radio" name="type" value="${v}" ${f.type === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
        <label class="field"><span>Adresse</span><input name="place" maxlength="200" value="${esc(f.place)}"></label>
        <label class="field"><span>Beskrivelse og notat</span><textarea name="note" rows="3" maxlength="1500">${esc(f.note)}</textarea></label>
        <label class="field"><span>Lenke <small>(valgfritt)</small></span><input name="url" type="url" inputmode="url" maxlength="500" placeholder="https://" value="${esc(f.url)}"></label>
        <p class="form-err" data-lprop-err role="alert" ${lp.err ? '' : 'hidden'}>${esc(lp.err)}</p>
        ${canEdit() ? `<div class="prop-btns">
          <button type="button" class="btn-soft" data-lprop-no="${esc(id)}" ${busy ? 'disabled' : ''}>Avvis</button>
          <button type="submit" class="btn-main" ${busy || chk.dup ? 'disabled' : ''}>${busy ? 'Lagrer …' : `${ico('check')}Lagre`}</button>
        </div>` : `<p class="hint">Kan ikke lagres fra denne telefonen. <button type="button" class="link-btn inline" data-tab-target="nyttig" data-scroll="gh-panel">Legg inn GitHub-nøkkel</button></p>`}
      </form>
    </div>`;
  }
  const lpDupText = (d) => `«${esc(d.title)}» står allerede i planen (samme navn, under 100 m unna). Det lagres ikke to ganger.`;
  function lpRender(id) {
    const lp = linkProps.get(id);
    if (!lp) return;
    if (lp.where === 'chat') { renderLog(false); return; }
    const el = document.querySelector(`#sheet-body [data-lprop="${CSS.escape(id)}"]`);
    if (el) el.outerHTML = linkPropHtml(id);
  }
  // Mens man skriver: husk verdiene (samtalen tegnes på nytt) og oppdater fargen og duplikatvarselet
  function lpInput(form, t) {
    const lp = linkProps.get(form.dataset.lpropForm);
    if (!lp || !t.name || !(t.name in lp.f)) return;
    if (t.type === 'radio' && !t.checked) return;
    lp.f[t.name] = t.value;
    const card = form.closest('[data-lprop]');
    if (t.name === 'type') {
      card.className = card.className.replace(/\bt-[a-z]+/, `t-${t.value}`);
      const hi = card.querySelector('.prop-head .ico');
      if (hi) hi.outerHTML = ico(C.TYPES[t.value] ? t.value : 'annet');
    }
    const chk = lpCheck(lp);
    const w = form.querySelector('[data-lprop-dup]');
    if (w) { w.hidden = !chk.dup; w.innerHTML = chk.dup ? lpDupText(chk.dup) : ''; }
    const b = form.querySelector('button[type="submit"]');
    if (b && lp.state === 'ny') b.disabled = !!chk.dup;
  }
  // Svar i innboksen (ferdig/avvist). Gjelder bare hvis den fortsatt er «klar». Feil her er ikke farlig:
  // forslaget vises da igjen neste gang, og duplikatsjekken hindrer at det lagres to ganger.
  async function lpAnswer(lp, result, what) {
    const nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    try {
      await GH.save(GH.getToken(), (doc) => LK.answer(doc, lp.id, result, nowIso),
        `Lenke: ${what} «${shortTitle(lp.f.title)}»\n\nLagret fra appen.`, { path: LK.PATH });
    } catch (e) { /* se over */ }
  }
  async function linkPropSave(id) {
    const lp = linkProps.get(id);
    if (!lp || lp.state !== 'ny') return;
    const token = GH.getToken();
    if (!token) return;
    const pre = lpCheck(lp);
    if (pre.errors.length || pre.dup) { lp.err = pre.dup ? '' : pre.errors.join(' '); lpRender(id); return; }
    lp.state = 'lagrer'; lp.err = '';
    lpRender(id);
    let item = null, dup = null;
    try {
      const res = await GH.save(token, (plan) => {
        const r = LK.proposalItem(lp.entry, lp.f, plan);
        if (r.dup) { dup = r.dup; throw new Error(`«${r.dup.title}» står allerede i planen.`); }
        if (r.errors.length) throw new Error(r.errors.join(' '));
        item = r.item;
        return C.applyOp(plan, { kind: 'upsert', item: r.item });
      }, `Idé fra lenke: legg til «${shortTitle(lp.f.title)}»\n\nLagret fra appen.`, {
        onRetry: () => toast('Planen ble endret samtidig. Prøver igjen med den nyeste versjonen …', 'busy', 0),
      });
      store.set(KEY.saved, { at: Date.now(), plan: res.plan });
      applyPlan(res.plan);
      lp.state = 'lagret';
      chat.events.push(`Brukeren lagret stedet fra Google Maps-lenken som idé: «${item.title}» [id ${item.id}].`);
      if (lp.where === 'sheet') { closeSheet(); toast(`${ico('check')}<span><strong>Lagret: ${esc(item.title)}.</strong> Det ligger under Idéer.</span>`, 'ok', 7000); }
      else { $('toast').hidden = true; lpRender(id); }
      lpAnswer(lp, { status: 'ferdig', ide: item.id, navn: item.title, type: item.type }, 'lagret');
    } catch (e) {
      lp.state = 'ny';
      lp.err = dup ? '' : `Ikke lagret: ${(e && e.message) || 'Noe gikk galt.'}`;
      if ($('toast').classList.contains('busy')) $('toast').hidden = true;
      if (dup) {
        // Lagret på en annen telefon i mellomtiden: oppdater planen så varselet vises
        try { const pr = await GH.load(token); if (pr && pr.plan) { store.set(KEY.saved, { at: Date.now(), plan: pr.plan }); applyPlan(pr.plan); } } catch (x) { /* */ }
      }
      lpRender(id);
    } finally { if (lp.where === 'sheet' && lp.state !== 'lagret') setTimeout(showWaitingLink, 0); }
  }
  function linkPropReject(id) {
    const lp = linkProps.get(id);
    if (!lp || lp.state !== 'ny') return;
    lp.state = 'avvist';
    chat.events.push(`Brukeren avviste stedet fra Google Maps-lenken («${lp.f.title}»).`);
    if (lp.where === 'sheet') { closeSheet(); toast('Avvist. Ingenting er lagret.', '', 4000); }
    else lpRender(id);
    lpAnswer(lp, { status: 'avvist' }, 'avvis');
  }
  // Forslag som er klare, men ikke vist (appen ble lukket): hentes når Spør eller Idéer åpnes (høyst hvert minutt)
  async function checkInbox() {
    if (!LK || inboxChecking || !canEdit() || document.hidden || !(state.tab === 'sporsmal' || state.tab === 'ideer')) return;
    if (Date.now() - inboxCheckedAt < 60000) return;
    inboxChecking = true;
    inboxCheckedAt = Date.now();
    try {
      const r = await GH.load(GH.getToken(), { path: LK.PATH });
      const inChat = state.tab === 'sporsmal' && chatReady();
      let added = false;
      LK.list(r.plan).filter((e) => e && e.status === 'klar' && !linkJobs.has(e.id) && !linkProps.has(e.id)).forEach((e) => {
        showLinkProp(e, inChat);
        if (inChat) added = true;
      });
      if (added) renderLog();
    } catch (e) { /* uten nett: neste gang */ } finally { inboxChecking = false; }
  }
  function toolPropose(input) {
    const p = AG.buildProposal(input, state.plan, chat.places);
    if (p.error) return { text: p.error, error: true };
    const id = `p${chat.propNo++}`;
    chat.props.set(id, { ...p, id, state: 'ny' });
    chat.view.push({ kind: 'prop', id });
    const rm = p.remarks && p.remarks.length ? ` ${p.remarks.join(' ')}` : '';
    return { text: `Forslaget (${id}: ${p.kind} «${p.title}», ${p.item ? (p.item.status === 'ide' ? 'idé uten dato' : `planlagt ${p.item.date}`) : 'slettes'}) vises nå for brukeren med knappene «Lagre» og «Avvis». Ingenting er lagret ennå.${rm}${canEdit() ? '' : ' Denne telefonen har ingen GitHub-nøkkel, så det kan ikke lagres herfra – si det kort.'}` };
  }
  async function runTool(u) {
    let r;
    try {
      if (u.name === 'sok_sted') r = await toolSearch(u.input);
      else if (u.name === 'foresla_endring') r = toolPropose(u.input);
      else r = { text: `Ukjent verktøy «${u.name}».`, error: true };
    } catch (e) { r = { text: 'Verktøyet feilet.', error: true }; }
    return { type: 'tool_result', tool_use_id: u.id, content: r.text, ...(r.error ? { is_error: true } : {}) };
  }

  async function chatAsk(text) {
    const q = String(text || '').trim();
    const key = AG.getKey();
    if (!q || chat.busy || !key) return;
    chat.last = q;
    const prevMsgs = chat.msgs;
    const viewBefore = chat.view.length;
    let links = AG.mapsLinks(q);
    chat.view.forEach((v) => { if (v.retry) v.retry = false; });
    chat.view.push({ kind: 'user', text: q });
    chat.busy = true;
    chat.ctl = new AbortController();
    renderLog();
    const ctl = chat.ctl;
    // Korte lenker: til lenke-innboksen (GitHub Action åpner dem). Uten GitHub-nøkkel: fast svar.
    // Er det bare korte lenker i meldingen, kalles ikke Claude.
    const shorts = links.filter((l) => l.short);
    if (shorts.length && canEdit()) {
      const hint = LK.hints(q, tripCities());
      const seen = new Set();
      for (const l of shorts) {
        const u = LK.clean(l.url);
        l.inbox = true;
        if (u && !seen.has(u)) { seen.add(u); await submitLink(l.url, hint, true); }
      }
      if (links.every((l) => l.short)) {
        Object.assign(chat, { busy: false, ctl: null });
        renderLog();
        return;
      }
    } else if (AG.shortOnly(links)) {
      chat.view.push({ kind: 'bot', text: AG.SHORT_LINK_MSG });
      Object.assign(chat, { busy: false, ctl: null });
      renderLog();
      return;
    }
    // Google Maps-lenker leses av appen (navn og koordinater), så modellen får det som står i dem
    const lk = links.length && !ctl.signal.aborted ? await readLinks(q, links, ctl) : { text: q, notes: [] };
    if (ctl.signal.aborted) {
      if (chat.ctl !== ctl) return; // ny samtale startet mens lenken ble lest
      Object.assign(chat, { busy: false, ctl: null, failedAt: viewBefore });
      chat.view.push({ kind: 'note', icon: 'stop', text: 'Stoppet.' });
      renderLog();
      return;
    }
    const pre = chat.events.length ? `\n[Siden forrige melding: ${chat.events.join(' ')}]` : '';
    const content = [{ type: 'text', text: agentContext() + pre }, { type: 'text', text: lk.text }, ...(lk.notes.length ? [{ type: 'text', text: lk.notes.join('\n') }] : [])];
    // Verktøyrundene ble avbrutt sist: da ender historikken med verktøysvar; spørsmålet legges i samme melding
    const lastMsg = chat.msgs[chat.msgs.length - 1];
    const msgs = lastMsg && lastMsg.role === 'user'
      ? [...chat.msgs.slice(0, -1), { role: 'user', content: [...lastMsg.content, ...content] }]
      : [...chat.msgs, { role: 'user', content }];
    const web = AG.getWeb();
    chat.msgs = AG.prepareHistory(msgs, undefined, !web);
    let cost = 0, answered = false, searches = 0, pauses = 0;
    const model = AG.getModel();
    // Nettsøk: én rolig statuslinje per søk, oppdatert med søkeordene når de er klare
    let searchNote = null;
    const onEvent = (ev) => {
      if (ev.type === 'search') {
        const text = ev.query ? `Søker på nettet: «${ev.query}» …` : 'Søker på nettet …';
        if (searchNote && !searchNote.done) searchNote.text = text;
        else { searchNote = { kind: 'note', icon: 'search', text }; chat.view.push(searchNote); }
        renderLog();
      } else if (ev.type === 'searched' && searchNote) {
        searchNote.done = true;
        searchNote.text = searchNote.text.replace(/^Søker/, 'Søkte').replace(/ …$/, ev.error ? ` (${AG.searchErrorText(ev.error)})` : '');
        renderLog(false);
      }
    };
    try {
      for (let round = 0; round < AG.LOOP_MAX + AG.PAUSE_MAX; round++) {
        const res = await AG.ask(key, AG.buildRequest({ model, plan: state.plan, messages: chat.msgs, web }), { signal: chat.ctl.signal, onEvent });
        cost += AG.costUSD(res.usage, model);
        searches += AG.searchCount(res.usage);
        if (res.stop_reason === 'refusal') {
          chat.msgs.push({ role: 'assistant', content: [{ type: 'text', text: '(Avslått.)' }] });
          chat.view.push({ kind: 'error', text: 'Claude ville ikke svare på dette. Prøv å spørre på en annen måte.' });
          answered = true;
          break;
        }
        // Svaret lagres uendret (søkeblokker, citations og encrypted_content må sendes tilbake som de kom)
        chat.msgs.push({ role: 'assistant', content: res.content });
        const ap = AG.answerParts(res);
        const txt = ap.parts.map((pt) => pt.text + (pt.src.length ? `\uE000${pt.src.join(',')}\uE001` : '')).join('').trim();
        if (txt.replace(SRC_RE, '').trim()) { chat.view.push({ kind: 'bot', text: txt, sources: ap.sources }); answered = true; }
        // Lang runde med nettsøk: API-et tok pause. Send svaret tilbake uendret, så fortsetter det.
        if (res.stop_reason === 'pause_turn') {
          if (++pauses > AG.PAUSE_MAX) { chat.view.push({ kind: 'error', text: 'Søket tok for lang tid. Spør gjerne mer avgrenset.' }); break; }
          renderLog();
          continue;
        }
        const uses = AG.toolUses(res);
        if (res.stop_reason !== 'tool_use' || !uses.length) {
          if (res.stop_reason === 'max_tokens') chat.view.push({ kind: 'error', text: 'Svaret ble for langt og er kuttet. Spør gjerne mer avgrenset.' });
          break;
        }
        const results = [];
        for (const u of uses) results.push(await runTool(u));
        chat.msgs.push({ role: 'user', content: results });
        renderLog();
      }
      if (!answered && !chat.view.slice(viewBefore).some((v) => v.kind === 'prop')) { chat.failedAt = viewBefore; chat.view.push({ kind: 'error', text: 'Fikk ikke noe svar. Prøv igjen.', retry: true }); }
    } catch (e) {
      // Feil underveis: spørsmålet tas ut av historikken, så det kan sendes på nytt
      chat.msgs = prevMsgs;
      chat.failedAt = viewBefore;
      if (e && e.code === 'abort') chat.view.push({ kind: 'note', icon: 'stop', text: 'Stoppet.' });
      else chat.view.push({ kind: 'error', text: (e && e.message) || 'Noe gikk galt.', retry: !['auth', 'saldo', 'forbidden'].includes(e && e.code), webOff: e && e.code === 'nettsok' });
      if (e && e.code === 'auth') { chat.view.push({ kind: 'note', icon: 'key', text: 'Bytt nøkkel under Mer → Nyttig → Spør Claude.' }); }
    } finally {
      chat.busy = false;
      chat.ctl = null;
      chat.cost += cost;
      if (cost) {
        const lastBot = [...chat.view].reverse().find((v) => v.kind === 'bot');
        if (lastBot && chat.view.indexOf(lastBot) >= viewBefore) { lastBot.cost = cost; lastBot.searches = searches; }
      }
      renderLog();
    }
  }
  function chatReset() {
    if (chat.ctl) chat.ctl.abort();
    // Forslag fra lenker som ikke er besvart, kan hentes igjen (fra innboksen)
    linkProps.forEach((lp, id) => { if (lp.where === 'chat' && lp.state === 'ny') { linkProps.delete(id); inboxCheckedAt = 0; } });
    Object.assign(chat, { msgs: [], view: [], busy: false, ctl: null, places: new Map(), placeNo: 1, linkNo: 1, props: new Map(), propNo: 1, events: [] });
    renderLog();
    const q = $('chat-q');
    if (q) q.focus();
  }
  async function propSave(id) {
    const p = chat.props.get(id);
    if (!p || p.state === 'lagrer' || p.state === 'lagret') return;
    const go = async () => {
      p.state = 'lagrer';
      renderLog(false);
      const ok = await saveOp(p.op, AG.commitMessage(p));
      p.state = ok ? 'lagret' : 'ny';
      if (ok) chat.events.push(`Brukeren lagret forslaget ${id} («${p.title}»).`);
      renderLog(false);
    };
    if (p.kind === 'slett') confirmSheet('Slette?', `«${p.title}» slettes fra planen for alle. Det kan ikke angres i appen.`, 'Slett', go, true);
    else go();
  }
  function propReject(id) {
    const p = chat.props.get(id);
    if (!p || p.state !== 'ny') return;
    p.state = 'avvist';
    chat.events.push(`Brukeren avviste forslaget ${id} («${p.title}»).`);
    renderLog(false);
  }

  // Innstillinger under Mer → Nyttig
  function aiPanel() {
    if (!AG) return '';
    const has = hasAiKey();
    const cur = AG.getModel();
    return `<section class="panel" id="ai-panel">
      <h2>${ico('chat')} Spør Claude</h2>
      ${has ? `<p><strong>API-nøkkelen er lagret på denne telefonen.</strong></p>
        <fieldset class="field"><legend>Modell</legend><div class="seg">${Object.entries(AG.MODELS).map(([k, m]) => `<label><input type="radio" name="ai-model" value="${k}" ${k === cur ? 'checked' : ''}><span>${esc(m.label)}</span></label>`).join('')}</div></fieldset>
        <p class="hint">Rask (${esc(AG.MODELS.rask.name)}) koster som regel under 1 øre per spørsmål. Grundig (${esc(AG.MODELS.grundig.name)}) er rundt 20 ganger dyrere; bruk den for vanskelige spørsmål. Priser fra ${esc(AG.PRICES_DATE)}.</p>
        <fieldset class="field"><legend>Nettsøk</legend><div class="seg"><label><input type="radio" name="ai-web" value="1" ${AG.getWeb() ? 'checked' : ''}><span>På</span></label><label><input type="radio" name="ai-web" value="0" ${AG.getWeb() ? '' : 'checked'}><span>Av</span></label></div></fieldset>
        <p class="hint">Med nettsøk kan Claude sjekke åpningstider og finne nye steder (høyst ${AG.WEB_MAX_USES} søk per spørsmål, ikke Tripadvisor eller Yelp). Hvert søk koster ca. ${esc(AG.fmtCost(AG.WEB_SEARCH_USD, usdNok()))}, pluss litt for å lese resultatene. Kildene vises i svaret.</p>
        <div class="actions"><button type="button" id="ai-test">${ico('check')}Test nøkkelen</button><button type="button" id="ai-remove" class="danger">${ico('trash')}Fjern fra telefonen</button></div>`
      : `<p>Legg inn en API-nøkkel fra Anthropic for å stille spørsmål om turen.</p><div class="actions"><button type="button" data-tab-target="sporsmal">${ico('chat')}Gå til Spør</button></div>`}
      <p class="hint" id="ai-status" aria-live="polite"></p>
    </section>`;
  }
  async function testAiKey(key, status) {
    status.textContent = 'Sjekker nøkkelen …';
    try {
      await AG.checkKey(key);
      status.textContent = 'Nøkkelen virker.';
      return true;
    } catch (e) {
      status.textContent = (e && e.message) || 'Nøkkelen virket ikke.';
      return false;
    }
  }
  async function submitAiKey(f) {
    const key = String(new FormData(f).get('key') || '').trim();
    const status = $('ai-status');
    if (!AG.looksLikeKey(key)) { status.textContent = 'Det ser ikke ut som en API-nøkkel fra Anthropic. Den starter med «sk-ant-». Kopier hele nøkkelen.'; return; }
    const btn = f.querySelector('button');
    btn.disabled = true;
    const ok = await testAiKey(key, status);
    btn.disabled = false;
    if (!ok) return;
    if (!AG.setKey(key)) { status.textContent = 'Fikk ikke lagret nøkkelen på telefonen (privat nettlesing?).'; return; }
    renderChat();
    toast(`${ico('check')}<span>Nøkkelen er lagret. Spør i vei!</span>`, 'ok', 5000);
    const q = $('chat-q');
    if (q) q.focus();
  }

  // ---------- Faner ----------
  const TABS = ['plan', 'ideer', 'huskeliste', 'pakking', 'sporsmal', 'budsjett', 'nyttig'];
  const scrollPos = {}; // husker hvor man var i tidslinjen og idélista
  const GROUP_OF = { huskeliste: 'lister', pakking: 'lister', nyttig: 'mer', budsjett: 'mer' };
  const GROUPS = { lister: [['huskeliste', 'Huskeliste'], ['pakking', 'Pakkeliste']], mer: [['nyttig', 'Nyttig'], ['budsjett', 'Budsjett']] };
  // Delfaner øverst på Lister og Mer
  function subnav(tab) {
    const g = GROUPS[GROUP_OF[tab]];
    return `<div class="subnav" role="tablist">${g.map(([t, l]) => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${l}</button>`).join('')}</div>`;
  }
  function setTab(tab, opt) {
    if (!TABS.includes(tab)) tab = 'plan';
    const prev = state.tab;
    const changed = prev !== tab;
    if (changed) scrollPos[prev] = scrollY();
    state.tab = tab;
    syncMapDay();
    const mapTab = tab === 'plan' || tab === 'ideer';
    TABS.forEach((t) => {
      const v = $(`view-${t}`);
      if (v) v.hidden = t === 'plan' ? !mapTab : t !== tab;
    });
    // Fem faner: Lister = huskeliste + pakkeliste, Mer = nyttig + budsjett. Fanen husker sist brukte side.
    const group = GROUP_OF[tab] || tab;
    document.querySelectorAll('.tabbar [data-tab]').forEach((b) => {
      const g = b.dataset.group || b.dataset.tab;
      const on = g === group;
      if (on && b.dataset.group) b.dataset.tab = tab;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      b.setAttribute('aria-controls', on && b.dataset.group ? `view-${tab}` : b.getAttribute('aria-controls'));
    });
    $('ideas').hidden = tab !== 'ideer';
    document.body.dataset.tab = tab;
    if (tab === 'ideer') renderIdeas();
    if (tab === 'huskeliste') renderTasks();
    if (tab === 'pakking') renderPack();
    if (tab === 'budsjett') renderBudget();
    if (tab === 'nyttig') renderUseful();
    if (tab === 'sporsmal') renderChat();
    resumePoll();
    checkInbox();
    if (!(opt && opt.noHash)) history.replaceState(null, '', tab === 'plan' ? location.pathname + location.search : `#${tab}`);
    if (changed && !(opt && opt.keepScroll)) scrollToY((mapTab && scrollPos[tab]) || 0);
    if (window.TripVP) window.TripVP.measure();
    if (mapTab) {
      if (changed) { state.focusEl = null; observeFocus(); }
      if (state.map) { state.map.resize(); }
      scheduleFocus();
    }
  }
  function gotoItem(id, instant) {
    setTab('plan', { keepScroll: true, noHash: true });
    history.replaceState(null, '', `${location.pathname}${location.search}#${encodeURIComponent(id)}`);
    const find = () => document.querySelector(`#timeline .card[data-id="${CSS.escape(id)}"]`) || document.querySelector(`#timeline [data-id="${CSS.escape(id)}"]`);
    let el = find();
    if (!el && state.day) { state.day = null; syncMapDay(); renderDayNav(); renderTimeline(); el = find(); } // ligger på en annen dag: vis alt
    if (!el) return;
    // Fra budsjettet eller huskelista: vis detaljene med en gang
    if (el.classList.contains('card') && !el.classList.contains('is-open')) toggleCard(el);
    requestAnimationFrame(() => {
      scrollToEl(el, !instant);
      if (dayLocked() && el.dataset.view && el.dataset.view !== 'null') pinFocus(el);
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1600);
    });
  }

  // ---------- Tema ----------
  function isDark() {
    const t = store.get(KEY.theme, 'auto');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function applyTheme() {
    const t = store.get(KEY.theme, 'auto');
    document.documentElement.dataset.theme = t;
    const dark = isDark();
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#3b2a22' : '#5c3b2e'); // = --hero-bg
    if (state.map) state.map.setTheme(dark);
  }

  // ---------- Hendelser ----------
  function bind() {
    document.addEventListener('click', (e) => {
      const t = e.target;
      const tabBtn = t.closest('button[data-tab]');
      if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
      const tt = t.closest('[data-tab-target]');
      if (tt) {
        setTab(tt.dataset.tabTarget);
        if (tt.dataset.scroll) setTimeout(() => { const el = $(tt.dataset.scroll); if (el) el.scrollIntoView({ block: 'start' }); }, 30);
        return;
      }
      // Idéer og arket
      if (t.closest('[data-close-sheet]')) { closeSheet(); return; }
      if (t.closest('[data-legend]')) { openSheet('Hva betyr fargene?', legendHtml()); return; }
      if (t.closest('[data-new-idea]')) { newIdea(); return; }
      const ie = t.closest('[data-idea-when]'); if (ie) { openWhen(ie.dataset.ideaWhen); return; }
      const ib = t.closest('[data-idea-back]'); if (ib) { moveBack(ib.dataset.ideaBack); return; }
      const ied = t.closest('[data-idea-edit]'); if (ied) { editIdea(ied.dataset.ideaEdit); return; }
      const idl = t.closest('[data-idea-del]'); if (idl) { deleteIdea(idl.dataset.ideaDel); return; }
      if (t.closest('[data-confirm]')) { const fn = confirmFn; confirmFn = null; if (fn) fn(); return; }
      const pk = t.closest('[data-pick]'); if (pk) { pickResult(+pk.dataset.pick); return; }
      const sgo = t.closest('[data-sg]'); if (sgo) { chooseSuggest(+sgo.dataset.sg); return; }
      if (t.closest('[data-manual]')) {
        const q = $('idea-search') ? String(new FormData($('idea-search')).get('q') || '').trim() : '';
        openIdeaForm(draft && draft.id ? draft : { title: q, type: 'aktivitet', place: '', lat: null, lng: null, url: '', note: '' }, !(draft && draft.id));
        return;
      }
      if (t.closest('[data-research]')) {
        const form = $('idea-form');
        if (form) draft = readForm(form);
        openSearch(draft && draft.title, { edit: draft && draft.id ? draft : null });
        return;
      }
      if (t.closest('[data-pos-clear]')) {
        const form = $('idea-form');
        if (form) { draft = { ...readForm(form), lat: null, lng: null }; openIdeaForm(draft, !draft.id); }
        return;
      }
      const ic = t.closest('[data-idea-cat]');
      if (ic) { store.set(KEY.ideaCat, ic.dataset.ideaCat); renderIdeas(); state.focusEl = null; scrollToY(0); scheduleFocus(); return; }
      if (t.closest('#idea-locate')) { locate(); return; }
      const icy = t.closest('[data-idea-city]');
      if (icy) { setIdeaCity(icy.dataset.ideaCity); renderIdeas(); state.focusEl = null; scrollToY(0); scheduleFocus(); return; }
      if (t.closest('#map-handle')) { if (!drag.moved) setBigMap(!document.body.classList.contains('map-big')); drag.moved = false; return; }
      if (t.closest('#map-full')) { setFullMap(!document.body.classList.contains('map-full')); return; }
      // Spør
      const ca = t.closest('[data-chat-ask]'); if (ca) { chatAsk(ca.dataset.chatAsk); return; }
      if (t.closest('[data-web-off]')) { if (chat.busy) return; AG.setWeb(false); renderChat(); if (chat.failedAt != null) chat.view.length = chat.failedAt; chatAsk(chat.last); return; }
      if (t.closest('[data-chat-retry]')) { if (chat.busy) return; if (chat.failedAt != null) chat.view.length = chat.failedAt; chatAsk(chat.last); return; }
      if (t.closest('#chat-new')) { chatReset(); return; }
      const po = t.closest('[data-prop-ok]'); if (po) { propSave(po.dataset.propOk); return; }
      const pn = t.closest('[data-prop-no]'); if (pn) { propReject(pn.dataset.propNo); return; }
      const ln = t.closest('[data-lprop-no]'); if (ln) { linkPropReject(ln.dataset.lpropNo); return; }
      if (t.closest('#ai-test')) { testAiKey(AG.getKey(), $('ai-status')); return; }
      if (t.closest('#ai-remove')) {
        AG.setKey('');
        chatReset();
        renderUseful();
        $('ai-status').textContent = 'API-nøkkelen er fjernet fra denne telefonen. Slett den også på console.anthropic.com hvis telefonen er borte.';
        const v = $('view-sporsmal'); if (v) v.innerHTML = '';
        return;
      }
      if (t.closest('#gh-test')) { testToken(GH.getToken(), $('gh-status')); return; }
      if (t.closest('#gh-remove')) {
        GH.setToken('');
        renderUseful(); renderTimeline();
        $('gh-status').textContent = 'Nøkkelen er fjernet fra denne telefonen. Trekk den også tilbake på github.com hvis telefonen er borte.';
        return;
      }
      const jump = t.closest('[data-jump]');
      if (jump) { jumpTo(jump.dataset.jump); return; }
      const go = t.closest('[data-goto]');
      if (go) { gotoItem(go.dataset.goto); return; }
      const dr = t.closest('[data-driver]');
      if (dr) { const it = state.model.byId.get(dr.dataset.driver); const dest = it && driverTarget(it); if (dest) openDriver(dest); return; }
      const drr = t.closest('[data-driver-raw]');
      if (drr) { openDriver(JSON.parse(drr.dataset.driverRaw)); return; }
      if (t.closest('.dr-close')) { closeDriver(); return; }
      if (t.closest('#dl-tiles')) { downloadTiles(); return; }
      if (t.closest('#pack-reset')) { store.set(KEY.packed, {}); renderPack(); return; }
      // Trykk på et kort eller en linje: vis det på kartet
      const card2 = t.closest('#timeline [data-view], #ideas [data-view]');
      const more = t.closest('.more-btn');
      if (more || (card2 && card2.classList.contains('card') && !t.closest('a, button, .more'))) {
        toggleCard((more || card2).closest('.card'));
      }
      if (card2 && !t.closest('a, button:not(.line):not(.more-btn)')) {
        if (card2.dataset.view !== 'null') {
          pinFocus(card2);
          if (!isWide()) {
            const mp = $('map-pane').getBoundingClientRect();
            if (mp.bottom < 40) $('map-pane').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
          }
        }
      }
    });
    document.addEventListener('keydown', (e) => {
      // Forslagslista i stedssøket (combobox)
      if (e.target && e.target.id === 'search-q') {
        const open = !$('search-suggest').hidden;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!open) onSearchInput(e.target.form); else moveSuggest(e.key === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (e.key === 'Enter' && open && sg.active >= 0) { e.preventDefault(); chooseSuggest(sg.active); return; }
        if (e.key === 'Escape' && open) { e.preventDefault(); closeSuggest(false); return; }
      }
      if (e.target && e.target.id === 'chat-q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); return; }
      if (e.key === 'Escape' && !$('driver').hidden) { closeDriver(); return; }
      if (e.key === 'Escape' && document.body.classList.contains('map-full') && $('sheet').hidden) { setFullMap(false); return; }
      if (e.key === 'Escape' && !$('sheet').hidden) { closeSheet(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-view]')) {
        e.preventDefault();
        toggleCard(e.target);
        if (e.target.closest('#timeline') && e.target.dataset.view !== 'null') pinFocus(e.target);
      }
      // Piltaster i fanelinja
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.closest && e.target.closest('[role="tablist"]')) {
        const bs = [...document.querySelectorAll('.tabbar [data-tab]')];
        const cur = bs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
        const nb = bs[(cur + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length];
        setTab(nb.dataset.tab);
        nb.focus();
      }
    });
    // Tastatur: kartet følger kortet som har fokus (knappen i kortet er eneste tabulatorstopp)
    document.addEventListener('focusin', (e) => {
      const c = e.target.closest && e.target.closest('#timeline .card[data-view], #ideas .card[data-view]');
      if (c && c.dataset.view !== 'null' && c !== state.focusEl) setFocus(c);
    });
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'idea-city') { setIdeaCity(t.value); renderIdeas(); state.focusEl = null; scrollToY(0); scheduleFocus(); return; }
      if (t.dataset.task) {
        const map2 = doneMap();
        if (t.checked) map2[t.dataset.task] = true; else delete map2[t.dataset.task];
        store.set(KEY.done, map2);
        renderTasks(); renderNow(); renderTimeline(); updateBadges();
      } else if (t.dataset.pack) {
        const p = store.get(KEY.packed, {});
        if (t.checked) p[t.dataset.pack] = true; else delete p[t.dataset.pack];
        store.set(KEY.packed, p);
        renderPack();
      } else if (t.name === 'theme') {
        store.set(KEY.theme, t.value);
        applyTheme();
      } else if (t.name === 'near' && t.form && t.form.id === 'idea-search') {
        if (String(new FormData(t.form).get('q') || '').trim().length >= 2) onSearchInput(t.form);
      } else if (t.name === 'ai-web') {
        AG.setWeb(t.value === '1');
        $('ai-status').textContent = AG.getWeb() ? 'Nettsøk er på.' : 'Nettsøk er av. Claude svarer bare ut fra planen og det den vet.';
        if ($('chat-model')) renderChat();
      } else if (t.name === 'ai-model') {
        AG.setModel(t.value);
        const m = AG.MODELS[AG.getModel()];
        $('ai-status').textContent = `Bruker nå ${m.label.toLowerCase()} (${m.name}).`;
        if ($('chat-model')) { const cm = $('chat-model'); cm.textContent = `${m.label}${AG.getWeb() ? ' · nettsøk på' : ''}`; cm.title = m.name; }
      } else if (t.name === 'idea-sort') {
        store.set(KEY.ideaSort, t.value);
        renderIdeas();
      }
    });
    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'search-q') { sg.active = -1; onSearchInput(e.target.form); }
      const lf = e.target && e.target.closest && e.target.closest('[data-lprop-form]');
      if (lf) lpInput(lf, e.target);
      if (e.target && e.target.id === 'chat-q') { const q = e.target; q.style.height = 'auto'; q.style.height = `${Math.min(q.scrollHeight, 160)}px`; }
    });
    document.addEventListener('submit', async (e) => {
      const f = e.target;
      if (f.dataset && f.dataset.lpropForm) { e.preventDefault(); linkPropSave(f.dataset.lpropForm); }
      else if (f.id === 'idea-search') { e.preventDefault(); runSearch(f); }
      else if (f.id === 'idea-form') { e.preventDefault(); submitIdea(f); }
      else if (f.id === 'when-form') { e.preventDefault(); submitWhen(f); }
      else if (f.id === 'ai-form') { e.preventDefault(); submitAiKey(f); }
      else if (f.id === 'chat-form') {
        e.preventDefault();
        if (chat.busy) { if (chat.ctl) chat.ctl.abort(); return; }
        const q = f.elements.q;
        const text = q.value.trim();
        if (!text) return;
        q.value = ''; q.style.height = '';
        chatAsk(text);
      }
      else if (f.id === 'gh-form') {
        e.preventDefault();
        const token = String(new FormData(f).get('token') || '').trim();
        const status = $('gh-status');
        if (!GH.looksLikeToken(token)) { status.textContent = 'Det ser ikke ut som en GitHub-nøkkel. Den starter med «github_pat_». Kopier hele nøkkelen.'; return; }
        f.querySelector('button').disabled = true;
        const ok = await testToken(token, status);
        f.querySelector('button').disabled = false;
        if (!ok) return;
        if (!GH.setToken(token)) { status.textContent = 'Fikk ikke lagret nøkkelen på telefonen (privat nettlesing?).'; return; }
        const msg = status.textContent;
        renderUseful(); renderTimeline();
        $('gh-status').textContent = `Lagret. ${msg}`;
        refreshFromGitHub(true);
      }
    });
    $('main').addEventListener('scroll', scheduleFocus, { passive: true });
    bindMapHandle();
    // Tilbake-knappen (Android) lukker fullskjermkartet
    window.addEventListener('popstate', () => { if (document.body.classList.contains('map-full')) setFullMap(false, true); });
    $('map-pane').addEventListener('transitionend', (e) => { if (e.target === $('map-pane') && e.propertyName === 'height') mapSized(); });
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { observeFocus(); if (state.map) state.map.resize(); scheduleFocus(); }, 200); });
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    window.addEventListener('hashchange', () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (state.model.byId.has(h)) gotoItem(h);
      else setTab(h || 'plan', { noHash: true });
    });
    setInterval(() => { renderBigClocks(); renderNow(); }, 30000);
    const onFront = () => { renderNow(); renderDayNav(); autoPickDay(false); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { onFront(); refreshFromGitHub(false); resumePoll(); checkInbox(); } });
    window.addEventListener('pageshow', (e) => { if (e.persisted) onFront(); });
  }
  function updateBadges() {
    const n = state.model.items.filter((it) => it.type === 'oppgave' && ['is-overdue', 'is-urgent'].includes(deadlineClass(it))).length;
    const b = document.querySelector('#tab-lister .tab-badge');
    if (b) { b.textContent = n || ''; b.hidden = !n; }
  }

  // ---------- Oppstart ----------
  async function getJSON(url, fallback) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (fallback !== undefined) return fallback;
      throw e;
    }
  }
  async function start() {
    applyTheme();
    bind();
    syncMapButtons();
    let plan, airports, routes, klima;
    try {
      [plan, airports, routes, klima] = await Promise.all([
        getJSON('data/plan.json'),
        getJSON('data/airports.json', {}),
        getJSON('data/routes.json', { routes: {} }),
        getJSON('data/klima.json', { places: {} }),
      ]);
    } catch (err) {
      $('timeline').innerHTML = `<div class="empty error"><h2>Klarte ikke å lese planen</h2><p>Fikk ikke lastet <code>data/plan.json</code> (${esc(err.message)}). Sjekk nettforbindelsen, eller at filen er gyldig JSON.</p></div>`;
      return;
    }
    // Nettopp lagret fra denne telefonen? Siden (GitHub Pages) kan bruke noen minutter på å vise endringen.
    const saved = store.get(KEY.saved, null);
    if (saved && saved.plan && Date.now() - saved.at < 20 * 60000) plan = saved.plan;
    else if (saved) store.set(KEY.saved, null);
    state.plan = plan;
    state.planText = C.planText(plan);
    state.airports = airports || {};
    state.model = C.build(plan, airports);
    state.routes = (routes && routes.routes) || {};
    state.klima = (klima && klima.places) || {};
    // v55: under turen er dagens dag valgt fra start (tidslinjen og kartet viser bare i dag)
    const td = today();
    state.autoDay = td;
    if (state.model.days.includes(td)) state.day = td;
    renderHero();
    renderDayNav();
    renderTimeline();
    updateBadges();
    const hash = location.hash.slice(1);
    if (TABS.includes(hash)) setTab(hash, { noHash: true });
    else {
      setTab('plan', { noHash: true });
      // Lenke til en oppføring (#id): gå dit (ligger den på en annen dag, vises hele turen). Ellers: dagens dag.
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      if (hash && state.model.byId.has(decodeURIComponent(hash))) requestAnimationFrame(() => gotoItem(decodeURIComponent(hash), true));
      else if (state.day) requestAnimationFrame(() => setDay(td));
    }
    // Kartet lastes etter at tidslinjen er tegnet
    const loadMap = () => initMap().then(() => setTimeout(pickFocus, 50));
    if (window.maplibregl) loadMap();
    else window.addEventListener('load', loadMap, { once: true });
    loadWeather();
    setTimeout(pickFocus, 120);
    refreshFromGitHub(true);
  }

  // ---------- Kartstørrelse på mobil: lite (standard), stort, fullskjerm ----------
  // Lite/stort huskes på telefonen. Fullskjerm legges over alt og lukkes med ✕, Esc eller tilbake-knappen.
  const drag = { id: null, y0: 0, h0: 0, moved: false, raf: 0 };
  function syncMapButtons() {
    const big = document.body.classList.contains('map-big'), full = document.body.classList.contains('map-full');
    const h = $('map-handle'), f = $('map-full');
    h.setAttribute('aria-expanded', String(big));
    h.setAttribute('aria-label', big ? 'Mindre kart' : 'Større kart');
    f.setAttribute('aria-expanded', String(full));
    f.setAttribute('aria-label', full ? 'Lukk fullskjermkartet' : 'Vis kartet i fullskjerm');
  }
  // Etter at kartet har fått ny størrelse: tegn det på nytt og vis det samme stedet med riktig utsnitt
  let sizedTimer = 0;
  function mapSized() {
    clearTimeout(sizedTimer);
    if (state.map) state.map.resize();
    state.holdFocus = Math.max(state.holdFocus || 0, performance.now() + 300);
    observeFocus();
    if (state.map && state.map.view) { const v = state.map.view; state.map.show({ ...v, _r: Date.now() }); }
  }
  function setBigMap(on) {
    $('map-pane').style.height = '';
    state.holdFocus = performance.now() + 900;
    document.body.classList.toggle('map-big', on);
    syncMapButtons();
    store.set(KEY.bigMap, on);
    // MapLibre følger størrelsen selv underveis (reservekartet får hjelp); utsnittet settes når overgangen er ferdig
    clearTimeout(sizedTimer);
    sizedTimer = setTimeout(mapSized, reduced() ? 0 : 400);
    if (state.map && state.map.lite && !reduced()) {
      const t0 = performance.now();
      const step = (now) => { state.map.resize(); if (now - t0 < 300) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }
  function setFullMap(on, fromHistory) {
    const body = document.body;
    if (on === body.classList.contains('map-full')) return;
    state.holdFocus = performance.now() + 600;
    if (on) {
      state.dockH = $('map-pane').offsetHeight;
      body.classList.add('map-full');
      // Alt bak kartet er utenfor rekkevidde for tastatur og skjermleser mens det er åpent
      document.querySelectorAll('#hero, #view-plan > .list, #day-nav, #tabbar, .skip').forEach((el) => { el.inert = true; });
      if (!fromHistory) history.pushState({ mapFull: true }, '');
      $('map-full').focus();
    } else {
      body.classList.remove('map-full');
      document.querySelectorAll('[inert]').forEach((el) => { el.inert = false; });
      if (!fromHistory && history.state && history.state.mapFull) history.back();
      $('map-full').focus();
    }
    syncMapButtons();
    mapSized();
  }
  // Dra i håndtaket: ned = større, opp = mindre. Kartet følger fingeren og legger seg i nærmeste størrelse.
  function bindMapHandle() {
    const h = $('map-handle'), pane = $('map-pane');
    h.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      drag.id = e.pointerId; drag.y0 = e.clientY; drag.h0 = pane.offsetHeight; drag.moved = false;
      h.setPointerCapture(e.pointerId);
    });
    h.addEventListener('pointermove', (e) => {
      if (e.pointerId !== drag.id) return;
      const dy = e.clientY - drag.y0;
      if (!drag.moved && Math.abs(dy) < 8) return;
      drag.moved = true;
      pane.classList.add('is-dragging');
      const max = Math.round(window.innerHeight * 0.75);
      pane.style.height = `${Math.max(90, Math.min(max, drag.h0 + dy))}px`;
      if (!drag.raf) drag.raf = requestAnimationFrame(() => { drag.raf = 0; if (state.map && state.map.lite) state.map.resize(); });
    });
    const end = (e) => {
      if (e.pointerId !== drag.id) return;
      drag.id = null;
      if (!drag.moved) return;
      const dy = e.clientY - drag.y0;
      const big = document.body.classList.contains('map-big');
      pane.classList.remove('is-dragging');
      // Ruta animeres fra der fingeren slapp til riktig størrelse
      void pane.offsetHeight;
      const want = Math.abs(dy) < 24 ? big : dy > 0;
      setBigMap(want);
      // Klikket som kommer etter at man slipper, skal ikke bytte størrelse igjen
      setTimeout(() => { drag.moved = false; }, 400);
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    // Ny versjon: last siden på nytt én gang når den nye service workeren tar over,
    // så ingen blir sittende med gammel kode. Se etter oppdateringer når appen åpnes igjen.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }

  start();
})();
