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

## 9. Mobil og idéliste (15.12.2026)

### Mobil

Punktene fra del 8 er gått gjennom på iPhone 13 (390 px), lyst og mørkt tema:

- **Topp-panelet** er omtrent en tredjedel lavere:
  - tittel, datoer og klokker står på to linjer;
  - nedtellingen er én linje;
  - «Neste» er et kompakt kort.
- **Kartet** er beholdt og har fått litt mer plass:
  - dagvelgeren ligger nå i en egen stripe under kartet, ikke oppå det;
  - knappen nede til høyre gjør kartet større (64 % av skjermen) eller mindre, og valget huskes på telefonen.
- **Zoom- og kompassknappene** er borte på mobil, der man kniper for å zoome. På PC er de der fortsatt.
- **Kildehenvisningen** starter sammenslått (i-knappen).
- **Typefilteret** brytes over to linjer, så alle typene synes.
- **Norsk tid** står på én linje under klokkeslettet («NO 03:15+1»).
- **Utvidet kort:** gateadressen står én gang. Den korte adressen byttes med hele adressen når kortet åpnes.
- **Fanelinja** har seks faner med den nye «Idéer». Alle trykkflater er minst 44 px høye.

PC (1280 px): som før, men dagvelgeren er en stripe øverst på kartet, og skjemaene åpnes som en dialog midt på skjermen.

### Idéliste i appen

- **Ny fane «Idéer»** med kartet øverst (mobil) eller ved siden av (PC).
  - Idéene er gruppert etter byen på turen de er nærmest, med avstand til hotellet der.
  - Man kan også sortere etter «Nærmest meg».
  - Kartet følger lista når man blar, og idéene er hule punkter.
  - Nederst står det som er lagt i tidslinjen fra idélista.
- **Ny idé:** man skriver et navn og velger byen det er nær.
  - Appen søker i OpenStreetMap Nominatim, begrenset til Mexico og helst nær den byen.
  - Valgt treff fyller inn navn, adresse, koordinater, type, lenke (`website`/`url` i OSM, alltid https) og åpningstider.
  - Har stedet Wikidata eller Wikipedia, hentes en kort beskrivelse på én til to setninger. Kallene er tidsbegrenset og feiler stille.
  - Telefonnumre fra OSM tas aldri med.
  - Alt kan rettes. Man kan også fylle ut selv uten søk.
- **Legg i tidslinjen:** man velger dag (bare dagene i turen), klokkeslett og eventuelt sluttid. Status blir `planlagt` (se CLAUDE.md).
  - Det skilles fra `booket` fordi ingenting er bestilt.
  - Det skilles fra `ide` fordi tiden er bestemt.
  - Planlagte avtaler regnes med i etapper, «Dra senest», konfliktsjekk og kalenderen.
- **Endre, tilbake til idélista og slette** ligger på kortet. Bookinger kan ikke endres fra appen.
- **Lagring:** appen skriver til `data/plan.json` på `main` via GitHub sitt REST API (contents-endepunktet).
  - Den henter siste versjon med sha og gjør endringen på den.
  - Ved konflikt prøver den igjen opptil fire ganger, så endringer fra Gmail-sjekken eller andre ikke overskrives.
  - Før lagring sjekker appen strengere enn `validate.js`:
    - feltrekkefølge og id;
    - datoer i turen og sluttid etter starttid;
    - koordinater i Mexico og bare https-lenker;
    - ingen telefonnumre eller e-post.
  - Formatet er det samme som `format.js` lager.
- **Etter lagring:**
  - Det nye kortet vises med en gang.
  - En melding sier at det tar 1–2 minutter før alle ser det.
  - Telefonen bruker sin egen lagrede versjon i 20 minutter, så den ikke viser en eldre plan fra GitHub Pages.
  - Med nøkkel leser appen også planen rett fra GitHub når den åpnes, så den er ferskere enn Pages.
- **Nøkkelen:** fine-grained, bare `B1Lars1/mexico-tur`, bare «Contents: Read and write».
  - Den legges inn under Nyttig og lagres i localStorage.
  - Den sendes bare til api.github.com i Authorization-headeren (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`).
  - Den står aldri i URL-er eller meldinger. Service workeren rører ikke slike kall.
  - Veiledning i README.
- **GitHub Action:** commits fra appen endrer `data/plan.json`, så Action validerer og lager ruter, klima og kalender som før. Testene i `scripts/test.js` lager planer slik appen gjør og kjører `validate.js` på dem.

### Testet

- `node scripts/validate.js` og `node scripts/test.js`, med seks nye tester for idé-logikken og lagringen.
- Playwright (Chromium) på iPhone 13 og PC (1280 px), med falsk GitHub API og falskt stedsøk. Testen gikk gjennom:
  - ny idé fra søk;
  - én konflikt underveis;
  - legg i tidslinjen og endre;
  - telefonnummer avvist;
  - tilbake til idélista og slett;
  - feil nøkkel.

  Hver lagrede plan er kjørt gjennom `validate.js`. Nøkkelen sto aldri i en URL eller i konsollen.
- Uten nett:
  - tidslinjen og idélista virker;
  - søk og lagring gir en tydelig melding.
- Ingen konsollfeil.

**Ikke testet:**
- Ekte kall til Wikipedia/Wikidata. De er ikke tilgjengelige fra testmiljøet, så de er testet med falske svar.
- Ekte lagring til GitHub. Det skal ikke lages ekte commits fra testene.
- Safari/WebKit.

## 10. Oversikt først (natt 16.12.2026)

Ben og Mari syntes appen var rotete. Målet var at en som aldri har sett appen, skal forstå den på fem sekunder. Dette er fjernet eller flyttet:

- **Fanelinja: seks faner er blitt fire.**
  - Plan, Idéer, Lister og Mer.
  - Lister er huskelista og pakkelista, med delfaner øverst.
  - Mer er Nyttig og budsjettet.
  - Sjelden brukte sider ligger bak én knapp.
- **Toppen** viser bare navn, datoer og nedtelling.
  - Klokkene er fjernet. De finnes under Mer → Nyttig.
  - «Neste» vises bare de siste tre dagene før noe skjer.
  - Fristvarsel vises bare når fristen er rød.
- **Søk og typefilter** er fjernet fra tidslinjen. De ble sjelden brukt og tok to linjer øverst.
- **Kortene** viser bare tid, ikon og tittel, og under det sted eller strekning.
  - Typeetiketter (RESTAURANT, HOTELL), flynummer-merker og «Frist»-merker er fjernet.
  - Norsk tid er flyttet inn i det åpne kortet.
  - Den store flyboksen ligger også der. På kortet står bare «MEX → OAX · lander 14:17».
- **Dagene** har ett tydelig skille (strek) og én linje under tittelen: «Dag 4 · Oaxaca · ca. 29°».
  - Værbobler, soloppgang og solnedgang er fjernet.
  - Frister står ikke lenger i tidslinjen, bare på huskelista.
- **«I nærheten»-boksen** og bunnteksten under tidslinjen er fjernet. Idéene har egen fane.
- **Idélista:**
  - Kategorifaner øverst og enkle kort med ikon og tittel.
  - Under turen står det nærmeste først (fra hotellet i dag, eller fra der man står).
  - «Legg i tidslinjen», «Endre» og «Slett» ligger i det åpne kortet.
- **Lenkeknapp:** `url` vises som «Hotellets nettside» for hotell, «Bestillingen» for bookingsider og ellers «Nettside». Den åpnes i ny fane.

## 11. Kategorier og fargeprofil (natt 16.12.2026)

**Kategorier.** Restauranter, Kafeer, Barer, Markeder, Aktiviteter og Annet.
- **Valg:** nye verdier i `type` (`kafe`, `bar`, `marked`), ikke et eget felt.
  - Da virker kategoriene likt i tidslinjen, på kartet, i kalenderen, i valideringen og for Gmail-sjekken, som allerede velger `type` etter CLAUDE.md.
  - Eksisterende data trengte ingen endring.
- **Forslag fra OSM:**
  - amenity=cafe, bakeri og iskrem → Kafé;
  - bar, pub og nattklubb → Bar;
  - marketplace og shop=* → Marked;
  - restaurant og fast_food → Restaurant;
  - tourism, leisure og historic → Aktivitet.
- Hver kategori har eget ikon og egen farge. Idélista har én fane per kategori med lagrede idéer.
- Under turen sorterer lista etter avstand fra dagens hotell, eller fra der man står («Sorter etter hvor jeg er»). Kartet viser bare punktene i fanen.

**Fargeprofil: moderne meksikansk.** Alle farger er CSS-variabler øverst i `css/style.css`.
- **Bakgrunn:** lys kalk (#faf5ec) og sand (#f3eadc) med varm mørkebrun tekst (#2b1d17).
- **Aksent:** rosa mexicano (#d10a6f, mørkere enn før for AA-kontrast med hvit tekst).
- **Toppen:** en flat rosa flate med terrakotta i hjørnet, som en Barragán-vegg. Under den en stripe i ringblomst, kobolt, agave og turkis.
- **Kategorifarger:**

  | Kategori | Farge |
  | --- | --- |
  | Fly | kobolt |
  | Hotell | rosa |
  | Restaurant | terrakotta |
  | Kafé | kaffe |
  | Bar | aubergine |
  | Marked | ringblomst |
  | Aktivitet | agave |
  | Transport | turkis |

- **Mørkt tema** følger telefonen, med varme brunsvarte flater. Kartstilen er justert til de samme varme tonene og er fortsatt dempet.
- **Overskrifter:** Futura/Avenir Next, geometrisk modernisme som finnes på iPhone og Mac. Andre steder brukes systemfonten. Ingen nedlasting, så det virker uten nett.

## 12. Kvalitetsrunde (natt 16.12.2026, v10–v11)

Hele appen er testet fra ende til ende med Playwright og Chromium, lokalt og på den publiserte siden. Testet på iPhone 13, en liten Android (360 px) og PC (1280 og 1920 px), i lyst og mørkt tema. Målet var at appen skal være til å forstå på fem sekunder på en telefon.

### Feil som er rettet

- **«Hele turen» virket ikke på mobil.** Knappen rullet til toppen, men kartet viste fortsatt første dag. Toppen ligger over kartet og ble aldri «i fokus». Nå gir helt øverst hele turen.
- **Utsjekk etter flyet.** 2. mars sto «Utsjekk 13:00» fra hotellet i Oaxaca *etter* flyet kl. 07:00. Nå står utsjekken før dagens første fly, uten klokkeslett. Fristen står fortsatt i hotellkortet.
- **Markører i kanten av kartet.** Hotellet og stedet ble kuttet av kanten eller lå under tekstboksen. Kartet holder nå minst en markørbredde fra kantene.
- **Konsollfeil uten nett.** Kartmotoren logget én feil per kartflis som manglet. Den er nå stille, siden det er ventet uten nett.
- **For lav kontrast i mørkt tema.** Hvit tekst på lys rosa, oransje og blå (I dag-merket, knapper, tallet på fanen, markører) var under kravet. Disse har nå mørk tekst i mørkt tema. Varselet «Dra senest» i toppen hadde rød tekst med for lav kontrast i mørkt tema; det er rettet.
- **Trykkflater under 44 px.** Rettet for:
  - pila som åpner kortene;
  - knappene i kortene;
  - linjene i tidslinjen (natt, utsjekk, ankomst);
  - lenkene på huskelista og i budsjettet;
  - temavalget.
- **Tastatur.**
  - Hvert kort var to tabulatorstopp. Nå er det ett, og kartet følger kortet som har fokus.
  - Kartmarkørene ga 11 stopp før tidslinjen på PC. De tas nå ikke med; lista har det samme.
  - Kartknappene hadde engelske navn for skjermleser. Nå er de norske.
- **Reisetid over en time** sto som «240 min». Nå står det for eksempel «ca. 2 t 20 min med taxi». Anslaget for lange bilturer (før ruta er hentet) regnet med bytrafikk hele veien; over 20 km regnes det nå med landevei.
- **Første besøk lastet kartmotoren ned to ganger.** Service workeren hentet alt på nytt med `no-store`. Nå bruker den `no-cache`, så filer siden nettopp har lastet gir bare et lite 304-svar.
- **Reservekartet uten WebGL virket ikke uten nett.** `map-lite.js` var ikke i offline-lageret. Det er lagt til. Leaflet lagres første gang det brukes, så telefoner med WebGL slipper å laste det ned.

### Fjernet eller slått sammen

- **Frie dager:** seks like blokker («Fri dag. Ingenting planlagt ennå» og «Sover på Casa Joseph») ble én blokk: «Onsdag 3. – mandag 8. mars · Dag 8–13 · 6 frie dager». Dagvelgeren hopper fortsatt til hver dag. I dag og dager med noe i står alltid for seg selv.
- **Dobbel reisetid på kartet:** tekstboksen øverst sa «13 min gange · 950 m», og en egen etikett på linja sa «Gange · 13 min · 0,9 km». Etiketten er fjernet.
- **Idéfanen uten idéer:** et halvt skjermbilde med kart og ingenting på det. Uten idéer med sted skjules kartet på mobil. Flybuene vises heller ikke i idékartet.
- **Utgåtte frister:** etter turen lyste alle sju fristene rødt («7 frister snart · fristen er ute»). Frister som gikk ut for over et døgn siden er nå ikke røde. De telles ikke på fanen og står for seg nederst på huskelista under «Fristen er ute».
- **«Nyttig» er 40 % kortere.** «Tips og driks», «Spanske fraser» og «Kilder» er lukket til man trykker på dem.
- **Pakkelista** hadde både «Pent antrekk – ikke shorts» (fra Pujol) og «Ett pent antrekk». Standardlista hopper nå over ting en booking allerede ber om.
- **Død kode:** søk, typefilter, «I nærheten», klokkene i toppen og værboblene var tatt bort fra siden i v8, men koden lå igjen. Den er fjernet.
- **Tabulatorstopp:** kortene selv er ikke lenger tabulatorstopp, og det er heller ikke kartmarkørene.
- **Fanelinja på PC:** på sidene uten kart ble de fire knappene spredt over hele bredden. Nå står de samlet midt på.

### Testet

- `node scripts/validate.js` og `node scripts/test.js`: OK.
- **Idélista** mot et falskt GitHub API og et falskt stedsøk. Ingen ekte commits. Disse gikk gjennom:
  - ny idé fra søk, med konflikt (409) underveis; Maris endring i mellomtiden ble beholdt;
  - endre;
  - telefonnummer avvist;
  - legg i tidslinjen;
  - tilbake til idélista;
  - slett.

  Alle fem lagrede planer er gyldige etter `validate.js`. Nøkkelen sto aldri i en URL eller i konsollen.
- **Tidspunkt med `?nå=`:**
  - tre dager før;
  - første dag før og etter avreise;
  - 27.02. kl. 19:30;
  - 02.03. kl. 05:30;
  - en fri dag (05.03.);
  - siste dag i London;
  - dagen etter turen.
- **Kartet følger tidslinjen:**
  - fly vises som en bue over hele strekningen (AMS → MEX, MEX → OAX, OAX → PXM, MEX → LHR);
  - restauranter vises på gatenivå med rute fra forrige sted.
- **Uten nett** (service worker):
  - tidslinjen, idélista, Lister og Mer virker;
  - dyplenke med `#id` virker.
- **Oppdatering fra eldre versjon:** v9 i mellomlageret ble byttet til ny versjon ved neste besøk, og det gamle lageret ble slettet.
- **Reservekartet uten WebGL:** markører, fly og etapper virker i lyst og mørkt tema, uten feil.
- **Lastetid** (publisert side, første besøk, telefon):
  - første innhold etter ca. 0,7 s og tidslinjen etter ca. 1,9 s;
  - 377 KB komprimert;
  - kartmotoren er det tyngste, 275 KB.
- **Tilgjengelighet:**
  - kontrast og trykkflater er målt med skript på alle sider i begge temaer;
  - tastaturrekkefølgen er sjekket;
  - Escape lukker sjåførkortet og arket, og fokus går tilbake dit det var.
- **Konsollen:** ingen feil på noen side. Bare advarsler fra den programvarebaserte grafikken i testmiljøet.

### Ikke testet

- **Safari/WebKit og ekte iPhone.** Det finnes ikke her. Futura/Avenir, `100svh`, blur bak glass og «Legg til på Hjem-skjerm» er bare sjekket i Chromium.
- **Ekte lagring til GitHub og ekte stedsøk og Wikipedia.** Testet med falske svar.
- **Posisjon** («Sorter etter hvor jeg er»).
- **Treg mobildekning.** Lastetiden er målt på rask linje.

### Funnet i dataene (ikke endret)

- **Aerotucán OAX–PXM 2. mars** mangler landingstid (`endTime`).
- **Casa Joseph Zicatela** mangler innsjekk- og utsjekktid. Kortet står derfor uten klokkeslett.

Begge bør fylles inn hvis bekreftelsene har dem.

## 13. Forslag mens man skriver (16.12.2026, v12)

- **Forslag i stedssøket** under «Ny idé»: etter tre bokstaver kommer en liste under feltet som oppdateres mens man skriver. Et trykk på et forslag gjør det samme som et treff fra «Søk» (kategori fra OSM-taggene, adresse, kartpunkt, Wikipedia).
- **Photon** (`photon.komoot.io`) gir forslagene. Nominatims bruksregler forbyr søk mens man skriver, og Nominatim tåler ikke skrivefeil («Frida Carlo» ga ingen treff). Photon gjør begge deler.
  - Begrenset til Mexico (`bbox`), vektet mot byen som er valgt under «Nær».
  - Venter 300 ms etter siste tastetrykk, og forrige forespørsel avbrytes. Svarene huskes mens arket er åpent, så sletting og skriving på nytt ikke gir nye kall.
  - Ingen nøkkel og ingen kostnad. Service workeren lagrer ikke svarene (alt fra andre verter går rett til nettet).
- **Fra planen:** idéer og avtaler som passer med det man skriver (fra to bokstaver, tåler skrivefeil), står øverst med merket «I planen». Trykk på et viser kortet i idélista eller tidslinjen. Et Photon-forslag som er samme sted, vises ikke to ganger.
- **Detaljer etter valget:** når man velger et Photon-forslag, gjør appen ett oppslag i Nominatim (`/lookup`) for nettside, åpningstider og Wikidata. Bare felt brukeren ikke har rørt, fylles inn. Telefonnumre tas fortsatt aldri med.
- **Reserve:** «Søk»/Enter bruker Nominatim som før. Finner Nominatim ingenting (eller feiler) og Photon hadde forslag, vises forslagene som treff. Virker ikke Photon, står det «Forslagene virker ikke akkurat nå. Trykk «Søk».»
- **Tilgjengelighet:** feltet er en `combobox` med `listbox`. Pil opp/ned flytter, Enter velger, Esc lukker lista (et nytt Esc lukker arket). Hvert forslag er minst 48 px høyt.
- **Testet:** `scripts/test.js` har nye tester for Photon-svaret og treff i planen. Playwright (iPhone 13, lyst og mørkt tema) mot en falsk Photon og falsk Nominatim: ingen kall før tre bokstaver, ett kall for «Frida Carlo» skrevet fort, tastatur, valg av forslag med oppslag, valg av idé fra planen, Photon nede, og reserve når Nominatim ikke finner noe. Ingen feil i konsollen.
- **Ikke testet:** ekte Photon. Miljøet her slipper ikke gjennom `photon.komoot.io`, så svarformatet er laget etter Photons dokumentasjon. Bør prøves på telefonen.

## 14. Spør: AI-assistent i appen (16.12.2026, v13)

- **Ny femte fane «Spør»** (mellom Lister og Mer). Valgt framfor en flytende knapp: den tar ingen plass på Plan og Idéer, og fanelinja har god plass til fem. Uten API-nøkkel viser fanen bare et kort skjema for nøkkelen.
- **Claude Messages API rett fra nettleseren** (`anthropic-dangerous-direct-browser-access`), API-versjon `2026-10-21`. Ingen server. Standard er Haiku 5.5 med `effort: low`; Sonnet 5.5 (`effort: medium`) kan velges under Mer → Nyttig → Spør Claude.
- **Nøkkelen** lagres i localStorage som GitHub-nøkkelen, sjekkes gratis med `count_tokens` når den lagres, og kan fjernes. Den sendes bare i `x-api-key`.
- **Kontekst og kostnad:** regler + plan i systemprompten med `cache_control` (bufres; planen uten tomme felt, ca. 4 000 tokens). Dato, klokkeslett, dag i turen, hotellet i natt og de neste avtalene står i en egen tekstblokk i hver brukermelding, så bufferen treffer. Maks 10 meldinger sendes; tenkeblokker fra tidligere runder fjernes ved nytt spørsmål (historikken er ellers bare lagt til, så tenkeblokkene i en verktøyrunde alltid er gyldige). Pris per svar og for økten vises diskret, regnet fra `usage` med priser fra november 2026.
- **Verktøy:** `sok_sted` (appen søker i Photon, ellers Nominatim; modellen får navn, adresse og en `sted_id`, aldri koordinater) og `foresla_endring` (legg til, endre, planlegge, tilbake til idélista, slette). Forslaget bygges med `makeAppItem` og sjekkes med `checkAppItem`; feil sendes tilbake til modellen som `is_error`, så den kan rette dem. Fly, hotell, bookinger og oppgaver gir feil («kan bare leses»), og sletting av en idé som en oppgave peker på, nektes.
- **Ingenting lagres uten «Lagre»** på forslagskortet (viser det som endres, med gammel verdi overstreket). Sletting åpner en egen bekreftelse. Lagringen er den vanlige (`TripGitHub.save` med 409-håndtering). Uten GitHub-nøkkel vises forslaget med lenke til innstillingen. Neste spørsmål forteller modellen hva brukeren lagret eller avviste.
- **Feil på norsk:** ugyldig nøkkel (401), tom kreditt (402/«credit balance»), for mange spørsmål eller utgiftsgrense (429), overbelastet (529), serverfeil og ingen nett. «Prøv igjen» sender samme spørsmål på nytt. Stopp-knapp mens den svarer. Avslag (`refusal`) og for lange svar håndteres.
- **Testet:** `scripts/test.js` har nye tester for forslagene (alle regler over), historikken, forespørselen, kostnaden og feilmeldingene. Playwright (390 × 844 og 1280 × 800, lyst og mørkt tema) mot falsk Claude API (inkludert `tool_use`, tenkeblokker og feilkoder), falsk GitHub og falsk Photon: nøkkel (feil format, feil nøkkel, riktig), søk → forslag → Lagre (riktig element på GitHub), endring av hotell nektes, sletting med bekreftelse, alle feilmeldinger, Prøv igjen, Stopp, modellvalg og fjerning av nøkkelen. Ingen feil i konsollen.
- **Ikke testet:** det ekte API-et. Miljøet her slipper ikke gjennom `api.anthropic.com`. Ben må prøve på telefonen: legge inn nøkkelen, et par spørsmål, ett forslag som lagres, og se at prisen per svar er rimelig (og at `cache_read_input_tokens` gjør spørsmål nr. 2 billigere).

## 15. Kart i tre størrelser på mobil (16.12.2026, v14)

Ben syntes kartet tok for mye plass på telefonen; Mari vil ha det ryddig.
- **Lite (standard):** kartet er en stripe på `clamp(110px, 20svh, 170px)` (pluss dagvelgeren på Plan). Følger fortsatt kortet man ser på. Tekstboksen er én linje, og utsnittet (`framePad` i `map.js`, brukt av både MapLibre og reservekartet) regner kantavstanden ut fra høyden og hvor tekstboksen er, så markørene ikke havner under den.
- **Stort:** ca. 40 % av skjermen (som før). Byttes med håndtaket nederst på midten av kartet (trykk, Enter/mellomrom, eller dra: ned = større, opp = mindre). Kartet følger fingeren og legger seg i nærmeste størrelse. Panorering og trykk på kartet bytter aldri størrelse. Valget huskes i `mexico-tur:stort-kart` og settes før første tegning (ingen hopp).
- **Fullskjerm:** knappen oppe til høyre legger kartet over alt (`position: fixed` på `.map-box`; ruta beholder høyden, så lista bak ikke flytter seg). Lukkes med ✕, Esc eller tilbake-knappen (et `history.pushState`). Resten av siden er `inert` så lenge. Trykk på en markør blar lista bak til kortet, så kartet viser det; når man lukker, står lista der. Finnes også på PC.
- **Jevne overganger:** høyden animeres i 0,25 s (av ved redusert bevegelse). MapLibre følger størrelsen selv; reservekartet får `invalidateSize` hver ramme under overgangen. Når overgangen er ferdig, settes utsnittet på nytt, og kortet i fokus beholdes (det byttes ikke bare fordi kartet ble større).
- **Tilgjengelighet:** begge er ekte knapper med `aria-label` og `aria-expanded`, trykkflate minst 44 px, synlig fokusring.
- **Testet** (Playwright): iPhone 13 og 360 px i lyst og mørkt tema, PC 1280 px, liggende telefon med redusert bevegelse; alle tre størrelser, bytte fram og tilbake mens man blar, dra med finger (opp og ned), tastatur, fullskjerm åpne/lukke med ✕, Esc og tilbake, markør i fullskjerm, Idéer-fanen, reservekartet uten WebGL (mobil og PC), og at valget huskes etter ny lasting. Ingen feil i konsollen.

## 16. Byvalg i idélista (16.12.2026, v15)

Mari: «Om du kan sortere på CDMX og Oaxaca her, for når vi nå er i Oaxaca må vi alltid bla oss helt ned.»
- **Velger i overskriften**, der Mari pekte: en rolig pille («Alle byer ⌄», «Oaxaca ⌄») mellom «Idéer» og «Ny idé». Under ligger telefonens egen velger (`<select>`), med antall idéer per by i kategorien man står i. Byene kommer fra hotellene i planen (`tripCities`), ikke hardkodet. En idé hører til byen med nærmeste hotell. Virker sammen med kategorifanene (by × kategori). «Puerto Escondido» får plass på 360 px; under det kortes teksten av med «…».
- **Standard og huskes:** før turen «Alle byer», gruppert etter by i reiserekkefølge. Under turen byen man bor i (hotellet i dag), eller «Alle byer» hvis byen ikke har noen idéer ennå. Valget lagres i `mexico-tur:ide-by` sammen med byen det ble gjort i; flytter man videre, gjelder den nye byen igjen (så et valg av Mexico by før turen ikke henger igjen i Oaxaca).
- **Kartet** zoomer til idéene i valgt by, og tekstboksen viser bynavnet.
- **Avstand bare i nærheten:** avstand og «Nærmest … først» brukes bare når posisjonen (eller hotellet i dag) er innen 100 km fra byen. Ellers sorteres det som i grupperingen (nærmest hotellet), og kortet viser bare adressen. En posisjon i Norge overstyrer ikke lenger hotellet. Knappen «Sorter etter hvor jeg er / Oppdater posisjonen» vises bare under turen (fra dagen før) og når lista ikke er tom.
- **Tom by:** «Ingen idéer i Puerto Escondido ennå. Vis alle byer».
- **Testet** (Playwright): iPhone 13 og 360 px, lyst og mørkt, før turen, `?nå=2027-02-28T12:00-06:00` (Oaxaca) og `?nå=2027-03-05T12:00-06:00` (Puerto Escondido), uten posisjon og med falsk posisjon i Norge og i Oaxaca. Bytte by og kategori, at valget huskes etter ny lasting og nullstilles i ny by, «Vis alle byer», ingen vannrett rulling (320–390 px). Ingen feil i konsollen.

## 17. Roligere og lysere uttrykk (16.12.2026, v16)

Ben og Mari syntes fargene var for sterke (rosa mexicano), skriften for stor og at det fort ble rotete.
- **Farger (lyst):** papir/lin-bakgrunn (`#f5f1ea`), nesten hvite kort med tynne kanter, brunsvart tekst. Én aksent: brent leire (`#9a4a2f`), brukt på knapper, aktiv fane og lenker. Toppen er ikke lenger en rosa flate, men samme lyse bakgrunn med serif-tittel; stripa og prikkmønsteret er fjernet.
- **Mørkt:** varm mørkebrun (`#1a1613`), lys varm tekst, leire i lysere variant (`#d68b6b`).
- **Kategorier:** støvete palett: fly skiferblå, hotell dempet vinrød, restaurant terrakotta, kafé kaffe, bar aubergine, marked oker, aktivitet salvie, transport petrol, annet nøytral grå, oppgave dempet rød. Frist-farger (oransje/rød) er dempet, men like tydelige.
- **Typografi:** overskrifter i systemets serif (`ui-serif`: New York på iPhone/Mac, Georgia som reserve), vekt 600. Brødtekst i systemets sans-serif. Ingen fontfiler.
- **Mindre og tettere:** grunnstørrelse 14,5 px (fra 16), mindre overskrifter, mindre luft i kort, dager og paneler, litt lavere fanelinje. Trykkflatene er fortsatt minst 44 px; skjemafelt beholder 16 px (ellers zoomer iPhone).
- **Kart:** ny stil i MapLibre (lyst og mørkt) og dempede fliser i reservekartet; ruta er leire, flybuene skiferblå. Markørene har tynnere ring.
- **Statuslinja på iPhone** (hjemskjerm-app) er nå `default` i stedet for svart-gjennomsiktig, siden toppen er lys. `theme-color` følger bakgrunnen. Ikonene er beholdt.
- **iOS (v17):** spørsmålsfeltet i Spør hadde fått 14,5 px og ville fått Safari til å zoome; alle felt er nå minst 16 px. Ingen vannrett rulling på 360, 390 og 430 px i lyst og mørkt (alle faner). WebKit finnes ikke i miljøet, så testen er Chromium med iPhone-emulering.
- Alle farger er variabler øverst i `css/style.css` (`--leire`, `--bg`, `--t-*` osv.) og i `PAL` i `js/map.js`.
- **Testet** (Playwright): iPhone 13, 360 px og PC 1280 px, lyst og mørkt; Plan, åpent kort, Idéer, Ny idé, Lister, Spør, Mer, Budsjett, kart lite/stort/fullskjerm, reservekartet. Kontrastskript: all tekst ≥ 4,5:1 (WCAG AA), kategorifargene ≥ 3:1 mot kortene og godt adskilt (ΔE ≥ 15 for par som vises på kartet). Ingen feil i konsollen. Før/etter: `docs/for-etter-*.webp`.

## 18. Spør: idéene først, og nettsøk med gode kilder (16.12.2026, v18)

- **Idéene først:** systemprompten ber om to deler når noen ønsker forslag: «Fra idéene deres» (idéer som passer, med Stines kommentar sitert kort) og «Andre forslag» (1–3 steder som ikke er i planen; aldri en booking eller idé som om den var ny). Under planen i systemprompten står en oversikt over idéene per by (nærmeste hotell innen 60 km), med type, id, bydel og starten av Stines kommentar. Bufres sammen med planen.
- **Nettsøk:** `web_search_20250305` med `max_uses: 3`, `user_location` (Mexico by, `MX`, `America/Mexico_City`) og `blocked_domains` (53 domener: Tripadvisor i alle vanlige landsdomener, Yelp, Restaurant Guru, Foursquare, Booking, Expedia, Hotels.com, Trip.com, Viator, Wanderlog, Zomato, TheFork). Jokertegn i domenet (`tripadvisor.*`) er ikke lov, og `allowed_domains` + `blocked_domains` sammen gir 400, så det er bare en sperreliste. Systemprompten ber om kuraterte kilder (Michelin, Eater, Time Out, Condé Nast Traveler, NYT «36 Hours», The Infatuation, Culinary Backstreets, Food & Pleasure, Chilango, Animal Gourmet, Travesías, lokale skribenter, stedets egen side/Instagram) og om å si fra når den bare finner svake kilder.
- **Hvorfor grunnversjonen:** de nyere versjonene (`_20260209`/`_20260318`) filtrerer resultatene med kodekjøring i en container. Det sparer tokens, men gir ekstra blokktyper og en container-id som må følge med ved `pause_turn`. Grunnversjonen er enklere å sende tilbake riktig fra en nettleser, virker på både Haiku 5.5 og Sonnet 5.5, og tokenprisen med Haiku er uansett lav.
- **Strømming (SSE):** forespørselen har `stream: true`. `js/agent.js` setter svaret sammen fra hendelsene (tekst, `citations_delta`, `input_json_delta`, tenking, signatur, `message_delta` med `usage`) til nøyaktig samme blokker som et vanlig svar. Mens den søker, viser appen «Søker på nettet: «søkeord» …», og etterpå «Søkte på nettet: …» (eller årsaken hvis søket feilet: `max_uses_exceeded`, `too_many_requests`, `unavailable` o.l.). Strøm som blir brutt eller `error`-hendelse midt i, gir norsk feilmelding.
- **Historikken:** svarene lagres uendret (`server_tool_use`, `web_search_tool_result` med `encrypted_content`, tekst med `citations`/`encrypted_index`). `pause_turn` fortsettes ved å sende svaret tilbake uten `cache_control` (høyst 3 ganger). Nettsøk og `sok_sted` i samme runde (`stop_reason: tool_use` med søk som venter) besvares med en melding med bare `tool_result`. Slås nettsøk av, tas eldre svar med søk ut av historikken (de krever verktøyet).
- **Kilder:** hver tekstbit med citations får små lenker med domenet (f.eks. «eater.com») rett etter påstanden, og alle kildene står under «Kilder (n)» nederst i svaret. Bare `https`-lenker.
- **Kostnad:** 10 USD per 1000 søk (`WEB_SEARCH_USD`, priser fra 2026-12) × `usage.server_tool_use.web_search_requests`, pluss tokens. Under hvert svar: «ca. 11 øre · 1 nettsøk».
- **Bryter:** Mer → Nyttig → Spør Claude → Nettsøk På/Av (standard på). Bunnlinja i Spør viser «nettsøk på».
- **Feil:** 400 som sier at nettsøk ikke er slått på (Console → Settings → Capabilities) gir en norsk melding og knappen «Slå av nettsøk og prøv igjen».
- **Testet:** `scripts/test.js` (forespørselen, sperrelista, systemprompten, SSE i ujevne biter også midt i æøå, tenkeblokker, kutt og feil i strømmen, 400 for nettsøk av, kilder, søkefeil, ventende søk, kostnad, historikk uendret, `pause_turn`, bryteren). Playwright med Chromium og iPhone 13-emulering (WebKit finnes ikke i miljøet) mot falskt API (`scripts/fake-claude.js`): søk med kilder, oppfølging med uendret historikk, `pause_turn`, `max_uses_exceeded`, søk + `sok_sted` i samme runde, nettsøk av i Console → «Slå av og prøv igjen», bryteren. Ingen vannrett rulling, ingen feil i konsollen.
- **Ikke testet:** det ekte API-et (miljøet slipper ikke gjennom `api.anthropic.com`). Ben bør prøve på telefonen: «kaffe i Roma Norte», «hva skjer i Oaxaca 28. februar», og se at kildene og prisen ser rimelige ut.

## 19. Toppen: farget blokk og luft under statuslinja (16.12.2026, v19)

- **Mari:** «Mer luft over «MEXICO 2027», for nå blir den blurry i toppen. Og det over kartet på en farget, dempet bakgrunn.»
- **Farge:** toppen (tittel, datoer, nedtelling/«Neste») har egen dempet leirebrun bakgrunn i begge temaer: `--hero-bg` `#5c3b2e` (lyst) og `#3b2a22` (mørkt). Tekstfargene settes på nytt inne i `.hero` (tekst 8,8:1, dempet 6,3:1, aksent 6,2:1 i lyst; høyere i mørkt). Fargen slutter rett over kartet (ingen kant, ingen glipe).
- **Statuslinja:** `apple-mobile-web-app-status-bar-style` er nå `black-translucent` (hvit tekst), og innholdet går helt opp. En fast stripe (`.sb-cover`, høyde `env(safe-area-inset-top)`) i toppfargen ligger alltid under klokka, også når man ruller, i de andre fanene og over fullskjermkartet. Kartet står fast rett under stripa (`top: env(safe-area-inset-top)`), og hopp til en dag tar hensyn til det. `theme-color` (meta, før første tegning og ved temabytte) og `theme_color` i manifestet er toppfargen.
- **Luft:** 14 px fra statuslinja til tittelen (før 10); 2 px kortere under og over nedtellingen, så toppen er like høy som før.
- **Testet:** Playwright (Chromium, iPhone 14 Pro, WebKit finnes ikke) med safe-area 47 og 59 px, lyst og mørkt, før og under turen; Plan, rulling, lite/stort/fullskjerm-kart, Idéer, Lister, Spør, Mer. Ingen feil i konsollen. `scripts/test.js` OK.
- **Ikke testet:** ekte iOS-statuslinje. Ben/Mari må fjerne og legge til hjemskjerm-appen på nytt hvis statuslinja ikke blir hvit (iOS leser `status-bar-style` når appen legges til).

## 20. Uskarp tittel under statuslinja (16.12.2026, v23)

- **Mari (iOS 27.2.1, hjemskjerm):** de øverste 40–50 % av «Mexico 2027» er uskarpe. Hos Ben (27.3) ser det fint ut.
- **Årsak (fra kilder, ikke bekreftet på ekte iPhone):** iOS 26/27 legger en progressiv uskarp sone («scroll pocket», Liquid Glass) over toppen av hjemskjerm-apper, ca. 40–46 pt ned forbi statuslinja. Med `black-translucent` kan siden ikke slå den av; WebKit sin farge-utvidelse fra et fast element øverst (som ville skjult den) er slått av når toppen ikke regnes som dekket av statuslinja. `.sb-cover` er altså ikke årsaken, men hjelper heller ikke. Kilder: github.com/rexdotsh/ios-pwa-top-blur, WebKit-feil 301994 og 329103, nesquena/hermes-webui#8365, RaunoT/rewindarr#487.
- **Standard («Mer luft»):** bare i hjemskjerm-appen (`html.pwa`, satt før første tegning) får toppen 34 px mer brun luft over tittelen (`--sb-luft`), og det samme over sidene Lister, Spør, Mer, idélista uten kart og knappene i fullskjermkartet. Det uskarpe treffer da bare den brune flaten. Stripen er beholdt.
- **Midlertidig testbryter:** Mer → Nyttig → «Toppvisning (hvis tittelen er uskarp)»: Mer luft / Uten fast stripe / Som før (`mexico-tur:toppvisning`, klasse `top-…` på `<html>`). Fjernet i v33 (se avsnitt 22).
- **Varig løsning hvis luft ikke holder:** bytte til `status-bar-style` `default` og legge appen til på nytt (iOS leser taggen bare da), men da må GitHub- og Claude-nøkkelen legges inn på nytt, og statuslinja blir ikke hvit på brunt.
- **Testet:** Playwright (Chromium, iPhone 14 Pro, safe-area 59 px, lyst/mørkt, hjemskjerm og nettleser, alle tre varianter): tittelen starter 107 px fra toppen (før 73), ingen glipe, stripe i toppfargen, ingen vannrett rulling, ingen feil. Selve uskarpheten kan ikke gjenskapes uten ekte iOS.

## 21. Fanelinja for høyt i Spør (16.12.2026, v26)

- **Ben (iOS 27.3, hjemskjerm):** i Spør ligger fanelinja og skrivefeltet ca. 59 pt for høyt (= statuslinja), med tom flate under. Plan er riktig. v24 og v25 (fast høyde, `overflow: hidden`) hjalp ikke.
- **Mest sannsynlig årsak (fra kilder, ikke bekreftet på ekte iPhone):** et kjent avvik i hjemskjerm-apper på iOS. Etter at tastaturet har vært oppe, krymper `innerHeight`, `visualViewport.height` og `100dvh` med statuslinjas høyde (eksempel: 932 → 873, altså 59), og de blir ikke større igjen før appen lukkes. Da havner også `position: fixed; bottom: 0` for høyt. Kilder: dev.to/cederhook («Fixing the iOS standalone PWA keyboard bug that shrinks your viewport»), WebKit-feil 218983 (visualViewport upålitelig i standalone), Apple-forumet tråd 800125 (iOS 26), WebKit-feil 237961 (black-translucent + viewport-fit=cover: bunnen forskjøvet med safe-area-inset-top), framework7-forumet (bunnfaner feil i PWA på iOS 26.1). Selve sidene kunne ikke leses herfra (blokkert), bare søketreffene.
- **Standard («Mål og rett», `fl-auto`):** `js/fanelinje.js` måler hvor et usynlig `position: fixed; bottom: 0`-punkt havner. I hjemskjerm-appen, stående, uten tastatur: mangler det 8–140 px mot skjermhøyden, og `innerHeight` er krympet like mye, settes `--vp-fix`, og fanelinja, arket og meldingene flyttes ned så mye. Spør er nå en fast ramme (`position: fixed`, fra toppen til rett over fanelinja), så skrivefeltet alltid ligger inntil fanelinja. Ny måling ved fanebytte, resize, rotasjon, retur til appen og når tastaturet lukkes (da også et 1 px rull fram og tilbake for å tvinge iOS til å regne på nytt).
- **Midlertidig testbryter:** Mer → Nyttig → «Fanelinja»: Mål og rett / Fast ramme (bare rammen) / Rullbar (Spør kan rulle 1 px, som Plan) / Som v25 (`mexico-tur:fanelinje`, klasse `fl-…` på `<html>`, satt før første tegning). Fjernet i v34.
- **Midlertidig diagnose:** «Vis måleknapp» i samme panel gir en «Mål»-knapp øverst til høyre i alle faner. Fem raske trykk på en overskrift, eller `#diagnose`, åpner også måletallene: innerHeight, screen, visualViewport, svh/dvh/lvh/vh, safe-area, rektangler for fanelinja, Spør, skrivefeltet, stripa og body, og hva som er rettet. Trykk for å lukke. Fjernes når det er avklart. Fjernet i v34.
- **Testet:** Playwright (Chromium, iPhone 14 Pro, safe-area 59/34 px, WebKit finnes ikke): alle faner med fanelinja nederst (760–852), Spør tom og med lang samtale, ingen vannrett rulling, ingen feil. Simulert krympet viewport (793 av 852): «Mål og rett» flytter fanelinja til 760–852 og skrivefeltet rett over; «Fast ramme» og vanlig nettleser retter ingenting. `scripts/test.js` OK.
- **Ikke testet:** selve iOS-feilen (krever ekte iPhone) og tastaturet (kan ikke simuleres).
- **v27:** Ben ser feilen bare i Spør, den eneste fanen der siden ikke kan rulle. Standarden gjør derfor også siden i Spør 1 px høyere enn skjermen (`min-height: calc(100lvh + 1px)` på `#main`), i tillegg til den faste rammen og målingen. «Rullbar» er det samme uten rammen og målingen.
- **v28, tastaturet i Spør:** Ben så mye tom plass mellom skrivefeltet og tastaturet, og fanelinja var synlig mens han skrev. Nå settes `html.kb-open` når skrivefeltet i Spør får fokus. Det gjelder bare på berøringsskjerm og bare med «Mål og rett» eller «Fast ramme». Fanelinja, modell-linja og «Mål»-knappen skjules, og rammen følger `visualViewport` (`--vv-top`, `--vv-h`). Skrivefeltet ligger dermed 8 px over tastaturet, og samtalen holdes nederst. Retten (`--vp-fix`) måles ikke på nytt mens tastaturet er oppe. Når tastaturet lukkes, kommer fanelinja tilbake og måles på nytt. Modell-linja står nå på én linje: «Rask · nettsøk på · ca. 3,3 øre» med «Innstillinger» til høyre. Modellnavnet og «Denne økten» står i `title`. Testet i Chromium ved å krympe viewporten til 472 px etter fokus. Et ekte iOS-tastatur kan ikke testes her.

## 22. Uskarp topp når man ruller: «Indre rulling» (16.12.2026, v29)

- **Ben og Mari (iOS 27, hjemskjerm):** toppen er skarp når siden står øverst, men blir uskarp så snart man ruller litt. Det er iOS 26+ sin uskarpe kant (scroll edge-effekten) over innhold som ruller under statuslinja i dokumentets egen rullevisning. «Mer luft» hjalp ikke, og Ben vil ikke flytte alt ned.
- **Ny testmodus «Indre rulling»** i Mer → Nyttig → «Toppvisning» (`top-indre` på `<html>`, satt før første tegning): `html` og `body` får `height: 100%; overflow: hidden`, så WebView-ens rullevisning har ingenting å rulle. I stedet ruller `<main>` (`position: absolute` fra `env(safe-area-inset-top)` til bunnen, `overflow-y: auto`, `-webkit-overflow-scrolling: touch`, `overscroll-behavior: contain`, plass til fanelinja nederst). Innholdet forsvinner bak den faste brune stripa (`.sb-cover`) i stedet for opp under statuslinja. `<main>` har ikke `z-index` og lager ingen egen stabel, så fullskjermkartet ligger fortsatt over fanelinja. `--sb-luft` er 0 i denne modusen, og `--sat-in` (toppmarg for innhold i flyten: toppen, kartet som står fast, sidene, idélista) er 0 fordi `<main>` allerede starter under statuslinja.
- **Rulling i JS:** `scroller()`, `scrollY()` og `scrollToY()` i `js/app.js` bruker `<main>` i denne modusen og vinduet ellers: hopp til dag og «I dag», hopp til kort, fanebytte (til toppen, og Plan/Idéer husker hvor man var), kategori/by i idélista, ny plan fra GitHub. Kartet følger med via `scroll` på både vinduet og `<main>`. `IntersectionObserver` bruker skjermen som før. Bytte av modus beholder stedet på siden. Måletallene viser modusen og rulleposisjonen i `<main>`.
- **Standard er uendret** («Mer luft» i hjemskjerm-appen); bare de som velger «Indre rulling» får den nye oppførselen.
- **Testet:** Playwright (Chromium, iPhone 13-emulering, safe-area 47/34 px simulert, WebKit finnes ikke), lyst og mørkt, 360 og 430 px: dokumentet ruller ikke (høyde = skjermen), `<main>` ruller, stripa dekker statuslinja, kartet står fast rett under den (top 47), dagvelgeren, fanebytte (Lister til toppen, Plan tilbake), stort kart og fullskjerm (dekker fanelinja), Spør med rammen og `kb-open` ved fokus, bryteren fram og tilbake, ingen vannrett rulling (også PC 1280 px), ingen feil i konsollen. Standardvisningen gir samme skjermbilde som v28 (Plan, Lister, Mer; Idéer likt bortsett fra hvilket kort som er markert). `scripts/test.js` og `validate.js` OK.
- **Ikke testet:** ekte iPhone. Om iOS lar være å legge den uskarpe kanten over en indre rullevisning, om rullingen føles som vanlig (treghet, «trykk på klokka for å rulle til toppen» virker trolig ikke lenger), og om fanelinja i Spør holder seg på plass (v27-trikset med 1 px rulling i dokumentet virker ikke i denne modusen).
- **v30, bunnen:** Ben testet på iPhone. Toppen var skarp, men fanelinja lå ca. 50 pt for høyt, med et tomt bånd under, og innholdet sluttet rett over den. Det er samme iOS-feil som i Spør: når dokumentet ikke kan rulle, er bunnen av viewporten (`100%`, `100dvh`, `bottom: 0`) for høyt. I «Indre rulling» måler `js/fanelinje.js` nå alltid hvor et fast `bottom: 0`-punkt havner, sammenlignet med skjermhøyden. Det gjelder på iPhone som hjemskjerm-app (`navigator.standalone`), stående, uten tastatur, uten kravet om at `innerHeight` også er krympet, og uansett hva «Fanelinja»-bryteren står på. `--vp-fix` strekker `<main>`, fanelinja, Spør, arket, meldingene og fullskjermkartet ned så mye. `<main>` er nå `position: fixed`, så den ikke gjør dokumentet rullbart. Derfor skjules fanelinja i fullskjermkartet. Testet i Chromium med en viewport 59 px kortere enn skjermen (785 av 844): `--vp-fix` 59, `<main>` 47–844, fanelinja 752–844, Spør-rammen 0–752, tastaturklassen virker, fullskjermkartet 0–844. Uten avvik og i standardmodus er alt som før. Ikke testet på ekte iPhone.
- **v31, maling nederst:** måletallene fra Ben (393×852) viste at plasseringen var riktig: `--vp-fix` var 59 og fanelinja lå på 760–852. Men html og body var bare 793 høye, og iOS maler bare siden innenfor layout-viewporten når dokumentet er kortere enn skjermen. Under 793 var det systemgrått, og fanelinja ble kuttet. Nå er html og body like høye som skjermen (`--scr-h` = `screen.height`, satt i `index.html` før første tegning og i `js/fanelinje.js`, bare på iPhone som hjemskjerm-app, stående). Det er et fast tall, så målingen ikke kan gå i ring. Dokumentet har fortsatt `overflow: hidden`, og en `scroll`-lytter setter `scrollY` tilbake til 0 hvis det likevel flytter seg. Måletallene viser `--scr-h`. Testet i Chromium med viewport 785 av 844: dokumentet er 844, `scrollY` er 0 etter hjul over innholdet og stripa, `scrollTo` og End-tasten, og fanelinja, Spør, tastaturklassen og fullskjermkartet virker som i v30. Hva iOS maler utenfor layout-viewporten kan ikke sees i Chromium, det må sjekkes på iPhone.
- **v32–v33:** Ben og Mari har testet på iPhone, og det ser bra ut hos begge. I v32 ble «Indre rulling» standard. I v33 er testbryteren «Toppvisning» fjernet: «Indre rulling» er eneste visning, med klassen `rull-inne` fast på `<html>`, også i Safari og på PC. Borte er «Mer luft» (`--sb-luft`, `html.pwa`), «Uten fast stripe», «Som før», `--sat-in`, `applyTopView` og nøkkelen `mexico-tur:toppvisning`, som nå ignoreres. Det som virker på iPhone, er beholdt uendret: `<main>` ruller, og i hjemskjerm-appen gjelder `--scr-h` = skjermhøyden, `--vp-fix` måles alltid, og en `scroll`-lytter holder dokumentet på 0. Måleknappen og «Fanelinja» er beholdt. Testet i Chromium mot v32: samme skjermbilde i Plan, Idéer, Lister, Spør og Mer i lyst og mørkt, 360 og 430 px, med og uten hjemskjerm-emulering (viewport 59 px kortere enn skjermen), og PC 1280 px. Ingen vannrett rulling og ingen feil.
- **v34:** Ben ville også ha måleknappen bort. Fjernet: «Mål»-knappen, «Vis måleknapp», oversikten med måletall (fem trykk på en overskrift eller `#diagnose`), testbryteren «Fanelinja» med «Fast ramme», «Rullbar» og «Som v25» (klassene `fl-…` og nøkkelen `mexico-tur:fanelinje`, som nå ignoreres), og tilhørende CSS. Den automatiske rettingen i `js/fanelinje.js` virker som før, som om «Mål og rett» alltid er valgt: målepunktet, `--vp-fix`, `--scr-h`, `kb-open` og `visualViewport`. Testet i Chromium med hjemskjerm-emulering og viewport 59 px kortere enn skjermen: `--vp-fix` 59, fanelinja på 752–844, Spør-rammen på 0–752, `kb-open` ved fokus og fullskjermkartet 0–844. Også testet uten avvik, i nettleser og på PC.
- **v35, tastaturet over feltet:** Ben (iPhone, hjemskjerm): i Idéer → Ny idé havnet tastaturet over søkefeltet. Årsaken er at dokumentet er låst, og at det er `<main>` og arket som ruller. iOS klarer da ikke å rulle feltet fram selv, og scroll-lytteren satte i tillegg siden tilbake til 0. Nå setter `js/fanelinje.js` `html.kb-up` når et tekstfelt utenfor Spør har fokus, men bare på berøringsskjerm og bare når tastaturet faktisk er oppe (`visualViewport.height` under 85 % av `innerHeight`). Da skjules fanelinja, og `<main>`, arket og stripa øverst følger den synlige delen av skjermen (`--vv-top`, `--vv-h`). Det kommer også ekstra luft nederst, og feltet rulles inn rett under toppen av det synlige, så forslagslista under søkefeltet også synes. Scroll-lytteren kjemper ikke mens man skriver. Spør (`kb-open`) er som før. Testet i Chromium med en falsk `visualViewport` som krymper 336 px slik iOS gjør (innerHeight står), som hjemskjerm-app med 59 px kortere viewport og som nettleser, i lyst og mørkt og 360/390/430 px. Testet felt: søkefeltet i Ny idé, notat og lenke i skjemaet, GitHub-nøkkelen i Mer og Spør. Alle ligger mellom stripa og tastaturet. Etterpå er fanelinja og `--vp-fix` som før. Uten tastatur er skjermbildene like som i v34. Et ekte iOS-tastatur kan ikke testes her.
- **v36, bunnraden midt i skjemaet:** v35 virket ikke hos Ben (Ny idé → fyll ut selv → Navn). Navn-feltet var halvt dekket, og arkets bunnrad (Avbryt/Lagre) fløt midt på skjermen med tomrom under. Årsaken var den ekstra luften nederst i arket (45 % av høyden): den sticky bunnraden lå da over luften og ikke nederst. Nå er det ingen ekstra luft. Arket og `<main>` slutter rett over tastaturet og autofyll-linja med `bottom: var(--kb)`, der `--kb` er `innerHeight − (visualViewport.height + offsetTop)`, og arkets høyde er høyst den synlige høyden. Feltet rulles helt fram i arkets egen rullebeholder, under stripa og over bunnraden, og med etiketten hvis det er plass. Tastaturet regnes som oppe når `visualViewport` er under 85 % av høyden uten tastatur, så det virker også når iOS krymper `innerHeight`. Testet i Chromium med fire varianter: (a) `visualViewport` krymper 330 px, (b) det samme med `offsetTop` 120, (c) `innerHeight` krymper også og (d) 280 px uten autofyll-linje. Det er testet som hjemskjerm-app (59 px kortere) og nettleser, lyst og mørkt, 360/390/430 px, for feltene Navn, notat og lenke, søkefeltet i Ny idé og GitHub-nøkkelen i Mer. Alle var helt synlige, og bunnraden lå rett over tastaturet. Spør og visningen uten tastatur er som i v35.
- **v37:** Ben bekrefter at tastaturet virker i Ny idé. Den midlertidige diagnosen fra v36 (fem trykk på arktittelen) er fjernet. Tastaturrettingen er uendret.

## 23. Spør: idé uten dato og Google Maps-lenker (17.12.2026, v38)

- **Feilen (Ben, iPhone, Rask med nettsøk):** «Legg inn Pepe's fish tacos som idé i Puerto Escondido» ble avvist med at «systemet krever en dato», også etter at Ben sa at det bare skulle være en idé. Verktøyet hadde ikke noe eget felt for status: alt med noe i `dato` ble «planlagt». Beskrivelsen av feltet sa `"" = idé uten dato`, og en liten modell skriver da gjerne inn `""` (to anførselstegn), `ingen` eller `idé`. Forslaget ble da «planlagt» uten gyldig dato, og `checkAppItem` svarte «Velg en dato.», som modellen gjentok. Den eksakte inputen fra Bens samtale er ikke kjent (ingen logg), men dette gir nøyaktig den feilmeldingen.
- **Rettet:** `foresla_endring` har nå `status` (`ide` | `planlagt`). `ide` gir alltid en idé uten dato. Tomme verdier slik modeller skriver dem regnes som tomme, og tid uten dato tas bort med en merknad i stedet for å avvises. Feilene sier hva som er galt og hvordan det rettes, f.eks. at `status "planlagt"` krever dato, og at det skal sendes `status "ide"` uten dato hvis det bare skal i idélista. Mangler tittelen, står det at modellen ikke skal finne på et navn. `RULES` har fått fire korte linjer: «legg inn som idé» = `status "ide"` uten dato, si aldri at en idé krever dato, finn aldri på et navn, og finner du ikke stedet, legg det inn uten kart eller spør om adressen.
- **Google Maps-lenker:** appen leser lange lenker selv før spørsmålet sendes: navnet og de nøyaktige koordinatene (`!3d…!4d…`). Adresse og kategori hentes fra Photon, mens koordinatene fra lenken alltid gjelder. Modellen får en kort beskjed med `sted_id` `gm1`. Under spørsmålet står «Leste Google Maps-lenken: «…», adresse». Har lenken bare koordinater (`google.com/maps/@…`), spør modellen hva stedet heter.
- **Korte lenker** (`maps.app.goo.gl`, som Ben sendte) kan ikke følges fra nettleseren (CORS). Appen svarer med en gang, uten å kalle Claude: skriv navnet og byen, eller åpne google.com/maps i Safari, søk opp stedet og kopier den lange lenken fra adresselinjen.
- **Testet:** `scripts/test.js` (nye tester for idé uten dato med «tomme» verdier, presise feil, alle lenkeformene, kort lenke, lenke uten navn, lenke utenfor Mexico og at lenkens koordinater vinner over søketreff). Playwright (Chromium, iPhone 13-emulering, WebKit finnes ikke) med falsk Claude (`scripts/fake-claude.js`), Photon og GitHub, på 360/390/430 px, lyst og mørkt: (a) «legg inn Pepe's fish tacos … som idé», også med `""` i dato og tid, (b) Bello Puerto og Glou Glou fra lange lenker, lagret med 15.86229, -97.07082 og 15.83047, -97.04198, (c) kort lenke gir fast svar og ingen kall til Claude, (d) lenke uten navn gir et spørsmål om navnet. Den tomme Spør-fanen, også med fokus i feltet, er piksellik med v37. Ingen vannrett rulling og ingen feil i konsollen.
- **Ikke testet:** ekte Claude API (Haiku og Sonnet), og om Haiku nå faktisk bruker `status "ide"`. Ekte iPhone. Om lenken man kopierer fra Safari på iPhone har `!3d…!4d…`; uten det brukes kartsenteret (`@…`).

## 24. Spør: finne små steder og korte lenker (17.12.2026, v39)

- **Ben/Mari:** «Pepe's fish tacos» i Puerto Escondido ble ikke funnet, heller ikke med Grundig. Modellen kom bare fram til «Pepe's Tacos» i Puerto Vallarta. Stedet mangler i OpenStreetMap, men et nettsøk på «Pepe's Fish Tacos Puerto Escondido Zicatela address» finner det med en gang.
- **`sok_sted`:** sier fra om stedet allerede står i planen. Med `naer` teller bare treff innen 40 km fra byen. Treff lenger unna rapporteres som «feil sted», med råd om nettsøk med bydel og «address». Er Photon nede, prøves Nominatim som før. En gate som treff får nå gatenavnet med i adressen (`osmPlace`).
- **`RULES`:** fem korte steg: (1) står det i planen? (2) `sok_sted` med navn og by; treffet må være i byen brukeren sa. (3) Nettsøk «navn by bydel address», med bydelene for Puerto Escondido, Oaxaca og Mexico by. (4) `sok_sted` med adressen for kart, med tittelen brukeren sa. (5) Idé uten kart, og spørsmål om bydel eller lang lenke. Nettsøk `max_uses` er 5 (fra 3); reglene ber om 1–3 vanligvis. Kostnaden står under svaret som før.
- **Korte lenker:** reservevalg via Claude. Et eget lite kall (Haiku, `effort: low`, ikke strømmet) med bare `web_fetch_20250910` (GA, ingen beta-header), `max_uses: 2`, `allowed_domains` goo.gl, google.com og google.com.mx og `max_content_tokens: 4000`. Appen leser navnet (lang lenke, sidetittel) og koordinatene (`!3d…!4d…` eller `center=` i kartbildet) fra resultatblokken, aldri fra modellens tekst. Går det, fortsetter flyten som for en lang lenke (`gm1`). Ved feil, en samtykkeside eller ingenting å lese kommer den faste beskjeden med prisen (ca. 0,3 øre). Feilkoder fra API-et velter ingenting.
- **Testet:** `scripts/test.js` og Playwright (Chromium, iPhone 13-emulering), 360/390/430 px, lyst og mørkt, med falsk Claude, Photon, Nominatim og GitHub. Pepe's kun i Puerto Vallarta i OSM fører til nettsøk, så adressen via `sok_sted`, så en idé med kart. Kort lenke med samtykkeside eller 500 gir den faste beskjeden. Kort lenke som web_fetch åpner gir Bello Puerto med koordinatene fra siden. Spør-fanen er fortsatt piksellik med v37.
- **Ikke verifisert:** web_fetch mot ekte API. Det er uvisst om Anthropics henter får følge `maps.app.goo.gl` til Google Maps, om Google svarer med en samtykke- eller robotside, og hva som står i teksten (de falske svarene følger dokumentert form). Om Haiku følger de fem stegene. Ekte iPhone.

## 25. Korte Google Maps-lenker via lenke-innboks og GitHub Action (17.12.2026, v40)

- **Problemet:** Ben og Mari limer inn korte delelenker (`https://maps.app.goo.gl/…?g_st=ic`) fra «Del» i Google Maps på iPhone. Nettleseren kan ikke følge omdirigeringen (CORS), og web_fetch-forsøket fra v39 feilet mot ekte API («Den korte lenken kunne ikke åpnes»). Det er fjernet.
- **Løsningen:** appen skriver lenken til `data/lenker.json` på main (GitHub-nøkkelen og samme lagring som idéene, med 409-håndtering), og GitHub Action «Lenker» åpner den. Ingen Claude-kall, ingen kostnad, ingen hemmeligheter. Virker fra Spør og fra søkefeltet i Idéer → Ny idé. Uten GitHub-nøkkel: den faste forklaringen som før.
- **Hva Google svarte (ekte prøve fra GitHub-runneren, tørrkjøring med Bens lenke `hmbfJLCbv9TeDe2K8`):** én 302 rett til `https://maps.google.com/?q=RXW3+6X7+Pepe's+Fish+Tacos,+Av.+Oaxaca,+Linda+Vista,+70934+Brisas+de+Zicatela,+Oax.,+Mexico&ftid=…`. Ingen samtykkeside og ingen blokkering, men heller ingen koordinater: bare en kort Plus Code, navnet og adressen. Action leser dem fra `q` og regner ut punktet fra Plus Coden med «Brisas de Zicatela, Oaxaca» (Nominatim) som referanse: 15.845538, -97.045078, ca. 5 m fra punktet som lå i planen fra Google Maps-lenken i v38. Kategori: restaurant (fra navnet; stedet finnes ikke i OSM). Lenka følges med vanlig curl, ett steg om gangen, bare til `maps.app.goo.gl`, `goo.gl/maps`, `google.com/maps` og `maps.google.com`.
- **Svar i appen:** «Henter stedet fra lenken … (tar ca. 1–2 minutter)». Appen spør GitHub hvert 12. sekund (første gang etter 25 s, i inntil 3,5 min) mens Spør eller Idéer er åpen og appen i forgrunnen; ellers stopper den og fortsetter når man kommer tilbake. Samtalen kan fortsette imens. Så: «Lagt inn: Pepe's Fish Tacos (Puerto Escondido, restaurant). Se under Idéer.» med knappen «Vis idéene» (planen hentes rett fra GitHub, idélista oppdateres), eller feilen med råd (skriv navn og by, eller lang lenke). Neste spørsmål til Claude får vite hva som ble lagt inn.
- **Testet:** `scripts/test.js`: innboksen (ny, samme lenke to ganger, rydding, maks 40, sjekk, hint, svartekst), Plus Code (Googles kontor og Pepe's), skriptet mot en lokal falsk Google (`scripts/fake-google.js`: lang lenke, to steg, samtykkeside, mellomside, omdirigering til 169.254.169.254, 404, utenfor Mexico, Pepe's med Plus Code) og falsk Nominatim (ingen telefon fra OSM, User-Agent, duplikat ved ny kjøring, gyldig plan etterpå), lagring i innboksen med 409, og at workflowen tar `url` via miljøvariabel. Playwright (Chromium, iPhone 13-emulering, WebKit finnes ikke) med falsk GitHub, 360/390/430 px, lyst og mørkt: ferdig (idéen vises under Idéer), feil, tar for lang tid, uten GitHub-nøkkel, og fra Ny idé (melding nederst). Ingen kall til Claude, ingen vannrett rulling, ingen feil i konsollen.
- **Også prøvd på ekte:** commit-og-push-løkka i Action med en lenke som ikke finnes (`workflow_dispatch`, ikke tørrkjøring): Google svarte 404, oppføringen ble «feil» med «Lenken finnes ikke (lenger)», og Action pushet «Lenker: fikk ikke åpnet lenken» til main. Oppføringen er ryddet bort etterpå.
- **Ikke testet:** ekte iPhone. En ekte lenke helt inn i planen (bare tørrkjøring, så Ben kan prøve Pepe's selv). Om Google alltid svarer på samme måte (andre steder kan gi `/maps/place/…` med koordinater, som også håndteres). Plus Coden trenger by eller postnummer i adressen; finnes ikke det, blir svaret «fant ikke hvor stedet ligger».

## 26. Forslagskort for korte lenker (17.12.2026, v41)

- **Ønsket:** i v40 la Action stedet rett inn i planen. Ben vil heller se et forslag først og kunne rette navn, kategori, notat og adresse før det lagres, som kortet «Forslag: ny idé» i Spør.
- **Action:** endrer ikke lenger `data/plan.json`. Den skriver `status: "klar"` og hele idéen (alle feltene `checkAppItem` krever) i `forslag` i oppføringen i `data/lenker.json`, og pusher bare den fila. Workflowen stopper med feil hvis planen likevel er endret. Duplikat (samme navn innen 100 m) blir som før `ferdig` med `fantes`. Rydding: ferdige, avviste og feilede etter 7 dager (fra 14), ubesvarte forslag etter 30. Sjekkene fra v40 står (bare de fem vertene, maks 5 steg, vanlig curl, ingen hemmeligheter, ingen telefonnumre eller e-post).
- **Appen:** når oppføringen er klar (spørring hvert 12. s som før), kommer kortet «Forslag: ny idé» med felt for navn, kategori (de seks knappene fra skjemaet), adresse, notat og lenke, og Avvis/Lagre. I Spør står kortet i samtalen; i Idéer kommer det i et ark («Forslag fra lenken»). Står et annet ark åpent, venter kortet til det lukkes. **Lagre:** idéen (ny id fra navnet) lagres med `TripGitHub.save` og `checkAppItem` som andre idéer, og oppføringen settes til `ferdig`. **Avvis:** `avvist`, planen er urørt. Duplikat vises øverst i kortet («står allerede i planen …»), og Lagre er slått av; sjekken gjøres også mot siste plan fra GitHub ved lagring. Ble appen lukket, vises «klar»-forslag neste gang Spør eller Idéer åpnes.
- **Testet:** `scripts/test.js`: rydding (7/30 dager), sjekk av «klar» (mangler forslag, telefonnummer i forslaget), `answer` (overskriver ikke et svar fra en annen telefon), `proposalItem` (endringer, ny id, https, e-post stoppes, duplikat innen/utenfor 100 m), og Action-testen mot falsk Google/Nominatim gir nå «klar» og lar planen være uendret; etter Lagre gir samme lenke «fantes fra før», og gamle oppføringer ryddes. Playwright (Chromium, iPhone 13-emulering, falsk GitHub), lyst og mørkt, 360 og 390 px: forslag hentet ved åpning av Idéer, rettet (navn, kategori, notat) og lagret (riktige felt i planen, oppføringen `ferdig`, to commits); duplikat med varsel og avslått Lagre, så Avvis (`avvist`, planen uendret); fra Spør: kort lenke → «ny» → (simulert Action) «klar» → kort i samtalen, telefonnummer i notatet stoppes, lagret. Input 16 px, ingen vannrett rulling, ingen feil i konsollen.
- **Ikke testet:** ekte iPhone og ekte Action helt inn i planen (bare tørrkjøring).

## 27. Dagvelgeren filtrerer til én dag (18.12.2026, v42)

- **Ønsket (Ben):** trykk på en dag i dagvelgeren (stripa med dagene under kartet i Plan) skal vise bare den dagen i tidslinjen. Samme dag igjen viser alt. Erstatter hoppet til dagen fra gjennomgangen (punkt 4).
- **Appen:** `state.day` og `setDay` i `js/app.js`. Valgt dag er fylt (mørk på lyst, lys på mørkt), med ring i aksentfargen og en strek under (`.is-picked`, `aria-pressed`). Over tidslinjen står «Viser torsdag 25. feb. Trykk på dagen igjen for å se alt.» med knappen «Vis alt». «Hele turen» nullstiller også. Dagen vises som i full visning: «I dag», landing, utsjekk, «Sover på»/«Natt på flyet», og i tillegg fristene på huskelista den dagen (trykk går til Lister). Fri dag: «Fri dag. Ingenting planlagt ennå.» og «Sover på». Kartet viser hele dagen (dagsvisningen, med flybuer den dagen) til man ruller; deretter følger det kortene som før. Når man ruller uten filter, får dagen man er på en kraftig kant (ikke fylt). Lenker til en avtale på en annen dag (Neste, huskelista, budsjettet) slår av filteret. Valget lagres ikke.
- **Testet:** ny test i `scripts/test.js` (Playwright, iPhone 13, hoppes over uten Playwright): filter, bytte dag, fri dag, samme dag igjen, «Vis alt», «Hele turen», omlasting. Skjermbilder lyst og mørkt, 360 og 390 px.
- **Ikke testet:** ekte iPhone.

## 28. Dagfilteret gjelder også kartet (18.12.2026, v43)

- **Ønsket (Ben):** når en dag er valgt, skal kartet bare vise den dagens punkter og ruter og zoome til dem. Samme dag igjen = alt som før.
- **Kartene:** `setFilter(day)` i `js/map.js` (MapLibre: markørene får `is-off`, flybuene filtreres) og `js/map-lite.js` (markører og flybuer tas av kartet). Hva som hører til dagen, står i `TripCore.dayMapKeys`: avtalene den dagen (med utsjekk), hotellet natta, flyene som går eller lander den dagen og flyplassene deres. Idéer uten dato vises ikke. Rutene mellom stoppene den dagen vises som før. Dag uten punkter: kartet viser Mexico (ingen feil). Filteret gjelder bare Plan; Idéer bruker samme kart og viser alt. `syncMapDay` i `js/app.js` setter filteret ved dagvalg, fanebytte og når kartet lastes.
- **Testet:** `scripts/test.js` (Playwright, iPhone 13): begge kartene, 74 → 7 markører fredag 26. feb, ingen idéer, Idéer-fanen viser alt, samme dag igjen viser alt, ingen feil i konsollen.
- **Ikke testet:** ekte iPhone.

## 29. Ingen fly på kartet når en dag er valgt (18.12.2026, v44)

- **Rettelse (Ben):** med en dag valgt skal kartet ikke vise fly: ingen flybuer, flyplasser eller flypunkter. Flyene vises bare når alt vises.
- **Kartene:** `TripCore.dayMapKeys` gir nå bare avtalene (uten fly) og hotellet natta. MapLibre skjuler flybue-laget, reservekartet tar flybuene av kartet. Visningene «fly» og «landing» (når man ruller forbi et fly i tidslinjen) blir til dagsvisningen, og den zoomer til dagens øvrige punkter og ruter. En dag med bare fly (24. feb) gir Mexico-oversikten. Tidslinjen er som før: flyene den dagen står der.
- **Testet:** `scripts/test.js`, begge kartene: 25. feb viser hotellet men ingen flyplass, 24. feb viser ingen markører, ingen feil. Skjermbilder.

## 30. Ingen taxi til/fra flyplass når en dag er valgt (18.12.2026, v45)

- **Rettelse (Ben):** med en dag valgt skal heller ikke rutene som starter eller slutter ved en flyplass vises (f.eks. taxi MEX → Casa Luciana 25. feb).
- **Kartene:** `TripCore.isAirportLeg`. MapLibre: etappene har `ap` i dataene, og rute-lagene filtrerer dem bort når en dag er valgt; de tas også ut av utsnittet. Kort med en slik rute (f.eks. hotellet ved ankomst) viser bare punktet. Reservekartet: det samme. Uten valgt dag er alt som før.
- **Testet:** `scripts/test.js` (`isAirportLeg`, `dayMapKeys`) og den forrige nettlesertesten for begge kartene. Skjermbilde 25. feb: hotellet og stoppene med gangrutene, uten taxiruten.

## 31. Stopp på hotellet viser H (18.12.2026, v46)

- **Rettelse (Ben):** «Pitstop på hotellet» fikk eget nummer på kartet, oppå hotellet. Hotellet skal alltid vise H.
- **Generelt, ingen faste id-er:** `TripCore.hotelAt(model, it, day)` gir hotellet når et stopp (ikke hotell, fly eller oppgave) ligger under 50 m fra et hotell man bor på den dagen. Et slikt stopp får ikke egen markør (MapLibre og reservekartet), teller ikke med i nummereringen (kartet og tidslinjen, så numrene er uten hull), og markerer H-markøren når kortet er i fokus. I tidslinjen står det som egen rad med H i stedet for nummer.
- **Testet:** `scripts/test.js` (`hotelAt`; nettlesertesten: numrene 25. feb uten hull, ingen egen pitstop-markør, begge kartene). Playwright: 25. og 26. feb med dagfilter, begge kartene, kartet og tidslinjen har samme numre.

## 32. Dagens by i dagfilteret (18.12.2026, v47)

- **Ønsket (Ben):** på reisedager skal kartet vise stedet de er om kvelden/natta, ikke avreisestedet (27. feb Oaxaca, 2. mars Puerto Escondido, 9. mars Mexico by).
- **Regel (generell, ingen datoer i koden):** dagens by = hotellet der man sover den natta (`TripCore.dayAnchor`). Natt på fly eller uten hotell: natta før (hjemreisedagen 10. mars → Círculo Mexicano), ellers natta etter (utreisedagen 24. feb → Casa Luciana). Kartet viser hotellet (H) og dagens punkter og etapper innen 40 km fra det (`dayMapKeys`), uten fly, flyplasser og flyplassruter. Ingen by (11. mars, hjemme): Mexico-oversikt uten punkter. Bare hotellet: zoom 13 rundt det (bydelen), ikke hele Mexico.
- **Kantsakene:** 24. feb: Casa Luciana i Condesa (dit de skal, bare fly den dagen). 25.–26. feb: Condesa/Roma. 27. feb: Oaxaca (City Centro + Casa Oaxaca; utsjekken fra Casa Luciana står bare i tidslinjen). 28. feb–1. mars: Oaxaca. 2. mars: Puerto Escondido (Casa Joseph; utsjekk i Oaxaca bare i tidslinjen). 3.–8. mars: Puerto Escondido. 9. mars: Mexico by (Círculo, Pujol Taco Bar). 10. mars: Mexico by (Círculo). 11. mars: Mexico-oversikt, ingen feil.
- **Tekst:** linja over tidslinjen nevner byen: «Viser lørdag 27. feb. · kartet viser Oaxaca.» når noe av dagen ligger i en annen by, ellers «Viser torsdag 25. feb. · Mexico by.». Tekstboksen på kartet viser samme by. Kort utenfor byen (utsjekk, fly, landing) gir dagsvisningen også i tekstboksen, og ruter som ikke vises, nevnes ikke der.
- **Dagvelgeren:** ingen by-markering. Byen står allerede i linja over tidslinjen og på kartet; flere tegn i stripa ble rotete på 360 px.
- **Ikke bygget (forslag):** en liten knapp på kartet i dagsvisning, «Vis idéer i Oaxaca», som viser de udaterte idéene i dagens by (hule punkter) til man trykker igjen eller bytter dag. Nyttig for planlegging av frie dager i Puerto Escondido. Venter på svar fra Ben.
- **Testet:** `scripts/test.js`: by-regelen for alle dagene i planen (hotellet natta, alt innen 40 km, ingen flyplassruter, utenfor turen gir null) og nettlesertesten for begge kartene (24. og 27. feb, 2., 9. og 11. mars: bare riktig hotell, «kartet viser» på reisedager). Skjermbilder lyst (MapLibre) og mørkt (reservekartet), ingen feil i konsollen.

## 33. «Booket»-merke i tidslinjen (18.12.2026, v48)

- **Ønsket (Ben):** se med en gang hva som er booket og hva som bare er planlagt.
- **Appen:** kortene i Plan (også med dagfilter) får et lite merke på stedslinja: «✓ Booket» fylt i grønt (`--ok`/`--ok-bg`, hake og tekst) og «Planlagt» med stiplet omriss i dempet farge (før: grå kursiv tekst). Merket står på hovedkortet for fly og hotell; linjene for landing, utsjekk og «Sover på» får ikke merke. Ikke på idéer eller oppgaver. Kartet er uendret. Teksten er .84rem fet (ca. 13,5 px), som resten av stedslinja (.92rem); 16 px ble for dominerende ved siden av tittelen.
- **Testet:** `scripts/test.js` (hvert kort 25. feb har riktig merke etter status, ingen merker på linjene). Playwright 360/390/430 px, lyst og mørkt, ingen vannrett rulling, ingen feil.

## Fremdrift i natt

- [x] 1. Oversikt: fire faner, rolige kort, mindre i toppen (v8)
- [x] 2. Kategorier: Restauranter, Kafeer, Barer, Markeder, Aktiviteter, Annet (v9)
- [x] 3. Moderne meksikansk fargeprofil (v9)
- [x] 4. Lenkeknapp for `url` (gjort sammen med 1)
- [x] 5. Kvalitetsrunde: test fra ende til ende, feilretting og opprydding (v10–v11)
