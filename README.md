# Icon Studio — SVG Icon Library & Editor

<p align="center">
  <a href="https://darknessshade.github.io/Icon-Studio/">
    <img src="./public/icon-studio-banner.svg" alt="Icon Studio" width="100%">
  </a>
</p>

**Icon Studio** is a static web app for searching, customizing, and exporting SVG icons. Its local catalog contains **326,271 icons from 74 collections**. Everything runs in the browser, with no backend.

> **Licensing:** The root `LICENSE` (MIT) covers only Icon Studio's original code. It does not license third-party icons, fonts, dependencies, or trademarks. See [Licenses and attributions](#licenses-and-attributions).

## Contents

- [Features](#features)
- [Setup](#setup)
- [Commands](#commands)
- [Using the app](#using-the-app)
- [Privacy, storage, and offline use](#privacy-storage-and-offline-use)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Project structure](#project-structure)
- [Licenses and attributions](#licenses-and-attributions)
- [Troubleshooting](#troubleshooting)

## Features

### Browse and search

- Search by name, tags, style, category, and collection. Matching runs in a Web Worker.
- Filter by collection, style, category, and tag. Sort by popularity (or relevance for a query), name, collection, or update value.
- 19 topic categories, including UI, arrows, communication, business, media, files, maps, and nature.
- Grid, compact, and row views, with virtualized rendering.
- Favorites, recent icons, multi-select, and custom collections.
- A small starter set appears first while the full catalog loads. If the full catalog fails to load, the starter set stays usable and a retry option is shown.

### Customize and preview

- Color, fill, opacity, size, stroke width, line caps and joins, padding, and rotation.
- Color picker, color/code input, recent colors, and EyeDropper where supported.
- Solid color or `currentColor`, linear and radial gradients with adjustable stops, and solid or gradient backgrounds with rounded corners.
- Horizontal and vertical flip, stroke dash and offset, shadows, and SVG animations (Spin, Pulse, Bounce, Shake, Draw).
- **Pseudo-3D (2.5D):** tilt and perspective in the preview, or layered SVG extrusion with adjustable angle and depth. This is not a real 3D mesh. CSS perspective is preview-only; extrusion layers are included in the SVG output.
- Import a custom SVG from a file, pasted text, or drag and drop. Input is sanitized in the browser and limited to 1 MB.

### Code and export

**Code snippets:** `SVG`, `Android XML`, `XML`, `React TSX`, `React JSX`, `Vue 3`, `Svelte`, `Angular`, `Web Component`, `HTML`, `Image · Base64`, `Image · URL`, `CSS`, `CSS Mask`, `CSS ::before`, `Flutter`, `SwiftUI`, `Compose`, `React Native`, `Figma`, `Tailwind`, `UnoCSS`, `Iconify`.

**File export:**

- `SVG`, `PNG`, `WebP`, `JPG`, `ICO`, `PDF`, `Android XML`, `Base64`.
- Multi-size PNG packages, `.iconset` PNG folders (for preparing ICNS), SVG sprites, and icon fonts (TTF/WOFF2 + CSS).
- Scale, quality, and filename-pattern settings. WebP supports lossless. AVIF appears only in browsers that support it.
- Multi-icon exports are ZIP files and include attribution at `LICENSES/credits.txt`.

Clipboard, EyeDropper, canvas encoders, PDF, WOFF2, and Service Workers depend on browser support.

### Interface and shortcuts

- English and Persian UI, RTL/LTR layout, OLED dark, light, and system themes, adjustable accent color, and responsive desktop/mobile layouts.
- The navigation menu is closed by default and closes after selecting an item, clicking outside, or pressing `Escape`. On mobile, panels use drawers and bottom sheets.
- Shortcuts work when focus is not in an input field:

| Key | Action |
|---|---|
| `/` | Focus search |
| `C` | Copy the current SVG |
| `D` | Download in the selected export format |
| `F` | Toggle favorite |
| Arrow keys | Move through results |
| `Ctrl`/`⌘` or `Shift` + click | Select multiple icons |
| `Escape` | Close dialogs and panels |
| `?` | Show shortcut help |

## Setup

- Node.js **20.19+** (20.x) or **22.12+** (22.x). Node.js 22 is recommended.
- npm.
- A modern browser. Clipboard, PWA, and some other features require `localhost` or HTTPS.

```bash
cd icon-studio   # use your folder name if it differs
npm ci
npm run dev
```

`npm run dev` first generates the browser-ready catalog from the compressed data in the repository, then starts Vite. The first conversion can take a while because it processes more than 326,000 records. No API is used.

## Commands

```bash
npm ci               # Install exact versions from package-lock.json
npm run dev          # Generate catalog files and start the dev server
npm run typecheck    # TypeScript checks
npm run icons:build  # Generate browser files from data/icon-data/
npm run build        # Typecheck and build to dist/
npm run preview      # Preview the production build (run build first)
```

`npm run build` also creates `dist/404.html` for direct routes on GitHub Pages. `dist/` is the deployable site; do not commit it unless your deployment method requires it.

`public/icons/` is generated and Git-ignored. Keep `data/icon-data/` (about **55 MB**) so the catalog can be rebuilt locally.

## Using the app

1. Search, or browse by category, collection, and style.
2. Select an icon to open its preview, collection details, and customization panel.
3. Adjust color, size, stroke, gradients, background, effects, or pseudo-3D.
4. Copy a code snippet, or choose a format, scale, and quality and download.
5. Select multiple icons for batch export. Use Favorites and Collections to organize icons.

A **share link** for a catalog icon holds the icon ID in its path and the edit settings in the URL hash. It works on any deployment of this app and never includes an uploaded SVG.

## Privacy, storage, and offline use

- There is no backend or account. Search, editing, import, and export all happen in the browser; uploaded SVGs are never sent to a server.
- Language, theme, accent, favorites, history, collections, custom SVGs, and recent colors are stored in `localStorage`. Clearing site data removes them, and nothing syncs between devices.
- In production, the Service Worker caches the app shell and catalog index/metadata. Icon shards are cached as they are requested; the full catalog is not downloaded up front.
- The first visit needs an internet connection. Cached parts may work offline, but offline access to every icon is not guaranteed.
- Share links put edit settings in the URL, so keep sensitive information out of them.

## Deploying to GitHub Pages

The workflow is at [`.github/workflows/pages.yml`](.github/workflows/pages.yml). It runs on every `push` and can be started manually, using Node.js 22, `npm ci`, and `npm run build`.

1. Push the project to a GitHub repository.
2. Under **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
3. Under **Settings → Actions → General → Workflow permissions**, make sure the workflow can publish Pages (it requests `pages: write` and `id-token: write`).
4. Check the run in the **Actions** tab. The site URL appears in the Pages settings after a successful deployment.

The base path is detected automatically:

- `https://USERNAME.github.io/REPOSITORY/` uses `/<REPOSITORY>/`.
- A site named `USERNAME.github.io` uses `/`.
- For a custom domain at the root, add a repository variable `PAGES_BASE_PATH` set to `/` (**Settings → Secrets and variables → Actions → Variables**).

For a manual build, the path must start and end with `/`:

```bash
VITE_BASE_PATH=/my-icon-app/ npm run build   # under a repository path
VITE_BASE_PATH=/ npm run build               # at the domain root
```

## Project structure

```text
src/
  App.tsx            Main page, search, filters, navigation, UI state
  Controls.tsx       Color picker, sliders, customization controls
  Workspace.tsx      Grid, preview, details, export panels
  studio.ts          Data model, Zustand store, SVG rendering, upload sanitizing
  code.ts            Platform snippet generation
  export.ts          File export, rasterization, ZIP, sprites, icon fonts
  main.tsx           Bootstrap and production Service Worker registration
  index.css / studio.css   Fonts, theme, responsive layout
scripts/
  convert-icons.ts   Generate index, metadata, starter set, and shards
  copy-404.mjs       Prepare the GitHub Pages fallback
public/
  icons/             Generated output (Git-ignored)
  search.js          Search Web Worker
  sw.js              Service Worker and offline cache
  credits.txt        Attribution for the 74 collections
  LICENSES/          Font notices and licenses
  manifest.webmanifest, logo.svg, icon192.png, icon512.png, woff2.wasm
data/icon-data/
  catalog.pack       Compressed icon index
  chunks/*.pack      Compressed SVG data per collection
  licenses.json      Collection names, creators, license data
THIRD_PARTY_NOTICES.md        Sources and licenses for the 74 collections
THIRD_PARTY_DEPENDENCIES.md   npm dependency license inventory
THIRD_PARTY_LICENSES/npm/     License files from npm packages
LICENSE                       MIT, original project code only
```

`scripts/convert-icons.ts` turns `data/icon-data/` into `public/icons/`. The compressed index loads first; SVG data is split into per-collection shards. `public/credits.txt` is generated from `licenses.json`.

## Licenses and attributions

- **Project code:** MIT, as stated in the root [`LICENSE`](LICENSE). It does not cover third-party icons, fonts, dependencies, or trademarks.
- **Icons:** Collections use different licenses (MIT, ISC, Apache-2.0, Creative Commons), and attribution requirements vary. Some CC licenses require attribution and a note of changes; CC BY-SA adds ShareAlike conditions. Logos and marks may carry separate trademark restrictions. Read each collection's terms before redistribution, commercial use, or publishing modifications.
  - [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md): name, creator, license, source, and license-text links for all 74 collections.
  - [`public/credits.txt`](public/credits.txt): source summary used with the catalog and batch exports.
- **Fonts:** Inter and Vazirmatn use the SIL Open Font License 1.1. Notices are in `public/LICENSES/`.
- **Dependencies:** Versions and licenses are listed in [`THIRD_PARTY_DEPENDENCIES.md`](THIRD_PARTY_DEPENDENCIES.md), with license files in `THIRD_PARTY_LICENSES/npm/`. Where a package shipped no license file, a note links to the declared license and upstream source.

These inventories reflect upstream metadata at the time they were recorded. Recheck licenses and attribution before each release. This README is not legal advice.

## Troubleshooting

**The starter page or catalog is empty**

```bash
npm run icons:build
npm run dev
```

If generation fails, confirm that `data/icon-data/catalog.pack` and `data/icon-data/chunks/` exist. For a web build, confirm that `public/icons/` was generated with the correct base path.

**Copy, install, or image export does not work**

These features depend on browser support, Clipboard permissions, canvas, and HTTPS/localhost. Try another browser and check the console. Some encoders, such as AVIF, appear only in compatible browsers.

**Some icons are unavailable offline**

Open the app online first and visit the icons you need so their shards are cached. The Service Worker does not download all 326,000 icons on the first visit.
