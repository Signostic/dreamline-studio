# Dreamline Studio

Brand-locked marketing studio for Dreamline Developments. Search or filter a curated library of structurally distinct templates, pick or upload photos including WebP, place architectural elements one at a time, reword the standard copy, switch a sub-entity name and logo, and export PNG, WebP or PDF. Smart Compose turns pasted copy into a paced multi-page document.

Work saves itself in the browser, with undo, named documents and backup files. Page checks list placeholders, text past the edge, soft photos and brand reminders before anything goes out. Whole documents export as PDF, print PDF with 3 mm bleed and crop marks, Word, or a ZIP of images. Press `?` in the studio for the keyboard shortcuts.

Any page takes extra copy, photos, brand shapes, charts and tables, in the approved type sizes and tints from the brand guide. Right-click anything for quick actions. Save a page as your own layout, or start from a blank one. Review notes with tagged people travel inside the document file; there is no server, so nothing syncs by itself. Annual reports always end on the closing lockup.

Most layouts are short recipes in `src/data/library/`, read by `src/lib/blocks.ts`, which explains the notation. `skips.ts` lists the sizes a layout is not offered in because its words do not fit.

The studio itself lives in `src/App.tsx` and `src/studio/`, the artwork in `src/templates/`. `originals/` keeps the full-size photos and fonts behind the smaller files the site serves.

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

## Editing

- **Elements:** type an exact position, scale (10 to 800%) or angle. Each control and part has its own reset, and each element can go back to its starting preset or to the design guidelines. Striped parts can be mirrored.
- **Background photo:** the skewed aperture and twin photo reveals can treat the part of the page photo under them, at any opacity.
- **Copy:** drag to move, Shift-click to select several, hold Shift to keep a straight line, hold Alt to turn off snapping, double-click to edit. Size, alignment and spacing are in the Copy tab.
- **Word import:** Smart Compose turns a `.docx` file into a report. The file is read in the browser and is not uploaded.
- **Motion:** any social page can move. Pick one of ten looks in the Motion tab, change how and when a single part comes in, and save an MP4 of one page or of every page as one film. Moving layouts are in `src/data/library/moving.ts`. `src/lib/scene.ts` reads the finished page, `animate.ts` draws it at any moment, and `video.ts` writes the file in the browser with no server and no extra packages.
- **Components:** add one at the top, the foot, down a side or beside the last one. Everything else on the page moves over. Drag its name beside the page to move it later.
- **Moving backgrounds:** drawn in `src/lib/live.ts` and written for this studio in the brand colours, after ideas in [React Bits](https://github.com/DavidHDev/react-bits) by David Haz. Its licence and notice are in `public/licenses/react-bits.txt`.
- **Export:** double pages can stay whole or split into single pages. Word export offers editable text or exact page pictures.

## GitHub Pages

Pushes to `main` (and manual `workflow_dispatch` runs) build `dist/` and deploy it with GitHub Actions. In the repository, set **Settings → Pages → Source** to **GitHub Actions** so the first deploy can publish.

## Brand lock

Paper `#F4F6F8`, Basalt `#14171C`, Cobalt `#2450E0`. Square corners. Letter spacing 0. Australian English. Titles drop a trailing full stop, except the five beliefs.
