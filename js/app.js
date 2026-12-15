/* Mexico-tur: reiseplan med tidslinje og kart.
   Leser data/plan.json. Alle tider er lokal tid på stedet og konverteres aldri. */
'use strict';

(function () {
  // ---------- Konstanter ----------
  const SVG = {
    fly: 'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z',
    hotell: 'M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z',
    restaurant: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
    aktivitet: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    transport: 'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z',
    annet: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
    map: 'M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z',
    link: 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    out: 'M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z',
    land: 'M2.5 19h19v2h-19v-2zm19.57-9.36c-.21-.8-1.04-1.28-1.84-1.06L14.92 10l-6.9-6.43-1.93.51 4.14 7.17-4.97 1.33-1.97-1.54-1.45.39 2.59 4.49s7.12-1.9 16.57-4.43c.81-.23 1.28-1.05 1.07-1.85z',
  };
  const TYPES = {
    fly: 'Fly',
    hotell: 'Hotell',
    restaurant: 'Restaurant',
    aktivitet: 'Aktivitet',
    transport: 'Transport',
    annet: 'Annet',
  };
  const TYPE_KEYS = Object.keys(TYPES);
  const WD_SHORT = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  const WD_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const MON_SHORT = ['jan.', 'feb.', 'mars', 'apr.', 'mai', 'juni', 'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.'];
  const MON_LONG = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
  const STORE_DAY = 'mexico-tur:dag';
  const MEXICO = { center: [23.6, -102.5], zoom: 4 };
  const REPO = 'https://github.com/B1Lars1/mexico-tur';

  const $ = (id) => document.getElementById(id);
  const ico = (name, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[name]}"/></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Dato og tid (ingen tidssonekonvertering) ----------
  const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  function utc(s) {
    const m = DATE_RE.exec(s || '');
    if (!m) return NaN;
    const y = +m[1], mo = +m[2], d = +m[3];
    const t = Date.UTC(y, mo - 1, d);
    const dt = new Date(t);
    return dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? t : NaN;
  }
  const isDate = (s) => !isNaN(utc(s));
  const isTime = (s) => TIME_RE.test(s || '');
  const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const parts = (s) => { const d = new Date(utc(s)); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; };
  const fmtShort = (s) => { const p = parts(s); return `${WD_SHORT[p.wd]} ${p.d}. ${MON_SHORT[p.m]}`; };
  const fmtLong = (s) => { const p = parts(s); return `${WD_LONG[p.wd]} ${p.d}. ${MON_LONG[p.m]}`; };
  const pad = (n) => String(n).padStart(2, '0');
  function nowLocal() {
    const n = new Date();
    return { date: `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`, time: `${pad(n.getHours())}:${pad(n.getMinutes())}` };
  }
  function fmtRange(a, b) {
    const pa = parts(a), pb = parts(b);
    if (a === b) return `${pa.d}. ${MON_LONG[pa.m]} ${pa.y}`;
    if (pa.y === pb.y && pa.m === pb.m) return `${pa.d}.–${pb.d}. ${MON_LONG[pb.m]} ${pb.y}`;
    if (pa.y === pb.y) return `${pa.d}. ${MON_LONG[pa.m]} – ${pb.d}. ${MON_LONG[pb.m]} ${pb.y}`;
    return `${pa.d}. ${MON_LONG[pa.m]} ${pa.y} – ${pb.d}. ${MON_LONG[pb.m]} ${pb.y}`;
  }
  function relDay(d) {
    const t = nowLocal().date;
    const n = diffDays(t, d);
    if (n === 0) return 'i dag';
    if (n === 1) return 'i morgen';
    return fmtShort(d);
  }

  // ---------- Avstand ----------
  function km(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function fmtDist(k) {
    if (k < 1) return `${Math.max(10, Math.round(k * 100) * 10)} m`;
    if (k < 10) return `${k.toFixed(1).replace('.', ',')} km`;
    return `${Math.round(k).toLocaleString('nb-NO')} km`;
  }

  // ---------- Google Maps ----------
  const gQuery = (it) => (it.hasPos ? `${it.lat},${it.lng}` : [it.title, it.place].filter(Boolean).join(', '));
  const gSearch = (it) => 'https://www.google.com/maps/search/?api=1&query=' + (it.hasPos ? gQuery(it) : encodeURIComponent(gQuery(it)));
  function gRoute(points) {
    const q = (it) => encodeURIComponent(gQuery(it));
    if (!points.length) return null;
    if (points.length === 1) return { url: `https://www.google.com/maps/dir/?api=1&destination=${q(points[0])}`, cut: false };
    const origin = points[0], dest = points[points.length - 1];
    const mid = points.slice(1, -1);
    const way = mid.slice(0, 9);
    let url = `https://www.google.com/maps/dir/?api=1&origin=${q(origin)}&destination=${q(dest)}`;
    if (way.length) url += '&waypoints=' + way.map(q).join('%7C');
    return { url, cut: mid.length > 9 };
  }

  // ---------- Data ----------
  const state = {
    trip: { name: '', start: '', end: '' },
    items: [],
    byId: new Map(),
    hotels: [],
    days: [],
    day: 'all',
    types: new Set(TYPE_KEYS),
    q: '',
    active: null,
  };

  function str(v) { return v == null ? '' : String(v).trim(); }
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function normalize(raw, i) {
    const it = {
      id: str(raw.id) || `punkt-${i + 1}`,
      type: TYPES[raw.type] ? raw.type : 'annet',
      status: raw.status === 'ide' ? 'ide' : 'booket',
      title: str(raw.title) || '(uten tittel)',
      date: isDate(str(raw.date)) ? str(raw.date) : '',
      time: isTime(str(raw.time)) ? str(raw.time) : '',
      end: isDate(str(raw.end)) ? str(raw.end) : '',
      endTime: isTime(str(raw.endTime)) ? str(raw.endTime) : '',
      place: str(raw.place),
      lat: num(raw.lat),
      lng: num(raw.lng),
      ref: str(raw.ref),
      url: /^https?:\/\//i.test(str(raw.url)) ? str(raw.url) : '',
      cost: str(raw.cost),
      note: str(raw.note),
    };
    it.hasPos = it.lat !== null && it.lng !== null && Math.abs(it.lat) <= 90 && Math.abs(it.lng) <= 180 && !(it.lat === 0 && it.lng === 0);
    if (it.end && it.date && it.end < it.date) it.end = '';
    it.search = fold([it.title, it.place, it.note, it.ref, it.cost, TYPES[it.type], it.status === 'ide' ? 'idé' : 'booket'].join(' '));
    return it;
  }
  function fold(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  function load(plan) {
    const trip = plan && typeof plan.trip === 'object' && plan.trip ? plan.trip : {};
    state.trip = { name: str(trip.name), start: isDate(str(trip.start)) ? str(trip.start) : '', end: isDate(str(trip.end)) ? str(trip.end) : '' };
    const raw = Array.isArray(plan && plan.items) ? plan.items : [];
    const seen = new Set();
    state.items = raw.filter((r) => r && typeof r === 'object').map(normalize).map((it) => {
      while (seen.has(it.id)) it.id += '-x';
      seen.add(it.id);
      return it;
    });
    state.byId = new Map(state.items.map((it) => [it.id, it]));
    state.hotels = state.items.filter((it) => it.type === 'hotell' && it.date);
    state.days = computeDays();
  }

  function computeDays() {
    let { start, end } = state.trip;
    const dates = [];
    state.items.forEach((it) => {
      if (it.date) dates.push(it.date);
      if (it.type === 'hotell' && it.end) dates.push(it.end);
    });
    dates.sort();
    if (dates.length) {
      if (!start || dates[0] < start) start = dates[0];
      if (!end || dates[dates.length - 1] > end) end = dates[dates.length - 1];
    }
    if (!start && end) start = end;
    if (start && !end) end = start;
    if (!start) return [];
    const n = Math.min(diffDays(start, end), 180);
    const out = [];
    for (let i = 0; i <= n; i++) out.push(addDays(start, i));
    return out;
  }

  // Turens ytre datoer for nedtelling og dagnummer
  function tripRange() {
    if (!state.days.length) return null;
    return { start: state.trip.start || state.days[0], end: state.trip.end || state.days[state.days.length - 1] };
  }

  // ---------- Hotell og dagens innhold ----------
  const hotelEnd = (h) => (h.end && h.end > h.date ? h.end : addDays(h.date, 1));
  const hotelsForNight = (d) => state.hotels.filter((h) => h.date <= d && d < hotelEnd(h));
  const nightHotel = (d) => { const hs = hotelsForNight(d); return hs.find((h) => h.hasPos) || hs[0] || null; };
  const morningHotel = (d) => nightHotel(addDays(d, -1));

  const END_LABEL = { hotell: 'Utsjekk', fly: 'Ankomst' };

  // Alle oppføringer på dag d, sortert på klokkeslett (uten tid først)
  function dayEntries(d) {
    const list = [];
    state.items.forEach((it) => {
      // Hotellinnsjekk uten klokkeslett sorteres sist på dagen
      if (it.date === d) list.push({ kind: 'item', it, time: it.time, sort: it.time || (it.type === 'hotell' ? '99' : '') });
      else if (it.date && it.end === d && it.date < d) list.push({ kind: 'end', it, time: it.endTime, sort: it.endTime });
    });
    list.sort((a, b) => a.sort.localeCompare(b.sort) || (a.kind === 'end' ? -1 : 0) - (b.kind === 'end' ? -1 : 0) || a.it.title.localeCompare(b.it.title, 'nb'));
    return list;
  }

  // Ruten for en dag: hotellet om morgenen, stoppene i tidsrekkefølge, hotellet om kvelden
  function dayPlan(d) {
    const entries = dayEntries(d);
    const morning = morningHotel(d);
    const night = nightHotel(d);
    const route = [];
    const push = (it) => {
      if (!it.hasPos && !it.place) return;
      const last = route[route.length - 1];
      if (last && (last.id === it.id || (last.hasPos && it.hasPos && last.lat === it.lat && last.lng === it.lng))) return;
      route.push(it);
    };
    if (morning) push(morning);
    let num = 0;
    const numbers = new Map();
    entries.forEach((e) => {
      if (e.kind === 'end' && e.it.type !== 'hotell') return; // slutt på leiebil e.l. er ikke et stopp
      if (e.it.type === 'fly' && e.kind === 'end') return;
      push(e.it);
      if (e.kind === 'item' && e.it.type !== 'hotell' && e.it.hasPos) numbers.set(e.it.id, ++num);
    });
    if (night) push(night);
    // Hvilket hotell gjelder for hver oppføring (for avstand)
    let checkinIdx = night ? entries.findIndex((e) => e.kind === 'item' && e.it.id === night.id) : -1;
    const hotelFor = (idx) => {
      if (morning && night && morning.id !== night.id) return checkinIdx >= 0 && idx < checkinIdx ? morning : night;
      return night || morning;
    };
    const hotelIds = new Set([morning, night].filter(Boolean).map((h) => h.id));
    return { entries, morning, night, route, numbers, hotelFor, hotelIds };
  }

  // ---------- Filter ----------
  function matches(it) {
    if (!state.types.has(it.type)) return false;
    if (!state.q) return true;
    return fold(state.q).split(/\s+/).every((w) => it.search.includes(w));
  }
  const filtering = () => state.q !== '' || state.types.size !== TYPE_KEYS.length;

  // ---------- Kart ----------
  let map = null, layer = null;
  const markers = new Map();

  function initMap() {
    if (!window.L) {
      $('map').innerHTML = '<p style="padding:16px">Kartet kunne ikke lastes. Sjekk nettforbindelsen.</p>';
      return;
    }
    map = L.map('map', { zoomControl: true, tap: true }).setView(MEXICO.center, MEXICO.zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsytere',
    }).addTo(map);
    layer = L.layerGroup().addTo(map);
  }

  function markerIcon(it, opt) {
    const o = opt || {};
    const cls = ['mk', 't-' + it.type];
    let inner;
    let size = 28;
    if (o.hotel) { cls.push('mk-hotel'); inner = 'H'; size = 34; }
    else if (o.num != null) inner = String(o.num);
    else inner = `<svg viewBox="0 0 24 24"><path d="${SVG[it.type]}"/></svg>`;
    if (o.hollow) cls.push('mk-hollow');
    if (o.small) { cls.push('mk-small'); size = 18; inner = ''; }
    return L.divIcon({ className: '', html: `<div class="${cls.join(' ')}" data-mk="${esc(it.id)}">${inner}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
  }

  function popupHtml(it) {
    const when = it.date ? `${fmtShort(it.date)}${it.time ? ' kl. ' + it.time : ''}` : 'Uten dato';
    return `<strong>${esc(it.title)}</strong><span class="pm">${esc(TYPES[it.type])} · ${esc(when)}${it.status === 'ide' ? ' · idé' : ''}</span>${it.place ? `<br>${esc(it.place)}` : ''}`;
  }

  function addMarker(it, opt) {
    if (!it.hasPos || markers.has(it.id)) return null;
    const m = L.marker([it.lat, it.lng], { icon: markerIcon(it, opt), zIndexOffset: (opt && opt.z) || 0, title: it.title, keyboard: true });
    m.bindPopup(popupHtml(it));
    m.on('click', () => highlight(it.id, { fromMap: true }));
    m.addTo(layer);
    markers.set(it.id, m);
    return m;
  }

  function fit(points) {
    if (!map) return;
    let ll = points.filter((p) => p.hasPos).map((p) => [p.lat, p.lng]);
    // Flyplasser utenfor Mexico skal ikke dra kartet ut til hele verden
    const inMx = ll.filter(([a, b]) => a >= 14.3 && a <= 32.8 && b >= -118.5 && b <= -86.5);
    if (inMx.length) ll = inMx;
    if (!ll.length) { map.setView(MEXICO.center, MEXICO.zoom); return; }
    if (ll.length === 1) { map.setView(ll[0], 14); return; }
    map.fitBounds(L.latLngBounds(ll), { padding: [30, 30], maxZoom: 15 });
  }

  function renderMap() {
    if (!map) return;
    layer.clearLayers();
    markers.clear();
    const undated = state.items.filter((it) => !it.date && matches(it));
    const key = [];
    if (state.day === 'all') {
      const dated = state.items.filter((it) => it.date && matches(it));
      dated.filter((it) => it.type === 'hotell').forEach((it) => addMarker(it, { hotel: true, z: 500 }));
      dated.forEach((it) => addMarker(it, {}));
      undated.forEach((it) => addMarker(it, { hollow: true, z: -100 }));
      fit(dated.concat(undated));
      if (dated.some((it) => it.hasPos && it.type === 'hotell')) key.push('H = hotell');
    } else {
      const p = dayPlan(state.day);
      const line = p.route.filter((it) => it.hasPos).map((it) => [it.lat, it.lng]);
      if (line.length > 1) {
        const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        L.polyline(line, { color: dark ? '#8db2ff' : '#0047ab', weight: 3, opacity: .8, dashArray: '8 6', lineCap: 'round', interactive: false }).addTo(layer);
      }
      [p.morning, p.night].forEach((h) => { if (h) addMarker(h, { hotel: true, z: 500 }); });
      p.entries.forEach((e) => {
        if (e.kind !== 'item' || !matches(e.it)) return;
        if (e.it.type === 'hotell') addMarker(e.it, { hotel: true, z: 500 });
        else addMarker(e.it, { num: p.numbers.get(e.it.id), hollow: false, z: 200 });
      });
      undated.forEach((it) => addMarker(it, { hollow: true, small: true, z: -200 }));
      const focus = p.route.concat(p.entries.map((e) => e.it));
      if (focus.some((it) => it.hasPos)) fit(focus);
      else fit(state.items.filter((it) => it.date));
      if (p.numbers.size) key.push('Tallene viser rekkefølgen');
      if (p.morning || p.night) key.push('H = hotell');
    }
    if (undated.some((it) => it.hasPos)) key.push('hule punkter er idéer uten dato');
    $('map-key').textContent = key.length ? key.join(' · ').replace(/^./, (c) => c.toUpperCase()) + '.' : '';
  }

  // ---------- Markering ----------
  function highlight(id, opt) {
    const o = opt || {};
    state.active = id;
    document.querySelectorAll('.is-active').forEach((el) => el.classList.remove('is-active'));
    document.querySelectorAll('.mk-active').forEach((el) => el.classList.remove('mk-active'));
    const cards = document.querySelectorAll(`[data-id="${CSS.escape(id)}"]`);
    cards.forEach((el) => el.classList.add('is-active'));
    const mkEl = document.querySelector(`[data-mk="${CSS.escape(id)}"]`);
    if (mkEl) mkEl.classList.add('mk-active');
    if (o.fromMap) {
      const card = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`) || cards[0];
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const m = markers.get(id);
      if (m && map) {
        map.setView(m.getLatLng(), Math.max(map.getZoom(), 15), { animate: true });
        m.openPopup();
        const r = $('map').getBoundingClientRect();
        const visible = r.bottom > 60 && r.top < window.innerHeight - 60;
        if (!visible) $('map-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  // ---------- Kort ----------
  function badge(it) {
    return `<span class="badge t-${it.type}"><span class="badge-ico"><svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="${SVG[it.type]}"/></svg></span>${esc(TYPES[it.type])}</span>`;
  }

  function metaLine(it) {
    if (it.type === 'fly') {
      if (!it.time && !it.endTime) return '';
      let s = `Avgang ${it.time || '?'} → ankomst ${it.endTime || '?'}`;
      if (it.end && it.date && it.end !== it.date) {
        const n = diffDays(it.date, it.end);
        s += n === 1 ? ' (+1 dag)' : ` (${fmtShort(it.end)})`;
      }
      return s;
    }
    if (it.type === 'hotell') {
      const bits = [];
      if (it.time) bits.push(`Innsjekk ${it.time}`);
      if (it.date && it.end) {
        const n = diffDays(it.date, it.end);
        bits.push(n === 1 ? '1 natt' : `${n} netter`);
        bits.push(`utsjekk ${fmtShort(it.end)}${it.endTime ? ' kl. ' + it.endTime : ''}`);
      }
      return bits.join(' · ');
    }
    if (it.end && it.date && it.end !== it.date) return `Til ${fmtShort(it.end)}${it.endTime ? ' kl. ' + it.endTime : ''}`;
    return '';
  }

  function distanceText(it, hotel) {
    if (!it.hasPos || it.type === 'hotell') return '';
    let h = hotel;
    if (!h) {
      // Uten dag: nærmeste hotell
      let best = null;
      state.hotels.forEach((x) => { if (x.hasPos) { const k = km(x, it); if (!best || k < best.k) best = { h: x, k }; } });
      if (!best) return '';
      return `${fmtDist(best.k)} fra ${best.h.title}`;
    }
    if (!h.hasPos) return '';
    return `${fmtDist(km(h, it))} fra ${h.title}`;
  }

  function card(it, o) {
    const showTime = o.showTime !== false;
    const timeTo = it.type === 'fly' ? '' : (it.endTime && (!it.end || it.end === it.date) ? `<span class="to">–${esc(it.endTime)}</span>` : '');
    const marker = o.hotelMark ? '<span class="num hotel">H</span>' : (o.num ? `<span class="num">${o.num}</span>` : '');
    const timeCol = showTime ? `<div class="card-time">${esc(it.time || '')}${it.time ? timeTo : ''}${marker ? `<span style="display:block">${marker}</span>` : ''}</div>` : '';
    const meta = metaLine(it);
    const dist = distanceText(it, o.hotel);
    const facts = [];
    if (o.showDate && it.date) facts.push(esc(fmtShort(it.date)) + (it.time ? ' kl. ' + esc(it.time) : ''));
    if (it.ref) facts.push(`Ref. <code>${esc(it.ref)}</code>`);
    if (it.cost) facts.push(esc(it.cost));
    if (dist) facts.push(esc(dist));
    const actions = [`<a href="${esc(gSearch(it))}" target="_blank" rel="noopener">${ico('map')}Google Maps</a>`];
    if (it.url) actions.push(`<a href="${esc(it.url)}" target="_blank" rel="noopener">${ico('link')}Bookingen</a>`);
    const cls = ['card', 't-' + it.type];
    if (!showTime) cls.push('no-time');
    if (it.status === 'ide') cls.push('is-idea');
    if (state.active === it.id) cls.push('is-active');
    return `<article class="${cls.join(' ')}" data-id="${esc(it.id)}" tabindex="0">
      ${timeCol}
      <div class="card-body">
        <div class="card-head">${badge(it)}${it.status === 'ide' ? '<span class="pill idea">Idé</span>' : ''}</div>
        <h3>${esc(it.title)}</h3>
        ${it.place ? `<p class="place">${esc(it.place)}</p>` : ''}
        ${meta ? `<p class="meta">${esc(meta)}</p>` : ''}
        ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
        ${facts.length ? `<div class="facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div>` : ''}
        <div class="actions">${actions.join('')}</div>
      </div>
    </article>`;
  }

  function endLine(it) {
    const label = END_LABEL[it.type] || 'Slutt';
    const icon = it.type === 'hotell' ? 'out' : it.type === 'fly' ? 'land' : it.type;
    return `<button type="button" class="line t-${it.type}" data-id="${esc(it.id)}">
      <span class="lt">${esc(it.endTime)}</span>
      <span class="lx">${ico(icon)}<span>${label}: <strong>${esc(it.title)}</strong></span></span>
    </button>`;
  }

  function sleepLine(h) {
    return `<button type="button" class="line sleep" data-id="${esc(h.id)}">
      <span class="lt"></span>
      <span class="lx">${ico('hotell')}<span>Sover på <strong>${esc(h.title)}</strong></span></span>
    </button>`;
  }

  // ---------- Tidslinje ----------
  function renderDay(d, single) {
    const p = dayPlan(d);
    const range = tripRange();
    const today = nowLocal().date;
    const parts = [];
    p.entries.forEach((e, idx) => {
      if (!matches(e.it)) return;
      if (e.kind === 'end') { parts.push(endLine(e.it)); return; }
      parts.push(card(e.it, {
        num: p.numbers.get(e.it.id),
        hotelMark: e.it.type === 'hotell' && e.it.hasPos,
        hotel: p.hotelFor(idx),
      }));
    });
    const nights = hotelsForNight(d);
    const hasContent = parts.length > 0;
    if (!hasContent && filtering() && !single) return '';
    nights.forEach((h) => parts.push(sleepLine(h)));
    const r = gRoute(p.route);
    const showRoute = r && p.route.length >= 2;
    const dayNo = range && d >= range.start && d <= range.end ? `Dag ${diffDays(range.start, d) + 1}` : '';
    const name = fmtLong(d).replace(/^./, (c) => c.toUpperCase());
    return `<section class="day" data-day="${d}">
      <div class="day-head${d === today ? ' is-today' : ''}">
        <h2>${esc(name)}${dayNo ? ` <span class="dayno">· ${dayNo}</span>` : ''}</h2>
        ${showRoute ? `<a class="route-link" href="${esc(r.url)}" target="_blank" rel="noopener">Åpne dagens rute i Google Maps</a>` : ''}
      </div>
      ${showRoute && r.cut ? '<p class="day-empty">Google Maps tar maks 9 mellomstopp. Ruten viser de første.</p>' : ''}
      <div class="entries">
        ${hasContent ? '' : `<p class="day-empty">${filtering() ? 'Ingen treff denne dagen.' : 'Ingenting planlagt ennå.'}</p>`}
        ${parts.join('')}
      </div>
    </section>`;
  }

  function renderTimeline() {
    const tl = $('timeline');
    const status = $('status');
    status.innerHTML = '';
    if (!state.items.length) {
      status.innerHTML = emptyState();
    }
    if (!state.days.length) { tl.innerHTML = ''; return; }
    if (state.day === 'all') {
      const html = state.days.map((d) => renderDay(d, false)).join('');
      tl.innerHTML = html || (filtering() ? '<p class="day-empty">Ingen datoførte avtaler passer filteret.</p>' : '');
    } else {
      tl.innerHTML = renderDay(state.day, true);
    }
  }

  function renderWishlist() {
    const box = $('wishlist');
    const all = state.items.filter((it) => !it.date);
    if (!all.length) { box.hidden = true; return; }
    box.hidden = false;
    let hotel = null;
    if (state.day !== 'all') hotel = nightHotel(state.day) || morningHotel(state.day);
    let list = all.filter(matches);
    if (hotel && hotel.hasPos) {
      list = list.slice().sort((a, b) => (a.hasPos ? km(hotel, a) : 1e9) - (b.hasPos ? km(hotel, b) : 1e9));
    } else {
      list = list.slice().sort((a, b) => a.title.localeCompare(b.title, 'nb'));
    }
    const sub = hotel && hotel.hasPos ? `Idéer uten dato, nærmest ${hotel.title} først.` : 'Idéer og ting uten dato ennå.';
    box.innerHTML = `<h2>Ønskeliste <span class="dayno" style="color:var(--muted);font-weight:500">(${all.length})</span></h2>
      <p class="sub">${esc(sub)}</p>
      <div class="entries">${list.length ? list.map((it) => card(it, { showTime: false, hotel: hotel && hotel.hasPos ? hotel : null })).join('') : '<p class="day-empty">Ingen treff.</p>'}</div>`;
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
      <p class="small">Du kan også <a href="${REPO}/edit/main/data/plan.json" target="_blank" rel="noopener">redigere data/plan.json direkte på GitHub</a>. Se <a href="${REPO}#readme" target="_blank" rel="noopener">README</a> for feltene.</p>
    </div>`;
  }

  // ---------- Toppfelt ----------
  function renderHeader() {
    const name = state.trip.name || 'Mexico-tur';
    $('trip-name').textContent = name;
    document.title = name;
    const range = tripRange();
    const cd = $('countdown');
    if (range) {
      const total = diffDays(range.start, range.end) + 1;
      $('trip-dates').textContent = `${fmtRange(range.start, range.end)} · ${total} ${total === 1 ? 'dag' : 'dager'}`;
      const today = nowLocal().date;
      let txt;
      if (today < range.start) {
        const n = diffDays(today, range.start);
        txt = n === 1 ? 'Avreise i morgen' : `${n} dager til avreise`;
      } else if (today <= range.end) {
        txt = `Dag ${diffDays(range.start, today) + 1} av ${total}`;
      } else {
        txt = 'Turen er over';
      }
      cd.textContent = txt;
      cd.hidden = false;
    } else {
      $('trip-dates').textContent = state.items.length ? '' : 'Datoene er ikke lagt inn ennå';
      cd.hidden = true;
    }
    // Neste avtale
    const now = nowLocal();
    const stamp = `${now.date}T${now.time}`;
    const next = state.items
      .filter((it) => it.date && it.status === 'booket')
      .map((it) => ({ it, key: `${it.date}T${it.time || '23:59'}` }))
      .filter((x) => x.key >= stamp)
      .sort((a, b) => a.key.localeCompare(b.key))[0];
    const btn = $('next-up');
    if (next) {
      const it = next.it;
      btn.innerHTML = `<span class="lbl">Neste</span><span class="what">${esc(it.title)}</span> · ${esc(relDay(it.date))}${it.time ? ' kl. ' + esc(it.time) : ''}`;
      btn.hidden = false;
      btn.onclick = () => { setDay(it.date); requestAnimationFrame(() => highlight(it.id, { fromMap: true })); };
    } else {
      btn.hidden = true;
    }
  }

  // ---------- Dagvelger og filter ----------
  function renderDayPicker() {
    const nav = $('days');
    if (!state.days.length) { nav.hidden = true; return; }
    nav.hidden = false;
    const today = nowLocal().date;
    const busy = new Set();
    state.items.forEach((it) => { if (it.date) busy.add(it.date); });
    const btns = [`<button type="button" class="day-btn all" data-day="all" aria-pressed="${state.day === 'all'}">Hele turen</button>`];
    state.days.forEach((d) => {
      const p = parts(d);
      const cls = ['day-btn'];
      if (busy.has(d)) cls.push('has-items');
      if (d === today) cls.push('today');
      btns.push(`<button type="button" class="${cls.join(' ')}" data-day="${d}" aria-pressed="${state.day === d}" aria-label="${esc(fmtLong(d))}"><span class="wd">${WD_SHORT[p.wd]}</span><span class="dm">${p.d}. ${MON_SHORT[p.m]}</span></button>`);
    });
    $('day-picker').innerHTML = btns.join('');
    const sel = $('day-picker').querySelector('[aria-pressed="true"]');
    if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function renderFilters() {
    $('tools').hidden = state.items.length === 0;
    $('type-filter').innerHTML = TYPE_KEYS.map((t) => `<button type="button" class="chip t-${t}" data-type="${t}" aria-pressed="${state.types.has(t)}"><span class="dot"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="${SVG[t]}"/></svg></span>${TYPES[t]}</button>`).join('');
  }

  function setDay(d) {
    state.day = d === 'all' || state.days.includes(d) ? d : 'all';
    try { localStorage.setItem(STORE_DAY, state.day); } catch (e) { /* privat modus */ }
    renderDayPicker();
    renderList();
    renderMap();
  }

  function renderList() {
    renderTimeline();
    renderWishlist();
  }

  function renderAll() {
    renderHeader();
    renderDayPicker();
    renderFilters();
    renderList();
    renderMap();
  }

  // ---------- Hendelser ----------
  function bind() {
    $('day-picker').addEventListener('click', (e) => {
      const b = e.target.closest('[data-day]');
      if (b) setDay(b.dataset.day);
    });
    $('type-filter').addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      const t = b.dataset.type;
      // Første klikk når alt er på: vis bare denne typen
      if (state.types.size === TYPE_KEYS.length) state.types = new Set([t]);
      else if (state.types.has(t)) { state.types.delete(t); if (!state.types.size) state.types = new Set(TYPE_KEYS); }
      else state.types.add(t);
      renderFilters();
      renderList();
      renderMap();
    });
    let timer;
    $('search').addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.q = e.target.value.trim(); renderList(); renderMap(); }, 150);
    });
    const listCol = $('list-col');
    listCol.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const el = e.target.closest('[data-id]');
      if (el) highlight(el.dataset.id);
    });
    listCol.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.tagName === 'A' || e.target.tagName === 'INPUT') return;
      const el = e.target.closest('.card[data-id]');
      if (el) { e.preventDefault(); highlight(el.dataset.id); }
    });
  }

  function chooseInitialDay() {
    let saved = null;
    try { saved = localStorage.getItem(STORE_DAY); } catch (e) { /* ignorer */ }
    if (saved && (saved === 'all' || state.days.includes(saved))) return saved;
    const today = nowLocal().date;
    return state.days.includes(today) ? today : 'all';
  }

  // ---------- Oppstart ----------
  async function start() {
    bind();
    initMap();
    try {
      const res = await fetch('data/plan.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const plan = await res.json();
      load(plan);
    } catch (err) {
      $('status').innerHTML = `<div class="empty error"><h2>Klarte ikke å lese planen</h2><p>Fikk ikke lastet <code>data/plan.json</code> (${esc(err.message)}). Sjekk nettforbindelsen, eller at filen er gyldig JSON.</p></div>`;
      return;
    }
    state.day = chooseInitialDay();
    renderAll();
    if (map) setTimeout(() => map.invalidateSize(), 200);
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  start();
})();
