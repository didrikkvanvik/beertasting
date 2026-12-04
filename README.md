# 🍺 Juleølsmaking

En mobilvennlig web-app for ølsmaking på julebord. Gjestene skanner en QR-kode, blir med med navn og selfie, og gir hver øl et terningkast. Verten styrer kvelden fra sin egen mobil, fra første øl til prisutdelingen.

Denne README-en beskriver hva appen kan, og hvordan du bruker den på selve kvelden.

## Funksjoner

### For gjestene

- Bli med med navn og selfie. Mobilen husker hvem du er, så refresh eller låst skjerm gir ikke dobbel deltaker.
- Gi hver øl et terningkast (1–6), velg stikkord (Karamell, Julekrydder, Malt …) og skriv en kommentar. Alt lagres automatisk og kan endres til neste øl starter.
- **Gjett ølen** når det er blindsmaking: tipp hvilken øl som er i glasset. Fasiten vises når ølen avsløres.
- Se navn, beskrivelse og bilde av ølen når verten avslører den.
- Få et animert varsel hvis verten sender påminnelse om terningkast.
- **Shot-rulett**: hjulet med alles fjes spinner likt på alle mobiler, og den det lander på får «Ta en shot!» på skjermen.

### For verten

- Skjult innlogging: trykk tre ganger raskt på «Juleølsmaking»-tittelen (eller navnet ditt øverst til høyre) og skriv inn admin-passordet. Innloggingen huskes på mobilen. Trykk tre ganger på «Admin»-merket for å logge ut.
- **Styring**: QR-kode til gjestene, oversikt over hvem som har ratet, påminnelser, avsløring av øl og snitt, neste og forrige øl, shot-rulett og prisutdeling.
- **Øl**: legg inn, rediger, sorter og slett øl med navn, bryggeri, stil, %, beskrivelse og bilde. Her slår du også blindsmaking av og på, og legger inn **lure øl** som bare finnes i gjettelisten.
- **Smak selv**: rate ølene på din egen mobil. Verten er holdt utenfor «Gjett ølen», siden du vet svaret.
- **Flere valg og nullstilling**: start på nytt for alle (beholder deltakerne) eller nullstill alt (beholder ølene). Fint for å teste før gjestene kommer.

### Kåringer og statistikk

Kåringene avsløres én etter én, i denne rekkefølgen: Midt på treet, Mest enig med gjengen, Kveldens smakstvillinger, Snilleste dommer, Strengeste dommer, Beste nese, Mest splittende øl, Kveldens kullsekk og til slutt 🏆 Kveldens juleøl.

Etterpå vises totallisten med alle kommentarer, hver gjests smaksbuddy, og kveldens statistikk: morsomme fakta, snitt og spredning per øl, terningfordeling, «Hvem ga hva?», smaksprofil per øl, og treffprosent i Gjett ølen.

Alt oppdateres i sanntid på alle mobiler, med jevnlig oppdatering som sikkerhetsnett hvis wifi-en er ustabil.

## På julebordet

1. Åpne appen på mobilen din, trykk tre ganger på tittelen «Juleølsmaking» og logg inn med admin-passordet.
2. Gå til fanen **Øl** og legg inn kveldens øl i serveringsrekkefølge. Velg om det skal være blindsmaking, og legg gjerne inn noen lure øl.
3. La gjestene skanne QR-koden under **Styring**. De dukker opp under «Deltakere».
4. Trykk **Start smakingen**. For hver øl:
   - Følg med på hvem som har ratet. Trykk **Send påminnelse** til de som mangler.
   - Trykk **Avslør øl og snitt** når alle er klare, og så **Neste øl**.
   - Trykk **Shot-rulett** når som helst, og **Spinn hjulet**. **Lukk ruletten** tar alle tilbake.
5. Etter siste øl: trykk **Til kåringene**, og **Avslør neste kåring** for hver pris. 🥁

Tips: Test hele flyten kvelden før med et par faner, og trykk **Start på nytt for alle** under «Flere valg og nullstilling» etterpå. Ha en papirliste i bakhånd i tilfelle wifi-en svikter.
