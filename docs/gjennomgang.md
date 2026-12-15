# Gjennomgang av reiseplan-appen – desember 2026

Appen ble gått gjennom slik en reisende bruker den: på mobil (390 px) og PC, i lyst og mørkt tema. Med `?nå=…` ble den også testet som om man var midt på turen. Under står funnene etter viktighet (feil først), hva som er gjort og hva som står igjen.

## 1. Feil i den gamle appen (rettet)

1. **Feil hotell første natt.** Flyet AM 26 lander i Mexico by kl. 03:10 natt til 25. februar. Appen viste likevel innsjekk på Casa Luciana kl. 15:00 den 24. Nå ser appen at flyet lander tidlig neste morgen. Ankomsten vises 25. februar, og natten til 25. står som «Natt på flyet». Hjemreisen 10. mars vises på samme måte.
2. **Kartet på PC viste ikke hele turen.** Puerto Escondido ble kuttet av i «Hele turen». Den nye kartvisningen tilpasser utsnittet etter skjermen og etter tekstboksene som ligger over kartet.
3. **Bare luftlinje.** Avstandene var målt i luftlinje, så det var umulig å vite når man måtte gå. Nå er det beregnet ruter (gange eller bil), og appen viser «Dra senest kl. …».
4. **Ingen sjekk av logikken i planen.** Valideringen sjekket feltene, men ikke om planen henger sammen. Nå varsler den om:
   - overlapp;
   - for kort tid etter landing;
   - netter uten hotell;
   - to hoteller samme natt;
   - priser skrevet som fritekst;
   - flyplasskoder som mangler.

## 2. Data – kontrollert, ingen feil

- **Datoer og tider:** stemmer med bekreftelsene. Alle tider er lokal tid. Fly over natten og over datolinjen er riktige (AM 26: 12 t 10 min, AM 7: 10 t 35 min).
- **«Sover på»:** dekker hver natt 24. februar–10. mars. To netter er på fly (24.→25. feb og 10.→11. mars). Ingen hull og ingen dobbeltbookinger.
- **Koordinater:** alle hoteller og restauranter er sjekket mot OpenStreetMap og stemmer på meteren. Flyplassene (MEX T2, OAX, PXM) er riktige.
- **Reservasjonsdata:** ikke endret. Prisene er bare skrevet om fra fritekst til tall (`cost`), med samme beløp, valuta og om det er betalt. Pakkeråd som sto i notatene, er kopiert til `pack`. Notatene står urørt.

## 3. Nytt i appen

- **Kart som følger tidslinjen** (MapLibre og OpenFreeMap, egen lys og mørk stil):
  - fly vises som en bue over hele reisen;
  - restauranter vises på gatenivå med gang- eller taxirute fra forrige sted;
  - hoteller vises på bydelsnivå med «Sover her»;
  - kartet tar hensyn til «redusert bevegelse».
- **I dag:** under turen åpner appen på neste avtale i dag. Øverst står nedtelling, neste avtale og «Dra senest».
- **Vis til sjåføren:** adressen i stor svart-hvit skrift, og skjermen holdes på.
- **Uten nett:** appen, planen og rutene lagres ved første besøk. Kartet for alle stedene kan lastes ned på forhånd (ca. 30 MB, Nyttig → Uten nett). Appen kan installeres på hjemskjermen.
- **Vær:** varsel fra Open-Meteo, ellers klimanormal (2016–2025) for hotellets sted. Soloppgang og solnedgang regnes ut i appen, så de virker også uten nett.
- **Klokka hjemme:** norsk tid står ved siden av lokal tid.
- **Huskeliste** med 6 frister. Avkryssing lagres på telefonen.
- **Kalender** (`kalender.ics`, webcal-abonnement) med riktige tidssoner. Bestillingskoder for fly er ikke med.
- **Pakkeliste:** fra bookingene, været og en standardliste.
- **Budsjett i NOK** med faste kurser fra Norges Bank per 15.12.2026.
- **Nyttig:**
  - 911;
  - ambassadens adresse (sjekket mot norway.no);
  - tips;
  - 15 spanske fraser.
- **Flystatus:** Flightradar24-lenke på hvert fly.
- **I nærheten:** idéer sortert etter avstand.

## 4. Må sjekkes av Ben

- **Tre frister satt av meg.** City Centro 23.2., Círculo 6.3. og Pujol 8.3. kl. 18:30 var gitt i oppdraget. Disse tre har jeg satt selv:
  - si fra til Casa Luciana om sen ankomst: 24.2.;
  - Aerotucán, svar om ekstra bagasje: 1.3.;
  - sen utsjekk eller bagasjeoppbevaring på Círculo: 9.3. kl. 15:00.

  Endre dem i `data/plan.json` eller si fra.
- **Gratis avbestilling av Alfonsina til og med 25.2.** står i notatet, men ligger ikke på huskelista. Den kom inn mens gjennomgangen pågikk. Si fra hvis den skal inn.
- **Endret oppførsel:**
  - Dagvelgeren filtrerer ikke lenger til én dag. Den hopper til dagen, og kartet følger med.
  - Ønskelista heter nå «I nærheten».

## 5. Ikke gjort, eller bare delvis

- **Flystatus i appen.** Det finnes ingen gratis flystatus-tjeneste uten nøkkel. Derfor er det bare en lenke til Flightradar24.
- **Ruter fra der du står.** Rutene er beregnet på forhånd mellom stedene i planen. «I nærheten» bruker luftlinje fra telefonens posisjon.
- **Valutakurser** oppdateres ikke av seg selv. Kjør `node scripts/kurser.js` (og commit) hvis de skal friskes opp.
- **Værvarsel** finnes bare de siste 16 dagene før en dag. Før det vises klimanormal.
- **Kartet uten nett** dekker bare områdene rundt stedene i planen. Kommer det nye steder, last ned kartet på nytt.
- Krever en nettleser med WebGL (alle nyere telefoner har det). Uten WebGL vises tidslinjen uten kart.

## 6. Teknisk

- `node scripts/oppdater.js`:
  - validerer;
  - beregner ruter (OSRM);
  - henter klima;
  - lager kalenderen.

  GitHub Action gjør det samme ved push til `main` og committer de genererte filene. Bruker Gmail-sjekken bare `validate.js`, fyller Action inn resten.
- Gammel fritekst i `cost` godtas fortsatt (valideringen advarer, og appen leser beløpet), så den planlagte Gmail-oppgaven ikke stopper.
- Testet i Chromium på mobil og PC, lyst og mørkt tema:
  - ingen konsollfeil;
  - HTML i titler og notater vises som tekst;
  - `javascript:`-lenker blokkeres;
  - tom plan og veldig lange navn håndteres;
  - appen virker uten nett etter nedlasting av kartet.

## 7. Ny test etter omskrivingen (15.12.2026)

Testet i Chromium med Playwright, iPhone 13 og PC, lyst og mørkt tema, både publisert side og lokalt. Testet også med falsk dato (`?nå=…`) og uten nett. Hvert fly, hotell og hver restaurant er gått gjennom i tidslinjen. Flyene vises som bue over hele reisen. Restaurantene vises på gatenivå med rute. Ingen konsollfeil i den nye appen.

**Hva som var feil:**
1. **Gammel kode etter oppdatering (hovedfeilen).** GitHub Pages lar nettleseren gjenbruke filer i 10 minutter. Etter en oppdatering kunne telefonen få ny `index.html`, men gammel `app.js`. Både den gamle og den nye service workeren hentet filene via dette lageret. Resultatet var en JavaScript-feil og ingen kart og ingen flybuer. Gjenskapt lokalt: gammel app i mellomlageret, så ny publisert.
2. Flybuene i «Hele turen» var så svake (stiplet, 45 % synlighet) at de nesten ikke synes, særlig i mørkt tema.
3. Zoomknappene dekket enden av ruten (f.eks. flyplassen MEX ved Casa Luciana). Hotellet i Puerto Escondido lå under kildehenvisningen nederst på kartet.
4. På mobil gikk klokkeslettet inn i punktet på tidslinjen, og norsk tid forsvant bak kortet.

**Hva som er rettet:**
- `sw.js` henter appens egne filer forbi nettleserens lager (`cache: 'no-cache'`). Mellomlageret har fått nytt navn (`mexico-tur-app-v4`).
- `index.html` laster css/js med `?v=4`, så heller ikke den gamle service workeren kan blande versjoner.
- Appen laster seg selv på nytt én gang når en ny versjon tar over. Den ser etter oppdateringer hver gang den åpnes igjen fra hjemskjermen.
- Tydeligere flybuer, mer luft rundt zoomknappene og nederst på mobil, og en smalere tidskolonne.

**Ikke testet:** Safari/WebKit finnes ikke i testmiljøet, så det er bare testet i Chromium. Meldingene «GL Driver Message» og «performance warning» kommer fra programvare-grafikken her, ikke fra appen. Det samme gjelder avbrutte flisforespørsler (`ERR_ABORTED`), som er vanlig når kartet flyttes.

## 8. PC, enklere kort og priser i kroner (15.12.2026)

**PC:** Testet i Chromium i 1024, 1280, 1440 og 1920 px. Kartet står ved siden av tidslinjen og følger med når man blar med musehjulet. To ting kan likevel stoppe kartet på en PC:
- **Gammel kode i mellomlageret.** Rettet i del 7.
- **Manglende WebGL.** Grafikkortet kan være svartelistet, eller maskinvareakselerasjon er slått av, og Chrome har sluttet å falle tilbake på programvare-WebGL. Da viste appen bare «Kartet kunne ikke vises» med rå teknisk tekst.

Nå bruker appen et **reservekart** (Leaflet 1.9.4 i `vendor/`, OSM-fliser) når WebGL mangler. Det har flybuer, ruter, markører og samme kartutsnitt som tidslinjen. Det lastes bare når WebGL mangler (`js/map-lite.js`), så appen blir ikke tyngre for andre.

**Kortene i tidslinjen** viser bare type, tid, tittel og kort sted. Fly viser i tillegg strekningen og tidene. Pila oppe til høyre, eller et trykk på kortet, åpner resten:
- full adresse;
- rute og «Dra senest»;
- notat, pakkeråd og frister;
- ref. og pris;
- lenker.

Hvis en frist på kortet er nær, står det «Frist» på kortet. Fra budsjettet og huskelista åpnes kortet med en gang.

**Priser:**
- Alle priser vises i hele kroner.
- Originalbeløpet (MXN, US$) står i liten skrift ved siden av.
- Budsjettet har én kolonne i kroner og viser kursdatoen. Kursene er hentet på nytt fra Norges Bank 15.12.2026 og var uendret.
- EuroBonus-poengene står som poeng i notatet.

### Til neste sesjon: brukervennlighet på mobil

Det la jeg merke til, men endret ikke:
- **Topp-panelet** (nedtelling og «Neste») er høyt. På iPhone 13 ser man nesten ikke tidslinjen før man blar.
- **Kartet** tar rundt 40 % av skjermen mens man blar, og det er lite plass igjen til kortene.
- **Kildehenvisningen** på kartet («OpenFreeMap © OpenMapTiles …») er åpen og dekker bunnen av kartet. Den kan gjøres kompakt.
- **Zoom- og kompassknappene** tar mye plass på en liten skjerm, der man uansett kniper for å zoome.
- **Typefilteret** («Fly, Hotell, Restaurant …») går ut over kanten, og «Transport» kuttes uten tydelig hint om at raden kan rulles.
- **Norsk tid** i tidskolonnen blir tre linjer («03:15 / +1 / NO»), som er trangt.
- **Dagvelgeren** nederst på kartet overlapper kartinnholdet. Ved rask rulling så den ut til å tegne chipsene oppå hverandre (sett i ett skjermbilde).
- **Utvidet hotellkort:** gateadressen står to ganger (kort sted og full adresse).
