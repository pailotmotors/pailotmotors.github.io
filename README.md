# Pailot Motors website

Static website with a 3D 112F motor (Three.js, GSAP, Lenis).

## Run it

    npm ci
    npm run build     # bundles src/ into dist/app.js
    npm start         # serves dist/ and opens the browser

`npm start` needs Python 3. A built `dist/app.js` is included, so `python3 preview.py` also works on its own.

## Layout

| Path | Contents |
|---|---|
| `dist/` | The website: pages, styles, product photos, catalogue, fonts, 3D models |
| `src/` | JavaScript source |
| `scripts/` | Build, model preparation and hosting-package scripts |
| `netlify.toml` | Netlify build settings |

## Deploy

    python3 scripts/prepare-netlify.py    # needs Pillow; creates netlify-dist/

Publish the `netlify-dist/` folder to any static host.

## Common edits

- Product details and photos: `src/products.js`, `dist/assets/products/`
- WhatsApp number and preset messages: `WHATSAPP` and `PRESETS` in `src/main.js`

Run `npm run build` after changing anything in `src/`.

## GitHub Pages

Every push to `main` publishes `dist/` through `.github/workflows/pages.yml`. In the repository, set Settings → Pages → Source to **GitHub Actions** once.
