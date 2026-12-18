# ybartenyeva.com

GitHub Pages publishes the root of `master`. It serves `index.md`, `llms.txt`, and `robots.txt` as static files. The homepage links to its Markdown version in the HTML `<head>`.

Edit the homepage in `index.html` and the curated links in `llms.txt`. Run `npm ci` and `npm run build` with Node.js 22 or later. Commit the generated `index.md` with the HTML changes. GitHub Actions rebuilds it and checks for drift.

## HTTP negotiation and response headers

GitHub Pages serves the same static HTML at `/` regardless of the `Accept` header and provides no per-route `Link` header configuration. The optional Netlify configuration implements those two checks. It builds the static site to `dist/` and serves Markdown from the same generated content.
