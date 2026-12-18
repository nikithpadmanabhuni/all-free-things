// All Free Things — automatic research & posting (runs daily in GitHub Actions, no human/Muse needed)
// Sources (all free, no API key): free-for-dev list, GitHub Search API, Hacker News (Algolia).
// Adds only items whose link verifies live, dedupes against data.json, caps adds per run,
// updates counts + sitemap lastmod + llms.txt, pings IndexNow if a key file exists.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';

const ROOT = new URL('../', import.meta.url);
const DRY = process.argv.includes('--dry-run');
const MAX_ADD = Number(process.env.MAX_ADD || 3);
const today = new Date().toISOString().slice(0, 10);
const data = JSON.parse(readFileSync(new URL('data.json', ROOT)));
const norm = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./,'') + x.pathname.replace(/\/$/,'')).toLowerCase(); } catch { return u.toLowerCase(); } };
const seen = new Set(data.items.map(i => norm(i.url)));
const seenNames = new Set(data.items.map(i => i.name.toLowerCase()));
const BLOCK = /(casino|betting|porn|adult|loan|credit-card|crypto-exchange|vpn|proxy|torrent)/i;

async function getJSON(url, headers={}) {
  const r = await fetch(url, { headers: {'user-agent':'all-free-things-auto-research', ...headers}, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
  return r.json();
}
async function live(url) {
  try {
    const r = await fetch(url, { headers:{'user-agent':'Mozilla/5.0'}, redirect:'follow', signal: AbortSignal.timeout(15000) });
    return r.status < 400 || r.status === 403; // 403 = bot-protected but real
  } catch { return false; }
}

// ---- Source 1: free-for-dev (curated free tiers, must be free >=1yr, not trials) ----
const SECTION_CAT = [
  ['Generative AI','AI Websites'], ['Code Generation','AI Websites'], ['APIs, Data and ML','AI Websites'],
  ['Education and Career Development','Courses'], ['Design and UI','Free Tools'],
  ['IDE and Code Editing','Free Tools'], ['Web Hosting','Free Hosting'], ['PaaS','Free Hosting'],
  ['BaaS','Free Hosting'], ['Low-code Platform','Free Tools'], ['Forms','Free Tools'],
  ['Dev Blogging Sites','Free Tools'], ['Other Free Resources','Free Tools'],
];
async function fromFreeForDev() {
  const md = await (await fetch('https://raw.githubusercontent.com/ripienaar/free-for-dev/master/README.md',
    { signal: AbortSignal.timeout(30000) })).text();
  const out = [];
  let section = '';
  for (const line of md.split('\n')) {
    const h = line.match(/^##\s+(.+)/); if (h) { section = h[1].trim(); continue; }
    const m = line.match(/^\s*\*\s*\[([^\]]+)\]\((https:\/\/[^)]+)\)\s*[-—:]\s*(.+)/);
    if (!m) continue;
    const cat = (SECTION_CAT.find(([s]) => section.toLowerCase().includes(s.toLowerCase())) || [])[1];
    if (!cat) continue;
    const desc = m[3].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\s+/g,' ').trim();
    if (desc.length < 25 || desc.length > 220) continue;
    if (!/free|no card|open.source/i.test(desc)) continue; // description itself must state the free offer
    out.push({ name:m[1].trim(), url:m[2].trim(), cat,
      gives: desc.charAt(0).toUpperCase()+desc.slice(1),
      limit:'Free tier (via free-for.dev list) — check exact limits on site', card:'Check on site',
      tags:(section+' free').toLowerCase(), source:'free-for.dev',
      prio: SECTION_CAT.findIndex(([x])=>section.toLowerCase().includes(x.toLowerCase())) });
  }
  // student-useful sections first (SECTION_CAT order), stable within section:
  // each day takes the next unseen verified items, so the list grows in a useful order
  return out.sort((a,b)=>a.prio-b.prio);
}

// ---- Source 2: GitHub Search API (popular open-source free tools with a homepage) ----
async function fromGitHub() {
  const q = encodeURIComponent('free ai tool stars:>8000 pushed:>2026-01-01');
  const j = await getJSON(`https://api.github.com/search/repositories?q=${q}&sort=stars&per_page=30`,
    { accept:'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? {authorization:'Bearer '+process.env.GITHUB_TOKEN} : {}) });
  return (j.items||[]).filter(r => r.homepage && r.homepage.startsWith('https://') && r.description)
    .map(r => ({ name:r.name.replace(/[-_]/g,' '), url:r.homepage, cat:'AI Websites',
      gives:r.description.slice(0,180), limit:'Open source / free — check limits on site',
      card:'No card', tags:'open source ai free github', source:'GitHub' }));
}

// ---- Source 3: Hacker News recent popular free/open-source launches ----
async function fromHN() {
  const since = Math.floor(Date.now()/1000) - 14*86400;
  const j = await getJSON(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent('free open source')}&tags=story&numericFilters=points>80,created_at_i>${since}&hitsPerPage=30`);
  return (j.hits||[]).filter(h => h.url && h.url.startsWith('https://') && !h.url.includes('news.ycombinator'))
    .map(h => ({ name:h.title.replace(/^(Show HN:|Launch HN:)\s*/i,'').split(/[-–—:|]/)[0].trim().slice(0,60),
      url:h.url, cat:'Free Tools', gives:h.title.slice(0,180),
      limit:'Free / open source — check limits on site', card:'Check on site',
      tags:'free open source tool', source:'Hacker News' }));
}

const candidates = [];
for (const [label, fn] of [['free-for.dev',fromFreeForDev],['GitHub',fromGitHub],['Hacker News',fromHN]]) {
  try { const c = await fn(); console.log(label+':', c.length, 'candidates'); candidates.push(...c); }
  catch (e) { console.log(label+' failed:', e.message); }
}

const added = [];
for (const c of candidates) {
  if (added.length >= MAX_ADD) break;
  if (!c.name || c.name.length < 3 || BLOCK.test(c.name+' '+c.url+' '+c.gives)) continue;
  if (seen.has(norm(c.url)) || seenNames.has(c.name.toLowerCase())) continue;
  if (added.some(a=>a.cat===c.cat)) continue;
  if (!(await live(c.url))) { console.log('skip dead:', c.url); continue; }
  const item = { name:c.name, url:c.url, cat:c.cat, gives:c.gives, limit:c.limit, card:c.card,
    tags:c.tags, added:today, status:'working ✓', source:c.source };
  added.push(item); seen.add(norm(c.url)); seenNames.add(c.name.toLowerCase());
  console.log('ADD', c.cat, c.name, c.url, '('+c.source+')');
}
console.log(`\n${added.length} new verified item(s); total would be ${data.items.length + added.length}`);
if (DRY) { console.log('DRY RUN — nothing written'); process.exit(0); }
if (!added.length) { console.log('Nothing new today'); process.exit(0); }

data.items.push(...added);
data.updated = today;
writeFileSync(new URL('data.json', ROOT), JSON.stringify(data, null, 1));

// ---- Sync counts everywhere: index.html meta, README, llms.txt, sitemap lastmod ----
const total = data.items.length;
const counts = {};
for (const i of data.items) counts[i.cat] = (counts[i.cat]||0)+1;
const summary = `${total} tested free links: ${counts['Courses']||0} free courses, ${counts['AI Websites']||0} free AI websites, ${counts['Free Tools']||0} free tools, ${counts['Student Offers']||0} student offers, ${counts['Free Hosting']||0} free hosting`;
for (const f of ['index.html','README.md','llms.txt']) {
  const p = new URL(f, ROOT); if (!existsSync(p)) continue;
  let s = readFileSync(p, 'utf8');
  s = s.replace(/\d+ tested free links(?::[^—\n]*)?/g, m => m.includes(':') ? summary : `${total} tested free links`);
  s = s.replace(/\d+ free courses/g, `${counts['Courses']||0} free courses`)
       .replace(/\d+ free AI websites/g, `${counts['AI Websites']||0} free AI websites`)
       .replace(/\d+ free tools/g, `${counts['Free Tools']||0} free tools`)
       .replace(/\d+ student offers/g, `${counts['Student Offers']||0} student offers`)
       .replace(/\d+ free hosting/g, `${counts['Free Hosting']||0} free hosting`);
  writeFileSync(p, s);
}
const sm = new URL('sitemap.xml', ROOT);
writeFileSync(sm, readFileSync(sm,'utf8').replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${today}</lastmod>`));

// ---- IndexNow ping (Bing/Yandex) if a key file <key>.txt exists in repo root ----
const keyFile = readdirSync(ROOT).find(f => /^[a-f0-9]{16,}\.txt$/i.test(f));
if (keyFile) {
  const key = keyFile.replace(/\.txt$/,'');
  try {
    const r = await fetch('https://api.indexnow.org/indexnow', { method:'POST',
      headers:{'content-type':'application/json'},
      body: JSON.stringify({ host:'all-free-things-nikith.vercel.app', key,
        keyLocation:`https://all-free-things-nikith.vercel.app/${keyFile}`,
        urlList:['https://all-free-things-nikith.vercel.app/'] }) });
    console.log('IndexNow ping:', r.status);
  } catch (e) { console.log('IndexNow failed:', e.message); }
} else console.log('No IndexNow key file — skipping ping');
console.log('Updated data.json, counts, sitemap lastmod', today, '—', summary);
