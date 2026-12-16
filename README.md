# Mexico-tur

Reiseplanen vår for Mexico (24. februar – 11. mars 2027): tidslinje og kart, bookinger, frister, pakkeliste og budsjett på ett sted.

**Åpne appen: https://b1lars1.github.io/mexico-tur/**

## Legg appen på hjemskjermen

Da åpnes den som en vanlig app, og planen virker også uten dekning.

- **iPhone (Safari):** trykk Del-ikonet → **Legg til på Hjem-skjerm**.
- **Android (Chrome):** trykk menyen (⋮) → **Legg til på startskjermen** (eller **Installer app**).

Åpne appen én gang med nett først, så lagrer den planen på telefonen.

**Kart uten nett:** gå til **Mer → Nyttig → Uten nett** og trykk **Last ned kartet** (ca. 30 MB, gjør det på wifi). Da virker kartet for stedene i planen også uten dekning. Kommer det nye steder i planen, last ned kartet på nytt.

## Idéer rett i appen

Under fanen **Idéer** samler dere steder og ting dere har lyst til, uten booking og uten fast tid.

1. Trykk **Ny idé** og begynn å skrive navnet, f.eks. «Hierve el Agua» eller «Museo Frida Kahlo». Velg byen det er nær. Etter tre bokstaver kommer det forslag under feltet, og de tåler skrivefeil («Frida Carlo» går fint). Det som allerede ligger i planen, står øverst med merket «I planen». Finner du det ikke i forslagene, trykk **Søk**.
2. Velg riktig forslag eller treff. Appen fyller inn adresse, kartpunkt, lenke, kategori og en kort beskrivelse (fra OpenStreetMap og Wikipedia). Rett det som er feil, og skriv gjerne et eget notat.
3. Trykk **Lagre idé**. Idéen vises med en gang på telefonen din, i lista og som et hult punkt på kartet. Det tar 1–2 minutter før de andre ser den.
4. Når dere bestemmer dere: trykk **Legg i tidslinjen** på idékortet og velg dag og klokkeslett. Da står den i tidslinjen som «Planlagt».
5. Åpne kortet for å **endre**, flytte det **tilbake til idélista** eller **slette** det.

Appen kan bare endre idéer og planlagte ting. Bookinger (fly, hotell, bestilte bord) endres ikke fra appen.

For å lagre trenger hver telefon en GitHub-nøkkel (se under). Uten nøkkel kan du se alt, men ikke legge inn noe.

## Idéer fra appen (GitHub-nøkkel)

Appen lagrer idéene i planen på GitHub. Da trenger den en nøkkel som bare har lov til å endre filene i dette repoet. Ben lager nøkkelen én gang, og den legges inn på hver telefon.

### Lag nøkkelen (Ben, på github.com)

1. Logg inn på github.com og gå til **Settings → Developer settings → Personal access tokens → Fine-grained tokens** (direkte: https://github.com/settings/personal-access-tokens/new).
2. Trykk **Generate new token**.
3. **Token name:** `mexico-tur-app`.
4. **Expiration:** velg **Custom** og sett **1. april 2027** (etter turen).
5. **Resource owner:** din bruker (B1Lars1).
6. **Repository access:** velg **Only select repositories** og velg **B1Lars1/mexico-tur**. Ikke velg «All repositories».
7. **Permissions → Repository permissions:** sett **Contents** til **Read and write**. La alt annet stå som det er («Metadata: Read-only» kommer automatisk).
8. Trykk **Generate token** og kopier nøkkelen (starter med `github_pat_`). Den vises bare én gang.

Del nøkkelen med Mari på en trygg måte (f.eks. AirDrop eller en passordbehandler), ikke i en e-post eller chat som lagres. Ikke lim den inn i repoet, i en sak på GitHub eller til Claude.

### Legg nøkkelen inn på telefonen

1. Åpne appen **fra hjemskjermen** og gå til **Mer → Nyttig → Idéer fra appen**. (På iPhone har hjemskjerm-appen og Safari hvert sitt lager. Legg nøkkelen inn der du bruker appen.)
2. Lim inn nøkkelen og trykk **Lagre nøkkelen**. Appen sjekker at den virker.
3. Gjør det samme på den andre telefonen. Nøkkelen lagres bare på telefonen (i nettleserens lager for appen). Legger du appen på hjemskjermen på nytt, må den inn igjen.

### Hvis en telefon blir borte

1. Gå til https://github.com/settings/personal-access-tokens, finn **mexico-tur-app** og trykk **Revoke** (trekk tilbake). Da virker den ikke lenger noe sted.
2. Lag en ny nøkkel (se over) og legg den inn på telefonen(e) dere fortsatt har.

På en telefon du har, kan du også trykke **Fjern fra telefonen** under Mer → Nyttig. Det sletter bare nøkkelen fra den telefonen.

Nøkkelen sendes bare til api.github.com. Med den kan man endre filer i dette repoet (ikke andre repoer, ikke kontoen). Alt i repoet er offentlig fra før, og alle endringer kan ses og rulles tilbake i historikken på GitHub.

## Legge inn bookinger

Bookinger legges ikke inn i appen. Planen oppdateres på en av to måter:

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

Fire faner nederst:

- **Plan:** tidslinje dag for dag med kart som følger med når du blar. Under turen åpner appen på i dag, med neste avtale øverst. Trykk på et kort for detaljer: adresse, «Dra senest», notat, pris, klokka i Norge og knapper (kart, sjåfør, nettside). Knappen nede til høyre på kartet gjør kartet større.
- **Idéer:** idélista med kart og én fane per kategori (Restauranter, Kafeer, Barer, Markeder, Aktiviteter, Annet). Under turen står det nærmeste først. Se «Idéer rett i appen».
- **Lister:** huskelista (frister som blir røde når de nærmer seg) og pakkelista. Avkryssing lagres bare på din telefon.
- **Mer:** nyttig info (nødnummer, ambassaden, klokka, tips, spanske fraser, kalender, kart uten nett, GitHub-nøkkel, tema) og budsjettet i kroner.

**Vis til sjåføren:** på hvert sted finnes en knapp som viser adressen i stor skrift («Por favor, lléveme a:»). Vis skjermen til taxisjåføren.

**Flystatus:** hvert fly har en lenke til Flightradar24.

Alle tider er lokal tid på stedet. Norsk tid står ved siden av.

### Abonnere på kalenderen

Da dukker bookingene opp i telefonens egen kalender og oppdateres av seg selv.

1. Gå til **Mer → Nyttig** og trykk **Legg til i kalender**.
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
- Idéer fra appen lagres med GitHub sitt REST API (contents-endepunktet, med sha så ingen endringer overskrives). Stedsøk: Photon (komoot) for forslag mens man skriver, OpenStreetMap Nominatim for «Søk» og detaljer om det valgte stedet. Beskrivelser: Wikipedia/Wikidata.
- Claude følger instruksene i [CLAUDE.md](CLAUDE.md) når den legger inn bookinger (felter, regler, koordinater).
- Publiseres med GitHub Pages fra `main`. En GitHub Action validerer planen og lager ruter, klimadata og kalender på nytt.
- Test lokalt: `python3 -m http.server 8000`, åpne http://localhost:8000. Legg til `?nå=2027-02-27T19:30-06:00` for å se appen som om det var den dagen.
- Kart: [MapLibre GL JS](https://maplibre.org/) med fliser fra [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://www.openmaptiles.org/), data © [OpenStreetMap](https://www.openstreetmap.org/copyright)-bidragsytere. Ruter: OSRM. Vær: Open-Meteo. Kurser: Norges Bank.
