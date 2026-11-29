# The Unusual Travel Guide — *The Last Stop Before Nowhere*

Built for the **haX.baby 404 Hackathon — Transmission #002** (Haunted track).

## Overview

- **Homepage (`/`) — *The Unusual Travel Guide***: An editorial travel magazine (*"Discover places beyond the ordinary."*) featuring interactive experience filters and illustrated field dispatches for Hallstatt, Socotra Island, Huacachina, and Setenil de las Bodegas.
- **Custom 404 Experience (`404.html`) — *The Last Stop Before Nowhere***: Visiting any nonexistent URL (such as `/nope` or `/deep/missing/route`) returns a genuine **HTTP 404** document response and transports the visitor to **Ashbourne Central, Platform 00 (00:17)**—a psychological railway mystery where you board the last train, investigate missing-person photographs and abandoned luggage, reconstruct the passenger manifest, tune a vintage dispatch radio, and enter the verified six-digit route (`170401`) into a mechanical ticket machine to claim your return home.

## Technologies Used

- **Frontend**: Semantic HTML5, modular CSS3 (`css/home.css`, `css/404.css`), and Vanilla ES6 JavaScript (`js/home.js`, `js/404.js`, `js/sound.js`).
- **Audio & Graphics**: Procedural Web Audio API soundscape (muted by default with persistent `SOUND OFF` / `SOUND ON` toggle), HTML5 Canvas rainfall, and custom inline SVG editorial & railway artwork.
- **Fonts**: Google Fonts (`UnifrakturMaguntia`, `Cinzel Decorative`, `Playfair Display`, `Cormorant Garamond`, `IBM Plex Sans`, `IBM Plex Mono`, `Inter`) with system serif/sans/monospace fallbacks.
- **Local Verification Server**: Minimal Python FastAPI/Uvicorn server (`server.py`) that mirrors production static hosting by serving `/` with `200 OK` and any missing path with `404 Not Found`.

## Running Locally

```bash
cd the-unusual-travel-guide
python server.py
```

Then visit:
- Homepage (`200 OK`): `http://127.0.0.1:8000/`
- Missing route (`404 Not Found`): `http://127.0.0.1:8000/nope` or `http://127.0.0.1:8000/deep/missing/route`

## Deployment & True HTTP 404 Routing

This project requires zero build step and is ready to publish directly from the project folder:

- **Netlify**: Includes `netlify.toml` (`publish = "."`). Netlify automatically serves root `404.html` with genuine **HTTP 404** status at any nonexistent path without redirecting away from the broken URL.
- **Vercel**: Includes `vercel.json` (`"cleanUrls": true`). Vercel automatically serves root `404.html` with genuine **HTTP 404** status for unmatched paths.

Verify any deployed host with:

```bash
curl -I https://your-site.netlify.app/
curl -I https://your-site.netlify.app/nope
curl -I https://your-site.netlify.app/deep/missing/route
```

## Asset Credits

- **Typography**: Google Fonts (`UnifrakturMaguntia`, `Cinzel Decorative`, `Cormorant Garamond`, `Playfair Display`, `Inter`, `IBM Plex Sans`, `IBM Plex Mono`) under SIL Open Font License.
- **Illustrations & Visuals**: Original bespoke SVG landscapes, railway scenes, luggage artifacts, and CSS/Canvas atmospheric effects created specifically for this project.
- **Sound Effects**: 100% procedural Web Audio API synthesis (`js/sound.js`); no external audio files required.

## AI Disclosure

Built with assistance from **Google Antigravity** (AI coding assistant) for layout architecture, CSS atmosphere, interactive JavaScript state management, Web Audio synthesis, and verification scripts, following the official haX.baby 404 Hackathon guidelines.
