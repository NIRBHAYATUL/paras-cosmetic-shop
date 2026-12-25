# Bahu Beti Cosmetics — shop app

**Live: https://nirbhayatul.github.io/paras-cosmetic-shop/**

Bill, udhaar khata, stock and evening count for a cosmetics shop. Hindi + English, chosen on first
open and changeable in Settings. The app starts empty — the shopkeeper adds their own items.

## How it works

- Single-page React app (Vite + Tailwind). All data lives in `localStorage` on the device, so the
  app keeps working with no internet.
- The live site is one self-contained file, `docs/index.html`: JS and CSS are inlined and there are
  no external assets except Google Fonts. GitHub Pages serves `main` / `docs`.

## Build

```bash
npm install --legacy-peer-deps
npm run build:pages     # vite build, then scripts/inline.mjs writes docs/index.html
```

Commit the regenerated `docs/index.html` to publish.

## Source map

- `src/App.tsx` — app shell, tab state, bill/stock/credit/count handlers
- `src/i18n.ts` — every visible string in Hindi and English
- `src/screens/` — Aaj (today), Bill, Stock, Udhaar (credit), Ginti (count), Settings
- `src/components/` — shared UI (`ui.tsx`), logo, language chooser, product thumb
- `src/data/` — categories and the empty starting state
- `src/utils/` — money/date formatting, voice phrase matching

Files from the first AI Studio version (`src/components/AajScreen.tsx`, `BillScreen.tsx`,
`GintiScreen.tsx`, `UdhaarScreen.tsx`, `StockScreen.tsx`, `KaiseChalegaScreen.tsx`,
`ItemPickerModal.tsx`, `src/data/demoSeed.ts`, `src/data/catalogue.ts`) are unused leftovers:
nothing imports them.

## Not in this build

- Photo-based item recognition — needs a server route; the item photo is attached when adding an item.
- Voice billing uses the phone's own speech recognition (Chrome/Android), so it needs internet and
  the browser's mic permission.
