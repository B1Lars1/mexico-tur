# CLAUDE.md – Mexico-tur

Statisk reiseplan-app for en tur til Mexico. Publiseres med GitHub Pages fra `main` (rot):
**https://b1lars1.github.io/mexico-tur/**

Snakk norsk (bokmål) med brukeren. All tekst i appen er på norsk.

Er du orkestratoren (sesjonen som styrer arbeidet og setter i gang andre sesjoner), les `ORKESTRERING.md`. Er du startet av orkestratoren, send den en melding når du er ferdig eller står fast. Navnet står i `ORKESTRERING.md`. Be aldri om nye nettverkstilganger i miljøet. Velg en løsning som virker uten.

## Filer

| Fil | Hva |
| --- | --- |
| `data/plan.json` | **All data.** Turen og alle reservasjoner. Det er bare denne du vanligvis endrer. |
| `index.html`, `css/style.css`, `js/app.js` | Appen. Ren HTML/CSS/JS uten byggesteg. Leaflet 1.9.4 fra unpkg (låst versjon med SRI). |
| `sw.js` | Enkel offline-støtte (nett først, så mellomlager). Bump `CACHE`-navnet hvis du endrer hvordan den lagrer. |
| `scripts/validate.js` | Validering av planen. Node, ingen avhengigheter. |
| `.github/workflows/validate.yml` | Kjører valideringen ved push og PR. |

Ingen database, ingen innlogging, ingen skjema i appen. Repoet er offentlig, og brukeren har sagt at ingenting i planen er hemmelig.

## Hovedoppgaven: legge inn eller endre en reservasjon

Brukeren limer inn en bekreftelses-e-post eller skriver noe som «middag på X fredag kl. 20». Gjør da dette:

1. **Trekk ut feltene** (se feltlisten under). Relative datoer («fredag», «dag 3») tolkes ut fra `trip.start`/`trip.end`. Er det tvetydig (f.eks. to fredager i turen), spør brukeren.
2. **Finn koordinater**, og verifiser dem (se under).
3. **Legg til eller oppdater** i `data/plan.json`.
   - Finnes avtalen fra før (samme `ref`, eller samme sted og dato), oppdater den i stedet for å lage en ny.
   - Behold rekkefølgen i filen omtrent kronologisk (udaterte idéer sist). Appen sorterer selv, så dette er bare for lesbarhet.
   - Ikke dikt opp noe. Felt du ikke vet, settes til `""` eller `null`.
   - Ta alltid med prisen i `cost` når bekreftelsen har den (for fly står den ofte bare i kvitterings-PDF-en). Gjelder prisen per person, skriv både totalen og prisen per person.
   - Har en bekreftelse for et sted på turen en dato **utenfor** `trip.start`–`trip.end`, er det trolig en feilbestilling. Ikke legg den inn; si fra til orkestratoren (se `ORKESTRERING.md`) så Ben får beskjed.
4. **Kjør valideringen:** `node scripts/validate.js`. Rett feil. Se over advarslene.
5. **Commit og push rett til `main`:**
   ```bash
   git add data/plan.json
   git commit -m "Legg til middag på X fre 26. feb"
   git push origin HEAD:main
   ```
   Brukeren har godkjent at sesjoner i dette repoet pusher rett til `main` for endringer i planen, slik at Pages oppdateres. Jobber du på en annen gren, push den også, men det er `main` som gjelder. Er `main` foran, hent den først (`git fetch origin main && git rebase origin/main`) så du ikke overskriver noe.
6. **Svar brukeren kort** på norsk: hva som ble lagt inn (dato, tid, sted), og at siden er oppdatert om 1–2 minutter på https://b1lars1.github.io/mexico-tur/. Nevn det hvis noe var usikkert (f.eks. koordinatene).

Endringer i selve appen (kode og utseende) er ikke en del av denne flyten. Spør brukeren før du endrer dem.

### Hva som IKKE skal inn

Repoet er offentlig. Ikke legg inn PIN-koder, passord, e-billettnumre, bonuskortnumre, kortnumre, passnumre, telefonnumre eller e-postadresser. Bekreftelseskoder (`ref`) for hotell, restauranter og aktiviteter og setenumre er greit; brukeren har bedt om det. **Unntak: legg aldri inn bestillingskoden (PNR) for fly** – med koden og etternavnet kan hvem som helst endre eller avbestille flyreisen. La `ref` stå tom for fly; skriv heller hvilket selskap bestillingen ligger hos i `note` (f.eks. «SAS-bestilling»).

## Felt i `data/plan.json`

```json
{
  "trip": { "name": "Mexico 2027", "start": "2027-02-24", "end": "2027-03-11" },
  "items": [ { ... }, ... ]
}
```

| Felt | Type | Beskrivelse |
| --- | --- | --- |
| `id` | tekst | Unik. Små bokstaver, tall og bindestrek. Lag den beskrivende og stabil, f.eks. `hotell-casa-luciana`, `fly-am1048`, `middag-pujol-0226`. Endre aldri id på en eksisterende avtale. |
| `type` | `fly` \| `hotell` \| `restaurant` \| `aktivitet` \| `transport` \| `annet` | |
| `status` | `booket` \| `ide` | `ide` = ikke bestilt ennå. Uten dato havner den på ønskelista. |
| `title` | tekst | Kort og lesbar: «Middag på Pujol», «AM 1048 Mexico by – Oaxaca», «Casa Luciana Condesa». |
| `date` | `YYYY-MM-DD` | Startdato. Hotell: innsjekksdato. Fly: avgangsdato. Tom = ønskeliste. |
| `time` | `HH:MM` | Starttid. Hotell: innsjekk. Fly: avgang. |
| `end` | `YYYY-MM-DD` | Hotell: utsjekksdato. Fly: ankomstdato. Ellers sluttdato hvis det går over flere dager (f.eks. leiebil). |
| `endTime` | `HH:MM` | Hotell: utsjekk. Fly: ankomst. Ellers sluttid. |
| `place` | tekst | Adresse (eller flyplass og terminal). |
| `lat`, `lng` | tall | Desimalgrader, 5 desimaler holder. Lengdegrad er negativ i Mexico. |
| `ref` | tekst | Bekreftelses- eller bookingkode. |
| `url` | tekst | Lenke til bookingen, må starte med `https://`. |
| `cost` | tekst | Fritekst med valuta: `"MXN 14 500,58"`, `"US$ 288,60"`. Skriv gjerne om det er betalt. |
| `note` | tekst | Alt annet nyttig: sete, frokost, avbestillingsfrist, hva man må huske. Linjeskift med `\n`. |

Felt som mangler, er `""` eller `null`. Ta likevel med alle feltene på hver avtale, så filen er lett å lese.

**Tider er lokal tid på stedet.** Mexico har flere tidssoner (bl.a. Quintana Roo og Baja California avviker fra Mexico by). Ikke konverter noe; skriv tiden slik den står i bekreftelsen.

### Regler per type

- **Fly:** ett element per etappe. `date`/`time` = avgang, `end`/`endTime` = ankomst (lokal tid på ankomststedet). Tittel som «AM 26 Amsterdam – Mexico by».
  Koordinater: avgangsflyplassen hvis den er i Mexico. For fly *inn* til Mexico fra utlandet: ankomstflyplassen i Mexico. For etapper helt utenfor Mexico: `null`. Det holder kartet på Mexico.
- **Hotell:** ett element per opphold. `date`/`time` = innsjekk, `end`/`endTime` = utsjekk. Appen regner ut «Sover på …» for hver natt og viser en utsjekk-linje på utsjekksdagen.
- **Restaurant / aktivitet:** `date`, `time`, gjerne `endTime` hvis kjent.
- **Transport:** leiebil, buss, transfer. Bruk `end`/`endTime` for retur hvis det går over flere dager.
- **Idéer uten dato:** `status: "ide"`, tom `date`. Vises på ønskelista og som hule punkter på kartet.

## Koordinater

Kartet og avstandene er bare så gode som koordinatene. Gjør det skikkelig:

1. Slå opp adressen eller stedsnavnet i OpenStreetMap Nominatim:
   ```bash
   curl -s -A "mexico-tur-reiseplan" "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&countrycodes=mx&q=Campeche+416,+Hipódromo,+Ciudad+de+México"
   ```
   (Maks ett kall i sekundet. Ikke ta med noe om brukeren i forespørselen.)
2. **Verifiser:** sjekk at treffet er riktig by og bydel (`display_name`), og at det er selve stedet og ikke bare gata. For restauranter og hoteller, søk gjerne på nettet etter navnet og adressen (Google Maps-oppføring, stedets egen side, TripAdvisor) og sammenlign. Er du usikker, si det til brukeren.
3. Finner du bare gata eller bydelen, bruk det beste du har og skriv det i svaret (ikke i `note`), så brukeren kan rette.
4. Valideringen feiler hvis et punkt (unntatt fly) ligger utenfor Mexico. Typisk årsak: byttet fortegn eller byttet om `lat` og `lng`.

Miljøet `mexico-tur` i Claude Code slipper gjennom `unpkg.com`, `tile.openstreetmap.org` og `nominatim.openstreetmap.org`. Blir et kall blokkert, bruk nettsøk i stedet.

## Teste appen lokalt

```bash
python3 -m http.server 8000
```
Åpne http://localhost:8000. Vil du teste med eksempeldata, kopier appen til en midlertidig mappe og legg eksempelfila der. **Commit aldri eksempeldata** til `data/plan.json`.

## Publisering

GitHub Pages bygger fra `main`, rotmappen (`.nojekyll` gjør at filene serveres som de er). Det tar vanligvis 1–2 minutter etter push. Appen henter `data/plan.json` uten nettleser-cache, men GitHub sitt CDN kan bruke opptil ca. 10 minutter på å vise endringen.
