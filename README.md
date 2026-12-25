# All Free Things
136 tested free links: 43 free courses, 45 free AI websites, 32 free tools, 9 student offers, 7 free hosting— honest limits, daily updates, new UI with light/dark mode.
Live: https://all-free-things-nikith.vercel.app/
made by nikith padmanabhuni · Portfolio https://nikithpadmanabhuni.vercel.app/
## Automatic daily research (the website updates itself)
- GitHub Action `.github/workflows/auto-research.yml` runs daily 10:00 AM IST (and on manual dispatch).
- `node scripts/auto-research.mjs` researches free-for.dev, GitHub Search API and Hacker News, verifies each new link live, dedupes against data.json, posts max 3 verified free items/day with honest limits, syncs counts in index.html/README/llms.txt, updates sitemap lastmod, pings IndexNow.
- `node scripts/check-links.mjs` then re-tests every link. The Action commits + pushes; Vercel deploy via Git integration or VERCEL_DEPLOY_HOOK secret.
