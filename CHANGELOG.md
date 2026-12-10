# Endringslogg

Alle merkbare endringer i Jobbsmart. Formatet følger [Keep a Changelog](https://keepachangelog.com/no/1.1.0/), og versjonene følger [Semantic Versioning](https://semver.org/lang/no/).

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
