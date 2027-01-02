# All Free Things
179 tested free links: 54 free courses, 55 free AI websites, 49 free tools, 10 student offers, 11 free hosting— honest limits, daily updates, new UI with light/dark mode.
Live: https://all-free-things-nikith.vercel.app/
made by nikith padmanabhuni · Portfolio https://nikithpadmanabhuni.vercel.app/
## Automatic daily research (the website updates itself)
- GitHub Action `.github/workflows/auto-research.yml` runs daily 10:00 AM IST (and on manual dispatch).
- `node scripts/auto-research.mjs` researches free-for.dev, GitHub Search API and Hacker News, verifies each new link live, dedupes against data.json, posts max 3 verified free items/day with honest limits, syncs counts in index.html/README/llms.txt, updates sitemap lastmod, pings IndexNow.
- `node scripts/check-links.mjs` then re-tests every link. The Action commits + pushes; Vercel deploy via Git integration or VERCEL_DEPLOY_HOOK secret.
