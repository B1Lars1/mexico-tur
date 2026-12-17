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

## Spør Claude (API-nøkkel)

Fanen **Spør** er en assistent (Claude fra Anthropic) som kjenner hele planen. Spør om tider, adresser, hva dere gjør i dag, når dere må dra, eller be om forslag til steder. Den svarer på norsk, kort og konkret.

Spør dere etter noe å gjøre eller spise («kaffe i Roma Norte», «hva gjør vi i Oaxaca søndag»), svarer den i to deler: **Fra idéene deres** (det som passer i idélista, med Stines kommentar der tipset er fra henne) og **Andre forslag** (1–3 steder som ikke står i planen).

**Nettsøk** (på som standard): Claude kan søke på nettet når svaret trenger ferske opplysninger, f.eks. åpningstider, hva som skjer de dagene eller nye steder. Som regel 1–3 søk per spørsmål, høyst 5 (når den leter etter et sted som skal legges inn). Mens den søker, står det «Søker på nettet: «…» …». Kildene vises som små lenker etter påstanden og samlet under «Kilder» nederst i svaret. Den bruker ikke Tripadvisor, Yelp eller lignende sider med masseanmeldelser (de er sperret), men ser etter Michelin, Eater, Time Out, Condé Nast Traveler, The Infatuation, Chilango, lokale matskribenter og stedenes egne sider. Finner den lite fra gode kilder, sier den det. Nettsøk slås av og på under **Mer → Nyttig → Spør Claude**.

Den kan også **foreslå endringer** i idéene og de planlagte avtalene: legge til et sted, legge en idé i tidslinjen, endre tid eller slette. Forslaget vises som et kort med det som endres, og **ingenting lagres før du trykker «Lagre»**. Sletting må bekreftes en gang til. Fly, hotell, bookinger og huskelista kan den bare lese. For å lagre trengs GitHub-nøkkelen over; uten den kan assistenten bare svare. Trenger den adressen til et nytt sted, slår appen opp i OpenStreetMap, så koordinatene er ekte.

**Legg inn et sted som idé:** skriv f.eks. «Legg inn Pepe's Fish Tacos i Puerto Escondido som idé». Den havner i idélista uten dato. Du kan også lime inn en **lang Google Maps-lenke** (den starter med `google.com/maps/place/…`). Appen leser navnet og den nøyaktige plasseringen rett fra lenken, så de er alltid riktige. Har lenken bare plasseringen, spør Claude hva stedet heter. **Korte delelenker** (`maps.app.goo.gl/…`, det du får med «Del» → «Kopier lenke» i Google Maps-appen): lim inn lenken i Spør (eller i søkefeltet under Idéer → Ny idé), så får du om ca. et minutt eller to et **forslagskort** («Forslag: ny idé») med navn, kategori, adresse, notat og lenke. Rett det du vil, og trykk **Lagre** (eller **Avvis**). Ingenting havner i planen før du trykker Lagre. Lukker du appen før kortet kommer, vises det neste gang du åpner Spør eller Idéer. Står stedet allerede i planen (samme navn, under 100 m unna), sier kortet fra og lagrer det ikke en gang til. Appen kan ikke åpne slike lenker selv, så den legger lenken i en liten innboks i repoet (`data/lenker.json`), og en GitHub Action åpner den og finner stedet. Det koster ingenting og krever GitHub-nøkkelen over. Skriv gjerne kategori og by i samme melding («restaurant i Puerto Escondido»). Går det ikke, sier appen hvorfor; skriv da navnet og byen i stedet.

**Finner ikke stedet?** Små steder mangler ofte i OpenStreetMap. Da søker Claude på nettet etter navnet, byen og bydelen og slår opp adressen den finner. Treff i en annen by (f.eks. Puerto Vallarta når du skrev Puerto Escondido) regnes ikke. Finner den det fortsatt ikke, legges idéen inn uten kart, og den spør om bydel eller en lang lenke.

### Lag nøkkelen (Ben, på console.anthropic.com)

1. Logg inn på https://console.anthropic.com (egen konto, ikke det samme som claude.ai-abonnementet).
2. **Billing:** legg inn kort og kjøp kreditt (minste beløp holder lenge, se «Hva koster det» under).
3. Lag gjerne et eget **workspace** for appen: **Settings → Workspaces → Create workspace**, kall det `mexico-tur`.
4. **Sett en månedlig utgiftsgrense:** under **Settings → Limits** (eller på workspacet), f.eks. **5 dollar i måneden**. Da kan nøkkelen aldri koste mer, selv om den kommer på avveie.
5. **API Keys → Create Key**, velg workspacet `mexico-tur` og kall nøkkelen `mexico-tur-app`. Bruk en egen nøkkel bare for appen.
6. Kopier nøkkelen (starter med `sk-ant-`). Den vises bare én gang.
7. **Nettsøk:** ifølge Anthropics dokumentasjon er nettsøk slått på for API-kontoen med mindre en administrator har slått det av. Det styres i Console under **Settings → Capabilities** (https://platform.claude.com/settings/capabilities), der man også kan begrense hvilke domener det søker i. Er det slått av, viser appen «Nettsøk er ikke slått på for API-kontoen» med en knapp for å svare uten nettsøk. Navnene i Console kan ha endret seg; jeg har ikke kunnet sjekke siden selv.

Del den med Mari på en trygg måte (AirDrop eller passordbehandler). Ikke lim den inn i repoet, på GitHub eller til Claude Code.

### Legg nøkkelen inn på telefonen

1. Åpne appen **fra hjemskjermen** og trykk **Spør**.
2. Lim inn nøkkelen og trykk **Lagre nøkkelen**. Appen sjekker at den virker (gratis).
3. Under **Mer → Nyttig → Spør Claude** kan du velge modell, teste nøkkelen og **fjerne den fra telefonen**.

Nøkkelen lagres bare på telefonen og sendes bare til api.anthropic.com. Samtalen lagres ikke; den forsvinner når appen lukkes eller du trykker «Ny samtale». Blir en telefon borte: slett nøkkelen under **API Keys** på console.anthropic.com og lag en ny.

### Hva koster det

Appen viser omtrentlig pris under hvert svar og for hele økten (nede i fanen).

- **Rask** (Claude Haiku 5.5, standard): som regel **under 1 øre per spørsmål**. Planen bufres hos Anthropic i 5 minutter, så spørsmål tett etter hverandre er billigst.
- **Grundig** (Claude Sonnet 5.5, velges under Mer → Nyttig): rundt **10–20 øre per spørsmål**. Bruk den hvis Rask ikke får til et vanskelig spørsmål.
- **Nettsøk:** hvert søk koster 10 dollar per 1000 søk, altså ca. **10 øre per søk**, pluss tokens for å lese søkeresultatene (et par øre med Rask, mer med Grundig). Et spørsmål med søk koster derfor typisk 10–35 øre. Bare spørsmål som trenger ferske opplysninger søker. Under hvert svar står prisen og hvor mange søk som ble brukt.
- Eksempel: 30 spørsmål om dagen i tre uker med Rask koster rundt 5 kroner uten søk; søker hvert femte spørsmål, blir det rundt 15 kroner til. Prisene er fra desember 2026.

### Feilmeldinger

- **«Claude godtok ikke API-nøkkelen»:** nøkkelen er slettet eller kopiert feil. Lag en ny.
- **«Tomt for kreditt»:** fyll på under Billing, eller øk utgiftsgrensen.
- **«For mange spørsmål» / «overbelastet»:** vent litt og trykk «Prøv igjen».
- **«Er du på nett?»:** assistenten trenger nett. Resten av appen virker uten.
- **«Nettsøk er ikke slått på for API-kontoen»:** slå det på i Console (se punkt 7 over), eller trykk «Slå av nettsøk og prøv igjen».
- **«Søkte på nettet … (brukte opp alle søkene)»** o.l.: søket ga ikke svar. Claude svarer likevel med det den har.

## Legge inn bookinger

Bookinger legges ikke inn i appen. Planen oppdateres på en av to måter:

**1. Videresend bekreftelsen til Bens Gmail**
- En automatisk sjekk går hver morgen kl. 06:53 og legger bookingen inn.
- Haster det, skriv heller til Claude (punkt 2). Idéer og planer legger dere inn selv i appen.

**2. Skriv til Claude**
- Åpne Claude-appen på telefonen og start en sky-sesjon (Code) på repoet **mexico-tur**.
- Skriv f.eks. «middag på Pujol fredag kl. 20», eller lim inn hele bekreftelsen.
- Claude legger det inn, sjekker at det henger sammen, og publiserer. Siden er oppdatert etter 1–2 minutter.
- Claude sier fra hvis noe ser galt ut, for eksempel to avtaler samtidig eller for kort tid etter landing.

**Viktig:** repoet er offentlig. Ikke send eller skriv inn bestillingskoder for fly, passnumre, kortnumre, PIN-koder eller passord.

## Hva er hva i appen

Fem faner nederst:

- **Plan:** tidslinje dag for dag med kart som følger med når du blar. Under turen åpner appen på i dag, med neste avtale øverst. Trykk på et kort for detaljer: adresse, «Dra senest», notat, pris, klokka i Norge og knapper (kart, sjåfør, nettside). Kartet er en smal stripe øverst. Trykk på (eller dra i) det lille håndtaket nederst på kartet for å gjøre det større eller mindre; telefonen husker valget. Knappen oppe til høyre viser kartet i fullskjerm, og ✕ (eller tilbake) lukker det.
- **Idéer:** idélista med kart og én fane per kategori (Restauranter, Kafeer, Barer, Markeder, Aktiviteter, Annet). Velg by øverst ved siden av overskriften (Alle byer, Mexico by, Oaxaca, Puerto Escondido); telefonen husker valget. Under turen viser den byen dere bor i, med det nærmeste først. Se «Idéer rett i appen».
- **Lister:** huskelista (frister som blir røde når de nærmer seg) og pakkelista. Avkryssing lagres bare på din telefon.
- **Spør:** still spørsmål om turen til Claude, og få forslag til endringer i idéene. Se «Spør Claude».
- **Mer:** nyttig info (nødnummer, ambassaden, klokka, tips, spanske fraser, kalender, kart uten nett, GitHub-nøkkel, Spør Claude, tema) og budsjettet i kroner.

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
- «Spør» kaller Claude Messages API rett fra nettleseren med nøkkelen på telefonen (ingen server), strømmet (SSE). Planen og en oversikt over idéene per by sendes med og bufres (prompt caching). Nettsøk er Anthropics server-verktøy `web_search` med `blocked_domains`. Endringer går gjennom de samme sjekkene og den samme lagringen som idéene (`js/agent.js`).
- Claude følger instruksene i [CLAUDE.md](CLAUDE.md) når den legger inn bookinger (felter, regler, koordinater).
- Publiseres med GitHub Pages fra `main`. En GitHub Action validerer planen og lager ruter, klimadata og kalender på nytt.
- Test lokalt: `python3 -m http.server 8000`, åpne http://localhost:8000. Legg til `?nå=2027-02-27T19:30-06:00` for å se appen som om det var den dagen.
- Kart: [MapLibre GL JS](https://maplibre.org/) med fliser fra [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://www.openmaptiles.org/), data © [OpenStreetMap](https://www.openstreetmap.org/copyright)-bidragsytere. Ruter: OSRM. Vær: Open-Meteo. Kurser: Norges Bank.
