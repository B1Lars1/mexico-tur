#!/usr/bin/env node
// Falsk «maps.app.goo.gl» for testene av scripts/lenker.js. Kjører som egen prosess (curl kalles synkront).
// Skriver porten på første linje. Stier: /ok… → lang google.com/maps/place-lenke, /consent… → samtykkeside,
// /page… → 200 uten omdirigering (mellomside), /chain… → to steg, /evil… → annen vert,
// /pepe… → maps.google.com/?q=<Plus Code> <navn>, <adresse> (slik Google svarte på en ekte lenke), ellers 404.
'use strict';
const http = require('http');
const LONG = 'https://www.google.com/maps/place/Bello+Puerto+(Cocina+De+Mar)/@15.8620,-97.0710,17z/data=!4m6!3m5!1s0x0:0x0!8m2!3d15.8622917!4d-97.0708218!16s%2Fg%2F11';
const routes = {
  ok: [302, LONG],
  chain: [301, 'https://maps.app.goo.gl/okchain'],
  consent: [302, 'https://consent.google.com/m?continue=https://maps.app.goo.gl/x&gl=NO'],
  evil: [302, 'https://169.254.169.254/latest/meta-data/'],
  outside: [302, 'https://www.google.com/maps/place/Oslo+S/@59.91,10.75,17z/data=!3d59.9110!4d10.7500'],
  page: [200, ''],
  pepe: [302, "https://maps.google.com/?q=RXW3+6X7+Pepe's+Fish+Tacos,+Av.+Oaxaca,+Linda+Vista,+70934+Brisas+de+Zicatela,+Oax.,+Mexico&ftid=0x85b8f9ca297808f1:0xe43e1fbc665f2157&entry=gps"],
};
const srv = http.createServer((req, res) => {
  const key = Object.keys(routes).find((k) => req.url.startsWith(`/${k}`));
  if (!key) { res.writeHead(404); res.end(); return; }
  const [status, loc] = routes[key];
  res.writeHead(status, loc ? { Location: loc } : { 'Content-Type': 'text/html' });
  res.end(status === 200 ? '<html>Mellomside</html>' : '');
});
srv.listen(0, '127.0.0.1', () => console.log(srv.address().port));
