# Jobbsmart

Mobil-først PWA for små håndverks- og servicefirma: følg hvert oppdrag fra forespørsel via befaring, tilbud og faktura til betaling.

**App:** https://kilemann.github.io/Jobbsmart/
**Design:** se designdokumentet (Claude Docs).

## Slik fungerer det

- Appen kjører helt i nettleseren. Alle data lagres i IndexedDB på telefonen – det finnes ingen server.
- Hver push til `main` bygges, testes og publiseres automatisk av GitHub Actions (`.github/workflows/deploy.yml`).
- Versjonsnummeret står i `package.json` og vises øverst til venstre i appen. Endringer føres i `CHANGELOG.md`.

## Første gangs oppsett av GitHub Pages

Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Utvikling

```bash
npm ci
npm run dev     # lokal server
npm test        # tester
npm run build   # typesjekk + produksjonsbygg i dist/
```

## Teknologi

Vue 3, Vite, TypeScript, Pinia, Vue Router (hash-ruting), Dexie.js, vite-plugin-pwa, Vitest.
