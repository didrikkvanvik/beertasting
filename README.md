# 🍺 Juleølsmaking

En liten, mobilvennlig web-app for ølsmaking på julebord. Gjestene skanner en QR-kode, skriver inn navnet sitt og gir hver øl et terningkast (1–6) med en valgfri kommentar. Verten styrer kvelden fra sin egen mobil: neste øl, hvem som har ratet, avsløring av øl og til slutt en prisutdeling der kåringene avsløres én etter én.

**Stack:** React 19 · Vite · TypeScript (strict) · Tailwind CSS 4 · TanStack Query · Supabase (Postgres + Realtime) · Vercel

## Funksjoner

- **Gjester:** bli med med navn og en valgfri selfie (frontkameraet åpnes på mobil; bildet krympes til 256×256 før opplasting), (huskes i `localStorage`, så refresh eller låst skjerm gir ikke duplikater), terningkast, stikkord (Karamell, Julekrydder, Malt …) og kommentar, alt lagres automatisk og kan endres til neste øl starter.
- **Admin** (skjult innlogging: trykk tre ganger raskt på navnet ditt øverst til høyre, eller på «Juleølsmaking»-tittelen, og skriv inn admin-passordet):
  - Innloggingen huskes på enheten. Trykk tre ganger på «Admin»-merket (eller bruk «Flere valg» nederst) for å logge ut.
  - Legg inn, rediger, sorter og slett øl direkte i appen.
  - QR-kode og lenke til gjestene.
  - Blindsmaking av/på: gjestene ser «Øl #3» til du avslører.
  - **Gjett ølen** (i blindsmaking): gjestene tipper hvilken øl som er i glasset blant alle kveldens øl, sortert alfabetisk. Legg gjerne inn noen **lure øl** som bare finnes i gjettelisten. Poeng regnes ut automatisk, ingen godkjenning trengs.
  - Se hvem som har ratet nåværende øl, avslør øl og gruppesnitt, neste/forrige øl.
  - Styr prisutdelingen én kåring om gangen, eller vis alle.
  - Fanen «Smak selv» lar deg rate på samme mobil.
  - Nullstill terningkast eller alt (fint for testing før gjestene kommer).
- **Kåringer** (i avsløringsrekkefølge): Midt på treet (øl nærmest totalsnittet), Mest enig med gjengen, Snilleste dommer, Strengeste dommer, Beste nese (flest riktige gjetninger, uavgjort avgjøres av hvem som traff tidligst), Mest splittende øl (standardavvik), Kveldens kullsekk og til slutt 🏆 Kveldens juleøl. Etterpå vises totallisten med alle kommentarer, og **kveldens statistikk**: morsomme fakta (flest seksere/enere, mest skrivelysten, kveldens smak, treffprosent i Gjett ølen, letteste og best forkledde øl), snitt per øl med spredning, terningfordeling, «Hvem ga hva?»-tabell, smaksprofil per øl, dommer mot gjengen og alkoholprosent mot score (når % er lagt inn).
- Sanntid via Supabase Realtime, med polling hvert 5. sekund som sikkerhetsnett for dårlig wifi.

## På julebordet

1. Åpne appen på mobilen din, trykk tre ganger på tittelen «Juleølsmaking» og logg inn med admin-passordet. Du forblir innlogget på den mobilen.
2. Åpne fanen **Øl** og legg inn ølene (navn, bryggeri, stil, %, og valgfritt en beskrivelse og et bilde av flasken), sorter dem i serveringsrekkefølge og velg om det skal være blindsmaking. Med blindsmaking kan du legge inn lure øl til gjettelisten.
3. La gjestene skanne QR-koden. De dukker opp under «Deltakere».
4. Trykk **Start smakingen**. For hver øl: følg med på «Hvem har ratet?» (terning = terningkast, streker = beskrivelse/stikkord). Trykk **Send påminnelse** for å gi de som mangler et animert varsel på mobilen. Så **Avslør øl og snitt** og **Neste øl**. Mangler noen fortsatt terningkast, får du spørsmål om å vente først. Når som helst under smakingen kan du trykke **Shot-rulett**: alle mobiler viser et hjul med fjesene til gjestene, du trykker **Spinn hjulet**, og den det lander på får «Ta en shot!» på skjermen. **Lukk ruletten** (eller **Neste øl**) tar alle tilbake.
5. Etter siste øl: **Til kåringene**, og trykk **Avslør neste kåring** for hver pris. 🥁

Tips: Test hele flyten kvelden før med et par faner, og trykk **Start på nytt for alle** (beholder deltakerne) eller **Nullstill alt (behold øl)** under «Flere valg og nullstilling» etterpå. Ha en papirliste i bakhånd i tilfelle wifi svikter.
