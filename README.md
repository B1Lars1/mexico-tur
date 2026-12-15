# Mexico-tur

Reiseplan med tidslinje og kart for turen til Mexico.

**Åpne appen: https://b1lars1.github.io/mexico-tur/**

Legg den på hjemskjermen (iPhone: Del → «Legg til på Hjem-skjerm», Android: meny → «Installer app»). Da virker planen også uten dekning. Kartet kan lastes ned på forhånd under **Nyttig → Uten nett**.

## Hva appen viser

- **Plan:** tidslinje dag for dag med kart som følger med når du blar.
  - Fly vises som en bue over hele strekningen, med lokal tid i begge ender og norsk tid ved siden av.
  - Restauranter og aktiviteter vises på gatenivå med gangrute (eller taxi over ca. 2,5 km) fra forrige sted, og «Dra senest kl. …».
  - Hotell: «Sover på …» hver natt og utsjekk på utsjekksdagen.
  - Vær per dag (varsel de siste 16 dagene før, ellers klimanormal), soloppgang og solnedgang.
  - Øverst: klokka i Mexico og Norge, nedtelling og neste avtale. Under turen åpner appen på i dag.
  - «Vis til sjåføren»: adressen i stor skrift med «Por favor, lléveme a:».
  - Flystatus-lenke på hvert fly. Søk og filter på type. «I nærheten»: idéer sortert etter avstand.
- **Huskeliste:** frister (avbestilling, sen ankomst, bagasje). Blir oransje og rød når fristen nærmer seg.
- **Pakking:** fra bookingene (antrekk, bagasjegrenser), været og en standardliste.
- **Budsjett:** prisene omregnet til kroner med faste kurser.
- **Nyttig:** nødnummer, ambassaden, tips, spanske fraser, kalenderabonnement og nedlasting av kart.

Alle tider er lokal tid på stedet. Avkryssinger lagres på telefonen.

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
     "cost": { "amount": 1450, "currency": "MXN", "paid": false, "note": "" },
     "note": ""
   }
   ```
   Husk komma mellom avtalene.
3. Trykk **Commit changes**. GitHub sjekker filen automatisk (fanen *Actions*). Blir den rød, er noe galt; feilmeldingen sier hva.

**Feltene i korte trekk:**

| Felt | Verdi |
| --- | --- |
| `type` | `fly`, `hotell`, `restaurant`, `aktivitet`, `transport`, `annet` eller `oppgave` (huskeliste) |
| `status` | `booket` eller `ide` (oppgave: `aktiv` eller `gjort`) |
| `date`, `end` | `ÅÅÅÅ-MM-DD`. Hotell: innsjekk og utsjekk. Fly: avgang og ankomst. Tom `date` = ønskeliste. |
| `time`, `endTime` | `TT:MM`, lokal tid |
| `lat`, `lng` | Tall. Høyreklikk på stedet i Google Maps for å kopiere dem. Lengdegrad er negativ i Mexico. |
| `cost` | `{ "amount": 1450, "currency": "MXN", "paid": false, "note": "" }`, eller `""` hvis ingen pris |
| `ref`, `url`, `note` | Fritekst (url må starte med `https://`) |

Fullstendig beskrivelse står i [CLAUDE.md](CLAUDE.md).

Repoet er offentlig. Ikke legg inn PIN-koder, kortnumre, passnumre, telefonnumre eller bestillingskoder for fly.

## Teknisk

- Ren HTML, CSS og JavaScript uten byggesteg. Kart med [MapLibre GL JS](https://maplibre.org/) (i `vendor/`) og fliser fra [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://www.openmaptiles.org/), data © [OpenStreetMap](https://www.openstreetmap.org/copyright)-bidragsytere.
- Ruter: [OSRM](https://routing.openstreetmap.de/) via `scripts/routes.js`, lagret i `data/routes.json`. Vær: [Open-Meteo](https://open-meteo.com/). Kurser: Norges Bank.
- Publiseres med GitHub Pages fra `main`.
- `node scripts/oppdater.js` validerer planen og lager ruter, klimadata og `kalender.ics` på nytt. GitHub Action gjør det samme ved push til `main`.
- Test lokalt: `python3 -m http.server 8000` og åpne http://localhost:8000 (legg til `?nå=2027-02-27T19:30-06:00` for å se en dag på turen).
