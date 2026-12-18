/* Mexico-tur: reservekart uten WebGL (Leaflet med OSM-fliser).
   Brukes bare når nettleseren ikke har WebGL (f.eks. PC med maskinvareakselerasjon slått av),
   og har samme grensesnitt som TripMap.create: setData, show, setTheme, resize. */
(function () {
  'use strict';

  const C = window.TripCore;
  const COL = { arc: '#6a7f9c', active: '#b45f3d', day: '#a9806f', casing: '#fdfbf8' }; // dempet, virker i både lyst og mørkt (v16)
  const ll = (p) => [p.lat, p.lng];
  const flip = (c) => [c[1], c[0]]; // [lng, lat] -> [lat, lng]

  function create(el, opts) {
    const o = opts || {};
    const st = { model: null, routes: {}, arcs: new Map(), arcLines: new Map(), journeys: [], markers: new Map(), view: null, lastKey: '', active: null, label: null, filterDay: null };
    el.classList.add('map-lite');
    const map = L.map(el, { zoomControl: true, attributionControl: true, worldCopyJump: false, minZoom: 2 }).setView([19.4, -99.1], 3);
    map.zoomControl.setPosition('topright');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const arcLayer = L.layerGroup().addTo(map);
    const activeLayer = L.layerGroup().addTo(map);
    const dark = (d) => el.classList.toggle('map-lite-dark', !!d);
    dark(o.dark);

    function setData(model, routes) {
      st.lastKey = ''; // ny plan: tegn visningen på nytt neste gang
      st.model = model;
      st.routes = routes || {};
      st.arcs.clear();
      st.arcLines.clear();
      arcLayer.clearLayers();
      model.flights.forEach((f) => {
        const a = f.flight && f.flight.fromAp, b = f.flight && f.flight.toAp;
        if (!a || !b) return;
        const coords = C.greatCircle(a, b).map(flip);
        st.arcs.set(f.id, coords);
        st.arcLines.set(f.id, L.polyline(coords, { color: COL.arc, weight: 2.5, opacity: 0.7, dashArray: '6 6', interactive: false }).addTo(arcLayer));
      });
      st.journeys = [];
      let cur = null;
      model.flights.forEach((f) => {
        const prev = cur && cur[cur.length - 1];
        if (prev && !isNaN(prev.endAt) && f.startAt - prev.endAt < 12 * 3600e3 && f.startAt >= prev.endAt) cur.push(f);
        else { cur = [f]; st.journeys.push(cur); }
      });
      model.legs.forEach((leg) => {
        const t = C.legTravel(leg, st.routes);
        leg.travel = t;
        leg.coords = t.geom ? C.decodePolyline(t.geom) : [[leg.from.lng, leg.from.lat], [leg.to.lng, leg.to.lat]];
      });
      buildMarkers();
      applyFilter();
      if (st.view) apply(st.view);
    }

    // Én dag valgt: bare den dagens markører og flybuer (ingen idéer uten dato)
    function applyFilter() {
      if (!st.model) return;
      const f = st.fk = st.filterDay ? C.dayMapKeys(st.model, st.filterDay) : null;
      st.markers.forEach((m, key) => {
        const on = !f || f.keys.has(key);
        if (on && !map.hasLayer(m)) m.addTo(map);
        if (!on && map.hasLayer(m)) map.removeLayer(m);
      });
      st.arcLines.forEach((l) => {
        const on = !f;
        if (on && !arcLayer.hasLayer(l)) l.addTo(arcLayer);
        if (!on && arcLayer.hasLayer(l)) arcLayer.removeLayer(l);
      });
    }
    function setFilter(day) {
      if ((day || null) === st.filterDay) return;
      st.filterDay = day || null;
      st.lastKey = ''; // samme visning skal tegnes på nytt (rutene avhenger av filteret)
      applyFilter();
    }

    function buildMarkers() {
      st.markers.forEach((m) => m.remove());
      st.markers.clear();
      st.alias = new Map();
      const model = st.model;
      const add = (key, p, cls, html, label, z) => {
        if (st.markers.has(key) || p.lat == null) return;
        const icon = L.divIcon({ className: 'mk-wrap', html: `<button type="button" tabindex="-1" class="mk ${cls}" aria-label="${label.replace(/"/g, '&quot;')}" title="${label.replace(/"/g, '&quot;')}">${html}</button>`, iconSize: null });
        const m = L.marker(ll(p), { icon, zIndexOffset: (z || 1) * 100, keyboard: false }).addTo(map);
        m.on('click', () => { if (o.onMarker) o.onMarker(key); });
        st.markers.set(key, m);
      };
      const seen = new Set();
      model.flights.forEach((f) => [f.flight && f.flight.from, f.flight && f.flight.to].forEach((code) => {
        if (!code || seen.has(code) || !model.airports[code]) return;
        seen.add(code);
        const a = model.airports[code];
        add(`flyplass-${code}`, a, 'mk-ap', `<span>${code}</span>`, `${a.name} (${code})`, 1);
      }));
      model.hotels.forEach((h) => { if (h.hasPos) add(h.id, h, 'mk-hotel', 'H', `Hotell: ${h.title}`, 3); });
      model.days.forEach((d) => {
        let n = 0;
        model.entries(d).forEach((e) => {
          const it = e.it;
          if (e.kind !== 'item' || !it.hasPos || ['hotell', 'fly', 'oppgave'].includes(it.type)) return;
          const h = C.hotelAt(model, it, d);
          if (h) { st.alias.set(it.id, h.id); return; } // på hotellet: H-markøren, ikke eget nummer
          add(it.id, it, `mk-stop t-${it.type}`, String(++n), `${n}. ${it.title}`, 2);
        });
      });
      model.items.forEach((it) => { if (it.status === 'ide' && !st.alias.has(it.id) && it.hasPos && it.type !== 'oppgave') add(it.id, it, `mk-idea t-${it.type}`, '', `Idé: ${it.title}`, 0); });
    }

    function setActive(ids0) {
      const ids = ids0.map((i) => (st.alias && st.alias.get(i)) || i);
      st.markers.forEach((m, key) => {
        const b = m.getElement() && m.getElement().querySelector('.mk');
        if (b) b.classList.toggle('is-active', ids.includes(key));
        m.setZIndexOffset(ids.includes(key) ? 5000 : 100);
      });
    }

    function pad() {
      // Samme kantavstand som hovedkartet (tar hensyn til tekstboksen, håndtaket og lav høyde)
      const p = window.TripMap && TripMap.framePad ? TripMap.framePad(el) : { top: 44, bottom: 44, left: 44, right: 44 };
      return { paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom] };
    }
    // Alle punktene ligger innenfor kantavstanden, og kartet er ikke mer enn 1,5 zoomnivå lenger ute enn målet
    function inView(latlngs, maxZoom) {
      const sz = map.getSize();
      if (!sz.x || !sz.y) return false;
      const p = window.TripMap && TripMap.framePad ? TripMap.framePad(el) : { top: 44, bottom: 44, left: 44, right: 44 };
      const target = latlngs.length === 1 ? (maxZoom || 14) : Math.min(maxZoom || 16, map.getBoundsZoom(L.latLngBounds(latlngs), false, L.point(p.left + p.right, p.top + p.bottom)));
      if (target - map.getZoom() > 1.5) return false;
      return latlngs.every((ll0) => {
        const q = map.latLngToContainerPoint(ll0);
        return q.x >= p.left && q.x <= sz.x - p.right && q.y >= p.top && q.y <= sz.y - p.bottom;
      });
    }
    function fit(latlngs, maxZoom) {
      if (!latlngs.length) return;
      if (inView(latlngs, maxZoom)) return; // v49: alt synlig allerede, kartet står stille (som hovedkartet)
      if (latlngs.length === 1) { map.setView(latlngs[0], maxZoom || 14, { animate: false }); return; }
      map.fitBounds(L.latLngBounds(latlngs), { ...pad(), maxZoom: maxZoom || 16, animate: false });
    }
    function drawArcs(flights) {
      flights.forEach((f) => {
        const c = st.arcs.get(f.id);
        if (c) L.polyline(c, { color: COL.active, weight: 4, opacity: 0.95, interactive: false }).addTo(activeLayer);
      });
    }
    function drawLeg(leg) {
      if (!leg || !leg.coords) return;
      const c = leg.coords.map(flip);
      const t = leg.travel || C.legTravel(leg, st.routes);
      L.polyline(c, { color: COL.casing, weight: 8, opacity: 0.9, interactive: false }).addTo(activeLayer);
      L.polyline(c, { color: COL.active, weight: 4.5, dashArray: t.mode === 'foot' ? '1 8' : null, lineCap: 'round', interactive: false }).addTo(activeLayer);
    }

    function apply(view) {
      // Én dag valgt: ingen fly på kartet, så fly og landing vises som resten av dagen
      // Én dag valgt: fly, landing og steder utenfor dagens by (f.eks. utsjekk der man reiser fra) vises som dagen
      if (st.fk && view.type !== 'day' && (['flight', 'arrival'].includes(view.type) || (view.id && !st.fk.keys.has(view.id)))) view = { type: 'day', day: st.filterDay };
      st.view = view;
      if (!st.model) return;
      const model = st.model;
      const it = view.id ? model.byId.get(view.id) : null;
      activeLayer.clearLayers();
      const hideArcs = view.type === 'ideas' || view.type === 'point';
      if (hideArcs && map.hasLayer(arcLayer)) map.removeLayer(arcLayer);
      if (!hideArcs && !map.hasLayer(arcLayer)) arcLayer.addTo(map);
      const arcPts = (fl) => fl.flatMap((f) => st.arcs.get(f.id) || []);
      switch (view.type) {
        case 'trip': {
          setActive([]);
          fit(model.items.filter((x) => x.hasPos && x.date && C.inMexico(x)).map(ll), 7);
          break;
        }
        case 'day': {
          const fl = st.filterDay ? [] : model.flights.filter((f) => f.date === view.day || f.arrDate === view.day);
          drawArcs(fl);
          const pts = arcPts(fl);
          if (st.fk) { // én dag valgt: dagens by
            model.legs.filter((l) => l.day === view.day && st.fk.legs.has(l.target)).forEach((l) => pts.push(...(l.coords || []).map(flip)));
            st.fk.keys.forEach((id) => { const x = model.byId.get(id); if (x && x.hasPos) pts.push(ll(x)); });
          } else {
            model.legs.filter((l) => l.day === view.day).forEach((l) => pts.push(...(l.coords || []).map(flip)));
            model.entries(view.day).forEach((e) => { if (e.it.hasPos && e.it.type !== 'oppgave') pts.push(ll(e.it)); });
            const n = model.night(view.day);
            if (n.hotel && n.hotel.hasPos && !n.onPlane) pts.push(ll(n.hotel));
          }
          setActive(model.entries(view.day).map((e) => e.it.id));
          fit(pts.length ? pts : model.items.filter((x) => x.hasPos && x.date && C.inMexico(x)).map(ll), pts.length ? (pts.length === 1 ? 13 : 14.5) : 7);
          break;
        }
        case 'flight': {
          const j = st.journeys.find((x) => x.includes(it)) || [it];
          drawArcs(j);
          setActive([it, ...j].flatMap((f) => [f.flight && f.flight.from, f.flight && f.flight.to]).filter(Boolean).map((c) => `flyplass-${c}`));
          const pts = arcPts(j);
          if (pts.length) fit(pts, 9); else if (it.hasPos) fit([ll(it)], 10);
          break;
        }
        case 'arrival': {
          drawArcs([it]);
          drawLeg(model.legs.find((l) => l.day === view.day && l.from.airport && it.flight && l.from.airport === it.flight.to));
          const ap = it.arrPoint;
          setActive(ap ? [ap.id] : []);
          if (ap) fit([ll(ap)], 11);
          break;
        }
        case 'ideas': {
          const ids = view.ids || model.items.filter((x) => x.status === 'ide' && !x.date && x.hasPos).map((x) => x.id);
          setActive(ids);
          const pts = ids.map((i) => model.byId.get(i)).filter((x) => x && x.hasPos).map(ll);
          fit(pts.length ? pts : model.items.filter((x) => x.hasPos && x.date && C.inMexico(x)).map(ll), pts.length ? 14 : 7);
          break;
        }
        case 'stop': case 'hotel': case 'point': {
          if (!it) break;
          let leg = view.leg ? model.legFor(view.leg) : null;
          if (st.fk && leg && !st.fk.legs.has(leg.target)) leg = null;
          drawLeg(leg);
          setActive([it.id]);
          if (leg && leg.coords) fit(leg.coords.map(flip), 16);
          else if (it.hasPos) fit([ll(it)], 15);
          break;
        }
        case 'checkout': case 'night': {
          if (!it) break;
          setActive([it.id]);
          if (it.hasPos) fit([ll(it)], 14);
          break;
        }
        default: break;
      }
    }

    function show(view) {
      const key = JSON.stringify(view);
      if (st.lastKey === key) return;
      st.lastKey = key;
      apply(view);
    }

    return { map, setData, show, setFilter, setTheme: dark, resize: () => map.invalidateSize(), get view() { return st.view; }, lite: true };
  }

  window.TripMapLite = { create };
})();
