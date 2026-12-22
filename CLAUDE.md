# CLAUDE.md – Mexico-tur

Statisk reiseplan-app for en tur til Mexico. Publiseres med GitHub Pages fra `main` (rot):
**https://b1lars1.github.io/mexico-tur/**

Snakk norsk (bokmål) med brukeren. All tekst i appen er på norsk.

Er du orkestratoren (sesjonen som styrer arbeidet og setter i gang andre sesjoner), les `ORKESTRERING.md`. Er du startet av orkestratoren, send den en melding når du er ferdig eller står fast. Navnet står i `ORKESTRERING.md`. Be aldri om nye nettverkstilganger i miljøet. Velg en løsning som virker uten.

## Filer

| Fil | Hva |
| --- | --- |
| `data/plan.json` | **All data.** Turen, valutakurser, alle reservasjoner og huskelista. Det er bare denne du vanligvis endrer. |
| `data/airports.json` | Flyplassene på turen (IATA-kode, navn, koordinater, tidssone). Legg til en flyplass her hvis et nytt fly bruker en som mangler. |
| `data/routes.json`, `data/klima.json`, `kalender.ics` | **Genereres** av `node scripts/oppdater.js` (ruter mellom stedene, klimanormaler, kalender). Ikke rediger for hånd. |
| `index.html`, `css/style.css`, `js/core.js`, `js/map.js`, `js/app.js` | Appen. Ren HTML/CSS/JS uten byggesteg. `core.js` er logikken (tidssoner, netter, etapper, konflikter, og sjekken av idéer fra appen) og brukes også av skriptene. `map-lite.js` er reservekartet uten WebGL. |
| `js/github.js` | Lagring fra appen: leser og skriver `data/plan.json` på `main` via GitHub sitt REST API. |
| `js/lenker.js` | Lenke-innboksen for korte Google Maps-lenker: sjekk av lenken (bare `maps.app.goo.gl`, `goo.gl/maps`, `google.com/maps`, `maps.google.com`), oppføringer i `data/lenker.json`, rydding, Plus Code, forslaget (`proposalItem`, duplikatsjekk `findDuplicate`, svar `answer`) og svarteksten i appen. Brukes av appen, `scripts/lenker.js` og testene. |
| `data/lenker.json` | Lenke-innboksen: `{ "lenker": [{ id, url, kategori, by, status: "ny" \| "klar" \| "ferdig" \| "avvist" \| "feil", opprettet, … }] }`. Appen skriver «ny», Action «Lenker» skriver «klar» (med hele idéen i `forslag`) eller «feil»/«ferdig» (`fantes`), og appen skriver «ferdig» (Lagre) eller «avvist» (Avvis). Ferdige, avviste og feilede ryddes etter 7 dager, ubesvarte forslag etter 30. Ikke rediger for hånd. |
| `scripts/lenker.js`, `.github/workflows/lenker.yml` | Action «Lenker»: ved push som endrer `data/lenker.json` på main (og `workflow_dispatch` med `url` og `dry_run`) åpnes nye korte lenker med curl, og et forslag til idé skrives i oppføringen (status «klar»). Endrer **aldri** `data/plan.json` (workflowen stopper hvis den gjør det); bare `data/lenker.json` pushes. Se «Korte lenker» under «Spør». |
| `js/agent.js` | Fanen «Spør»: AI-assistent (Claude Messages API, kalt rett fra nettleseren med brukerens API-nøkkel i localStorage). Systemprompt, verktøy (`sok_sted`, `foresla_endring`), forslag via `checkAppItem`, feilmeldinger og kostnad. Grensesnittet ligger i `app.js`. Se «Spør (AI-assistent)» under. |
| `vendor/maplibre-gl-5.24.2/` | Kartmotoren MapLibre GL JS, lagret i repoet. Kartfliser fra OpenFreeMap. |
| `sw.js` | Offline-støtte: appen og planen (nett først), kartfliser (lager først). Når appen endres: bump `APP`-navnet her og `?v=` på css/js i `index.html` (og `ASSET_V` i `js/app.js`). Nye js-filer må også inn i `SHELL`. |
| `scripts/validate.js` | Validering av planen, inkludert konfliktsjekk. Node 22, ingen avhengigheter. |
| `scripts/oppdater.js` | Validerer og lager `routes.json`, `klima.json` og `kalender.ics` på nytt. |
| `scripts/kurser.js` | Henter nye valutakurser fra Norges Bank til `rates` i planen. Kjøres bare når noen ber om det. |
| `scripts/test.js` | Tester for valideringen, prislogikken, idéene fra appen (inkludert lagring mot en falsk GitHub), «Spør» (mot falske svar fra `scripts/fake-claude.js`) og lenke-innboksen (mot en lokal falsk Google, `scripts/fake-google.js`). Kjør etter endringer i `validate.js`, `core.js`, `github.js`, `agent.js`, `lenker.js` eller `scripts/lenker.js`. |
| `scripts/format.js` | Skriver `plan.json` på nytt med standard formatering. |
| `.github/workflows/validate.yml` | Ved push og PR: validerer. På `main` kjører den også `oppdater.js` og committer de genererte filene med `scripts/push-generert.sh`: avvises pushen (appen eller en annen kjøring pushet samtidig), hentes siste `main`, filene lages på nytt fra siste plan og pushes igjen (maks 5 forsøk). Genererte filer flettes aldri. `concurrency` kjører én om gangen uten å avbryte. `lenker.yml` har samme mønster. |

Ingen database og ingen innlogging. Repoet er offentlig, og brukeren har sagt at ingenting i planen er hemmelig.

**Appen kan skrive til planen.** Under fanen «Idéer» kan Ben og Mari legge inn, endre, planlegge og slette idéer. Appen lagrer rett i `data/plan.json` på `main` med en finkornet GitHub-nøkkel (bare «Contents: Read and write» på dette repoet) som ligger i localStorage på telefonen. Se «Idéer fra appen» under. Commits fra appen har meldinger som «Idé: legg til «Hierve el Agua»». Regn derfor med at `main` kan ha endret seg: hent alltid før du endrer planen (`git pull --rebase`).

## Hovedoppgaven: legge inn eller endre en reservasjon

Brukeren limer inn en bekreftelses-e-post eller skriver noe som «middag på X fredag kl. 20». Gjør da dette:

1. **Trekk ut feltene** (se feltlisten under). Relative datoer («fredag», «dag 3») tolkes ut fra `trip.start`/`trip.end`. Er det tvetydig (f.eks. to fredager i turen), spør brukeren.
2. **Finn koordinater**, og verifiser dem (se under).
3. **Legg til eller oppdater** i `data/plan.json`.
   - Finnes avtalen fra før (samme `ref`, eller samme sted og dato), oppdater den i stedet for å lage en ny.
   - Behold rekkefølgen i filen omtrent kronologisk (udaterte idéer sist). Appen sorterer selv, så dette er bare for lesbarhet.
   - Ikke dikt opp noe. Felt du ikke vet, settes til `""` eller `null`.
   - Ta alltid med prisen i `cost` når bekreftelsen har den (for fly står den ofte bare i kvitterings-PDF-en). `cost` er et objekt, se under. `amount` er totalen; gjelder prisen per person, skriv prisen per person i `cost.note` («For to (212,75 per person)»).
   - Står det en frist i bekreftelsen (gratis avbestilling, betaling, noe man må si fra om), legg den gjerne inn som en `oppgave` på huskelista (se under).
   - Står det noe som må pakkes eller tas på (antrekk, bagasjegrenser), legg det i `pack`.
   - Har en bekreftelse for et sted på turen en dato **utenfor** `trip.start`–`trip.end`, er det trolig en feilbestilling. Ikke legg den inn; si fra til orkestratoren (se `ORKESTRERING.md`) så Ben får beskjed.
     **Allerede håndtert, ikke meld igjen:** Alfonsina (Oaxaca) bekreftelse nr. 2010 for 28. januar 2027 var en feilbestilling. Den er avbestilt, og riktig bestilling (nr. 2012, 28. februar kl. 13:30) ligger i planen som `lunsj-alfonsina-0228`.
4. **Kjør valideringen og oppdater de genererte filene:** `node scripts/oppdater.js`. Rett feil. Se over advarslene, særlig konfliktsjekken (overlapp, for kort tid etter landing, netter uten hotell).
   Feiler et nettkall i skriptet (ruter eller klima), går det likevel bra: appen viser et anslag, og GitHub Action prøver igjen etter push. Bare `node scripts/validate.js` holder også; da lager Action resten.
5. **Commit og push rett til `main`:**
   ```bash
   git add data/plan.json data/routes.json data/klima.json kalender.ics
   git commit -m "Legg til middag på X fre 26. feb"
   git push origin HEAD:main
   ```
   Brukeren har godkjent at sesjoner i dette repoet pusher rett til `main` for endringer i planen, slik at Pages oppdateres. Jobber du på en annen gren, push den også, men det er `main` som gjelder. Er `main` foran, hent den først (`git fetch origin main && git rebase origin/main`) så du ikke overskriver noe. Action committer genererte filer til `main` etter hver push, så `main` er ofte ett commit foran. Får du konflikt i en generert fil, ta den fra `main` og kjør `node scripts/oppdater.js` på nytt.
6. **Svar brukeren kort** på norsk: hva som ble lagt inn (dato, tid, sted), og at siden er oppdatert om 1–2 minutter på https://b1lars1.github.io/mexico-tur/. Nevn det hvis noe var usikkert (f.eks. koordinatene).

Endringer i selve appen (kode og utseende) er ikke en del av denne flyten. Spør brukeren før du endrer dem.

### Hva som IKKE skal inn

Repoet er offentlig. Ikke legg inn PIN-koder, passord, e-billettnumre, bonuskortnumre, kortnumre, passnumre, telefonnumre eller e-postadresser. Bekreftelseskoder (`ref`) for hotell, restauranter og aktiviteter og setenumre er greit; brukeren har bedt om det. **Unntak: legg aldri inn bestillingskoden (PNR) for fly** – med koden og etternavnet kan hvem som helst endre eller avbestille flyreisen. La `ref` stå tom for fly; skriv heller hvilket selskap bestillingen ligger hos i `note` (f.eks. «SAS-bestilling»).

## Felt i `data/plan.json`

```json
{
  "trip": { "name": "Mexico 2027", "start": "2027-02-24", "end": "2027-03-11" },
  "rates": { "date": "2026-12-15", "source": "Norges Bank", "toNOK": { "USD": 10.1044, "MXN": 0.5108, "EUR": 10.845 } },
  "items": [ { ... }, ... ]
}
```

`rates` er faste kurser (kroner per enhet) som budsjettet regner med. Ikke endre dem når du legger inn en booking; `node scripts/kurser.js` henter nye hvis noen ber om det.

**Format:** 2 mellomrom innrykk, UTF-8, linjeskift til slutt, feltene i rekkefølgen under. Valideringen advarer hvis formatet avviker; `node scripts/format.js` retter det.

| Felt | Type | Beskrivelse |
| --- | --- | --- |
| `id` | tekst | Unik. Små bokstaver, tall og bindestrek. Lag den beskrivende og stabil, f.eks. `hotell-casa-luciana`, `fly-am1048`, `middag-pujol-0226`. Endre aldri id på en eksisterende avtale. |
| `type` | `fly` \| `hotell` \| `restaurant` \| `kafe` \| `bar` \| `marked` \| `aktivitet` \| `transport` \| `annet` \| `oppgave` | Kategorien. `kafe` = kafé, kaffebar, bakeri, iskrem. `bar` = bar, pub, mezcaleria, cantina. `marked` = marked, mercado, butikk. `restaurant` = måltid (lunsj, middag, taco-sted). `aktivitet` = museum, tur, severdighet, kurs. `oppgave` = noe på huskelista, se under. |
| `status` | `booket` \| `planlagt` \| `ide` (oppgave: `aktiv` \| `gjort`) | `booket` = bestilt/bekreftet. `planlagt` = bestemt dag og tid, men ingen booking (lagt i tidslinjen fra idélista); krever `date`. `ide` = ikke bestemt; uten dato havner den i idélista. |
| `title` | tekst | Kort og lesbar: «Middag på Pujol», «AM 1048 Mexico by – Oaxaca», «Casa Luciana Condesa». |
| `date` | `YYYY-MM-DD` | Startdato. Hotell: innsjekksdato. Fly: avgangsdato. Tom = ønskeliste. |
| `time` | `HH:MM` | Starttid. Hotell: innsjekk. Fly: avgang. |
| `end` | `YYYY-MM-DD` | Hotell: utsjekksdato. Fly: ankomstdato. Ellers sluttdato hvis det går over flere dager (f.eks. leiebil). |
| `endTime` | `HH:MM` | Hotell: utsjekk. Fly: ankomst. Ellers sluttid. |
| `place` | tekst | Adresse. Fly: `"Mexico by (MEX), terminal 2 → Oaxaca (OAX)"` – IATA-kodene i parentes må stå der; appen finner flyplassene, tidssonene og flystatus ut fra dem. |
| `lat`, `lng` | tall | Desimalgrader, 5 desimaler holder. Lengdegrad er negativ i Mexico. |
| `ref` | tekst | Bekreftelses- eller bookingkode. |
| `url` | tekst | Lenke til bookingen eller stedets nettside (hotell: hotellets egen side), må starte med `https://`. Vises som knapp i det åpne kortet: «Hotellets nettside», «Bestillingen» (booking.com, OpenTable o.l.) eller «Nettside». |
| `cost` | objekt \| `""` | `{ "amount": 14500.58, "currency": "MXN", "paid": true, "note": "" }`. `amount`: totalen som tall med punktum (eller `null` hvis ukjent). `currency`: `MXN`, `USD`, `EUR` eller `NOK`. `paid`: `true` hvis betalt, ellers `false`. `note`: kort tekst, f.eks. «Betales på hotellet» eller «For to (212,75 per person)». Delvis betalt: `"paid": false` og `"paidAmount": 33634` (det som er betalt så langt). `""` hvis ingen pris. |
| `note` | tekst | Alt annet nyttig: sete, frokost, avbestillingsfrist, hva man må huske. Linjeskift med `\n`. |
| `about` | tekst | Bare for `oppgave`: `id` til avtalen oppgaven gjelder (eller `""`). |
| `pack` | liste | Valgfri. Ting å pakke eller huske på grunn av denne avtalen: `["Pent antrekk – ikke shorts"]`. Havner på pakkelista. |

Felt som mangler, er `""` eller `null`. Ta likevel med alle feltene på hver avtale (`about` og `pack` bare der de brukes), så filen er lett å lese.

Gammel fritekst i `cost` (`"US$ 425,50, betalt"`) godtas: valideringen advarer, og appen prøver å lese beløpet. Skriv nye priser som objekt.

**Tider er lokal tid på stedet.** Mexico har flere tidssoner (bl.a. Quintana Roo og Baja California avviker fra Mexico by). Ikke konverter noe; skriv tiden slik den står i bekreftelsen.

### Regler per type

- **Fly:** ett element per etappe. `date`/`time` = avgang, `end`/`endTime` = ankomst (lokal tid på ankomststedet). Tittel som «AM 26 Amsterdam – Mexico by».
  Koordinater: avgangsflyplassen hvis den er i Mexico. For fly *inn* til Mexico fra utlandet: ankomstflyplassen i Mexico. For etapper helt utenfor Mexico: `null`. Det holder kartet på Mexico.
- **Hotell:** ett element per opphold. `date`/`time` = innsjekk, `end`/`endTime` = utsjekk. Appen regner ut «Sover på …» for hver natt og viser en utsjekk-linje på utsjekksdagen.
- **Restaurant / kafé / bar / marked / aktivitet:** `date`, `time`, gjerne `endTime` hvis kjent. Velg kategorien etter hva stedet er (et bord på en mezcaleria er `bar`, en kaffe på et bakeri er `kafe`). Hver kategori har egen farge og eget ikon i appen og egen fane i idélista.
- **Transport:** leiebil, buss, transfer. Bruk `end`/`endTime` for retur hvis det går over flere dager.
- **Idéer uten dato:** `status: "ide"`, tom `date`. Vises i fanen «Idéer» med én fane per kategori (gruppert etter by før turen; under turen nærmest hotellet eller der man står først) og som hule punkter på kartet. Id som `ide-hierve-el-agua`.
- **Booket / planlagt i tidslinjen (v48):** kortene i Plan har et lite merke etter status: «✓ Booket» (fylt, grønn `--ok`) for `booket`, «Planlagt» (stiplet omriss) for `planlagt` (`.st-chip` i `card()` i `js/app.js`). Ikke på idéer, oppgaver eller linjene for landing, utsjekk og «Sover på». Kartet er uendret.
- **Tegnforklaring (v56):** åpne kort viser typen med ord (`.kind`) og «Planlagt – ikke booket». Trykk på typen åpner «Hva betyr fargene?» (`legendHtml` i `js/app.js`), som også ligger under Mer → Nyttig. Tekstene per type står i `TYPE_HELP` og fristgrensene i `DEADLINE_DAYS` i `js/core.js`; ny type må inn der også (testen sjekker det). **Lukkede kort i Plan (v57)** viser typen med ikon og ord først i undertittelen (`.ty`, samme `typeLabel` som `.kind`), alltid på én linje: stedet kuttes med «…». Den er bare tekst (trykk åpner kortet) og skjules når kortet er åpent. Ikke på fly og oppgaver (tittelen sier det) og ikke i Idéer (der er det ikon og én fane per type).
- **Planlagt:** `status: "planlagt"`, med `date` (og gjerne `time`/`endTime`). Vises i tidslinjen med merket «Planlagt» og regnes med i etapper, «Dra senest», konfliktsjekk og kalenderen, akkurat som en booking. Blir det booket senere (bekreftelse på e-post), sett `status: "booket"` på samme element og fyll inn `ref`, `cost` osv. Behold id-en.

### Idéer fra appen

Appen skriver bare elementer av typen `restaurant`, `kafe`, `bar`, `marked`, `aktivitet` eller `annet` med status `ide` eller `planlagt`. Kategorien foreslås fra OSM-taggene ved søk (amenity=cafe → `kafe`, bar/pub → `bar`, marketplace og shop=* → `marked`, tourism/leisure/historic → `aktivitet`), og brukeren kan endre den. Den endrer eller sletter aldri bookinger, fly, hotell eller oppgaver, og den nekter å slette en idé som en oppgave peker på (`about`).
- Før lagring sjekker appen elementet strengere enn `validate.js` (`TripCore.checkAppItem`): alle felt i riktig rekkefølge, gyldig id, dato innenfor turen, sluttid etter starttid, koordinater i Mexico, lenke med `https://`, og ingen telefonnumre eller e-postadresser.
- Lagringen henter siste versjon av planen (med sha), gjør endringen på den, og lagrer med `JSON.stringify(plan, null, 2) + "\n"` (samme format som `format.js`). Har noen andre lagret i mellomtiden (409), hentes planen på nytt og endringen gjøres igjen. Andres endringer overskrives altså ikke.
- GitHub Action kjører som vanlig etter en commit fra appen: validerer, lager ruter (anslag til da), klima og kalender.
- Lager du et element for hånd som appen skal kunne endre, følg samme regler. Rydder du opp i idéer, ikke endre id på dem.
- Nøkkelen er aldri i repoet. Ser du noe som ligner `github_pat_…` i en fil eller en melding, ikke lagre det, og si fra til Ben.
- **Oppgave (huskeliste):** `type: "oppgave"`, `status: "aktiv"`. `date` (og gjerne `time`) = fristen, `about` = id til avtalen det gjelder, `note` = hva som skjer hvis man glemmer det. `place`, `lat`, `lng`, `ref`, `url` er tomme, `cost` er `""`. Tittel som en handling: «Siste dag for gratis avbestilling av X», «Si fra til Y om sen ankomst». Oppgaven vises på huskelista og i tidslinjen, og blir oransje to uker før og rød de siste tre dagene. Avkryssing lagres bare på telefonen; sett `status: "gjort"` hvis den skal være gjort for alle.

### Spør (AI-assistent)

Fanen «Spør» lar Ben og Mari stille spørsmål om turen til Claude (standard `claude-haiku-5-5`, valgfritt `claude-sonnet-5-5` under Mer → Nyttig).
- Nøkkelen (fra console.anthropic.com) ligger i localStorage (`mexico-tur:claude-nokkel`), aldri i repoet. Ser du en `sk-ant-…`-nøkkel i en fil eller melding, ikke lagre den, og si fra til Ben.
- Planen og en oversikt over idéene per by (med starten av Stines kommentarer) sendes med i systemprompten og bufres (prompt caching). Dato, tid, dag i turen og hotellet står i hver brukermelding. Samtalen er bare i minnet; de siste ~10 meldingene sendes.
- Ønsker om forslag besvares i to deler: «Fra idéene deres» (med Stines kommentar) og «Andre forslag» (1–3 steder som ikke er i planen). Styres av `RULES` i `js/agent.js`.
- **Nettsøk:** server-verktøyet `web_search_20250305` (grunnversjonen uten dynamic filtering: ingen container eller kodekjøring) med `max_uses: 5`, `user_location` Mexico og `blocked_domains` (Tripadvisor i alle landsdomener, Yelp, Restaurant Guru, Foursquare, Booking, Expedia, Viator m.fl.; Maris krav). API-et tar ikke jokertegn i domenet og ikke `allowed_domains` sammen med `blocked_domains`. Svarene strømmes (SSE) så appen kan vise «Søker på nettet …». Svarblokkene (`server_tool_use`, `web_search_tool_result` med `encrypted_content`, tekst med `citations`) lagres og sendes tilbake **uendret**; `pause_turn` fortsettes ved å sende svaret tilbake. Kildene (citations) vises som lenker. Kan slås av under Mer → Nyttig (`mexico-tur:claude-nettsok`); da tas eldre svar med søk ut av historikken. Pris: `WEB_SEARCH_USD` (10 USD per 1000 søk) × `usage.server_tool_use.web_search_requests`.
- Endringer: modellen kan bare *foreslå* (`foresla_endring`) for idéer og planlagte avtaler (samme typer og regler som «Idéer fra appen»). Forslaget sjekkes med `TripCore.checkAppItem`, vises med det som endres, og lagres først når brukeren trykker «Lagre» (sletting har egen bekreftelse). Lagringen er den samme som for idéene (`TripGitHub.save`, med 409-håndtering), så commit-meldingene ser like ut.
- Koordinater kommer alltid fra appens søk (`sok_sted`: Photon, ellers Nominatim) eller fra en Google Maps-lenke, aldri fra modellen.
- **Idé uten dato:** `foresla_endring` har `status` (`ide` | `planlagt`). `status: "ide"` gir alltid en idé uten dato og tid, og tomme verdier som modeller skriver (`""` i anførselstegn, `null`, `ingen`, `idé`) regnes som tomme (`blankish`). Tid uten dato tas bort, og modellen får beskjed om det (`remarks`). Feilmeldingene til modellen sier hva som er galt og hvordan det rettes.
- **Google Maps-lenker** leses av appen før spørsmålet sendes (`mapsLinks`/`parseMapsUrl` i `agent.js`, `readLinks` i `app.js`): navnet fra `/maps/place/<navn>/`, `?q=`/`?query=` eller `/maps/search/`, og koordinatene fra `!3d<lat>!4d<lng>` (selve stedet), ellers `q`/`query`/`ll` eller `@lat,lng` (kartsenteret). Er punktet i Mexico, får det `sted_id` `gm1`, `gm2` … med adresse, kategori og nettside fra Photon (navnesøk innen 300 m, ellers nærmeste adresse), men koordinatene fra lenken. Modellen får `[Google Maps-lenke gm1]` i stedet for lenken og en kort beskjed (`linkNote`). Et `sok_sted`-treff innen 1 km fra en lenke får lenkens koordinater (`pinToLink`). Uten navn skal modellen spørre.
- **Korte lenker** (`maps.app.goo.gl`, `goo.gl/maps`) kan ikke åpnes fra nettleseren (CORS), og det skal ikke løses med nye nettverkstilganger. Løsningen er lenke-innboksen (v40, forslagskort fra v41): med GitHub-nøkkel skriver appen lenken (uten `?g_st=…`) og ev. kategori/by fra teksten (`TripLenker.hints`) til `data/lenker.json` med `TripGitHub.save(…, { path })` (samme 409-håndtering), viser «Henter stedet fra lenken … (tar ca. 1–2 minutter)» og kaller ikke Claude (er det også andre ting i meldingen, får modellen bare beskjed om at appen henter lenken). Action «Lenker» (`scripts/lenker.js`) følger omdirigeringen ett steg om gangen med vanlig curl (ingen falsk User-Agent, maks 5 steg, bare til vertene over; alt annet, f.eks. consent.google.com, blir «feil»). Google gir i dag `maps.google.com/?q=<Plus Code> <navn>, <adresse>&ftid=…` uten koordinater: navnet og adressen leses fra `q`, og punktet regnes ut fra den korte Plus Coden med byen i adressen (slått opp i Nominatim) som referanse. Lange `/maps/place/…`-lenker gir `!3d!4d` (ellers `@lat,lng`, `?q=lat,lng`). Nominatim gir kategori, nettside og adresse (maks ett kall i sekundet, User-Agent `mexico-tur-reiseplan`). Brukerens kategori vinner. Idéen sjekkes med `checkAppItem`. **Action legger ikke idéen i planen:** den skriver `status: "klar"` med hele elementet i `forslag` (og `navn`, `type`, `by`), eller `feil` med `melding`. Samme navn innen 100 m = `ferdig` med `fantes: true` og `ide` (ingen kort, bare beskjeden «står allerede i planen»). Action rydder gamle oppføringer (`L.prune`), kjører `validate.js` og pusher bare `data/lenker.json`. Ved konflikt: hent main, gjør alt på nytt (lenkene huskes i en cache), prøv igjen.
- **Forslagskortet for lenker:** appen spør GitHub hvert 12. sekund (fra 25 s, i inntil 3,5 min) mens Spør eller Idéer er åpen og appen er i forgrunnen. Når oppføringen er «klar», vises kortet «Forslag: ny idé» (samme utseende som `foresla_endring`-kortene; i Spør i samtalen, i Idéer i et ark «Forslag fra lenken») med felt for navn, kategori, adresse, notat og lenke, og Avvis/Lagre. Koordinatene kommer alltid fra Action. **Lagre:** `TripLenker.proposalItem` (ny id fra navnet mot siste plan, `checkAppItem`, duplikatsjekk) i `TripGitHub.save` mot `plan.json` (nekter duplikat også om en annen telefon lagret i mellomtiden), commit «Idé fra lenke: legg til «…»», deretter `ferdig` med `ide` i innboksen (`TripLenker.answer`, bare hvis den fortsatt er «klar»). **Avvis:** `avvist`. Duplikat (samme navn innen 100 m) vises som et tydelig varsel øverst i kortet, og Lagre er slått av. Ble appen lukket før kortet kom, hentes «klar»-oppføringer når Spør eller Idéer åpnes neste gang (høyst hvert minutt). Lukker man arket uten å svare, kommer kortet igjen neste gang appen startes. Uten nøkkel: fast forklaring (`SHORT_LINK_MSG`). Prøv en lenke uten å lagre noe: kjør workflowen «Lenker» med `url` og `dry_run` (skriver bare i loggen). web_fetch-forsøket fra v39 er fjernet (virket ikke hos Ben).
- **Stedssøk:** `sok_sted` sier fra om treff i planen (`planMatches`), og med `naer` teller bare treff innen 40 km fra byen (ellers «feil sted» med det som ble funnet lenger unna). `RULES` beskriver rekkefølgen: planen, `sok_sted`, nettsøk «navn by bydel address», `sok_sted` med adressen, til slutt idé uten kart og spørsmål om bydel eller lenke. Nettsøk `max_uses` er 5 (reglene ber om 1–3 vanligvis).
- Prisene for kostnadsvisningen står i `MODELS` og `WEB_SEARCH_USD` i `js/agent.js` (med dato). Oppdater dem hvis Anthropic endrer prisene.
- Falske API-svar for testene ligger i `scripts/fake-claude.js`.
- `sw.js` lagrer aldri kall til api.anthropic.com.

### Konfliktsjekk

`validate.js` advarer (stopper ikke) om:
- to avtaler som overlapper i tid (bookinger og planlagte, ikke idéer);
- for kort tid fra landing til neste avtale (60 min til nytt fly, ellers 90 min, 150 min etter utenlandsfly);
- netter uten hotell der man heller ikke sitter på et fly;
- to hoteller samme natt.

Se over advarslene og si fra til brukeren hvis noe ser galt ut. Ikke «rett» bookingene selv.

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

Miljøet `mexico-tur` i Claude Code slipper gjennom `nominatim.openstreetmap.org` (koordinater), `tiles.openfreemap.org` (kart), `routing.openstreetmap.de` (ruter), `api.open-meteo.com` og `archive-api.open-meteo.com` (vær og klima) og `data.norges-bank.no` (kurser). Blir et kall blokkert, bruk nettsøk i stedet. Node-skriptene går gjennom proxyen med `NODE_USE_ENV_PROXY=1`; `oppdater.js` setter det selv.

## Teste appen lokalt

```bash
python3 -m http.server 8000
```
Rulling i appen: dokumentet ruller ikke, det er `<main>` som ruller (`html.rull-inne`, mot iOS sin uskarpe kant under statuslinja). Bruk `scrollY()`/`scrollToY()` i `js/app.js`, ikke `window.scrollY`/`window.scrollTo`.
Dagvelgeren i Plan (stripa med dagene under kartet): trykk på en dag viser bare den dagen i tidslinjen (`state.day`/`setDay` i `js/app.js`), samme dag igjen eller «Hele turen» viser alt. Kartet viser da bare **dagens by**: byen der man sover den natta (`TripCore.dayAnchor`: hotellet natta; natt på fly → natta før, ellers natta etter; ellers ingen by og Mexico-oversikt). Bare dagens punkter og etapper innen 40 km fra det hotellet, og hotellet (H), vises (`TripCore.dayMapKeys`: `keys`, `legs`, `away`). Aldri fly, flyplasser eller ruter til/fra flyplass (`TripCore.isAirportLeg`), og ingen idéer uten dato. Punkter i byen man reiser fra står bare i tidslinjen; linja over tidslinjen sier da «kartet viser <by>». Fokus på et kort utenfor dagens by (utsjekk, fly, landing) gir dagsvisningen. Stopp på hotellet (`TripCore.hotelAt`) viser H og teller ikke i nummereringen. `setFilter` i `map.js`/`map-lite.js`, `syncMapDay` i `app.js`; gjelder bare Plan. Valget lagres ikke.
**Dagens dag automatisk (v55):** under turen (`today()` er en dag i modellen) er dagens dag valgt ved oppstart, og når appen kommer tilbake til forgrunnen en ny kalenderdag (`autoPickDay` i `app.js`, `visibilitychange`/`pageshow`). Bare én gang per dag (`state.autoDay`), så «Hele turen» eller trykk på dagen blir stående. Lenke til en oppføring (`#id`) går dit (ligger den på en annen dag, vises hele turen); er en annen fane åpen, settes dagen stille uten rulling. Før og etter turen velges ingen dag. Test med `?nå=2027-02-26T09:00-06:00`.
Kartet følger rullingen (kortet ved fokuslinja, `pickFocus`). **Endene av lista (v51/v52):** fokuslinja står fast, men lista kan ikke rulles forbi endene, så `focusEnd` i `app.js` flytter den jevnt (1 px per rullet px): nær bunnen ned mot 40 px over fanelinja (helt nederst har siste kort fokus, også i Idéer), og i Plan nær toppen opp til toppen av første element (helt øverst har det fokus, med valgt dag er det dagens overskrift). Alle kort får sin tur. Oversikten (hele turen, `#hero`) vises øverst bare etter oppstart, «Hele turen» eller valg av dag (`state.leftTop`/`state.toTop`), og ruller man opp igjen, har første element fokus. **Trykk på et kort (v49)** låser kartet til det kortet (`state.pin`, `pinFocus`/`pinned` i `app.js`) så lenge minst 24 px av det er synlig i lista; først når det er rullet ut av syne, følger kartet rullingen igjen. Kameraet (`camera` i `map.js`, `fit` i `map-lite.js`) står stille når alle punktene allerede er godt synlige og kartet ikke er mer enn 1,5 zoomnivå for langt ute (`inView`); korte flytt glir med `easeTo`, bare lange bruker `flyTo`. Utvidede kort ruller aldri siden.
**PC med valgt dag (v50):** i bred layout (`isWide()`, min-width 960px) med en dag valgt i Plan følger kartet *ikke* rullingen (`dayLocked()` i `pickFocus`). Kartet viser dagens oversikt til man trykker på et kort (eller et punkt på kartet, `gotoItem`), og blir der til man trykker på et annet kort. Trykk på dagens overskrift (`.day-head`) viser hele dagen igjen; bytte dag gjør det også. Mobil, «Hele turen» og Idéer er uendret.

Åpne http://localhost:8000. Legg til `?nå=2027-02-27T19:30-06:00` for å se appen som om det var det tidspunktet («I dag», nedtelling, frister). Vil du teste med eksempeldata, kopier appen til en midlertidig mappe og legg eksempelfila der. **Commit aldri eksempeldata** til `data/plan.json`.

## Publisering

GitHub Pages bygger fra `main`, rotmappen (`.nojekyll` gjør at filene serveres som de er). Det tar vanligvis 1–2 minutter etter push. Appen henter `data/plan.json` uten nettleser-cache, men GitHub sitt CDN kan bruke opptil ca. 10 minutter på å vise endringen.
