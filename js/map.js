/* Mexico-tur: kartet. MapLibre GL med vektorfliser fra OpenFreeMap (OpenMapTiles-skjema, OSM-data).
   Kartet følger det man ser på i tidslinjen: fly viser hele reisen langs storsirkelen,
   restauranter og aktiviteter zoomer inn med gangvei eller taxirute fra forrige sted. */
(function () {
  'use strict';

  const C = window.TripCore;
  const OFM = 'https://tiles.openfreemap.org';
  const FONT = ['Noto Sans Regular'];
  const FONT_B = ['Noto Sans Bold'];
  const NAME = ['coalesce', ['get', 'name:latin'], ['get', 'name']];

  // Kartfargene følger paletten i css/style.css (v16): papir og lin, dempet vann, brent leire for ruta.
  const PAL = {
    light: {
      bg: '#f2eee7', water: '#c6d4d7', waterLine: '#b4c5c9', park: '#e0e4d2', wood: '#dce0ce', residential: '#ece6dc',
      building: '#e5ddd1', building3d: '#e0d6c8', road: '#fbf9f5', roadCase: '#e0d7ca', major: '#fdfbf7', majorCase: '#d6cbbb',
      motorway: '#efe0c6', motorwayCase: '#d9c4a2', path: '#d4c9b9', rail: '#d0c7bb', boundary: '#b9aba5', aeroway: '#e8e2d9',
      text: '#5a5049', textStrong: '#2c241f', halo: '#f7f4ef', waterText: '#5f7c87',
      sky: '#e4e6e5', horizon: '#f2eee7', space: '#f2eee7',
      leg: '#9a4a2f', legCase: '#fdfbf8', legDay: '#b98a76', arc: '#4d6788', arcActive: '#9a4a2f',
    },
    dark: {
      bg: '#1b1714', water: '#19262a', waterLine: '#22323a', park: '#1f241d', wood: '#1d221b', residential: '#221d19',
      building: '#2a241f', building3d: '#302822', road: '#302925', roadCase: '#221d19', major: '#3b332d', majorCase: '#28211c',
      motorway: '#4a3d2c', motorwayCase: '#2e261c', path: '#3a332d', rail: '#38312c', boundary: '#5a4f49', aeroway: '#26211d',
      text: '#b5aba1', textStrong: '#ede5dc', halo: '#1b1714', waterText: '#7a98a2',
      sky: '#100e0c', horizon: '#26201b', space: '#0a0908',
      leg: '#d68b6b', legCase: '#1b1714', legDay: '#a87a66', arc: '#8ea5c4', arcActive: '#d68b6b',
    },
  };

  // ---------- Kartstil ----------
  function style(dark) {
    const c = PAL[dark ? 'dark' : 'light'];
    const lw = (stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
    const cls = (list) => ['match', ['get', 'class'], list, true, false];
    const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
    return {
      version: 8,
      name: dark ? 'mexico-tur-mork' : 'mexico-tur-lys',
      glyphs: `${OFM}/fonts/{fontstack}/{range}.pbf`,
      projection: { type: 'globe' },
      sky: {
        'sky-color': c.sky, 'horizon-color': c.horizon, 'fog-color': c.horizon,
        'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.8,
        'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
      },
      sources: { omt: { type: 'vector', url: `${OFM}/planet` } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': c.bg } },
        { id: 'residential', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: cls(['residential', 'suburb', 'neighbourhood']), paint: { 'fill-color': c.residential, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.9, 14, 0.5] } },
        { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: cls(['wood', 'forest', 'grass', 'farmland']), paint: { 'fill-color': c.wood, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.5, 10, 0.8] } },
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': c.park } },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': c.water } },
        { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 8, paint: { 'line-color': c.waterLine, 'line-width': lw([8, 0.5, 16, 3]) } },
        { id: 'aeroway', type: 'fill', source: 'omt', 'source-layer': 'aeroway', minzoom: 10, filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': c.aeroway } },
        { id: 'runway', type: 'line', source: 'omt', 'source-layer': 'aeroway', minzoom: 10, filter: cls(['runway', 'taxiway']), paint: { 'line-color': c.road, 'line-width': lw([10, 1, 16, 30]) } },
        { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, maxzoom: 15.5, paint: { 'fill-color': c.building, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1] } },
        { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 14, filter: cls(['path', 'track']), paint: { 'line-color': c.path, 'line-width': lw([14, 0.6, 18, 2]), 'line-dasharray': [2, 2] } },
        { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: ['all', cls(['rail', 'transit']), notTunnel], paint: { 'line-color': c.rail, 'line-width': lw([11, 0.6, 16, 2]) } },
        { id: 'minor-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 13, filter: ['all', cls(['minor', 'service']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.roadCase, 'line-width': lw([13, 1.5, 18, 18]) } },
        { id: 'minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12, filter: ['all', cls(['minor', 'service']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.road, 'line-width': lw([12, 0.5, 18, 15]) } },
        { id: 'major-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10, filter: ['all', cls(['primary', 'secondary', 'tertiary', 'trunk']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.majorCase, 'line-width': lw([10, 1.5, 18, 26]) } },
        { id: 'major', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 7, filter: ['all', cls(['primary', 'secondary', 'tertiary', 'trunk']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.major, 'line-width': lw([7, 0.4, 18, 22]) } },
        { id: 'motorway-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8, filter: ['all', cls(['motorway']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.motorwayCase, 'line-width': lw([8, 1.5, 18, 28]) } },
        { id: 'motorway', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 5, filter: ['all', cls(['motorway']), notTunnel], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.motorway, 'line-width': lw([5, 0.5, 18, 24]) } },
        { id: 'building-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 15, filter: ['!=', ['get', 'hide_3d'], true], paint: { 'fill-extrusion-color': c.building3d, 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.85 } },
        { id: 'boundary-country', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.boundary, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 8, 1.6], 'line-opacity': 0.8 } },
        { id: 'boundary-state', type: 'line', source: 'omt', 'source-layer': 'boundary', minzoom: 5, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.boundary, 'line-width': 0.8, 'line-dasharray': [3, 2], 'line-opacity': 0.5 } },
        { id: 'water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': NAME, 'text-font': ['Noto Sans Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 1, 10, 6, 13], 'text-letter-spacing': 0.15, 'text-max-width': 6 }, paint: { 'text-color': c.waterText, 'text-halo-color': c.halo, 'text-halo-width': 1 } },
        { id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10, 18, 13], 'text-max-angle': 30 }, paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.4 } },
        { id: 'park-name', type: 'symbol', source: 'omt', 'source-layer': 'park', minzoom: 14, filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': NAME, 'text-font': ['Noto Sans Italic'], 'text-size': 11, 'text-max-width': 8 }, paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.2, 'text-opacity': 0.8 } },
        { id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11, filter: cls(['suburb', 'neighbourhood', 'quarter', 'village', 'hamlet']), layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 16, 13], 'text-transform': 'uppercase', 'text-letter-spacing': 0.08, 'text-max-width': 8 }, paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.5, 'text-opacity': 0.85 } },
        { id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 6, filter: cls(['town']), layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 14], 'text-max-width': 8 }, paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } },
        { id: 'place-city', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 3, filter: cls(['city']), layout: { 'text-field': NAME, 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 3, ['case', ['<=', ['get', 'rank'], 2], 12, 10], 10, ['case', ['<=', ['get', 'rank'], 2], 20, 15]], 'text-max-width': 8, 'symbol-sort-key': ['get', 'rank'] }, paint: { 'text-color': c.textStrong, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } },
        { id: 'place-country', type: 'symbol', source: 'omt', 'source-layer': 'place', maxzoom: 7, filter: cls(['country']), layout: { 'text-field': NAME, 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 1, 10, 6, 15], 'text-transform': 'uppercase', 'text-letter-spacing': 0.18, 'text-max-width': 7 }, paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.5, 'text-opacity': 0.8 } },
      ],
    };
  }

  // ---------- Hjelpere ----------
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ll = (p) => [p.lng, p.lat];
  function boundsOf(coords) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    coords.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); });
    return [[a, b], [c, d]];
  }
  const fc = (features) => ({ type: 'FeatureCollection', features });
  const line = (coords, props) => ({ type: 'Feature', properties: props || {}, geometry: { type: 'LineString', coordinates: coords } });

  // ---------- Kartet ----------
  function create(el, opts) {
    const o = opts || {};
    const st = {
      map: null, ready: false, dark: !!o.dark, model: null, routes: {},
      markers: new Map(), legFeatures: [], arcs: new Map(), journeys: [],
      view: null, anim: 0, label: null, pending: null,
      filterDay: null, // valgt dag i dagvelgeren: bare den dagens punkter og flybuer
    };

    const map = new maplibregl.Map({
      container: el,
      style: style(st.dark),
      center: [-99.1, 19.4],
      zoom: 1.6,
      attributionControl: { compact: true },
      dragRotate: true,
      pitchWithRotate: true,
      maxPitch: 60,
      fadeDuration: 150,
      cooperativeGestures: false,
      locale: {
        'Map.Title': 'Kart', 'NavigationControl.ZoomIn': 'Zoom inn', 'NavigationControl.ZoomOut': 'Zoom ut',
        'NavigationControl.ResetBearing': 'Snu kartet mot nord', 'AttributionControl.ToggleAttribution': 'Vis kilder for kartet',
        'GlobeControl.Enable': 'Vis som globus', 'GlobeControl.Disable': 'Vis som flatt kart',
      },
    });
    st.map = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right');
    map.touchZoomRotate.disableRotation();

    function addOverlay() {
      const c = PAL[st.dark ? 'dark' : 'light'];
      const empty = fc([]);
      ['arcs', 'arc-active', 'legs', 'leg-active'].forEach((id) => { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: empty }); });
      map.addLayer({ id: 'arcs', type: 'line', source: 'arcs', layout: { 'line-cap': 'round' }, paint: { 'line-color': c.arc, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 2, 8, 2.6], 'line-opacity': 0.75, 'line-dasharray': [2, 1.6] } });
      map.addLayer({ id: 'arc-active-glow', type: 'line', source: 'arc-active', layout: { 'line-cap': 'round' }, paint: { 'line-color': c.arcActive, 'line-width': 9, 'line-opacity': 0.18, 'line-blur': 4 } });
      map.addLayer({ id: 'arc-active', type: 'line', source: 'arc-active', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.arcActive, 'line-width': 3 } });
      map.addLayer({ id: 'legs-car', type: 'line', source: 'legs', filter: ['all', ['==', ['get', 'mode'], 'car'], ['==', ['get', 'day'], '']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.legDay, 'line-width': 2.5, 'line-opacity': 0.4 } });
      map.addLayer({ id: 'legs-foot', type: 'line', source: 'legs', filter: ['all', ['==', ['get', 'mode'], 'foot'], ['==', ['get', 'day'], '']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.legDay, 'line-width': 2.5, 'line-opacity': 0.45, 'line-dasharray': [0.1, 2] } });
      map.addLayer({ id: 'leg-active-case', type: 'line', source: 'leg-active', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.legCase, 'line-width': 8, 'line-opacity': 0.9 } });
      map.addLayer({ id: 'leg-active-car', type: 'line', source: 'leg-active', filter: ['==', ['get', 'mode'], 'car'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.leg, 'line-width': 4.5 } });
      map.addLayer({ id: 'leg-active-foot', type: 'line', source: 'leg-active', filter: ['==', ['get', 'mode'], 'foot'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.leg, 'line-width': 5, 'line-dasharray': [0.01, 1.6] } });
      map.getSource('arcs').setData(fc([...st.arcs.values()].map((a) => line(a.coords, { id: a.id }))));
      map.getSource('legs').setData(fc(st.legFeatures));
      st.ready = true;
      applyFilter();
      if (st.view) apply(st.view, true);
    }
    map.on('load', addOverlay);
    // Uten nett feiler kartfliser som ikke er lagret. Det er ventet: kartet viser det det har.
    // (Uten denne logger MapLibre én konsollfeil per flis.) Andre feil logges som advarsel.
    map.on('error', (e) => {
      const err = e && e.error;
      if (err && (err.name === 'AJAXError' || /Failed to fetch|NetworkError|Load failed/i.test(err.message || ''))) return;
      if (window.console) console.warn('Kart:', err && err.message ? err.message : err);
    });
    // Kildehenvisningen starter sammenslått (i-knappen), så den ikke dekker kartet
    map.once('load', () => { const a = el.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); });
    map.on('style.load', () => { if (st.ready) addOverlay(); });

    // ---------- Data ----------
    function setData(model, routes) {
      st.lastKey = ''; // ny plan: tegn visningen på nytt neste gang
      st.model = model;
      st.routes = routes || {};
      // Flybuer og reiser (sammenhengende flyetapper med under 12 timer mellom)
      st.arcs.clear();
      model.flights.forEach((f) => {
        const a = f.flight && f.flight.fromAp, b = f.flight && f.flight.toAp;
        if (a && b) st.arcs.set(f.id, { id: f.id, coords: C.greatCircle(a, b) });
      });
      st.journeys = [];
      let cur = null;
      model.flights.forEach((f) => {
        const prev = cur && cur[cur.length - 1];
        if (prev && !isNaN(prev.endAt) && f.startAt - prev.endAt < 12 * 3600e3 && f.startAt >= prev.endAt) cur.push(f);
        else { cur = [f]; st.journeys.push(cur); }
      });
      // Etapper på bakken
      st.legFeatures = model.legs.map((leg) => {
        const t = C.legTravel(leg, st.routes);
        const coords = t.geom ? C.decodePolyline(t.geom) : [ll(leg.from), ll(leg.to)];
        leg.travel = t;
        leg.coords = coords;
        return line(coords, { id: leg.target, day: leg.day, mode: t.mode, ap: C.isAirportLeg(leg) });
      });
      if (st.ready) {
        map.getSource('arcs').setData(fc([...st.arcs.values()].map((a) => line(a.coords, { id: a.id }))));
        map.getSource('legs').setData(fc(st.legFeatures));
      }
      buildMarkers();
    }

    function buildMarkers() {
      st.markers.forEach((m) => m.marker.remove());
      st.markers.clear();
      st.alias = new Map();
      const model = st.model;
      const add = (key, p, cls, html, label, z, days) => {
        if (st.markers.has(key) || p.lat == null) return;
        // MapLibre styrer transform på ytterelementet; animasjon og skalering skjer på knappen inni.
        const wrap = document.createElement('div');
        wrap.className = 'mk-wrap';
        wrap.style.zIndex = z || 1;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'mk ' + cls;
        el.innerHTML = html;
        el.setAttribute('aria-label', label);
        el.tabIndex = -1; // snarvei for mus og finger; med tastatur brukes lista (ellers 15 stopp før tidslinjen)
        el.title = label;
        el.addEventListener('click', (e) => { e.stopPropagation(); if (o.onMarker) o.onMarker(key); });
        wrap.appendChild(el);
        const marker = new maplibregl.Marker({ element: wrap, anchor: 'center' }).setLngLat(ll(p)).addTo(map);
        st.markers.set(key, { marker, el, wrap, z: z || 1, days: days ? new Set(days) : null });
      };
      // Flyplasser
      const seenAp = new Set();
      model.flights.forEach((f) => {
        [f.flight && f.flight.from, f.flight && f.flight.to].forEach((code) => {
          if (!code || seenAp.has(code) || !model.airports[code]) return;
          seenAp.add(code);
          const a = model.airports[code];
          const days = model.flights.filter((g) => g.flight && (g.flight.from === code || g.flight.to === code)).flatMap((g) => [g.date, g.arrDate]);
          add(`flyplass-${code}`, a, 'mk-ap', `<span>${code}</span>`, `${a.name} (${code})`, 1, days);
        });
      });
      // Hotell
      model.hotels.forEach((h) => { if (h.hasPos) add(h.id, h, 'mk-hotel', 'H', `Hotell: ${h.title}`, 3, model.days.filter((d) => d >= h.date && d <= (h.end || h.date))); });
      // Stopp nummerert per dag
      model.days.forEach((d) => {
        let n = 0;
        model.entries(d).forEach((e) => {
          const it = e.it;
          if (e.kind !== 'item' || !it.hasPos || ['hotell', 'fly', 'oppgave'].includes(it.type)) return;
          const h = C.hotelAt(model, it, d);
          if (h) { st.alias.set(it.id, h.id); return; } // på hotellet: H-markøren, ikke eget nummer
          add(it.id, it, `mk-stop t-${it.type}${it.status === 'ide' ? ' mk-idea' : ''}`, String(++n), `${n}. ${it.title}`, 2, [d]);
        });
      });
      // Idéer uten dato
      model.items.forEach((it) => { if (!it.date && it.hasPos && it.type !== 'oppgave') add(it.id, it, `mk-idea t-${it.type}`, '', `Idé: ${it.title}`, 0); });
      applyFilter();
      if (st.ready) queueDeclutter();
    }

    // Én dag valgt: skjul markører og flybuer som ikke hører til dagen (også idéer uten dato)
    function applyFilter() {
      if (!st.model) return;
      const f = st.fk = st.filterDay ? C.dayMapKeys(st.model, st.filterDay) : null;
      st.markers.forEach((m, key) => m.wrap.classList.toggle('is-off', !!f && !f.keys.has(key)));
      if (st.ready && map.getLayer('arcs')) map.setLayoutProperty('arcs', 'visibility', f ? 'none' : 'visible');
      queueDeclutter();
    }
    function setFilter(day) {
      if ((day || null) === st.filterDay) return;
      st.filterDay = day || null;
      st.lastKey = ''; // samme visning skal tegnes på nytt (rutene avhenger av filteret)
      applyFilter();
    }

    // Skjul markører som ville ligget oppå en viktigere markør (f.eks. KRS/AMS/LHR sett fra langt unna).
    let declutterQueued = false;
    function declutter() {
      declutterQueued = false;
      const placed = [];
      const rank = (m) => (m.rank >= 0 ? m.rank : 1e3) + (m.el.classList.contains('is-dim') ? 1e4 : 0) - m.z;
      const list = [...st.markers.values()].sort((a, b) => rank(a) - rank(b));
      list.forEach((m) => {
        if (m.wrap.classList.contains('is-off')) return;
        const pt = map.project(m.marker.getLngLat());
        const w = (m.el.offsetWidth || 28) / 2 + 2, h = (m.el.offsetHeight || 28) / 2 + 2;
        const box = { x0: pt.x - w, x1: pt.x + w, y0: pt.y - h, y1: pt.y + h };
        const clash = placed.some((q) => q.x0 < box.x1 && box.x0 < q.x1 && q.y0 < box.y1 && box.y0 < q.y1);
        m.wrap.classList.toggle('is-hidden', clash);
        if (!clash) placed.push(box);
      });
    }
    function queueDeclutter() {
      if (declutterQueued) return;
      declutterQueued = true;
      requestAnimationFrame(declutter);
    }
    map.on('move', queueDeclutter);

    function setActiveMarkers(ids0, day) {
      const ids = ids0.map((i) => (st.alias && st.alias.get(i)) || i);
      st.markers.forEach((m, key) => {
        m.rank = ids.indexOf(key);
        m.el.classList.toggle('is-active', m.rank >= 0);
        m.wrap.style.zIndex = ids.includes(key) ? 20 : m.z;
        m.el.classList.toggle('is-dim', !!day && !st.fk && !ids.includes(key) && !(m.days && m.days.has(day)));
      });
    }

    // ---------- Kamera ----------
    function pad() { return framePad(el); }
    function camera(coords, opt) {
      const p = opt || {};
      if (!coords.length) return;
      const padding = pad();
      let target;
      if (coords.length === 1) target = { center: coords[0], zoom: p.zoom || 14 };
      else {
        const cam = map.cameraForBounds(boundsOf(coords), { padding, maxZoom: p.maxZoom || 16 });
        if (!cam) return;
        target = { center: cam.center, zoom: cam.zoom };
      }
      if (p.zoomOut) target.zoom = Math.max(0.6, target.zoom - p.zoomOut);
      if (p.minZoom) target.zoom = Math.max(target.zoom, p.minZoom);
      target.pitch = p.pitch || 0;
      target.bearing = p.bearing || 0;
      if (p.pitch) target.zoom -= 0.25;
      // v49: står alt allerede godt synlig i kartet (og det er ikke altfor langt ute), flytter ikke kartet seg.
      // Da bytter bare markøren og ruta, så kartet ikke hopper fram og tilbake mellom kort i samme bydel.
      if (!p.force && inView(coords, padding, target.zoom)) return;
      map.stop();
      if (reduced() || p.instant) { map.jumpTo(target); return; }
      // Kort flytt (samme by): rolig glid uten «fly»-buen som zoomer ut og inn igjen. Langt: flyTo som før.
      const c = map.project(target.center), cv = map.getCanvas();
      const w = cv.clientWidth || 300, h = cv.clientHeight || 200;
      const near = Math.abs(map.getZoom() - target.zoom) <= 4 && c.x > -w && c.x < 2 * w && c.y > -h && c.y < 2 * h;
      if (near) map.easeTo({ ...target, duration: 650, essential: false });
      else {
        const far = Math.abs(map.getZoom() - target.zoom) > 4;
        map.flyTo({ ...target, duration: far ? 2200 : 1300, curve: 1.35, essential: false });
      }
    }
    // Alle punktene ligger innenfor kantavstanden, og kartet er ikke mer enn 1,5 zoomnivå lenger ute enn målet
    function inView(coords, padding, zoom) {
      if (!st.ready || map.isMoving()) return false;
      if (zoom - map.getZoom() > 1.5) return false;
      const cv = map.getCanvas(), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return false;
      return coords.every((ll0) => {
        const q = map.project(ll0);
        return q.x >= padding.left && q.x <= w - padding.right && q.y >= padding.top && q.y <= h - padding.bottom;
      });
    }

    function drawArcs(flights) {
      cancelAnimationFrame(st.anim);
      const lines = flights.map((f) => st.arcs.get(f.id)).filter(Boolean);
      const src = map.getSource('arc-active');
      if (!src) return;
      if (!lines.length) { src.setData(fc([])); return; }
      if (reduced()) { src.setData(fc(lines.map((a) => line(a.coords)))); return; }
      const total = lines.reduce((s, a) => s + a.coords.length, 0);
      const t0 = performance.now(), dur = Math.min(2400, 900 + lines.length * 450);
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        let left = Math.max(2, Math.round(e * total));
        const feats = [];
        for (const a of lines) {
          if (left <= 0) break;
          const n = Math.min(a.coords.length, left);
          if (n >= 2) feats.push(line(a.coords.slice(0, n)));
          left -= a.coords.length;
        }
        src.setData(fc(feats));
        if (k < 1) st.anim = requestAnimationFrame(step);
      };
      st.anim = requestAnimationFrame(step);
    }

    function showLeg(leg) {
      const src = map.getSource('leg-active');
      if (st.label) { st.label.remove(); st.label = null; }
      if (!src) return;
      if (!leg) { src.setData(fc([])); return; }
      const t = leg.travel || C.legTravel(leg, st.routes);
      src.setData(fc([line(leg.coords, { mode: t.mode })]));
      // Reisetiden står i teksten øverst i kartet, ikke som egen etikett på linja (det ble dobbelt opp)
    }

    function setDay(day, strong) {
      let f = day ? ['==', ['get', 'day'], day] : ['==', ['get', 'day'], ''];
      if (st.fk) f = ['all', f, ['in', ['get', 'id'], ['literal', [...st.fk.legs]]]]; // én dag valgt: bare etappene i dagens by
      ['legs-car', 'legs-foot'].forEach((id) => {
        if (!map.getLayer(id)) return;
        const mode = id === 'legs-car' ? 'car' : 'foot';
        map.setFilter(id, ['all', ['==', ['get', 'mode'], mode], f]);
      });
      // v53: dag valgt og ingen kort trykket: stiene mellom stoppene tydelig (tykkere, sterkere farge)
      const on = !!(strong && day);
      if (map.getLayer('legs-car')) { map.setPaintProperty('legs-car', 'line-width', on ? 4.5 : 2.5); map.setPaintProperty('legs-car', 'line-opacity', on ? 0.9 : 0.4); map.setPaintProperty('legs-car', 'line-color', on ? PAL[st.dark ? 'dark' : 'light'].leg : PAL[st.dark ? 'dark' : 'light'].legDay); }
      if (map.getLayer('legs-foot')) { map.setPaintProperty('legs-foot', 'line-width', on ? 5 : 2.5); map.setPaintProperty('legs-foot', 'line-opacity', on ? 0.95 : 0.45); map.setPaintProperty('legs-foot', 'line-color', on ? PAL[st.dark ? 'dark' : 'light'].leg : PAL[st.dark ? 'dark' : 'light'].legDay); map.setPaintProperty('legs-foot', 'line-dasharray', on ? [0.01, 1.6] : [0.1, 2]); }
    }

    // ---------- Visninger ----------
    // view: { type: 'trip' | 'day' | 'flight' | 'arrival' | 'stop' | 'hotel' | 'checkout' | 'night' | 'point', id, day }
    function apply(view, instant) {
      // Én dag valgt: ingen fly på kartet, så fly og landing vises som resten av dagen
      // Én dag valgt: fly, landing og steder utenfor dagens by (f.eks. utsjekk der man reiser fra) vises som dagen
      if (st.fk && view.type !== 'day' && (['flight', 'arrival'].includes(view.type) || (view.id && !st.fk.keys.has(view.id)))) view = { type: 'day', day: st.filterDay };
      st.view = view;
      if (!st.ready || !st.model) return;
      const model = st.model;
      const it = view.id ? model.byId.get(view.id) : null;
      cancelAnimationFrame(st.anim);
      setDay(view.day || null, view.type === 'day');
      // Idélista handler om steder, ikke reisen: skjul flybuene der
      if (map.getLayer('arcs')) map.setLayoutProperty('arcs', 'visibility', st.filterDay || view.type === 'ideas' || view.type === 'point' ? 'none' : 'visible');
      const mexicoPts = () => model.items.filter((x) => x.hasPos && x.date && C.inMexico(x)).map(ll);
      const dayPts = (d) => {
        const pts = [];
        if (st.fk) { // én dag valgt: dagens by
          model.legs.filter((l) => l.day === d && st.fk.legs.has(l.target)).forEach((l) => pts.push(...(l.coords || [ll(l.from), ll(l.to)])));
          st.fk.keys.forEach((id) => { const it = model.byId.get(id); if (it && it.hasPos) pts.push(ll(it)); });
          return pts;
        }
        model.legs.filter((l) => l.day === d).forEach((l) => pts.push(...(l.coords || [ll(l.from), ll(l.to)])));
        model.entries(d).forEach((e) => { if (e.it.hasPos && e.it.type !== 'oppgave') pts.push(ll(e.it)); });
        const n = model.night(d);
        if (n.hotel && n.hotel.hasPos && !n.onPlane) pts.push(ll(n.hotel));
        return pts;
      };
      const flightsOf = (d) => model.flights.filter((f) => f.date === d || f.arrDate === d);
      const inst = { instant: !!instant };

      switch (view.type) {
        case 'trip': {
          drawArcs([]); showLeg(null); setActiveMarkers([], null);
          camera(mexicoPts(), { maxZoom: 7, ...inst });
          break;
        }
        case 'day': {
          showLeg(null);
          const fl = st.filterDay ? [] : flightsOf(view.day);
          const pts = dayPts(view.day);
          fl.forEach((f) => { const a = st.arcs.get(f.id); if (a) pts.push(...a.coords); });
          drawArcs(fl);
          setActiveMarkers(model.entries(view.day).map((e) => e.it.id), view.day);
          if (pts.length) camera(pts, { maxZoom: 14.5, zoom: 13, ...inst }); // ett punkt (bare hotellet): bydelen rundt
          else camera(mexicoPts(), { maxZoom: 7, ...inst });
          break;
        }
        case 'flight': {
          showLeg(null);
          const j = st.journeys.find((x) => x.includes(it)) || [it];
          const coords = [];
          j.forEach((f) => { const a = st.arcs.get(f.id); if (a) coords.push(...a.coords); });
          drawArcs(j);
          // Denne etappens flyplasser først, så de vinner når markørene ligger oppå hverandre.
          const aps = [it, ...j].flatMap((f) => [f.flight && f.flight.from, f.flight && f.flight.to]).filter(Boolean).map((c) => `flyplass-${c}`);
          setActiveMarkers(aps, null);
          if (coords.length) camera(coords, { maxZoom: 9, ...inst });
          else if (it.hasPos) camera([ll(it)], { zoom: 10, ...inst });
          break;
        }
        case 'arrival': {
          drawArcs([it]); showLeg(model.legs.find((l) => l.day === view.day && l.from.airport && it.flight && l.from.airport === it.flight.to) || null);
          const ap = it.arrPoint;
          setActiveMarkers(ap ? [ap.id] : [], view.day);
          if (ap) camera([ll(ap)], { zoom: 10.5, ...inst });
          break;
        }
        case 'ideas': {
          // Idélista: alle idéene (eller en gruppe), med hotellene som holdepunkt
          drawArcs([]); showLeg(null);
          const ids = view.ids || model.items.filter((x) => x.status === 'ide' && !x.date && x.hasPos).map((x) => x.id);
          const pts = ids.map((i) => model.byId.get(i)).filter((x) => x && x.hasPos).map(ll);
          setActiveMarkers(ids, null);
          if (pts.length) camera(pts, { maxZoom: 14, ...inst });
          else camera(mexicoPts(), { maxZoom: 7, ...inst });
          break;
        }
        case 'stop': case 'hotel': case 'point': {
          if (!it) break;
          drawArcs([]);
          let leg = view.leg ? model.legFor(view.leg) : null;
          if (st.fk && leg && !st.fk.legs.has(leg.target)) leg = null;
          showLeg(leg);
          setActiveMarkers([it.id], view.day);
          if (leg && leg.coords) {
            const short = leg.straight < 3;
            camera(leg.coords, { maxZoom: 16.5, pitch: short ? 45 : 0, ...inst });
          } else if (it.hasPos) camera([ll(it)], { zoom: view.type === 'hotel' ? 15 : 15.5, pitch: 40, ...inst });
          break;
        }
        case 'checkout': case 'night': {
          if (!it) break;
          drawArcs([]); showLeg(null);
          setActiveMarkers([it.id], view.day);
          if (it.hasPos) camera([ll(it)], { zoom: 14.2, pitch: view.type === 'night' ? 30 : 0, ...inst });
          break;
        }
        default: break;
      }
    }

    function show(view) {
      const key = JSON.stringify(view);
      if (st.lastKey === key) return;
      st.lastKey = key;
      apply(view, false);
    }

    function setTheme(dark) {
      if (dark === st.dark) return;
      st.dark = dark;
      st.ready = false;
      map.setStyle(style(dark), { diff: false });
      map.once('style.load', () => { addOverlay(); });
    }

    return { map, setData, show, setFilter, setTheme, resize: () => map.resize(), get view() { return st.view; } };
  }

  // Kantavstand for utsnittet. Tar hensyn til tekstboksen (øverst på mobil, nederst på PC),
  // håndtaket nederst og høyden: det lille kartet på mobil er bare ca. 130 px høyt.
  // Minst en halv markør (aktiv markør er ca. 40 px) inn fra kanten, så ingen kuttes.
  function framePad(el) {
    const r = el.getBoundingClientRect();
    const small = r.width < 640, low = r.height < 260;
    const capEl = el.parentNode && el.parentNode.querySelector('.map-caption');
    const cap = capEl && capEl.textContent.trim() ? capEl.getBoundingClientRect() : null;
    const capTop = cap && cap.height && cap.top - r.top < r.height / 2;
    let top = small ? (low ? 26 : 44) : 44, bottom = small ? (low ? 26 : 44) : 84;
    if (cap && cap.height) {
      if (capTop) top = Math.max(top, Math.round(cap.bottom - r.top + (low ? 18 : 22)));
      else bottom = Math.max(bottom, Math.round(r.bottom - cap.top + 22));
    }
    // Aldri mer kant enn at det blir minst 40 % igjen til innholdet
    const room = r.height * 0.6;
    if (top + bottom > room) { const k = room / (top + bottom); top = Math.round(top * k); bottom = Math.round(bottom * k); }
    const side = small ? (low ? 32 : 44) : Math.min(64, Math.max(44, r.width * 0.07));
    return { top, bottom, left: side, right: small ? side : side + 40 };
  }

  // Fliser som trengs for bruk uten nett: oversikt over reisen og gatenivå rundt hvert sted.
  function tileList(model) {
    const tiles = new Set();
    const t = (lng, lat, z) => {
      const n = 2 ** z;
      const x = Math.floor(((lng + 180) / 360) * n);
      const la = lat * Math.PI / 180;
      const y = Math.floor((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n);
      return [Math.min(n - 1, Math.max(0, x)), Math.min(n - 1, Math.max(0, y))];
    };
    const box = (w, s, e, nth, z) => {
      const [x0, y0] = t(w, nth, z), [x1, y1] = t(e, s, z);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles.add(`${z}/${x}/${y}`);
    };
    // Verden og Atlanteren grovt
    for (let z = 0; z <= 3; z++) box(-125, 5, 30, 65, z);
    // Mexico
    for (let z = 4; z <= 7; z++) box(-106, 13.5, -92, 23, z);
    // Rundt hvert sted: by (z8–11) og gatenivå (z12–14)
    const pts = model.items.filter((x) => x.hasPos && C.inMexico(x)).map((x) => ({ lat: x.lat, lng: x.lng }));
    Object.values(model.airports).forEach((a) => { if (C.inMexico(a)) pts.push(a); });
    pts.forEach((p) => {
      const r = (km) => [km / 111, km / (111 * Math.cos(p.lat * Math.PI / 180))];
      [[8, 25], [9, 18], [10, 12], [11, 8], [12, 5], [13, 3], [14, 1.6]].forEach(([z, k]) => {
        const [dy, dx] = r(k);
        box(p.lng - dx, p.lat - dy, p.lng + dx, p.lat + dy, z);
      });
    });
    // Langs etappene (gatenivå)
    (model.legs || []).forEach((l) => {
      (l.coords || []).forEach((c, i) => { if (i % 4 === 0) { const [x, y] = t(c[0], c[1], 14); tiles.add(`14/${x}/${y}`); } });
    });
    return [...tiles];
  }

  window.TripMap = { create, tileList, style, OFM, framePad };
})();
