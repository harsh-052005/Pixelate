# Pixelate

**[Open live app ↗](https://pixelate-one.vercel.app/)**

Phase 1 is a local photo editor built with Next.js App Router, strict TypeScript, React, CSS, Canvas and a dedicated Web Worker. There are no backend credentials, tracking scripts or image upload endpoints.

## Run and verify

Use Node 24 or 26 and npm. Install with `npm ci`. Run `npm run dev -- --hostname 127.0.0.1 --port 3001` and visit http://127.0.0.1:3001.

- `npm test` checks alpha handling, palette limits, locks and dithering.
- `npm run browser` uses an installed Google Chrome and the running local server. Set URL to override the default address. It writes desktop and phone screenshots to /tmp and verifies sample editing, upload, undo/redo, recovery, three download formats and PNG transparency.
- `npm run build` compiles and checks types. Deploy with the Next.js preset on Vercel or run `npm start` behind HTTPS after building. No environment variables are required. Keep the origin stable for access to existing local drafts.

## Studio

Drop or paste a photo anywhere or choose a gallery image. Drag the canvas to pan. Scroll or pinch to zoom. Fit resets the view. C toggles comparison, G toggles the grid, Escape exits expanded preview. Use Cmd/Ctrl+Z for undo and add Shift for redo. Tap the active mobile tab to collapse the panel.

The editor keeps one draft, including the original photo, in IndexedDB on this browser and origin. Resume or delete it from the homepage. Favorites live separately in localStorage. Clearing site data removes both. History lasts one session. Export before switching projects or clearing storage.

Pixel size sets the sampling step. Explicit dimensions override it until the slider moves. Crop is centered. Original derives an adaptive palette. Lock colors before extracting again. Palette files are JSON arrays of up to 64 six-digit hex strings. Integer export scales preserve equal pixel sizes. Arbitrary dimensions can stretch the artwork. JPEG flattens alpha onto white.

Input is limited to 64 MP. The working grid is limited to 4 MP and 8192 px per side. Export is limited to 32 MP and 16384 px per side. Available memory and browser support for OffscreenCanvas, createImageBitmap and individual encoders can impose lower limits.

## Assets and launch

- The nine sample images are AI-generated for this project. Gallery and preset thumbnails use the local engine. Logo, mascot and palette values are project assets.
- Geist and Pixelify Sans use SIL OFL. Lucide icons and React notices are included with the fonts in public/licenses.txt. Dependency versions and license metadata are in package-lock.json.
- Before commercial launch, review the brand, domain, artwork and third-party licenses, prepare privacy and usage terms, and audit accessibility and additional browsers. Pricing, sign-in, cloud storage, billing and premium entitlements remain future work.

## Licensing and static deployment

Copyright © 2026 Harsh Sinha. All rights reserved. See [LICENSE](LICENSE) for hosted use and [third-party notices](public/licenses.txt) for bundled libraries and fonts.

For static hosting, run `npm run static` on macOS or Linux. Publish the contents of `out/` at the host root, including `_next/`. Never upload the source tree or server build. The initial Hatchable deployment is a snapshot. After changes, rebuild and redeploy separately from the GitHub push.
