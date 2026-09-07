# Screenshots

Four images, in this order, then uncomment the gallery block near the top of the root `README.md`.

Capture from the live site (**https://vamp-gen.vercel.app**) so the images match what a visitor sees.
Load the site once first — the free-tier API sleeps and takes ~50s to wake, and you do not want an
empty product grid in the shot.

| File | Page | Viewport | What to frame |
|---|---|---|---|
| `home.png` | `/` | 1440 × 900 | The hero — "VAMPGEN" wordmark over the cathedral image |
| `shop.png` | `/shop` | 1440 × 900 | Product grid with the category filters and sort visible |
| `product.png` | `/product/midnight-velvet-coat` | 1440 × 1100 | Gallery, variants and price; include the star rating if a review exists |
| `mobile.png` | `/` | 390 × 844 | Featured Collection in its 2-up mobile grid |

## Capturing

Chrome: `F12` → `Ctrl+Shift+M` (device toolbar) → set the size → `Ctrl+Shift+P` → type
"screenshot" → **Capture screenshot** (or **Capture full size screenshot** for a whole page).

## Keep them light

Aim for **under ~400 KB each** so the README loads quickly. If they come out large:

```bash
npx --yes sharp-cli -i docs/screenshots/home.png -o docs/screenshots/home.png resize 1440
```

PNG is best for UI. Use JPEG only if a file is stubbornly large — and update the extensions in
`README.md` to match.
