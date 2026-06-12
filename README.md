# LEVANTE

**Uster → Cinque Terre → Langhe · 3.–9. Juli 2026 · Fabio & Carmen**

Interaktiver Reiseplan: 7 Tage als Cartoline mit Briefings, Routenkarte, Cinque-Terre-Logistik,
Cucina-Guide, Budget-Rechner und Valigia. Schwester-Projekt von NORDLYS (Uster → Lofoten).

**Live:** https://fabiopeloso-wq.github.io/levante/

## Entwicklung

```bash
npm install
npm run dev        # Dev-Server
npm run build      # Type-Check + Build nach dist/
npm run preview    # dist/ lokal auf :4173
npm run deploy     # Build + Push nach gh-pages (GitHub Pages)
```

## Architektur

- Vite 7 + vanilla TypeScript, GSAP/ScrollTrigger, Lenis, MapLibre GL (CARTO voyager, keyless)
- Single Source of Truth: `src/data/*.json` + `src/trip.config.js` — die UI rendert strikt aus Daten
- Recherche mit Quellen: `research/findings.md` (Stand 06/2026)
- Tagesbilder: Wikimedia Commons (CC, Credits im Briefing), Pipeline `scripts/fetch-day-images.mjs`
- Routengeometrie: einmalig via OSRM (`scripts/fetch-route.mjs`)
- Review: `scripts/review.mjs` + `scripts/interact.mjs` (Playwright, Preview-Server vorausgesetzt)

Wohnungsfotos stammen aus den Airbnb-Inseraten der Gastgeberinnen — privater Gebrauch.
