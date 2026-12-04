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

## Oppsett (ca. 15 minutter)

### 1. Supabase

1. Gå til [supabase.com](https://supabase.com), logg inn med GitHub og klikk **New project**. Velg en region nær deg (f.eks. *Stockholm* eller *Frankfurt*), gi prosjektet et navn og et databasepassord. Gratisplanen holder i massevis.
2. Når prosjektet er klart: åpne **SQL Editor → New query**.
3. Åpne [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), og **bytt ut admin-passordet** på linjen med `bytt-meg-ut-julenisse` til noe hemmelig (minst 8 tegn).
4. Lim inn hele filen i SQL-editoren og klikk **Run**. Den lager tabeller, sikkerhetsregler (RLS), funksjoner og slår på Realtime.
5. Lag en ny query, lim inn [`supabase/migrations/0002_avatars.sql`](supabase/migrations/0002_avatars.sql) og klikk **Run**. Den lager en offentlig Storage-bøtte `avatars` for selfies, og lar gjester bare laste opp små JPEG-filer (ikke liste, endre eller slette).
6. Lag en ny query, lim inn [`supabase/migrations/0003_guesses.sql`](supabase/migrations/0003_guesses.sql) og klikk **Run**. Den legger til «Gjett ølen» og lure øl. (Uten den virker alt annet, men gjetting feiler.)
7. Lag en ny query, lim inn [`supabase/migrations/0004_tags.sql`](supabase/migrations/0004_tags.sql) og klikk **Run**. Den legger til stikkord på smaksnotatene (Karamell, Julekrydder …). (Uten den virker terningkast fortsatt, men stikkord lagres ikke.)
8. Lag en ny query, lim inn [`supabase/migrations/0005_nudges.sql`](supabase/migrations/0005_nudges.sql) og klikk **Run**. Den lar admin sende påminnelser til gjester som mangler terningkast eller beskrivelse. (Uten den virker alt annet, men påminnelser feiler.)
9. Lag en ny query, lim inn [`supabase/migrations/0006_roulette.sql`](supabase/migrations/0006_roulette.sql) og klikk **Run**. Den legger til shot-ruletten. (Uten den virker alt annet, men ruletten feiler.)
10. Lag en ny query, lim inn [`supabase/migrations/0007_beer_details.sql`](supabase/migrations/0007_beer_details.sql) og klikk **Run**. Den legger til valgfri beskrivelse og bilde på hver øl, som vises når ølen avsløres. (Uten den virker alt annet, men beskrivelser og bilder kan ikke lagres.)
11. Hent nøklene: klikk **Connect** øverst (eller **Project Settings → API**) og kopier
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`) → `VITE_SUPABASE_PUBLISHABLE_KEY`

   Har prosjektet ditt bare den eldre **anon**-nøkkelen, fungerer den også i samme variabel (eller som `VITE_SUPABASE_ANON_KEY`).

   Den offentlige nøkkelen er trygg å ha i nettleseren: gjestene kan bare lese data, og alle endringer går gjennom databasefunksjoner som validerer input, og admin-funksjonene krever admin-nøkkelen. Bruk **aldri** secret-nøkkelen (`sb_secret_…` / `service_role`) i appen.

> Glemte du å bytte admin-passordet? Kjør `update public.app_secret set admin_key = 'nytt-hemmelig-passord';` i SQL-editoren. Enheter som var logget inn med det gamle passordet blir bedt om å logge inn på nytt.

### 2. Kjør lokalt (valgfritt)

```bash
npm install
cp .env.example .env   # fyll inn verdiene fra Supabase
npm run dev
```

- Gjestevisning: <http://localhost:5173>
- Adminvisning: trykk tre ganger på tittelen og skriv inn passordet (eller åpne <http://localhost:5173/?admin=ditt-passord>)

### 3. Vercel

1. Gå til [vercel.com](https://vercel.com), logg inn med GitHub og klikk **Add New… → Project**.
2. Importer `beertasting`-repoet. Vercel gjenkjenner Vite automatisk (build: `npm run build`, output: `dist`).
3. Under **Environment Variables** legger du inn `VITE_SUPABASE_URL` og `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Klikk **Deploy**. Du får en adresse som `https://beertasting-xxx.vercel.app`.

Endrer du miljøvariabler senere må du deploye på nytt (**Deployments → … → Redeploy**), siden Vite bygger dem inn ved build.

### 4. På julebordet

1. Åpne appen på mobilen din, trykk tre ganger på tittelen «Juleølsmaking» og logg inn med admin-passordet. Du forblir innlogget på den mobilen.
2. Åpne fanen **Øl** og legg inn ølene (navn, bryggeri, stil, %, og valgfritt en beskrivelse og et bilde av flasken), sorter dem i serveringsrekkefølge og velg om det skal være blindsmaking. Med blindsmaking kan du legge inn lure øl til gjettelisten.
3. La gjestene skanne QR-koden. De dukker opp under «Deltakere».
4. Trykk **Start smakingen**. For hver øl: følg med på «Hvem har ratet?» (terning = terningkast, streker = beskrivelse/stikkord). Trykk **Send påminnelse** for å gi de som mangler et animert varsel på mobilen. Så **Avslør øl og snitt** og **Neste øl**. Mangler noen fortsatt terningkast, får du spørsmål om å vente først. Når som helst under smakingen kan du trykke **Shot-rulett**: alle mobiler viser et hjul med fjesene til gjestene, du trykker **Spinn hjulet**, og den det lander på får «Ta en shot!» på skjermen. **Lukk ruletten** (eller **Neste øl**) tar alle tilbake.
5. Etter siste øl: **Til kåringene**, og trykk **Avslør neste kåring** for hver pris. 🥁

Tips: Test hele flyten kvelden før med et par faner, og trykk **Start på nytt for alle** (beholder deltakerne) eller **Nullstill alt (behold øl)** under «Flere valg og nullstilling» etterpå. Ha en papirliste i bakhånd i tilfelle wifi svikter.

## Start på nytt

- Fra appen: **Flere valg og nullstilling** nederst i adminvisningen.
- Hele databasen: kjør [`supabase/reset.sql`](supabase/reset.sql) og deretter `0001_init.sql`, `0002_avatars.sql`, `0003_guesses.sql`, `0004_tags.sql`, `0005_nudges.sql`, `0006_roulette.sql` og `0007_beer_details.sql` på nytt.
- Selfies: tøm bøtta under **Storage → avatars** i Supabase.

## Utvikling

```bash
npm run dev        # utviklingsserver
npm run build      # typesjekk + produksjonsbygg
npm test           # enhetstester for kåringslogikken (Vitest)
npm run lint       # oxlint
```

### Struktur

```
supabase/
  migrations/0001_init.sql   tabeller, RLS, realtime og RPC-funksjoner
  migrations/0002_avatars.sql  Storage-bøtte og policy for selfies
  migrations/0003_guesses.sql  Gjett ølen: gjetninger og lure øl
  migrations/0004_tags.sql     Stikkord på smaksnotatene
  migrations/0005_nudges.sql   Påminnelser til gjester som mangler terningkast/beskrivelse
  migrations/0006_roulette.sql Shot-rulett: spinn og vinner velges i databasen
  migrations/0007_beer_details.sql  Valgfri beskrivelse og bilde på hver øl
  reset.sql                  sletter alt
src/
  api/                       TanStack Query: spørringer, realtime-sync og mutasjoner (RPC)
  components/                Button (CVA), Card, Die, DiceRating, BeerHero, Layout, Snowfall
  features/participant/      Join, Lobby, Tasting
  features/admin/            AdminView, paneler for lobby/smaking/kåring, egen Øl-fane (BeerPage)
  features/results/          Prisutdeling og totalliste
  lib/awards.ts              ren kåringslogikk (+ tester)
  lib/stats.ts               statistikk til grafene (+ tester)
  lib/buddies.ts             smaksbuddy, smaksmotpol og smakstvillinger (+ tester)
  lib/roulette.ts            shot-rulett: hjulrekkefølge, landingsvinkel, shots-telling (+ tester)
  lib/nudges.ts              hvem mangler terningkast/beskrivelse, påminnelser (+ tester)
```

### Sikkerhetsmodell

Det finnes ingen innlogging. Tabellene er skrivebeskyttet for den offentlige nøkkelen (RLS med kun `select`), og all skriving skjer via `SECURITY DEFINER`-funksjoner:

- `join_session` og `submit_rating` er åpne, men validerer navn, terningkast 1–6, kommentarlengde, og at man bare kan rate ølen som er aktiv akkurat nå.
- `admin_*` sjekker passordet mot `app_secret`, en tabell den offentlige nøkkelen ikke kan lese. Innloggingsvinduet spør databasen (`admin_check`) om passordet stemmer, så appen kjenner aldri det riktige passordet. Et godkjent passord lagres i `localStorage` på den enheten for å holde deg innlogget.
- Reserve: lenken `?admin=<passord>` virker fortsatt. Passordet flyttes da til `localStorage` og fjernes fra adresselinjen, så det ikke deles ved et uhell.

Blindsmaking skjules i grensesnittet. En nysgjerrig gjest med utviklerverktøy kan i teori lese ølnavnene fra API-et, men det er et akseptabelt kompromiss for et julebord.
