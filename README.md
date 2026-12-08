# AL ZORIA AI VIDEO REMAKER — Android Chrome PWA & Zero-Cost Deployment Guide

This `/web-pwa` bundle is the responsive HTML/CSS/JS Progressive Web App version of **AL ZORIA AI VIDEO REMAKER**. It keeps the international newsroom dark blue, black, and gold visual identity and runs directly in **Android Chrome** with zero paid APIs or mandatory billing.

## What's Inside `/web-pwa`
- `index.html`, `styles.css`, `app.js`: Mobile-first 5-step broadcast studio (`Upload` -> `Hindi AI` -> `Captions` -> `Music` -> `Export`) using standard `<input type="file" accept="video/*">` so Android Chrome opens your phone's real Gallery and Files picker for MP4, MOV, WebM, and MKV.
- `manifest.webmanifest`, `sw.js`, `icons/`: Installable PWA configuration so users can add **Al Zoria Video** to their Android Home Screen.
- `worker.js`, `wrangler.toml`: Free-tier **Cloudflare Worker** proxy for **Gemini API free tier** (`gemini-2.5-flash`) so your API key stays secret on the server.

---

## Step 1: Deploy the Free Gemini Proxy (Cloudflare Workers Free Tier)
Cloudflare Workers Free Plan includes 100,000 requests/day with no credit card required, and Google AI Studio offers a free tier for `gemini-2.5-flash`.

1. Get a free Gemini API key from **Google AI Studio**.
2. Install Wrangler CLI (Node.js required locally):
   ```bash
   cd web-pwa
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler deploy
   ```
3. Copy your deployed Worker URL (for example: `https://al-zoria-gemini-proxy.yourname.workers.dev`).
4. Optional security step: in `wrangler.toml`, set `ALLOWED_ORIGIN = "https://YOUR_GITHUB_USERNAME.github.io"` and re-deploy.

---

## Step 2: Host the PWA for Free on GitHub Pages (Automatic HTTPS)
GitHub Pages serves static websites over HTTPS for free, which enables PWA Home Screen installation and MediaRecorder/Web Speech in Android Chrome.

1. Create a public GitHub repository (for example, `al-zoria-web`).
2. Copy all files inside `web-pwa/` (`index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, `assets/`, `icons/`) to the root of that repository (or push this repo and configure GitHub Pages / GitHub Actions to publish `web-pwa/`).
3. On GitHub: **Settings -> Pages -> Build and deployment -> Source: Deploy from a branch**, select your branch and folder, and save.
4. Open your live HTTPS URL (`https://YOUR_GITHUB_USERNAME.github.io/al-zoria-web/`) in **Android Chrome**.

---

## Step 3: Connect & Install on Your Android Phone
1. Open the GitHub Pages URL in **Android Chrome**.
2. Tap **⚙ AI Desk** in the top bar and paste your Cloudflare Worker URL (`https://...workers.dev`).
3. Tap **+ Install App** (or Chrome menu **⋮ -> Add to Home screen**) to install **Al Zoria Video** like a native mobile app.
4. Tap **🎬 Phone Gallery** or **📁 Files** to pick a real MP4, MOV, WebM, or MKV video from your device, generate your Hindi script & subtitles, preview Hindi (`hi-IN`) speech, mix music, and download your exported broadcast video.

---

## Editorial & Copyright Notice
Al Zoria is built for original Hindi news commentary, subtitles, and licensed B-roll compositing. Re-editing, re-voicing, or translating a video does not remove copyright—only upload and broadcast media you own or have permission to use.
