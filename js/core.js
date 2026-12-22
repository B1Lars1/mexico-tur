/* Mexico-tur: felles logikk for appen og skriptene (validering, ruter, kalender).
   Ingen DOM her. Lastes som vanlig <script> i nettleseren (window.TripCore)
   og med require() i Node. Alle klokkeslett i planen er lokal tid på stedet. */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.TripCore = core;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TYPES = {
    fly: 'Fly',
    hotell: 'Hotell',
    restaurant: 'Restaurant',
    kafe: 'Kafé',
    bar: 'Bar',
    marked: 'Marked',
    aktivitet: 'Aktivitet',
    transport: 'Transport',
    annet: 'Annet',
    oppgave: 'Oppgave',
  };
  const TYPE_KEYS = Object.keys(TYPES);
  // Én setning per type til tegnforklaringen (legendHtml i js/app.js). Ny type: legg den inn her også (testen sjekker det).
  const TYPE_HELP = {
    fly: 'Flyreiser, med avgang og landing.',
    hotell: 'Der dere sover.',
    restaurant: 'Måltider: lunsj, middag og taco.',
    kafe: 'Kaffe, bakeri og iskrem.',
    bar: 'Barer, puber og mezcal.',
    marked: 'Markeder og butikker.',
    aktivitet: 'Museer, turer, severdigheter og kurs.',
    transport: 'Leiebil, buss og annen skyss.',
    annet: 'Alt som ikke passer i de andre.',
    oppgave: 'Noe dere må huske, ofte med en frist.',
  };
  // Hvor mange dager før fristen en oppgave blir oransje (soon) og rød (urgent)
  const DEADLINE_DAYS = { soon: 14, urgent: 3 };
  // Flertall, til kategorifanene i idélista
  const TYPES_PL = { fly: 'Fly', hotell: 'Hotell', restaurant: 'Restauranter', kafe: 'Kafeer', bar: 'Barer', marked: 'Markeder', aktivitet: 'Aktiviteter', transport: 'Transport', annet: 'Annet', oppgave: 'Oppgaver' };
  const MX_TZ = 'America/Mexico_City';
  const HOME_TZ = 'Europe/Oslo';
  const WALK_MAX_KM = 2.5;          // lengre enn dette: taxi
  const CAR_FACTOR = 1.5;           // påslag på kjøretid for trafikk (OSRM regner uten kø)
  const BUFFER = { international: 180, domestic: 90, stop: 5 }; // minutter

  // ---------- Dato og tid ----------
  const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  function utc(s) {
    const m = DATE_RE.exec(s || '');
    if (!m) return NaN;
    const y = +m[1], mo = +m[2], d = +m[3];
    const t = Date.UTC(y, mo - 1, d);
    const dt = new Date(t);
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? t : NaN;
  }
  const isDate = (s) => typeof s === 'string' && !isNaN(utc(s));
  const isTime = (s) => typeof s === 'string' && TIME_RE.test(s);
  const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const pad = (n) => String(n).padStart(2, '0');
  const toMin = (t) => (isTime(t) ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : null);
  const fromMin = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };

  // Tidssone-offset i minutter for et tidspunkt (epoch ms) i en IANA-sone
  const dtfCache = new Map();
  function dtf(tz) {
    if (!dtfCache.has(tz)) {
      dtfCache.set(tz, new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
      }));
    }
    return dtfCache.get(tz);
  }
  function wall(epoch, tz) {
    const p = {};
    dtf(tz).formatToParts(new Date(epoch)).forEach((x) => { p[x.type] = x.value; });
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
  }
  function tzOffset(epoch, tz) {
    const w = wall(epoch, tz);
    return (Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - Math.floor(epoch / 1000) * 1000) / 60000;
  }
  // Lokal dato + klokkeslett i en sone -> epoch ms
  function zoned(date, time, tz) {
    if (!isDate(date)) return NaN;
    const m = toMin(time) == null ? 0 : toMin(time);
    const guess = utc(date) + m * 60000;
    let e = guess - tzOffset(guess, tz) * 60000;
    const off2 = tzOffset(e, tz);
    e = guess - off2 * 60000;
    return e;
  }

  // ---------- Avstand ----------
  function km(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const inMexico = (p) => p && p.lat >= 14.3 && p.lat <= 32.8 && p.lng >= -118.5 && p.lng <= -86.5;
  // Quintana Roo har egen sone (UTC−5). Resten av stedene på denne turen er UTC−6.
  function tzForPoint(p) {
    if (p && p.lat >= 17.8 && p.lat <= 21.7 && p.lng >= -89.5 && p.lng <= -86.5) return 'America/Cancun';
    return MX_TZ;
  }

  // ---------- Normalisering ----------
  const str = (v) => (v == null ? '' : String(v).trim());
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function fold(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  // cost: "" | { amount, currency, paid, note }. Gammel fritekst godtas og vises som tekst.
  function normalizeCost(c) {
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      const amount = num(c.amount);
      const currency = str(c.currency).toUpperCase();
      const paidAmount = c.paid === true ? null : num(c.paidAmount);
      return { amount, currency, paid: c.paid === true, paidAmount: paidAmount || null, note: str(c.note), text: '' };
    }
    const t = str(c);
    return t ? parseCostText(t) : null;
  }
  // Fritekst som «US$ 425,50 for to (212,75 per person), betalt» eller «MXN 7 100, betalt».
  // Finner vi valuta og beløp, brukes de; ellers vises teksten som den er.
  const CUR = { 'MXN': 'MXN', 'US$': 'USD', 'USD': 'USD', 'EUR': 'EUR', '€': 'EUR', 'NOK': 'NOK', 'KR': 'NOK' };
  function parseCostText(t) {
    const numRe = '(\\d{1,3}(?:[ \u00a0.]\\d{3})*(?:,\\d{1,2})?|\\d+(?:,\\d{1,2})?)';
    const m = t.match(new RegExp(`(MXN|US\\$|USD|EUR|€|NOK)\\s*${numRe}`, 'i')) || t.match(new RegExp(`${numRe}\\s*(MXN|USD|EUR|NOK|kr)\\b`, 'i'));
    if (!m) return { amount: null, currency: '', paid: false, paidAmount: null, note: '', text: t };
    const [cur, n] = /^\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
    const amount = Number(n.replace(/[ \u00a0.]/g, '').replace(',', '.'));
    const paid = /\bbetalt\b/i.test(t) && !/ikke betalt|ubetalt|gjenstår|resten/i.test(t);
    const note = t.replace(m[0], '').replace(/,?\s*\b(ikke )?betalt\b/i, '').replace(/^[\s,;–-]+|[\s,;–-]+$/g, '');
    return { amount: Number.isFinite(amount) ? amount : null, currency: CUR[cur.toUpperCase()] || '', paid, paidAmount: null, note: note.charAt(0).toUpperCase() + note.slice(1), text: '' };
  }
  function fmtMoney(amount, currency) {
    if (amount == null) return '';
    const s = amount.toLocaleString('nb-NO', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/ /g, ' ');
    const sym = { NOK: 'kr', MXN: 'MXN', USD: 'US$', EUR: '€' }[currency] || currency;
    return currency === 'NOK' ? `${s} kr` : `${sym} ${s}`;
  }

  function normalize(raw, i) {
    const it = {
      id: str(raw.id) || `punkt-${i + 1}`,
      type: TYPES[raw.type] ? raw.type : 'annet',
      status: str(raw.status) || 'booket',
      title: str(raw.title) || '(uten tittel)',
      date: isDate(str(raw.date)) ? str(raw.date) : '',
      time: isTime(str(raw.time)) ? str(raw.time) : '',
      end: isDate(str(raw.end)) ? str(raw.end) : '',
      endTime: isTime(str(raw.endTime)) ? str(raw.endTime) : '',
      place: str(raw.place),
      lat: num(raw.lat),
      lng: num(raw.lng),
      ref: str(raw.ref),
      url: /^https?:\/\/\S+$/i.test(str(raw.url)) ? str(raw.url) : '',
      cost: normalizeCost(raw.cost),
      note: str(raw.note),
      about: str(raw.about),
      pack: Array.isArray(raw.pack) ? raw.pack.map(str).filter(Boolean) : [],
    };
    if (it.type === 'oppgave') { if (it.status !== 'gjort') it.status = 'aktiv'; } else if (it.status !== 'ide' && it.status !== 'planlagt') it.status = 'booket';
    it.hasPos = it.lat !== null && it.lng !== null && Math.abs(it.lat) <= 90 && Math.abs(it.lng) <= 180 && !(it.lat === 0 && it.lng === 0);
    if (it.end && it.date && it.end < it.date) it.end = '';
    it.search = fold([it.title, it.place, it.note, it.ref, TYPES[it.type], it.status === 'ide' ? 'idé' : it.status === 'planlagt' ? 'planlagt' : '', it.pack.join(' ')].join(' '));
    return it;
  }

  // ---------- Fly ----------
  // Flynummer fra tittelen ("AM 26 Amsterdam – Mexico by") og flyplasskoder fra place ("… (AMS) → … (MEX)")
  function parseFlight(it, airports) {
    const m = /^([A-Z0-9]{2})\s?(\d{1,4})\b/.exec(it.title);
    const codes = (it.place.match(/\(([A-Z]{3})\)/g) || []).map((c) => c.slice(1, 4));
    const from = codes[0] || '', to = codes[1] || '';
    const ap = airports || {};
    const terminal = (s) => { const t = /terminal\s+(\w+)/i.exec(s || ''); return t ? t[1] : ''; };
    const [depPart, arrPart] = it.place.split('→');
    return {
      no: m ? `${m[1]} ${m[2]}` : '',
      carrier: m ? m[1] : '',
      number: m ? m[2] : '',
      from, to,
      fromAp: ap[from] || null,
      toAp: ap[to] || null,
      fromTerminal: terminal(depPart),
      toTerminal: terminal(arrPart),
    };
  }

  // ---------- Modell ----------
  function build(plan, airports) {
    const ap = airports || {};
    const trip = plan && typeof plan.trip === 'object' && plan.trip ? plan.trip : {};
    const rawItems = Array.isArray(plan && plan.items) ? plan.items : [];
    const seen = new Set();
    const items = rawItems.filter((r) => r && typeof r === 'object').map(normalize).map((it) => {
      while (seen.has(it.id)) it.id += '-x';
      seen.add(it.id);
      return it;
    });
    const byId = new Map(items.map((it) => [it.id, it]));
    const model = {
      trip: { name: str(trip.name), start: isDate(str(trip.start)) ? str(trip.start) : '', end: isDate(str(trip.end)) ? str(trip.end) : '' },
      rates: plan && plan.rates && typeof plan.rates === 'object' ? plan.rates : null,
      items, byId, airports: ap,
    };

    // Fly: flyplasser, tidssoner og absolutte tider
    items.forEach((it) => {
      if (it.type === 'fly') {
        it.flight = parseFlight(it, ap);
        const f = it.flight;
        it.tz = f.fromAp ? f.fromAp.tz : (it.hasPos ? tzForPoint(it) : MX_TZ);
        it.endTz = f.toAp ? f.toAp.tz : it.tz;
        it.arrDate = it.end || it.date;
        it.international = !!(f.fromAp && f.toAp && f.fromAp.country !== f.toAp.country);
        // Avgangsstedet (for ruter og kart): flyplassen hvis den er kjent
        it.depPoint = f.fromAp ? { id: `flyplass-${f.from}`, title: f.fromAp.name, lat: f.fromAp.lat, lng: f.fromAp.lng, airport: f.from } : null;
        it.arrPoint = f.toAp ? { id: `flyplass-${f.to}`, title: f.toAp.name, lat: f.toAp.lat, lng: f.toAp.lng, airport: f.to } : null;
        // Fly inn til Mexico fra utlandet har koordinatene til ankomstflyplassen i planen
        if (!it.depPoint && it.hasPos) it.depPoint = { id: `${it.id}-avgang`, title: it.place, lat: it.lat, lng: it.lng };
      } else {
        it.tz = it.hasPos ? tzForPoint(it) : MX_TZ;
        it.endTz = it.tz;
      }
      it.startAt = it.date ? zoned(it.date, it.time || '00:00', it.tz) : NaN;
      it.endAt = it.type === 'fly' && it.endTime ? zoned(it.arrDate, it.endTime, it.endTz)
        : it.end ? zoned(it.end, it.endTime || '23:59', it.endTz) : NaN;
    });

    const flights = items.filter((it) => it.type === 'fly' && it.date).sort((a, b) => a.startAt - b.startAt);
    const hotels = items.filter((it) => it.type === 'hotell' && it.date && isPlanned(it));
    const ideaHotels = items.filter((it) => it.type === 'hotell' && it.date && !isPlanned(it));
    model.flights = flights;
    model.hotels = hotels;

    // Hotell: når man faktisk kommer (sen ankomst med fly etter midnatt)
    const hotelEnd = (h) => (h.end && h.end > h.date ? h.end : addDays(h.date, 1));
    hotels.concat(ideaHotels).forEach((h) => {
      h.checkout = hotelEnd(h);
      h.arrive = { date: h.date, time: h.time, late: null };
      if (!h.hasPos) return;
      const next = addDays(h.date, 1);
      const f = flights.find((x) => x.arrPoint && x.arrDate === next && x.endTime && x.endTime < '12:00' && km(x.arrPoint, h) < 80);
      if (f) h.arrive = { date: next, time: f.endTime, late: f };
    });

    // Dager
    const dates = [];
    items.forEach((it) => {
      if (!it.date || it.type === 'oppgave') return;
      dates.push(it.date);
      if (it.end) dates.push(it.end);
    });
    dates.sort();
    let start = model.trip.start, end = model.trip.end;
    if (dates.length) {
      if (!start || dates[0] < start) start = dates[0];
      if (!end || dates[dates.length - 1] > end) end = dates[dates.length - 1];
    }
    if (!start && end) start = end;
    if (start && !end) end = start;
    model.days = [];
    if (start) {
      const n = Math.min(diffDays(start, end), 180);
      for (let i = 0; i <= n; i++) model.days.push(addDays(start, i));
    }
    model.range = model.days.length ? { start: model.trip.start || model.days[0], end: model.trip.end || model.days[model.days.length - 1] } : null;

    // Netter: hotell, eller natt på flyet
    model.hotelsForNight = (d) => hotels.filter((h) => h.date <= d && d < h.checkout);
    model.nightHotel = (d) => { const hs = model.hotelsForNight(d); return hs.find((h) => h.hasPos) || hs[0] || null; };
    model.overnightFlight = (d) => flights.find((f) => f.date <= d && f.arrDate > d) || null;
    model.night = (d) => {
      const hotel = model.nightHotel(d);
      const flight = model.overnightFlight(d);
      const onPlane = !!(flight && (!hotel || (hotel.arrive.late === flight || hotel.arrive.date > d)));
      return { hotel, flight, onPlane, all: model.hotelsForNight(d) };
    };

    // Oppføringer per dag (til tidslinjen)
    const entriesByDay = new Map(model.days.map((d) => [d, []]));
    const add = (d, e) => { if (entriesByDay.has(d)) entriesByDay.get(d).push(e); };
    items.forEach((it) => {
      if (!it.date) return;
      if (it.type === 'oppgave') { add(it.date, { kind: 'task', it, time: it.time, sort: it.time || '23:59' }); return; }
      if (it.type === 'hotell') {
        const a = it.arrive;
        add(a.date, { kind: 'item', it, time: a.late ? a.time : it.time, sort: null, late: a.late });
        if (it.end) add(it.end, { kind: 'end', it, time: it.endTime, sort: it.endTime || '11:00' });
        return;
      }
      add(it.date, { kind: 'item', it, time: it.time, sort: it.time || '00:00' });
      const endDate = it.type === 'fly' ? it.arrDate : it.end;
      if (endDate && endDate > it.date) add(endDate, { kind: 'end', it, time: it.endTime, sort: it.endTime || '00:00' });
    });
    entriesByDay.forEach((list) => {
      // Hotell uten tid: etter dagens siste ankomst, ellers 15:00
      const arrivals = list.filter((e) => e.it.type === 'fly').map((e) => (e.kind === 'end' ? e.time : (e.it.endTime && e.it.arrDate === e.it.date ? e.it.endTime : e.time))).filter(Boolean).sort();
      list.forEach((e) => {
        if (e.sort == null) e.sort = e.time || (arrivals.length ? arrivals[arrivals.length - 1] + '+' : '15:00');
      });
      // Utsjekk før dagens første fly: man sjekker ut før man drar, selv om fristen er senere.
      // Linja står da først og uten klokkeslett (fristen står i hotellkortet).
      const firstDep = list.filter((e) => e.kind === 'item' && e.it.type === 'fly' && e.time).map((e) => e.time).sort()[0];
      list.forEach((e) => {
        if (e.kind === 'end' && e.it.type === 'hotell' && firstDep && e.sort > firstDep) { e.sort = firstDep; e.early = true; }
      });
      const rank = { end: 0, item: 1, task: 2 };
      list.sort((a, b) => a.sort.localeCompare(b.sort) || rank[a.kind] - rank[b.kind] || a.it.title.localeCompare(b.it.title, 'nb'));
    });
    model.entries = (d) => entriesByDay.get(d) || [];

    // ---------- Etapper på bakken (til ruter, kart og «dra senest») ----------
    const pt = (it) => ({ id: it.id, title: it.title, lat: it.lat, lng: it.lng });
    const legs = [];
    const legsByTarget = new Map();
    model.days.forEach((d) => {
      const night = model.night(addDays(d, -1));
      let cur = night.onPlane ? null : (night.hotel && night.hotel.hasPos ? pt(night.hotel) : null);
      const push = (to, target, kind, arriveBy) => {
        if (!cur || !to || to.lat == null) { return; }
        if (Math.abs(cur.lat - to.lat) < 1e-5 && Math.abs(cur.lng - to.lng) < 1e-5) return;
        const straight = km(cur, to);
        if (straight > 400) return; // ikke en tur på bakken
        const leg = { id: `${cur.id}>${to.id}`, day: d, from: cur, to, target, kind, straight, arriveBy, key: routeKey(cur, to) };
        legs.push(leg);
        legsByTarget.set(target, leg);
      };
      model.entries(d).forEach((e) => {
        const it = e.it;
        if (e.kind === 'task') return;
        if (it.type === 'fly') {
          if (e.kind === 'item') {
            if (it.depPoint && inMexico(it.depPoint) && it.flight && it.flight.fromAp) {
              const buf = it.international ? BUFFER.international : BUFFER.domestic;
              push(it.depPoint, `${it.id}:avgang`, 'car', it.time ? { time: fromMin(toMin(it.time) - buf), buffer: buf, what: 'avgang' } : null);
            }
            // Samme dag: man står på ankomstflyplassen etterpå. Ellers er man i lufta.
            cur = it.arrDate === it.date ? (it.arrPoint || null) : null;
          } else {
            cur = it.arrPoint || null;
          }
          return;
        }
        if (it.type === 'hotell') {
          if (e.kind === 'item' && it.hasPos) {
            push(pt(it), `${it.id}:innsjekk`, 'auto', null);
            cur = pt(it);
          }
          return; // utsjekk flytter ikke en
        }
        if (e.kind === 'item' && it.hasPos && isPlanned(it)) {
          push(pt(it), it.id, 'auto', it.time ? { time: fromMin(toMin(it.time) - BUFFER.stop), buffer: BUFFER.stop, what: 'start' } : null);
          cur = pt(it);
        }
      });
    });
    model.legs = legs;
    model.legFor = (target) => legsByTarget.get(target) || null;
    return model;
  }

  function routeKey(a, b) {
    const f = (p) => `${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`;
    return `${f(a)}>${f(b)}`;
  }

  // Reisetid for en etappe, fra lagret rute eller anslått fra luftlinje
  function legTravel(leg, routes) {
    const r = routes && routes[leg.key];
    if (r && (r.mode === 'foot' || r.mode === 'car')) {
      const min = r.mode === 'foot' ? r.s / 60 : (r.s / 60) * CAR_FACTOR;
      return { mode: r.mode, km: r.m / 1000, min: Math.max(1, Math.round(min)), geom: r.geom || '', estimated: false };
    }
    const walk = leg.kind !== 'car' && leg.straight * 1.3 <= WALK_MAX_KM;
    const dist = leg.straight * (walk ? 1.3 : 1.4);
    // Bil: bytrafikk på korte turer, landevei på lengre (over 20 km)
    const min = walk ? (dist / 4.8) * 60 : (dist / (dist > 20 ? 50 : 28)) * 60 * CAR_FACTOR + 5;
    return { mode: walk ? 'foot' : 'car', km: dist, min: Math.max(1, Math.round(min)), geom: '', estimated: true };
  }

  // Avrund taxitid opp til nærmeste 5 min
  const roundTravel = (t) => (t.mode === 'car' ? Math.max(5, Math.ceil(t.min / 5) * 5) : t.min);

  // ---------- Polyline (Google-format, presisjon 5) ----------
  function decodePolyline(s) {
    const out = [];
    let i = 0, lat = 0, lng = 0;
    while (i < s.length) {
      let b, shift = 0, res = 0;
      do { b = s.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lat += res & 1 ? ~(res >> 1) : res >> 1;
      shift = 0; res = 0;
      do { b = s.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lng += res & 1 ? ~(res >> 1) : res >> 1;
      out.push([lng / 1e5, lat / 1e5]);
    }
    return out;
  }
  function encodePolyline(coords) {
    let out = '', pLat = 0, pLng = 0;
    const enc = (v) => {
      v = v < 0 ? ~(v << 1) : v << 1;
      let s = '';
      while (v >= 0x20) { s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; }
      return s + String.fromCharCode(v + 63);
    };
    coords.forEach(([lng, lat]) => {
      const a = Math.round(lat * 1e5), b = Math.round(lng * 1e5);
      out += enc(a - pLat) + enc(b - pLng);
      pLat = a; pLng = b;
    });
    return out;
  }

  // ---------- Storsirkel ----------
  // Punkter langs storsirkelen fra a til b. Lengdegrad pakkes ut så linjen aldri hopper over datogrensen.
  function greatCircle(a, b, n) {
    const rad = Math.PI / 180, deg = 180 / Math.PI;
    const φ1 = a.lat * rad, λ1 = a.lng * rad, φ2 = b.lat * rad, λ2 = b.lng * rad;
    const d = 2 * Math.asin(Math.sqrt(Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2));
    const steps = n || Math.max(16, Math.ceil(d * deg / 1.5));
    const pts = [];
    let prev = null;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      let lat, lng;
      if (d < 1e-9) { lat = a.lat; lng = a.lng; } else {
        const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
        const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
        const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
        const z = A * Math.sin(φ1) + B * Math.sin(φ2);
        lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * deg;
        lng = Math.atan2(y, x) * deg;
      }
      if (prev !== null) { while (lng - prev > 180) lng -= 360; while (lng - prev < -180) lng += 360; }
      prev = lng;
      pts.push([lng, lat]);
    }
    return pts;
  }

  // ---------- Soloppgang og solnedgang (NOAA, uten nett) ----------
  function sun(date, lat, lng, tz) {
    const rad = Math.PI / 180;
    const t0 = utc(date);
    const jd = t0 / 864e5 + 2440587.5 + 0.5; // middag UTC
    const n = jd - 2451545.0;
    const L = (280.46 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * rad;
    const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const eps = (23.439 - 0.0000004 * n) * rad;
    const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const RA = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / rad;
    let eqt = (L - ((RA + 360) % 360));
    if (eqt > 180) eqt -= 360; if (eqt < -180) eqt += 360;
    const eqMin = eqt * 4;
    const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
    if (cosH < -1 || cosH > 1) return null;
    const H = Math.acos(cosH) / rad;
    const noonUtcMin = 720 - 4 * lng - eqMin;
    const toLocal = (m) => wall(t0 + m * 60000, tz).time;
    return { rise: toLocal(noonUtcMin - H * 4), set: toLocal(noonUtcMin + H * 4) };
  }

  // ---------- Penger ----------
  function toNOK(cost, rates) {
    if (!cost || cost.amount == null) return null;
    if (cost.currency === 'NOK') return cost.amount;
    const r = rates && rates.toNOK && num(rates.toNOK[cost.currency]);
    return r ? cost.amount * r : null;
  }

  // ---------- Konfliktsjekk (brukes av validate.js, og kan vises i appen) ----------
  function conflicts(model) {
    const out = [];
    const minutes = (ms) => Math.round(ms / 60000);
    const span = (it) => {
      if (!it.date || isNaN(it.startAt) || !it.time) return null;
      if (it.type === 'hotell' || it.type === 'oppgave' || !isPlanned(it)) return null;
      let end = it.endAt;
      if (isNaN(end) || it.type !== 'fly' && !it.endTime) {
        const dur = { restaurant: 120, kafe: 60, bar: 120, marked: 90, aktivitet: 120, transport: 60, annet: 60, fly: 60 }[it.type] || 60;
        end = it.startAt + dur * 60000;
      }
      return { it, a: it.startAt, b: end };
    };
    const spans = model.items.map(span).filter(Boolean).sort((x, y) => x.a - y.a);
    for (let i = 0; i < spans.length; i++) {
      for (let j = i + 1; j < spans.length && spans[j].a < spans[i].b; j++) {
        out.push({ level: 'advarsel', ids: [spans[i].it.id, spans[j].it.id], msg: `«${spans[i].it.title}» og «${spans[j].it.title}» overlapper i tid` });
      }
    }
    // Landing og neste avtale
    model.flights.forEach((f) => {
      if (isNaN(f.endAt)) return;
      const next = spans.filter((s) => s.it !== f && s.a > f.endAt).sort((x, y) => x.a - y.a)[0];
      if (!next) return;
      const gap = minutes(next.a - f.endAt);
      // Flybytte: 60 min. Til en avtale etter landing: 90 min (150 etter utenlandsfly, med pass og bagasje).
      let need = next.it.type === 'fly' ? 60 : 90;
      if (next.it.type !== 'fly' && f.international) need = 150;
      if (gap < need && gap < 24 * 60) {
        out.push({ level: 'advarsel', ids: [f.id, next.it.id], msg: `bare ${gap} min fra «${f.title}» lander til «${next.it.title}» (anbefalt minst ${need} min)` });
      }
    });
    // Netter uten hotell, og dobbeltbooking
    if (model.range) {
      for (let d = model.range.start; d < model.range.end; d = addDays(d, 1)) {
        const n = model.night(d);
        if (!n.hotel && !n.flight) out.push({ level: 'advarsel', ids: [], msg: `natten fra ${d} til ${addDays(d, 1)}: ingen hotell, og ikke på et fly` });
        if (n.all.length > 1) out.push({ level: 'advarsel', ids: n.all.map((h) => h.id), msg: `natten fra ${d} til ${addDays(d, 1)}: flere hotell samtidig (${n.all.map((h) => h.title).join(', ')})` });
      }
    }
    return out;
  }

  // ---------- Idéer som legges inn og endres fra appen ----------
  // Appen skriver bare idéer og planlagte avtaler (status «ide» eller «planlagt») av typene under.
  // Bookinger (fly, hotell, «booket») endres aldri fra appen.
  const ITEM_FIELDS = ['id', 'type', 'status', 'title', 'date', 'time', 'end', 'endTime', 'place', 'lat', 'lng', 'ref', 'url', 'cost', 'note', 'about', 'pack'];
  const APP_TYPES = ['restaurant', 'kafe', 'bar', 'marked', 'aktivitet', 'annet'];
  const APP_STATUSES = ['ide', 'planlagt'];
  const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/;
  const PHONE_RE = /(\+\d{1,3}[\s-]?)?\(?\d{2,4}\)?[\s-]\d{3,4}[\s-]\d{3,4}\b|\+\d{8,}/;
  const LIMITS = { title: 120, place: 200, note: 1500, url: 500 };
  const isPlanned = (it) => it.status === 'booket' || it.status === 'planlagt';
  const isAppEditable = (it) => !!it && APP_TYPES.includes(it.type) && APP_STATUSES.includes(it.status);

  function slug(s) {
    return fold(s).replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  }
  // Stabil id: ide-<navn>, med -2, -3 … hvis den finnes fra før. Endres aldri etterpå.
  function newId(title, plan) {
    const used = new Set(((plan && plan.items) || []).map((x) => x && x.id));
    const base = `ide-${slug(title) || 'sted'}`;
    let id = base, n = 2;
    while (used.has(id)) id = `${base}-${n++}`;
    return id;
  }
  const round5 = (v) => Math.round(v * 1e5) / 1e5;

  // Lager et element i riktig feltrekkefølge, med tomme felt der vi ikke vet noe.
  function makeAppItem(f) {
    const lat = num(f.lat), lng = num(f.lng);
    const pos = lat !== null && lng !== null;
    const date = str(f.date);
    return {
      id: str(f.id),
      type: str(f.type),
      status: date ? 'planlagt' : 'ide',
      title: str(f.title).replace(/\s+/g, ' '),
      date,
      time: date ? str(f.time) : '',
      end: date && str(f.end) && str(f.end) !== date ? str(f.end) : '',
      endTime: date ? str(f.endTime) : '',
      place: str(f.place).replace(/\s+/g, ' '),
      lat: pos ? round5(lat) : null,
      lng: pos ? round5(lng) : null,
      ref: str(f.ref),
      url: str(f.url),
      cost: f.cost && typeof f.cost === 'object' ? f.cost : '',
      note: String(f.note == null ? '' : f.note).replace(/\r\n?/g, '\n').trim(),
    };
  }

  // Streng sjekk før appen lagrer. Strengere enn validate.js (telefonnummer og datoer utenfor turen er feil her),
  // så en lagring fra appen aldri gjør planen ugyldig. Gir en liste med feil på norsk (tom = ok).
  function checkAppItem(it, plan) {
    const e = [];
    const trip = (plan && plan.trip) || {};
    if (!it || typeof it !== 'object') return ['Mangler data.'];
    const keys = Object.keys(it);
    keys.forEach((k) => { if (!ITEM_FIELDS.includes(k)) e.push(`Ukjent felt «${k}».`); });
    if (keys.join(',') !== ITEM_FIELDS.filter((k) => keys.includes(k)).join(',')) e.push('Feltene står i feil rekkefølge.');
    if (typeof it.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(it.id)) e.push('Ugyldig id.');
    if (!APP_TYPES.includes(it.type)) e.push('Velg en kategori.');
    if (!APP_STATUSES.includes(it.status)) e.push('Ugyldig status.');
    if (typeof it.title !== 'string' || !it.title.trim()) e.push('Skriv et navn.');
    else if (it.title.length > LIMITS.title) e.push(`Navnet er for langt (maks ${LIMITS.title} tegn).`);
    ['place', 'ref', 'note', 'url'].forEach((k) => { if (typeof it[k] !== 'string') e.push(`«${k}» skal være tekst.`); });
    if (typeof it.place === 'string' && it.place.length > LIMITS.place) e.push(`Adressen er for lang (maks ${LIMITS.place} tegn).`);
    if (typeof it.note === 'string' && it.note.length > LIMITS.note) e.push(`Notatet er for langt (maks ${LIMITS.note} tegn).`);
    if (it.url) {
      if (!/^https:\/\/[^\s"<>]+$/i.test(it.url)) e.push('Lenken må starte med https:// og ikke ha mellomrom.');
      else if (it.url.length > LIMITS.url) e.push('Lenken er for lang.');
    }
    ['title', 'place', 'note', 'url'].forEach((k) => {
      if (typeof it[k] !== 'string') return;
      if (k === 'url') return;
      if (EMAIL_RE.test(it[k])) e.push('Ta bort e-postadressen. Repoet er offentlig.');
      if (PHONE_RE.test(it[k])) e.push('Ta bort telefonnummeret. Repoet er offentlig.');
    });
    if (!(it.cost === '' || (it.cost && typeof it.cost === 'object'))) e.push('Ugyldig pris.');
    // Koordinater
    const hasLat = it.lat !== null && it.lat !== undefined, hasLng = it.lng !== null && it.lng !== undefined;
    if (hasLat !== hasLng) e.push('Koordinatene er ufullstendige.');
    if (hasLat && hasLng) {
      if (typeof it.lat !== 'number' || typeof it.lng !== 'number' || !Number.isFinite(it.lat) || !Number.isFinite(it.lng)) e.push('Koordinatene skal være tall.');
      else if (!inMexico(it)) e.push('Stedet ligger utenfor Mexico. Søk på nytt eller ta bort koordinatene.');
    }
    // Dato og tid
    if (it.status === 'ide') {
      if (it.date || it.time || it.end || it.endTime) e.push('En idé har ikke dato eller tid.');
    } else if (it.status === 'planlagt') {
      if (!isDate(it.date)) e.push('Velg en dato.');
      else if (isDate(trip.start) && isDate(trip.end) && (it.date < trip.start || it.date > trip.end)) e.push(`Datoen må være i turen (${trip.start} – ${trip.end}).`);
      if (it.time && !isTime(it.time)) e.push('Klokkeslettet skal være på formen TT:MM.');
      if (it.endTime && !isTime(it.endTime)) e.push('Sluttiden skal være på formen TT:MM.');
      if (it.endTime && !it.time) e.push('Sett starttid når du har sluttid.');
      if (it.end) {
        if (!isDate(it.end) || it.end < it.date) e.push('Sluttdatoen må være samme dag eller senere.');
        else if (isDate(trip.end) && it.end > trip.end) e.push('Sluttdatoen må være i turen.');
      } else if (it.time && it.endTime && it.endTime <= it.time) e.push('Sluttiden må være etter starttiden.');
    }
    return [...new Set(e)];
  }

  // Endringer appen kan gjøre på planen. Brukes på siste versjon fra GitHub, så andres endringer beholdes.
  // op: { kind: 'upsert', item } | { kind: 'delete', id }
  function applyOp(plan, op) {
    if (!plan || !Array.isArray(plan.items)) throw new Error('Planen mangler «items».');
    const out = JSON.parse(JSON.stringify(plan));
    const i = out.items.findIndex((x) => x && x.id === (op.kind === 'delete' ? op.id : op.item.id));
    const cur = i >= 0 ? out.items[i] : null;
    if (cur && !isAppEditable(cur)) throw new Error('Denne avtalen er en booking og kan ikke endres fra appen.');
    if (op.kind === 'delete') {
      if (!cur) return out; // allerede borte
      const ref = out.items.find((x) => x && x.about === op.id);
      if (ref) throw new Error(`«${ref.title}» på huskelista gjelder denne. Den må fjernes først (be Claude om det).`);
      out.items.splice(i, 1);
      return out;
    }
    if (op.kind !== 'upsert') throw new Error('Ukjent endring.');
    const errs = checkAppItem(op.item, out);
    if (errs.length) throw new Error(errs.join(' '));
    if (cur) out.items[i] = op.item;
    else {
      // Idéer uten dato sist; planlagte inn omtrent kronologisk
      if (!op.item.date) out.items.push(op.item);
      else {
        const k = out.items.findIndex((x) => x && x.type !== 'oppgave' && isDate(x.date) && (x.date > op.item.date || (x.date === op.item.date && (x.time || '99') > (op.item.time || '99'))));
        const firstUndated = out.items.findIndex((x) => x && !x.date && x.type !== 'oppgave');
        const at = k >= 0 ? k : firstUndated >= 0 ? firstUndated : out.items.length;
        out.items.splice(at, 0, op.item);
      }
    }
    return out;
  }
  const planText = (plan) => JSON.stringify(plan, null, 2) + '\n';

  // ---------- Fra et søketreff i OpenStreetMap (Nominatim) ----------
  const OSM_KIND = {
    museum: 'Museum', gallery: 'Galleri', attraction: 'Severdighet', viewpoint: 'Utsiktspunkt', artwork: 'Kunstverk',
    zoo: 'Dyrepark', theme_park: 'Fornøyelsespark', aquarium: 'Akvarium', beach: 'Strand', park: 'Park', garden: 'Hage',
    nature_reserve: 'Naturreservat', archaeological_site: 'Arkeologisk område', ruins: 'Ruiner', monument: 'Monument',
    memorial: 'Minnesmerke', castle: 'Slott', church: 'Kirke', cathedral: 'Katedral', place_of_worship: 'Kirke',
    marketplace: 'Marked', market: 'Marked', restaurant: 'Restaurant', cafe: 'Kafé', bar: 'Bar', pub: 'Pub',
    fast_food: 'Gatekjøkken', ice_cream: 'Iskrem', bakery: 'Bakeri', theatre: 'Teater', cinema: 'Kino',
    arts_centre: 'Kultursenter', waterfall: 'Foss', peak: 'Fjelltopp', spring: 'Kilde', hot_spring: 'Varm kilde',
    cave_entrance: 'Grotte', square: 'Torg', hotel: 'Hotell', hostel: 'Hostel', spa: 'Spa', golf_course: 'Golfbane',
    sports_centre: 'Idrettssenter', stadium: 'Stadion', mall: 'Kjøpesenter', supermarket: 'Supermarked', library: 'Bibliotek',
  };
  const FOOD = ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'bakery', 'food_court', 'biergarten', 'nightclub', 'marketplace'];
  function osmKind(r) { return OSM_KIND[r && r.type] || ''; }
  // Kategori fra OSM-taggene: amenity=cafe → kafé, bar/pub → bar, marketplace og butikker → marked osv.
  function typeFromOsm(r) {
    if (!r) return 'annet';
    if (['cafe', 'ice_cream', 'bakery', 'coffee', 'tea', 'pastry', 'confectionery'].includes(r.type)) return 'kafe';
    if (['bar', 'pub', 'biergarten', 'nightclub'].includes(r.type)) return 'bar';
    if (['restaurant', 'fast_food', 'food_court'].includes(r.type)) return 'restaurant';
    if (r.type === 'marketplace' || r.category === 'shop') return 'marked';
    if (['tourism', 'historic', 'leisure', 'natural'].includes(r.category)) return 'aktivitet';
    if (['theatre', 'cinema', 'arts_centre', 'place_of_worship'].includes(r.type)) return 'aktivitet';
    return 'annet';
  }
  // Treff som ikke er selve stedet (parkering, busstopp, veier) havner nederst.
  function osmRank(r) {
    if (!r) return 9;
    if (['parking', 'parking_entrance', 'bus_stop', 'bus_station', 'taxi', 'fuel'].includes(r.type) || r.category === 'highway') return 3;
    if (['boundary', 'place'].includes(r.category)) return 2;
    return ['tourism', 'historic', 'leisure', 'natural'].includes(r.category) || FOOD.includes(r.type) ? 0 : 1;
  }
  function osmName(r) {
    const a = (r && r.address) || {};
    return str((r && r.name) || a[r && r.addresstype] || a[r && r.category] || ((r && r.display_name) || '').split(',')[0]);
  }
  function osmCity(r) {
    const a = (r && r.address) || {};
    return str(a.city || a.town || a.village || a.municipality || a.county || a.state);
  }
  // Adresse som i resten av planen: «Gate 12, Bydel, 06170 By»
  function osmPlace(r) {
    const a = (r && r.address) || {};
    // Treffet er selve gata (Photon: navnet er gata, «street» er tom): ta med gatenavnet
    const road = a.road || a.pedestrian || a.footway || a.square || (r && r.category === 'highway' && r.name) || '';
    const street = [road, a.house_number].filter(Boolean).join(' ');
    const area = a.neighbourhood || a.suburb || a.quarter || a.hamlet || '';
    const city = osmCity(r);
    const parts = [street, area && area !== city ? area : '', [a.postcode, city].filter(Boolean).join(' ')].filter(Boolean);
    if (parts.length) return parts.join(', ');
    return ((r && r.display_name) || '').split(',').map((s) => s.trim()).filter((s, i, l) => s && i > 0 && s !== 'México' && i < l.length - 1).join(', ');
  }
  const DAY_NO = { Mo: 'man', Tu: 'tir', We: 'ons', Th: 'tor', Fr: 'fre', Sa: 'lør', Su: 'søn', PH: 'helligdager' };
  function openingHoursNo(s) {
    if (!s || s.length > 120) return '';
    return s.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DAY_NO[d]).replace(/\boff\b/g, 'stengt').replace(/24\/7/, 'døgnåpent').replace(/;\s*/g, '; ').replace(/-/g, '–');
  }
  function httpsUrl(u) {
    const s = str(u);
    if (!/^https?:\/\/\S+$/i.test(s) || s.length > LIMITS.url) return '';
    return s.replace(/^http:/i, 'https:');
  }
  // Fyller ut feltene fra et søketreff. Ingenting fra OSM-taggene om telefon eller e-post tas med.
  function ideaFromOsm(r) {
    const t = (r && r.extratags) || {};
    const kind = osmKind(r);
    const hours = openingHoursNo(t.opening_hours);
    const note = [kind && `${kind}.`, hours && `Åpent: ${hours}.`].filter(Boolean).join(' ');
    return {
      title: osmName(r),
      type: typeFromOsm(r),
      place: osmPlace(r),
      lat: num(r && r.lat),
      lng: num(r && r.lon),
      url: httpsUrl(t.website || t['contact:website'] || t.url),
      note,
      city: osmCity(r),
      wikipedia: str(t.wikipedia),
      wikidata: /^Q\d+$/.test(str(t.wikidata)) ? str(t.wikidata) : '',
    };
  }
  // ---------- Forslag mens man skriver (Photon, https://photon.komoot.io) ----------
  // Photon er laget for autoutfylling og tåler skrivefeil. Svaret er GeoJSON med OSM-taggene i
  // properties (osm_key/osm_value). photonToOsm gjør et treff om til samme form som et Nominatim-treff,
  // så osmName, osmPlace, typeFromOsm og ideaFromOsm virker som før.
  const MX_BBOX = [-118.6, 14.3, -86.5, 32.8]; // minLon, minLat, maxLon, maxLat
  function photonUrl(q, near, limit) {
    const p = { q: str(q), limit: String(limit || 8), bbox: MX_BBOX.join(',') };
    if (near && near.lat != null && near.lng != null) Object.assign(p, { lat: near.lat.toFixed(4), lon: near.lng.toFixed(4), zoom: '12', location_bias_scale: '0.3' });
    return 'https://photon.komoot.io/api/?' + new URLSearchParams(p);
  }
  const OSM_TYPE = { N: 'node', W: 'way', R: 'relation' };
  function photonToOsm(f) {
    const p = (f && f.properties) || {};
    const c = (f && f.geometry && f.geometry.coordinates) || [];
    const lat = num(c[1]), lon = num(c[0]);
    if (lat == null || lon == null) return null;
    const ex = p.extra && typeof p.extra === 'object' ? p.extra : {};
    const address = {
      road: str(p.street), house_number: str(p.housenumber), suburb: str(p.district), neighbourhood: str(p.locality),
      postcode: str(p.postcode), city: str(p.city), county: str(p.county), state: str(p.state),
    };
    const name = str(p.name) || [address.road, address.house_number].filter(Boolean).join(' ');
    return {
      lat: String(lat), lon: String(lon), name,
      category: str(p.osm_key), type: str(p.osm_value), addresstype: str(p.type),
      osm_type: OSM_TYPE[p.osm_type] || '', osm_id: num(p.osm_id),
      countrycode: str(p.countrycode).toUpperCase(),
      address,
      display_name: [name, address.road, address.city, address.state, str(p.country)].filter(Boolean).join(', '),
      // Nyere Photon kan ta med noen ekstra tagger; det samme feltet som Nominatim kaller extratags
      extratags: { website: str(ex.website), wikidata: str(ex.wikidata), wikipedia: str(ex.wikipedia), opening_hours: str(ex.opening_hours) },
    };
  }
  // Gjør Photon-svaret om til en sortert liste: bare Mexico, ingen dubletter, selve stedene først.
  function photonResults(json, near) {
    const seen = new Set();
    const out = [];
    ((json && json.features) || []).forEach((f, i) => {
      const r = photonToOsm(f);
      if (!r || (r.countrycode && r.countrycode !== 'MX') || !inMexico({ lat: +r.lat, lng: +r.lon })) return;
      const key = r.osm_type && r.osm_id ? `${r.osm_type}${r.osm_id}` : `${fold(r.name)}|${(+r.lat).toFixed(3)}|${(+r.lon).toFixed(3)}`;
      const key2 = `${fold(r.name)}|${(+r.lat).toFixed(3)}|${(+r.lon).toFixed(3)}`;
      if (seen.has(key) || seen.has(key2)) return;
      seen.add(key); seen.add(key2);
      out.push({ r, i, km: near ? km(near, { lat: +r.lat, lng: +r.lon }) : 0 });
    });
    return out.sort((a, b) => (osmRank(a.r) >= 2) - (osmRank(b.r) >= 2) || a.i - b.i);
  }
  // Nominatim-lookup for ett valgt treff (extratags: nettside, åpningstider, Wikidata)
  function osmLookupId(r) {
    const t = { node: 'N', way: 'W', relation: 'R' }[r && r.osm_type];
    return t && r.osm_id ? `${t}${r.osm_id}` : '';
  }

  // Avtaler og idéer i planen som passer med det man skriver. Tåler skrivefeil: én bokstav i ord på
  // 4 bokstaver, to fra 5 («carlo» finner «Kahlo»). Alle ordene må passe.
  function editDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let low = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < low) low = cur[j];
      }
      if (low > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function wordHit(w, words) {
    const max = w.length >= 5 ? 2 : w.length === 4 ? 1 : 0;
    return words.some((h) => h.startsWith(w) || (max && (editDist(w, h, max) <= max || editDist(w, h.slice(0, w.length), max) <= max)));
  }
  function planMatches(items, q, max) {
    const qs = fold(q).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 2);
    if (!qs.length) return [];
    return (items || []).filter((it) => it && it.type !== 'oppgave' && it.title).map((it) => {
      const tw = fold(it.title).split(/[^a-z0-9ñ]+/).filter(Boolean);
      const pw = fold(it.place).split(/[^a-z0-9ñ]+/).filter(Boolean);
      if (!qs.every((w) => wordHit(w, tw) || wordHit(w, pw))) return null;
      const exact = qs.every((w) => tw.some((h) => h.startsWith(w)));
      return { it, score: exact ? 0 : qs.every((w) => wordHit(w, tw)) ? 1 : 2 };
    }).filter(Boolean).sort((a, b) => a.score - b.score || String(a.it.title).localeCompare(String(b.it.title), 'nb'))
      .slice(0, max || 3).map((x) => x.it);
  }

  // Kort beskrivelse fra Wikipedia: første setning eller to, maks ca. 280 tegn, uten telefonnumre.
  // Dagens by på kartet (dagfilteret): hotellet der man sover den natta. Natt på flyet eller uten hotell:
  // natta før (hjemreisedagen: der man våknet), ellers natta etter (utreisedagen: dit man skal). Kan være null.
  const CITY_KM = 40;
  function dayAnchor(model, day) {
    for (const d of [day, addDays(day, -1), addDays(day, 1)]) {
      const n = model.night(d);
      if (n.hotel && !n.onPlane && n.hotel.hasPos) return n.hotel;
    }
    return null;
  }
  // Det kartet viser når én dag er valgt: dagens avtaler og etapper i dagens by (innen 40 km fra hotellet),
  // og hotellet. Ikke fly, flyplasser, ruter til/fra flyplass (Ben 18.12.) eller punkter i byen man reiser fra
  // (de står fortsatt i tidslinjen). keys = markør-id-ene, legs = etappene (target), away = punkter utenfor byen.
  function dayMapKeys(model, day) {
    const anchor = dayAnchor(model, day);
    const near = (p) => !anchor || (p && p.lat != null && km(anchor, p) <= CITY_KM);
    const keys = new Set();
    let away = 0;
    model.entries(day).forEach((e) => {
      const it = e.it;
      if (['oppgave', 'fly'].includes(it.type)) return;
      if (it.hasPos && !near(it)) { away++; return; }
      keys.add(it.id);
    });
    if (anchor) keys.add(anchor.id);
    const legs = new Set(model.legs.filter((l) => l.day === day && !isAirportLeg(l) && near(l.from) && near(l.to)).map((l) => l.target));
    return { keys, legs, anchor, away };
  }
  // Et stopp som ligger på hotellet den dagen (f.eks. «Pitstop på hotellet»): regnes som hotellet på kartet
  // (H-markøren, ikke eget nummer) og teller ikke med i nummereringen av dagens stopp.
  function hotelAt(model, it, day) {
    if (!it || !it.hasPos || ['hotell', 'fly', 'oppgave'].includes(it.type)) return null;
    return model.hotels.find((h) => h.hasPos && h.date <= day && day <= (h.end || h.date) && km(h, it) < 0.05) || null;
  }
  // Etappe som starter eller slutter ved en flyplass (taxi/transfer): vises ikke når én dag er valgt
  const isAirportLeg = (leg) => !!(leg && ((leg.from && leg.from.airport) || (leg.to && leg.to.airport)));

  function shortExtract(s) {
    const t = str(s).replace(/\s+/g, ' ');
    if (!t) return '';
    const sentences = t.match(/[^.!?]+[.!?]+(\s|$)/g) || [t];
    let out = '';
    for (const x of sentences) { if ((out + x).length > 280) break; out += x; }
    out = (out || t.slice(0, 277) + '…').trim();
    return PHONE_RE.test(out) || EMAIL_RE.test(out) ? '' : out;
  }

  return {
    TYPES, TYPE_KEYS, TYPES_PL, TYPE_HELP, DEADLINE_DAYS, MX_TZ, HOME_TZ, WALK_MAX_KM, CAR_FACTOR, BUFFER,
    utc, isDate, isTime, addDays, diffDays, pad, toMin, fromMin, wall, tzOffset, zoned,
    km, inMexico, tzForPoint, fold, normalize, normalizeCost, fmtMoney, parseFlight,
    build, routeKey, legTravel, roundTravel, decodePolyline, encodePolyline, greatCircle, sun, toNOK, conflicts,
    ITEM_FIELDS, APP_TYPES, APP_STATUSES, EMAIL_RE, PHONE_RE, isPlanned, isAppEditable, slug, newId, makeAppItem, checkAppItem,
    applyOp, planText, osmKind, typeFromOsm, osmRank, osmName, osmCity, osmPlace, openingHoursNo, httpsUrl, ideaFromOsm, shortExtract,
    MX_BBOX, photonUrl, photonToOsm, photonResults, osmLookupId, planMatches, dayMapKeys, dayAnchor, isAirportLeg, hotelAt,
  };
});
