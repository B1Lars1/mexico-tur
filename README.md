# Mexico-tur

Reiseplanen vår for Mexico (24. februar – 11. mars 2027): tidslinje og kart, bookinger, frister, pakkeliste og budsjett på ett sted.

**Åpne appen: https://b1lars1.github.io/mexico-tur/**

## Legg appen på hjemskjermen

Da åpnes den som en vanlig app, og planen virker også uten dekning.

- **iPhone (Safari):** trykk Del-ikonet → **Legg til på Hjem-skjerm**.
- **Android (Chrome):** trykk menyen (⋮) → **Legg til på startskjermen** (eller **Installer app**).

Åpne appen én gang med nett først, så lagrer den planen på telefonen.

**Kart uten nett:** gå til **Nyttig → Uten nett** og trykk **Last ned kartet** (ca. 30 MB, gjør det på wifi). Da virker kartet for stedene i planen også uten dekning. Kommer det nye steder i planen, last ned kartet på nytt.

## Legge inn bookinger

Du trenger ikke gjøre noe i selve appen. Planen oppdateres på en av to måter:

**1. Videresend bekreftelsen til Bens Gmail**
- En automatisk sjekk går hver time og legger bookingen inn.
- Det tar opptil en time, pluss 1–2 minutter før siden er oppdatert.

**2. Skriv til Claude**
- Åpne Claude-appen på telefonen og start en sky-sesjon (Code) på repoet **mexico-tur**.
- Skriv f.eks. «middag på Pujol fredag kl. 20», eller lim inn hele bekreftelsen.
- Claude legger det inn, sjekker at det henger sammen, og publiserer. Siden er oppdatert etter 1–2 minutter.
- Claude sier fra hvis noe ser galt ut, for eksempel to avtaler samtidig eller for kort tid etter landing.

**Viktig:** repoet er offentlig. Ikke send eller skriv inn bestillingskoder for fly, passnumre, kortnumre, PIN-koder eller passord.

## Hva er hva i appen

Fanene nederst:

- **Plan:** tidslinje dag for dag med kart som følger med når du blar. Under turen åpner appen på i dag, med nedtelling og neste avtale. Her finner du også vær, soloppgang og solnedgang, klokka hjemme, og «I nærheten» med idéer sortert etter avstand.
- **Huskeliste:** frister, f.eks. gratis avbestilling og å si fra om sen ankomst. Blir oransje og så rød når fristen nærmer seg. Avkryssing lagres bare på din telefon.
- **Pakking:** pakkeliste fra bookingene (antrekk, bagasje), været og en standardliste.
- **Budsjett:** alle priser omregnet til kroner, med betalt og gjenstående.
- **Nyttig:** nødnummer, ambassaden, tips, spanske fraser, kalenderabonnement og nedlasting av kart.

**Vis til sjåføren:** på hvert sted finnes en knapp som viser adressen i stor skrift («Por favor, lléveme a:»). Vis skjermen til taxisjåføren.

**Flystatus:** hvert fly har en lenke til Flightradar24.

Alle tider er lokal tid på stedet. Norsk tid står ved siden av.

### Abonnere på kalenderen

Da dukker bookingene opp i telefonens egen kalender og oppdateres av seg selv.

1. Gå til **Nyttig** og trykk **Legg til i kalender**.
2. Bekreft at du vil abonnere. (Hvis det ikke åpner kalenderen: **Last ned .ics** og åpne filen.)

Kalenderen viser tidene i riktig tidssone. Bestillingskoder for fly er ikke med.

## Når noe ikke virker

1. **Last siden på nytt** (dra ned for å oppdatere, eller lukk appen og åpne den igjen).
2. **Vent opptil 10 minutter** etter en endring. Selv om siden er oppdatert, kan det ta litt før alle ser den nye planen.
3. **Slett hjemskjerm-appen og legg den til på nytt** (se øverst). Husk å laste ned kartet igjen.
4. **Si fra til Claude** i en sky-sesjon på repoet mexico-tur. Beskriv hva du ser, så retter den det.

Kartet trenger WebGL, som alle nyere telefoner har. Uten kart vises tidslinjen likevel.

## For de som vil se under panseret

- Ren HTML, CSS og JavaScript uten byggesteg. All data ligger i `data/plan.json`.
- Claude følger instruksene i [CLAUDE.md](CLAUDE.md) når den legger inn bookinger (felter, regler, koordinater).
- Publiseres med GitHub Pages fra `main`. En GitHub Action validerer planen og lager ruter, klimadata og kalender på nytt.
- Test lokalt: `python3 -m http.server 8000`, åpne http://localhost:8000. Legg til `?nå=2027-02-27T19:30-06:00` for å se appen som om det var den dagen.
- Kart: [MapLibre GL JS](https://maplibre.org/) med fliser fra [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://www.openmaptiles.org/), data © [OpenStreetMap](https://www.openstreetmap.org/copyright)-bidragsytere. Ruter: OSRM. Vær: Open-Meteo. Kurser: Norges Bank.
