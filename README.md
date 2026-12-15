# Mexico-tur

Reiseplan med tidslinje og kart for turen til Mexico.

**Åpne appen: https://b1lars1.github.io/mexico-tur/**

Lag gjerne et bokmerke på hjemskjermen (Safari: Del → Legg til på Hjem-skjerm). Appen viser planen selv om du mister dekningen, så lenge du har åpnet den med nett én gang. Kartfliser trenger nett.

## Hva appen viser

- Turens navn, datoer og nedtelling (dager til avreise, eller «Dag X av Y» under turen), og neste avtale.
- **Dagvelger:** «Hele turen» eller én dag om gangen. Appen husker hva du valgte sist.
- **Tidslinje:** avtalene sortert på klokkeslett, «Sover på …» for hver natt og utsjekk på utsjekksdagen. Fly vises som avgang → ankomst.
- **Kart:** alle steder, eller dagens stopp nummerert i rekkefølge med linje mellom og hotellet merket med H. Fargen viser typen. Hule punkter er idéer uten dato.
- **Ønskeliste:** ting uten dato. Når du har valgt en dag, sorteres den etter avstand fra dagens hotell.
- Filter på type og søk.
- På hvert kort: avstand fra hotellet (i luftlinje), lenke til Google Maps og til bookingen. Per dag: «Åpne dagens rute i Google Maps».

Alle tider er lokal tid på stedet.

## Legge inn en reservasjon

### Via Claude (anbefalt, fungerer fra mobilen)

1. Åpne [claude.ai/code](https://claude.ai/code) (eller Claude-appen → Code) og start en økt med repoet **B1Lars1/mexico-tur**. Velg gjerne miljøet **mexico-tur**, som har tilgang til kartoppslag.
2. Lim inn bekreftelses-e-posten, eller skriv kort hva det er, for eksempel:
   - «Middag på Restaurante X fredag 26. feb kl. 14, ref 4471»
   - «Idé: Hierve el Agua, dagstur fra Oaxaca»
   - «Flytt middagen på lørdag til 21:00»
3. Claude finner adresse og koordinater, legger det inn i `data/plan.json`, sjekker filen og publiserer. Siden er oppdatert etter et par minutter.

Instruksene Claude følger, står i [CLAUDE.md](CLAUDE.md).

### Redigere filen selv på GitHub

1. Åpne [data/plan.json](https://github.com/B1Lars1/mexico-tur/edit/main/data/plan.json) og trykk på blyanten.
2. Legg til en avtale i `items`-lista. Mal:
   ```json
   {
     "id": "middag-restaurante-x",
     "type": "restaurant",
     "status": "booket",
     "title": "Middag på Restaurante X",
     "date": "2027-02-26",
     "time": "14:00",
     "end": "",
     "endTime": "",
     "place": "Calle Ejemplo 123, Roma Nte., Ciudad de México",
     "lat": 19.41900,
     "lng": -99.16500,
     "ref": "4471",
     "url": "",
     "cost": "",
     "note": ""
   }
   ```
   Husk komma mellom avtalene.
3. Trykk **Commit changes**. GitHub sjekker filen automatisk (fanen *Actions*). Blir den rød, er noe galt; feilmeldingen sier hva.

**Feltene i korte trekk:**

| Felt | Verdi |
| --- | --- |
| `type` | `fly`, `hotell`, `restaurant`, `aktivitet`, `transport` eller `annet` |
| `status` | `booket` eller `ide` |
| `date`, `end` | `ÅÅÅÅ-MM-DD`. Hotell: innsjekk og utsjekk. Fly: avgang og ankomst. Tom `date` = ønskeliste. |
| `time`, `endTime` | `TT:MM`, lokal tid |
| `lat`, `lng` | Tall. Høyreklikk på stedet i Google Maps for å kopiere dem. Lengdegrad er negativ i Mexico. |
| `ref`, `url`, `cost`, `note` | Fritekst (url må starte med `https://`) |

Fullstendig beskrivelse står i [CLAUDE.md](CLAUDE.md).

Repoet er offentlig. Ikke legg inn PIN-koder, kortnumre, passnumre eller telefonnumre.

## Teknisk

- Ren HTML, CSS og JavaScript uten byggesteg. Kart med [Leaflet](https://leafletjs.com/) og [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Publiseres med GitHub Pages fra `main`.
- Validering: `node scripts/validate.js` (kjøres også som GitHub Action).
- Test lokalt: `python3 -m http.server 8000` og åpne http://localhost:8000.
