# Dreamline Studio

Brand-locked marketing studio for Dreamline Developments. Search or filter a curated library of structurally distinct templates, pick or upload photos including WebP, place architectural elements one at a time, reword the standard copy, switch a sub-entity name and logo, and export PNG, WebP or PDF. Smart Compose turns pasted copy into a paced multi-page document.

Live site: [https://signostic.github.io/dreamline-studio/](https://signostic.github.io/dreamline-studio/)

## Run

```bash
npm install
npm run dev
```

Local development serves the studio at `http://127.0.0.1:5173/`.

The studio loads local Red Hat Display and Hanken Grotesk, official logos, evening Sky Gardens photographs, and the logo-derived window mask.

The production build is an installable app. After the first visit, the service worker keeps the studio, fonts, logos, masks and evening photographs available offline. HTML is fetched network-first, so a new GitHub Pages deploy appears without a hard refresh. Hashed assets stay cache-first for offline use.

```bash
npm run build
npm run preview
```

The production build uses the GitHub Pages base path `/dreamline-studio/`. Preview is available at `http://127.0.0.1:4173/dreamline-studio/`.

## GitHub Pages

Pushes to `main` (and manual `workflow_dispatch` runs) build `dist/` and deploy it with GitHub Actions. In the repository, set **Settings → Pages → Source** to **GitHub Actions** so the first deploy can publish.

## Brand lock

Paper `#F4F6F8`, Basalt `#14171C`, Cobalt `#2450E0`. Square corners. Letter spacing 0. Australian English. Titles drop a trailing full stop, except the five beliefs.
