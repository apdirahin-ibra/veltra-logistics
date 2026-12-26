# Veltra Logistics

A responsive freight website built with React, TypeScript, Vite, Three.js, and native CSS and Canvas animations. The satellite scene needs internet access for Esri World Imagery.

## Run locally

Use Node.js 24 and npm. From the project folder, run `npm ci` for a fresh install and `npm run dev` to open the development server. Use the URL printed by Vite.

- `npm test` runs the tracking and rate calculation tests.
- `npm run build` type-checks the source and creates `dist/`.
- `npm run preview` serves the production build locally.

Serve the contents of `dist/` from the root of a static host. Opening index.html directly from disk will not load the JavaScript modules.

## Try the site

Drag the container horizontally or focus it and use the arrow keys. Double-click or press Home to reset the view. The site respects reduced motion settings.

In Our network, select Dubai or Shanghai, China, then scroll to follow the cargo flight to Mogadishu, the satellite zoom into Hodan, and the van to the doorstep. The other lanes preview their routes on the globe and use the Dubai flight for the delivery example. Scroll up to rewind or use Skip journey to jump to the fleet.

Scroll through Fleet to compare transport options, open an industry to see a suggested service, then scroll through How it works to fold and seal a parcel. With reduced motion enabled, the page uses a static globe, delivery photo and fleet grid. Lenis smooths wheel scrolling while touch gestures stay native.

Use `VLT-240817` for ocean freight in transit, `VLT-240818` for a road delivery, and `VLT-240819` for a delivered air shipment.

## Customization

- Edit the page sections and navigation in `src/main.tsx` and shared styles in `src/style.css`.
- The logo is in `public/veltra.svg`. The painted version on the 3D model is in `src/container.ts`.
- The freight pictures in `public/` are WebP exports of the generated originals in `artwork/`.
- The globe uses Natural Earth land polygons from world-atlas. Run `node scripts/globe.mjs` to regenerate `src/land.json`.
- The satellite chapter requests 15 levels of [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c) around Hodan at 2.0390° N, 45.3061° E. The final street is an illustrative Three.js scene with a scroll-driven van and doorstep delivery. Reduced motion and WebGL fallback use a still illustration. Check imagery licensing and service availability before commercial deployment. The legacy USGS imagery script requires local image files excluded from the repository and is optional.
- Adjust the pinned scroll distances with `--travel` in `src/journey.css`. Camera movement and frame loading live in `src/Satellite.tsx`, with shared scroll handling in `src/motion.ts`.
- The fonts are from Inter via Fontsource. Icons are from Lucide.

## Before commercial use

Veltra is a proposed identity. Check brand and domain availability before launch. The route list, rates and shipments in `src/logistics.ts` are examples. The calculator uses approximate distances and illustrative pricing. No booking, payment, or carrier system is connected. Replace the sample lookups with authenticated server endpoints and keep carrier credentials on the server.
