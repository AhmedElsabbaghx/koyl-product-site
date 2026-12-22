# KOYL

A concept website for a fictional drink brand. A matte black can stands in the dark; scrolling peels its black skin off in one spiral, and the flavour colour underneath lights the page.

KOYL is a personal concept project. It is not a real product or client work, and the bag does not take orders or payments.

**Live:** https://koyl.elsabbaghstudio.workers.dev

![KOYL](site/img/poster.jpg)

## Features
- Live 3D can, fruit and peel, all generated in code with three.js: no 3D model files
- Scroll timeline that drives the peel, the light and the text together
- Three flavours to choose from, and a working demo bag
- Desktop and phone layouts

## Run it
```
npm start
```
Then open http://127.0.0.1:4340 (needs Python 3).

After changing anything in `src/`, rebuild the bundle:
```
npm install
npm run build
```

## Structure
| Path | What it holds |
| --- | --- |
| `src/main.js` | scene, scroll timeline and layout |
| `src/can.js` | the can and its peel |
| `src/fruit.js` | seeds, fruit and drops |
| `src/bag.js` | the bag |
| `site/` | the page, styles, font and the built bundle |

## Third-party
- three.js, MIT License: `third-party/three.js-LICENSE.txt`
- Archivo font, SIL Open Font License: `site/fonts/ARCHIVO-LICENSE`

## Author and rights
Designed and built by **Ahmed Elsabbagh**.

© 2026 Ahmed Elsabbagh. All rights reserved. The code is public for viewing only: see [LICENSE](LICENSE).
