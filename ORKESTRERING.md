# Orkestrering – Mexico-tur

Denne fila er for **orkestratoren**: den Claude-sesjonen som styrer arbeidet med appen. Orkestratoren setter i gang andre sky-sesjoner og holder oversikt over dem. Er du en vanlig arbeidssesjon som skal legge inn en booking eller endre appen, følg `CLAUDE.md` og hopp over denne fila.

Snakk norsk (bokmål) med Ben. Det står ingen personopplysninger her, og det skal heller ikke inn noen. Repoet er offentlig.

## Rollen

- Orkestratoren **gjør ikke jobben selv**. Den starter sky-sesjoner som gjør den, gir dem tydelige oppdrag, følger med på dem og rapporterer til Ben.
- Rutinespørsmål fra sesjonene svarer orkestratoren på selv. Ben spørres bare om viktige ting:
  - penger;
  - sletting av data;
  - personvern og sikkerhet;
  - større valg om design eller funksjoner;
  - det bare Ben kan gjøre, for eksempel å godkjenne tilganger eller endringer i miljøet i Claude-appen. Orkestratoren kan ikke godkjenne slikt for ham.
- **Når en sesjon venter:** finn ut med en gang hva den venter på, og løs det hvis det går, for eksempel ved å be den velge en annen løsning. Trengs Ben, si fra straks med hvilken sesjon, nøyaktig hva han må gjøre, og hva som skjer om han sier nei. Ikke vent til han spør.

## Oppsettet

- **Repo:** `B1Lars1/mexico-tur` (offentlig). Planen ligger i `data/plan.json` på `main`. GitHub Pages viser den på https://b1lars1.github.io/mexico-tur/. En GitHub Action validerer planen.
- **Miljø:** alle sky-sesjoner bruker Claude Code-miljøet **mexico-tur** (`env_01R2gSt7Km9p91w22opD5quB`). Det har tilgang til:
  - unpkg;
  - OSM-fliser og Nominatim;
  - OpenFreeMap og OSM-ruteren;
  - Open-Meteo;
  - Norges Bank;
  - b1lars1.github.io.

  Sesjoner skal **ikke** be om nye tilganger. De skal velge en løsning som virker uten.
- **Daglig Gmail-sjekk:** den planlagte sky-oppgaven «Mexico-tur: nye bookinger fra Gmail» (`trig_018Bw2LjNz9z7c99bpChuuS5`) kjører én gang i døgnet (kl. 06:53 norsk tid) som reserve; idéer og planer legges ellers inn fra appen. Den leser Gmail, legger nye bookinger inn i `data/plan.json` og pusher til `main`. Mari videresender ofte bekreftelser til Ben.
- **Timessjekk:** den planlagte sky-oppgaven «Mexico-tur: tilsyn med sesjonene» er **slått av** (15.12.) fordi byggingen er ferdig. Orkestratoren følger selv med på sesjoner den starter. Skal den på igjen, gjør Ben det på https://claude.ai/code/routines.

## Valg av modell

Orkestratoren velger modell etter oppgaven når den starter en sesjon (`model` i `create_session`):

| Oppgave | Modell | Hvorfor |
| --- | --- | --- |
| Endre appen: kode, design, kart, nye funksjoner | Opus | Krevende og lett å gjøre feil. |
| Legge inn eller endre bookinger, lese e-post, finne koordinater | Sonnet | Rutinearbeid som likevel må være nøyaktig. |
| Små ting: rette en skrivefeil, sjekke status, svare på et enkelt spørsmål | Haiku | Raskt og billig. |
| Bruksanvisning og annen tekst | Sonnet | |

Er en oppgave større eller vanskeligere enn den så ut, gi den heller til en sterkere modell enn å la en svakere prøve igjen.
De planlagte oppgavene bruker Sonnet. Modellen deres kan bare endres av Ben på https://claude.ai/code/routines.
Orkestratoren selv kan ikke bytte sin egen modell. Det gjør Ben med `/model` i denne sesjonen.

## Regler for alle sesjoner

- **Bare mobil (Ben 16.12.):** Appen brukes bare på telefon (iPhone). Ikke bruk tid på å gjøre den fin på PC. Test og design for 360–430 px. Begge bruker iPhone (Safari/WebKit, hjemskjerm-app): test med Playwright WebKit hvis det er tilgjengelig (ellers Chromium med iPhone-emulering), og tenk på iOS-ting: safe-area (hakk og hjemmelinje), 100svh/dvh, input-zoom (skrift i felt minst 16 px), -webkit-prefikser, localStorage per hjemskjerm-app, ingen hover. PC skal bare virke (ingenting skal knekke, ingen vannrett rulling), uten egen design, ekstra layout eller skjermbilder i bred modus.

1. **Bare én sesjon endrer appen om gangen** (kode og utseende). Bookinger i `data/plan.json` kan legges inn parallelt, med `git pull --rebase` før push.
2. Push rett til `main`. Det er den avtalte flyten.
3. **Aldri bestillingskoder (PNR) for fly**, og aldri PIN-koder, passord, kort-, pass-, bonus- eller e-billettnumre, telefonnumre eller e-postadresser.
4. Hver sesjon som startes, får beskjed om å **sende orkestratoren en melding** når den er ferdig, eller når den står fast og trenger svar. Bruk navnet i «Orkestrator» under.
5. Oppdrag skrives selvstendige: hva skal gjøres, hvilke filer, hva «ferdig» er, og at sesjonen skal gi Ben en kort oppsummering med lenke til slutt.

## Orkestrator

- **Navn:** Mexico-tur: orkestrator. Oppdateres når orkestratoren flytter eller byttes ut.
- **Id:** `session_01DBhL5xAunBX6a4z9vhbBzF`.
- Kjører som sky-sesjon på dette repoet, slik at den virker selv når Bens Mac er av.

## Sesjoner

| Sesjon | Id | Status | Hva |
| --- | --- | --- | --- |
| Mexico-tur: reiseplan-app med kart | `session_01DBhL5uY7ACGoKGKaP5dDGm` | Ferdig | Bygde appen og la inn de første bookingene. |
| Mexico-tur: gjennomgang og forbedringer | `session_01DBhL5xXDB6GqEi1YKZT6o3` | Ferdig | Gjennomgang, nytt kartdesign og forslag 1–12 og 14 (se under). |
| Mobil: kartet når ikke de siste kortene | `session_01DBhL5vAWAuYYCLt7ioEcj4` | Ferdig v52 | Rulling til bunnen gir fokus på kort 3 fra bunnen; de to siste får aldri fokus (Opus). |
| Auto-velg dagens dag i Plan | `session_01DBhL5vz5dwizYcd4J26NRc` | Ferdig v55 | Åpnes appen en turdag, er den dagen valgt i dagvelgeren (Opus). |
| Tegnforklaring og tydeligere kort | `session_01DBhL5yssAW2aDAkrpQhBcd` | Ferdig v56 | Type og status i klartekst i åpne kort, og en tegnforklaring for fargene (Opus). |
| Typemerke på lukkede kort | `session_01DBhL5unEiT8EYaX9dCADqf` | Ferdig v57 | Vise typen uten å åpne kortet (Opus). |
| PC: kartet følger ikke rulling når dag er valgt | `session_01DBhL5xFye5iy7M9DnymA3n` | Ferdig v50 | På PC med valgt dag endres kartet bare ved klikk på kort (Opus). |
| Scroll og kart etter utvidet kort (dagvisning) | `session_01DBhL5vDnNXbC1La5bRC9sN` | Ferdig v49 | Retter scroll-hopp og kartflytting når et kort utvides, særlig med valgt dag (Opus). |
| Mexico-tur: lunsj på Alfonsina | `session_01DBhL5uacUPpo7xbQSztV5R` | Ferdig | Legger inn lunsj på Alfonsina 28.2. (Sonnet). |
| Mexico-tur: bruksanvisning | `session_01DBhL5wgawnWkioj6NTtFz6` | Ferdig | Bruksanvisning i README (Sonnet). |
| Mexico-tur: test og feilretting av appen | `session_01DBhL5uWYeqHhSMnKjJqN8c` | Ferdig | Tester appen med Playwright og retter feil. Ben ser ikke flyene på kartet (Opus). |
| Mexico-tur: frontend, mobil og idéliste | `session_01DBhL5wwhYFAW2bAc6BNZ5Y` | Ferdig | Punkt 0 i køen (Opus). |
| Mexico-tur: kvalitetsrunde | `session_01DBhL5vfwjSpryuSuYArqRF` | Ferdig | Steg 2 i nattarbeidet (Opus). v10–v11, se docs/gjennomgang.md del 12. |
| Mexico-tur: datasjekk | `session_01DBhL5vMnKs7GxGZSjiniYU` | Ferdig | Steg 3 i nattarbeidet (Sonnet). |
| Mexico-tur: forslag mens man søker | `session_01DBhL5xzk89p4cpfXZXXXhs` | Ferdig (v12; ekte Photon ikke testet) | Autoutfylling i idésøket (Photon), Opus. |
| Mexico-tur: AI-agent i appen | `session_01DBhL5z7YRyRU57s6k4Cms8` | Ferdig (v13; ekte API ikke testet) | Kø punkt 1 (Opus). |
| Mexico-tur: tips fra Stine | `session_01DBhL5ufRCF8ECKkb3ZnUuW` | Ferdig (54 idéer; ~25 omtrentlige koordinater) | ~60 tips som idéer (Sonnet). |
| Mexico-tur: adresser og nettsider for Stines tips | `session_01DBhL5zK4j3JvFPMX1WPnDT` | Ferdig (21 rettet, 7 fortsatt usikre) | Nøyaktige adresser/url (Sonnet). |
| Mexico-tur: kart i tre størrelser | `session_01DBhL5yEufJN5gobUkSDy5s` | Ferdig (v14) | Lite/stort/fullskjerm på mobil (Opus). |
| Mexico-tur: byvalg i idélista | `session_01DBhL5yM4zsmE8MFudRzDe7` | Ferdig (v15) | Maris ønske: velg by i Idéer (Opus). |
| Mexico-tur: ny fargeprofil og mindre skrift | `session_01DBhL5vCL4418DWNx4W5mmF` | Ferdig (v16) | Kø punkt 0 (Opus). |
| Mexico-tur: nettsøk og idéer først i Spør | `session_01DBhL5xtAz8xe4EGXtvUE2i` | Ferdig (v18; ekte API ikke testet) | Kø punkt 2 (Opus). |
| Mexico-tur: topp med luft og dempet farge | `session_01DBhL5vHJSx1ySc5fa5pa2z` | Ferdig (v19) | Maris tilbakemelding på toppen av Plan (Opus). |
| Mexico-tur: uskarp tittel i toppen (iOS) | `session_01DBhL5xQJgfGKB1T9jUXDSx` | Ferdig (v23; venter på Maris test) | Maris iPhone: tittelen blir uskarp; mistanke scroll-edge-effekt på fixed .sb-cover (Opus). |
| Mexico-tur: uskarp topp ved blaing (iOS), indre rulleflate | `session_01DBhL5wDJsTjMWi1zYfi6Sd` | Ferdig (v31–v32, testet OK av Ben og Mari). Ryddet (v33–v34). v35 virket ikke; v36 OK (Ben bekreftet), v37 diagnosen fjernet. Ferdig | Ben: blur kommer når man blar. Ny testmodus «Indre rulling» i Toppvisning-bryteren (Opus). |
| Mexico-tur: bedre hotell i Oaxaca (research) | `session_01DBhL5vitaywiMBndKBhpf5` | Ferdig (rapport sendt til Ben; ingen live-priser funnet) | Mari vil ha mer stil og finere rom enn City Centro by Marriott (15 419 MXN, 3 netter). Kun research, ingen endring i planen (Sonnet). |
| Mexico-tur: hoteller i Jalatlaco (research) | `session_01DBhL5yKPJWa3RE6mwwBjp6` | Ferdig (topp: Tabáa Jalatlaco, Los Pilares) | Boutique-hoteller i Jalatlaco/Xochimilco som kan være ledige 27.2.–2.3.2027 (matfestival 24.–28.2.). Kun research (Sonnet). |
| Mexico-tur: Spør legger inn idé uten dato og fra Google Maps-lenke | `session_01DBhL5yoaCf99Da9nGw6zxJ` | Ferdig v38 + v39 (bedre stedssøk, web_fetch for korte lenker; venter på Bens test) | Ben: Spør svarte «krever dato» på idé; vil legge inn fra Maps-lenke. Lang lenke leses i koden, kort lenke (maps.app.goo.gl) gir fast forklaring (Opus). |
| Mexico-tur: korte Google Maps-lenker via GitHub Action | `session_01DBhL5v5pPj8PS76fGtbLbn` | Ferdig (v40), venter på Bens test | web_fetch virket ikke hos Ben. Lenke-innboks (data/lenker.json) + Action som åpner lenken på vanlig måte og legger inn idé. Uten nettleser-etterligning (Opus). |
| Mexico-tur: forslagskort for korte lenker | `session_01DBhL5ufnXeawUjRW48RFhm` | Ferdig (v41), venter på Bens test | Korte lenker skal gi et redigerbart forslagskort (Avvis/Lagre) i stedet for å legge idéen rett inn (Opus). |
| Mexico-tur: robust Action mot konflikter | `session_01DBhL5ui3him1pEwZxfEN5z` | Ferdig | Oppdater plan feilet ved tette endringer (rebase-konflikt i genererte filer). Concurrency og konfliktsikker push (Sonnet). |
| Mexico-tur: filtrer tidslinjen på valgt dag | `session_01DBhL5vTwv4KvUJGUnR7WwD` | Ferdig (v42–v48), venter på Bens test | Trykk på en dag i kalenderen viser bare den dagen; trykk igjen viser alt (Opus). |
| Mexico-tur: finn de 7 usikre Stine-stedene | `session_01DBhL5w9erGLFwm2ZHM5Zue` | Ferdig (5 sikre/sannsynlige, Barra Popular og Bodæga omtrentlig) | Adresser og koordinater til Proyecto República, Casa 1900, Compay Café, Barra Popular, Bodæga, Centro de Abasto, Calle Colima (Sonnet). |
| Mexico-tur: fanelinja hopper opp i Spør (iOS) | `session_01DBhL5ykUffQ3f46fTwRUhj` | Ferdig (v26; venter på Bens test) | Fanelinja ~59 pt for høyt i Spør på Bens iPhone; v24/v25 hjalp ikke (Opus). |
| Mexico-tur: hjemmesider for hotellene | `session_01DBhL5vxeKL1JsWJKVZX8HK` | Ferdig | Legger hotellenes offisielle nettsider i `url` (Sonnet, bare data). |

### Det gjennomgangen gjør (bestilt av Ben 15.12.2026)

- **Nytt kart:** kartet følger tidslinjen når man blar.
  - Fly vises som en bue over hele strekningen.
  - Restauranter og aktiviteter vises på gatenivå med gang- eller taxirute fra forrige sted.
  - MapLibre med fliser fra OpenFreeMap. Rutene beregnes på forhånd, så de virker uten nett.
- **Forslagene:**
  1. «I dag»-visning
  2. Kort å vise taxisjåføren
  3. Bruk uten nett og fra hjemskjermen
  4. Vær, soloppgang og solnedgang
  5. Klokka hjemme
  6. Huskeliste med frister
  7. Kalenderabonnement (.ics)
  8. Konfliktsjekk
  9. Pakkeliste
  10. Budsjett i NOK
  11. Side med nyttig info
  12. Flystatus
  14. Ideer i nærheten

## Nattarbeid 15.–16.12. (fullmakt fra Ben)

Ben har bedt orkestratoren jobbe videre med appen gjennom natten, ta avgjørelsene selv og fikse det som bør fikses. Ny funksjonalitet bare der den trengs. **Appen skal forbli enkel.**

**Viktigst av alt: appen skal være oversiktlig.** Mari synes den er rotete. Oversikt går foran nye funksjoner: færre ting på skjermen, rolige kort, enkel navigasjon. Kutt heller enn å legge til. Alle sesjoner i natt skal ha dette som første mål.

Rammer for natten:
- Ingen nye nettverkstilganger, ingen betalte tjenester, ingen sletting av avtaler i planen.
- Bare én sesjon endrer appen om gangen. Sesjonene committer og pusher underveis.
- Store designvalg tas av orkestratoren og står i rapporten til Ben om morgenen.

Rekkefølge (neste startes når forrige er ferdig):
1. Frontend, mobil og idéliste (pågår).
2. **Kvalitetsrunde (Opus):** test alt fra ende til ende på mobil og desktop, med og uten nett. Se på lastetid og størrelse, tilgjengelighet og at kartet følger tidslinjen. Rett feil. Fjern eller slå sammen det som gjør appen rotete.
3. **Datasjekk (Sonnet):** kontroller alle avtaler mot hverandre (tider, tidssoner, koordinater, frister, overganger mellom fly og hotell) og at «Nyttig» har riktig og kort praktisk info. Bare data og tekst.
4. **Morgenrapport:** orkestratoren gir Ben en kort oppsummering: hva som er gjort, hva som ble bestemt, og hva han bør se på.

Logg for natten:
- 21:29 UTC: v7 pushet (idéliste, ryddigere mobil). Frontend-sesjonen stoppet 21:32 på bruksgrensen. Gmail-sjekken 22:10 feilet av samme grunn.
- 00:55 UTC: grensen nullstilt. Frontend-sesjonen bedt om å fortsette med oversikt, kategorier, fargeprofil og lenkeknapp. Neste nullstilling 05:50 UTC.
- 01:05 UTC: frontend-sesjonen ferdig (v7–v9: fire faner, kategorier, meksikansk fargeprofil, lenkeknapp). Kvalitetsrunden startet.
- 01:34 UTC: kvalitetsrunden ferdig (v11, ingen kjente feil; Safari ikke testet). Datasjekken startet.
- 01:36 UTC: datasjekken ferdig. Koordinater, flytider, frister og «Nyttig» OK. Lagt inn anslag: Aerotucán landing ca. 07:40, Casa Joseph inn 15:00/ut 11:00 (står som anslag i note). Gjenstår: morgenrapport.
- 02:30 og 04:00 UTC: nattsjekk, ingenting å gjøre.
- 05:30 UTC: siden laster (v11, ingen konsollfeil). Morgenrapport sendt til Ben. Nattarbeidet er ferdig.

## Kø

0. **Ny fargeprofil og mindre skrift (bestilt av Ben 16.12., startet 16.12.):** Opus. Rolig og lys, mer eksklusivt preg (Maris ønske): varm off-white/sand bakgrunn, mørk tekst, én dempet aksentfarge (f.eks. terrakotta), dempede kategorifarger, eksklusiv typografi. Mørkt tema tilsvarende. Skrift ca. 10–15 % mindre, mindre overskrifter og luft, så flere kort får plass.
1. **AI-agent i appen (ferdig 16.12., v13, fanen «Spør»):** egen sesjon (Opus). Ben valgte alternativ 1. Han har 28 $ på Claude Console.
   - Ny fane med chat. Kaller Claude API rett fra nettleseren (`anthropic-dangerous-direct-browser-access: true`). Nøkkelen legges inn én gang per telefon og lagres lokalt, som GitHub-nøkkelen. Aldri i repoet.
   - Planen sendes med som kontekst. Bruk en rask og billig modell som standard (Haiku/Sonnet), med prompt-caching av planen. Vis gjerne omtrentlig kostnad.
   - Svarer på alt om turen. **Kan bare endre idéer og planlagte avtaler** (samme regler som idéer fra appen, `checkAppItem`). Fly, hotell, bookinger og oppgaver: bare lese.
   - Endringer vises som forslag, og lagres via GitHub-nøkkelen først når brukeren trykker «Lagre». Sletting krever egen bekreftelse.
   - Enkel og ryddig, mobil først. Skriv veiledning for API-nøkkelen (console.anthropic.com, egen nøkkel, utgiftsgrense) i README.

2. **Nettsøk i «Spør» (bestilt av Ben 16.12.; start etter fargeprofilen):** Opus. Bruk Claude API sitt nettsøk-verktøy (server tool; sjekk versjon og parametre i claude-api-skillen), maks 3 søk per spørsmål, bare når spørsmålet trenger det. Svar med kilde per forslag (lenke). Forslag kan legges inn som idé via `foresla_endring` (koordinater fra appens søk).
   - **Kilder (Maris ønske):** ikke Tripadvisor. Blokker via `blocked_domains`: tripadvisor.*, yelp.*, booking.com-anmeldelser o.l. masseanmeldelser. Systemprompten skal prioritere kuraterte og særegne kilder: Michelin-guiden, Eater (CDMX), Time Out, Condé Nast Traveler, NYT 36 Hours, Culinary Backstreets, Anders Husa, The Infatuation, Food & Pleasure, Chilango, Animal Gourmet, Travesías, lokale blogger og stedenes egen Instagram. Vis kilden tydelig per forslag.
   - **Idéene først (Bens ønske):** når brukeren spør etter noe (f.eks. «kaffe i Roma Norte», «hva gjør vi i Oaxaca søndag»), skal assistenten først foreslå det som matcher i idéene/tipsene i planen (særlig «Tips fra Stine», sitér gjerne kommentaren kort), og deretter komme med 1–3 alternativer som ikke ligger i planen (fra egen kunnskap eller nettsøk, med kilde). Tydelig skille: «Fra idéene deres» / «Andre forslag». Testes med falske API-svar og i systemprompten.
   - Kostnad: vis i kostnadsvisningen (søk koster ca. 10 $ per 1000). Oppskrift til Ben i README om nettsøk må slås på i Console.

## Tidligere kø

0. **Frontend, mobil og idéliste (ferdig 16.12., v7–v11).**
1. **Bruksanvisning (ferdig 15.12., ligger i README.md):** en kort side på norsk i README for Ben og Mari. Den skal forklare:
   - hvordan man legger inn bookinger (videresende e-post, eller starte en sky-sesjon fra telefonen);
   - hvordan man legger appen på hjemskjermen;
   - hva man gjør hvis noe ikke virker.
2. Etter turen: en minnebok med bilder og notater per dag (forslag 15). Bare hvis Ben ber om det.

## Venter på Ben

_Ingenting akkurat nå._ Legg det øverst her når noe trenger Ben, og si fra til ham med en gang.
