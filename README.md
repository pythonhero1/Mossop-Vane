# A homeware shop moves from WooCommerce to Shopify: demonstration

Mossop & Vane is fictional. Its customers, orders and reviews were generated, and its pictures were made in 3D software. The project has four parts: an old WooCommerce store with typical faults, a tool that moves it, a new Shopify theme, and a demo site to show it all.

## Put the demo online
Everything visitors see is in `public/`, already built. Either:
- in Cloudflare, create a Pages project by direct upload and drag in the `public` folder, or
- run `npx wrangler login`, then `npx wrangler deploy`

Pages are set to `noindex`. To let search engines list them, remove the `X-Robots-Tag` line in `public/_headers`. To add share pictures and canonical addresses, rebuild with your address: `ORIGIN=https://your-address npm run build`.

## Confirm it on Shopify (not done yet)
The move has only run against `move/standin.mjs`, our own stand-in for Shopify. To confirm it on the real thing:
1. Create a free development store in the Shopify Partner Dashboard.
2. Put the product pictures (made with `pictures-3d/shots.py`) and `public/models` on a public address, and set the two `REPLACE-WITH` hosts in `move/config.json`.
3. Upload the `theme` folder with `shopify theme push`.
4. Run the move with `SHOPIFY_URL` and an access token (see the top of `move/run.mjs`). Keep the token in the environment, never in a file.
5. Read the result of `npm run move compare` before trusting anything.

## Run it on your computer (Node 22 or newer)
    npm install --legacy-peer-deps
    npm test                       # move and copy tests
    npm run theme                  # Shopify's own theme checker
    node site/serve.mjs 8840       # the demo, at http://localhost:8840
    node test/browser.cjs          # uses the shop like a customer (needs Playwright)

## Repeat the move
    old-store/setup.sh <folder> <wordpress> <woocommerce.zip> <sqlite plugin>   # builds the old store (needs PHP and WP-CLI)
    FILE=move/work/standin.json npm run standin
    WOO_PASSWORD=... npm run move all                                           # read, plan, load, compare
    npm run build && node site/reports.mjs

The tool only reads from the old store. It writes down each step, so a move that stops can be run again and makes nothing twice.

## Where things are
- `move/config.json` what goes where, what is left behind, and why
- `move/map.mjs` the plan and every decision it makes; `move/compare.mjs` the checks afterwards
- `theme/` the Shopify theme; `site/` shows it without Shopify
- `flat/` the walk-through flat on the home page: `goods.js` holds every product as a 3D model, `flat.src.js` the rooms. After a change run `node flat/build.mjs`, then `npm run build`, then `node flat/pictures.cjs <address>` for the still pictures shown without 3D, and `npm run build` once more
- `copy/` product descriptions: first drafts, approved versions and the reason for each change
- `pictures-3d/` makes every picture and 3D model (Blender's Python package)

## Limits
- Never run on Shopify itself.
- Checkout, customer sign-in and payments belong to Shopify and aren't in the demo.
- Passwords can't move between platforms.
- 3D models exist for five products.

## Hosting on Vercel

Import the repository and deploy. `vercel.json` holds everything Vercel needs: nothing is installed or built, the `public` folder is served as it is, and page addresses, headers and redirects match the Cloudflare set-up.
