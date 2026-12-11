# Endringslogg

Alle merkbare endringer i Jobbsmart. Formatet følger [Keep a Changelog](https://keepachangelog.com/no/1.1.0/), og versjonene følger [Semantic Versioning](https://semver.org/lang/no/).

## [0.7.0] – 2026-12-11

### Lagt til
- «Eksporter kundens data» på kundekortet (personvern/innsyn): lager én HTML-fil med alt som er lagret om kunden – kontaktinfo, notater, jobber, befaringer, tilbud, fakturaer, påminnelser og bilder. Filen kan deles direkte eller lagres, og åpnes i hvilken som helst nettleser.

## [0.6.0] – 2026-12-10

### Lagt til
- Utseende under (i): Auto (følger telefonen), Lys eller Mørk. Valget huskes, og siden blinker ikke hvit ved oppstart.
- Tilbake-knapp øverst til høyre på underskjermer (jobb, kunde, redigering, innstillinger). Nødvendig på iPhone, der installerte apper ikke har tilbakeknapp.
- «Kom i gang» på Hjem til firmaopplysninger er fylt ut og første jobb er registrert.

### Endret
- Kunder sorteres norsk: uavhengig av store/små bokstaver, og Æ, Ø, Å til slutt.
- «Slett alle data» krever nå at du skriver SLETT for å bekrefte.
- «Legg inn testdata» heter nå «Legg inn eksempeljobber».

### Rettet
- Linjen over «Totalt» i beløpsoppsummeringen hadde et brudd.

## [0.5.0] – 2026-12-10

### Lagt til
- Påminnelser: forfalt, i dag og senere, med «Utført», «+1 dag» og «Ring» der det passer. Utførte kan vises, angres og slettes.
- Ny påminnelse manuelt (fra Påminnelser eller fra jobben) med type, tidspunkt og notat.
- Automatiske påminnelser: «Send tilbud» etter utført befaring, «Ring kunde» etter sendt tilbud, «Send faktura» når jobben settes til Ferdig, og «Purre betaling» når en sendt faktura har passert forfall. De lukkes av seg selv når handlingen er gjort (tilbud sendt/besvart, faktura sendt/betalt, jobb avlyst).
- Antall dager for «Send tilbud» og «Ring kunde» kan endres under Firmaopplysninger.
- Hjem viser «Å gjøre i dag» øverst, deretter neste befaringer og nøkkeltallene.
- Rødt tall på Påminnelser i bunnmenyen når noe forfaller i dag.

## [0.4.0] – 2026-12-10

### Lagt til
- Firmaopplysninger (fra (i)-menyen): firmanavn, org.nr, MVA-registrert, adresse, kontonummer, neste fakturanummer og betalingsfrist. Org.nr og kontonummer kontrolleres med MOD11.
- Tilbud på jobben: beløp eks. MVA og estimerte timer (forhåndsutfylt fra jobben), gyldig til, notater, og MVA/total regnes ut mens du skriver. «Marker som sendt», «Godkjent»/«Avslått», «Angre», «Nytt tilbud».
- Faktura på jobben: beløp foreslås fra godkjent tilbud (ellers siste tilbud eller estimat), løpende fakturanummer, KID (MOD10) og forfall etter betalingsfristen. «Marker som sendt», «Marker som betalt», «Angre betalt», «Kanseller» og «Del betalingsinfo» (beløp, kontonr, KID, forfall).
- Forfalte fakturaer vises som «Forfalt».
- Automatisk status: tilbud sendt → «Tilbud sendt», godkjent → «Tilbud godkjent», faktura sendt → «Fakturert», betalt → «Betalt». Kansellert faktura setter jobben tilbake til «Ferdig».

### Endret
- Status kan ikke endres manuelt når jobben er fakturert eller betalt; det styres av fakturaen.
- Fakturanummer kan ikke settes lavere enn et nummer som allerede er brukt, og kansellerte nummer brukes ikke om igjen.

## [0.3.0] – 2026-12-10

### Lagt til
- Befaring på jobben: dato og tid, notater (diktering via tastaturets mikrofon), «Utført»/«Angre», redigering og sletting. Flere befaringer per jobb er mulig.
- Automatisk status: befaring med dato setter jobben til «Befaring avtalt», utført befaring til «Befaring utført». Jobber som har kommet lenger flyttes ikke tilbake.
- Bilder: «Kamera» øverst på jobben og «Ta bilde»/«Fra galleri» under Bilder. Bildene krympes til maks 1600 px (miniatyr 320 px) og festes til befaringen som ikke er utført.
- Bildevisning i fullskjerm med bildetekst og sletting.
- «Neste befaringer» på Hjem.

## [0.2.0] – 2026-12-10

### Lagt til
- Ny jobb fra «+»: velg eksisterende kunde (søk) eller skriv inn ny kunde med telefon, tittel og beskrivelse – lagres med ett trykk. Adresse, estimert pris og estimert timer kan legges til.
- Jobbliste med søk i jobb, kunde og adresse, og filterchips per nøkkeltall. Avlyste jobber vises bare under «Avlyst/tapt».
- Jobbdetalj med statusvalg, Ring/SMS/Kart, detaljer, redigering og sletting.
- Status «Avlyst/tapt» med valgfri årsak. Fakturert og Betalt kan ikke velges manuelt (settes fra faktura i v0.4).
- Kundeliste med søk, kundekort med Ring/SMS/E-post/Kart og kundens jobber, ny/rediger/slett kunde. Kunder med jobber kan ikke slettes.
- Backup: «Lag backup og del» lager én fil (med bilder) som kan deles til f.eks. Google Disk, og «Gjenopprett fra fil». Hjem minner om backup når det er over 7 dager siden.
- Kort på Hjem åpner jobblisten med riktig filter.

### Rettet
- Feilmeldinger fra datalaget ble gjort om til Dexie-feil inne i transaksjoner og viste feil tekst.

## [0.1.1] – 2026-12-10

### Rettet
- Svart skjerm ved oppstart: filstier er nå relative, så appen laster uansett hvordan adressen skrives.

### Lagt til
- «Laster Jobbsmart …» vises til appen har startet, og oppstartsfeil vises i rødt på skjermen.

## [0.1.0] – 2026-12-10

### Lagt til
- Vue 3 + Vite + TypeScript-skjelett som PWA, publisert på GitHub Pages med GitHub Actions.
- Appnavn, versjonsnummer og (i)-knapp øverst til venstre.
- Bunnmeny med Hjem, Jobber, stor «+» for ny jobb, Kunder og Påminnelser.
- Lokal database i IndexedDB (Dexie) med tabellene fra designet: firmaoppsett, kunder, jobber, befaringer, bilder, tilbud, fakturaer og påminnelser.
- Hjem med nøkkeltall per jobbstatus og antall påminnelser i dag.
- Om appen med diagnose: versjon, installasjon, varig lagring, lagringsbruk, service worker, antall rader per tabell og feillogg.
- Testdata og «Slett alle data» for testing på telefonen.
- «Ny versjon tilgjengelig»-melding når en oppdatering er lastet ned.
- Lys og mørk modus etter telefonens innstilling.
- Tester for kroneformat og nøkkeltall, kjøres før hver publisering.
