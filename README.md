# Terra Plumbing and Electrical Supply: concept preview

Concept preview by Dmitriy, not the official site of Terra Plumbing and Electrical Supply (2460 E 17th St, Sheepshead Bay, Brooklyn, NY 11235).

A one-page static site showing what the shop's own website could look like. Facts used (name, address, phone (718) 965-9000, hours Mon to Fri 7 AM to 6 PM and Sat 7 AM to 2 PM per Google, 4.2 stars from 21 Google reviews, the three short Google review highlights, and what the shop sells) come from the shop's Google listing, its Russian Flyers directory listing and its Facebook page, checked 2026-12-21. No prices or brands are shown because none are published.

## Signature piece
A copper pipe run with brass fittings, modeled in code with three.js (no downloaded model). It assembles on load and turns slowly; drag to turn it (desktop). "Take it apart" explodes it into labeled fittings (elbow, tee, coupling, end cap, ball valve, hose bibb). "Open the valve" (or a tap on the red lever) swings the lever and sends blue flow rings through the line, with drops from the spigot. With `prefers-reduced-motion` it renders assembled and still. If WebGL or the CDN is unavailable, a placeholder photo shows instead.

## Russian
An EN/RU toggle in the header switches all text, including the 3D part labels. The Russian was written by an AI and **must be checked by a native speaker** before this is shown as final.

## Rules followed
- `<meta name="robots" content="noindex, nofollow">` and `robots.txt` with `Disallow: /`
- No trackers, no forms. Call buttons are phone links.
- No photos of the real shop. All photos are free Unsplash stock, labeled "Placeholder photo" on the page.

## Preview locally
```
npx http-server -p 8080 .
```

## Photo credits (Unsplash License, free; none are Unsplash+)
| File | Shows | Author | Source |
|---|---|---|---|
| copper-fittings-bins.jpg | Copper elbows and couplings in blue bins | Guille B | https://unsplash.com/photos/a-bunch-of-blue-bins-filled-with-lots-of-copper-ONZIRho_-TM |
| brass-valves.jpg | Brass valves and fittings | Guille B | https://unsplash.com/photos/a-close-up-of-a-bunch-of-valves-on-a-table-1s2AIkXFQSk |
| copper-pipes-wall.jpg | Copper pipes in an opened brick wall | @sparkledump | https://unsplash.com/photos/a-pair-of-copper-pipes-sitting-on-top-of-a-wall-c5aW5Xy-O7c |
| electrical-wires.jpg | Colored electrical wires | Kier in Sight Archives | https://unsplash.com/photos/a-colorful-bundle-of-electrical-wires-on-a-light-background-Sbxf5Dbyerk |
| breaker-panel.jpg | Breaker panel | Markus Spiske | https://unsplash.com/photos/electrical-switch-box-with-circuit-breakers-kK7uPfb2YWU |
| ac-unit-brick.jpg | AC unit on a brick wall | Everett Pachmann | https://unsplash.com/photos/a-white-air-conditioner-sitting-on-top-of-a-brick-wall-JsPkVrHMQoo |
| supply-shelves.jpg | Packed supply shelves | @artemisss666 | https://unsplash.com/photos/a-cluttered-hardware-store-with-shelves-full-of-boxes-UHXBNCK7Hu4 |
| brass-spigot.jpg | Old brass spigot | @p_pixels_p | https://unsplash.com/photos/brass-faucet-with-water-droplets-Dkct4PLm5J0 |
| plumber-at-wall.jpg | Tradesman at a pipe under a sink | Timur Shakerzianov | https://unsplash.com/photos/a-man-working-on-a-pipe-in-a-wall-c314Gh8dXAo |

Libraries: three.js 0.170 (MIT) from jsDelivr. Fonts: Unbounded and Golos Text (Google Fonts, OFL).
