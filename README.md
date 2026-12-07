# AppLedger (`appledger.us`)

Dual-market iOS App Store & Google Play Store intelligence platform, AI App Opportunity Finder, and Edge-SSR dossier engine deployed on Cloudflare Workers.

## Key Capabilities

- **Dual-Market Live Store Scrapers**:
  - **iOS App Store** ([`facundoolano/app-store-scraper`](https://github.com/facundoolano/app-store-scraper)): Live App Store search, official numeric Store IDs, 1★–5★ rating histograms, customer reviews RSS, similar competitors, autocomplete suggestions, and US Top Free / Grossing / Paid charts.
  - **Google Play Store** ([`facundoolano/google-play-scraper`](https://github.com/facundoolano/google-play-scraper)): Live Google Play search, exact lifetime install counts (`maxInstalls`), 1★–5★ histograms, `batchexecute` customer reviews, similar apps, autocomplete hints, and US Top Charts.
- **AI App Opportunity Finder (`/opportunities`)**:
  - Market Saturation Score (`/100`), Composite Opportunity Score (`/100`), ASO Keyword Finder, Potential Missing Features extracted from live 1★–3★ reviews, and Country Localization Matrix.
  - Powered by public APIs: **Wikimedia Pageviews API**, **Frankfurter ECB FX API**, **World Bank GDP/PPP API**, **Hacker News Algolia API**, **GitHub Search API**, and **GDELT Global News API**.
- **On-Device Neural Review Audit ([`huggingface/transformers.js`](https://github.com/huggingface/transformers.js))**:
  - Runs `Xenova/distilbert-base-uncased-finetuned-sst-2-english` in-browser via WebGPU/WASM to score customer reviews and detect hidden churn risks.
- **Dynamic OpenGraph Social Cards ([`vercel/satori`](https://github.com/vercel/satori))**:
  - Generates `1200×630` social report cards on the Cloudflare Edge at `/api/v1/og/:platform/:id` plus an interactive in-dossier Satori Card Studio (SVG & PNG download).
- **Durable Event Workflows ([`inngest/inngest-js`](https://github.com/inngest/inngest-js))**:
  - Multi-step chart sync, dossier hydration, and conversion funnel attribution (`report_visit`, `comparison_start`, `trial_signup`) served at `/api/inngest`.
- **Edge SEO & Verified Flagship Dossiers**:
  - Per-route SSR `<title>`, `<meta name="description">`, `<link rel="canonical">`, Schema.org `SoftwareApplication` / `Article` JSON-LD, `/sitemap.xml`, `/robots.txt`, and HTTP `301` legacy ID redirects.
  - All revenue and download figures are transparently labeled as **modeled estimates, not actual publisher earnings**.

## Local Development & Deployment

```bash
npm install
npm run dev      # Starts Express API (:8788) + Vite frontend (:5173)
npm run build    # Typechecks, builds Vite frontend (dist/), and bundles Cloudflare Worker (dist-worker/)
npm run deploy   # Builds and deploys to Cloudflare Workers (appledger.us)
```
