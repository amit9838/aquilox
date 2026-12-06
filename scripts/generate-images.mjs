// Renders the static images in public/ with Playwright: the link-preview (Open Graph) image
// and PNG icons for platforms that don't support SVG favicons.
// The image's numbers are fetched live, like the page's (src/lib/project-stats.ts), and CI runs
// this before every build, so the weekly rebuild keeps them current.
// Run after changing the name, title or tagline: `npm run images`.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { compactCount } from '../src/lib/format.ts';
import { fetchFlathub, fetchGitHub } from '../src/lib/project-stats.ts';

// Each app's repo, Flathub ID and fallback numbers, from the top-level entries of projects.yaml.
const projects = (await readFile('src/content/projects.yaml', 'utf8'))
  .split(/^(?=\S)/m)
  .map((entry) =>
    Object.fromEntries(
      entry
        .matchAll(/^ {2}(repo|flathub|stars|downloads): (.+)$/gm)
        .map((m) => [m[1], m[2].trim()]),
    ),
  );
const warn = (message) => console.warn(message);
const live = await Promise.all(
  projects.map(async (p) => ({
    stars: (p.repo && (await fetchGitHub(p.repo, warn))?.stars) ?? Number(p.stars ?? 0),
    downloads:
      (p.flathub && (await fetchFlathub(p.flathub, warn))?.downloads) ?? Number(p.downloads ?? 0),
  })),
);
const total = (key) => live.reduce((sum, p) => sum + p[key], 0);
// "541" reads as "500+": round down to the hundred so the claim stays true until the next build.
const stars = total('stars');
const starsLabel = stars < 100 ? String(stars) : `${Math.floor(stars / 100) * 100}+`;

// Keep in sync with src/content/brand.yaml and the press quote in projects.yaml.
const og = {
  name: 'aquilox',
  eyebrow: '#Build something impactful',
  headline: 'Well-crafted software for everyday life.',
  intro: 'Simple, thoughtful apps that stay out of your way.',
  facts: [
    `${compactCount(total('downloads'))} Flathub downloads`,
    `${starsLabel} GitHub stars`,
    'Featured on OMG! Ubuntu',
  ],
  url: 'aquilox.com',
};

const font = async (pkg, file) =>
  (await readFile(path.join('node_modules/@fontsource-variable', pkg, 'files', file))).toString(
    'base64',
  );
const [figtree, serif] = await Promise.all([
  font('figtree', 'figtree-latin-wght-normal.woff2'),
  font('source-serif-4', 'source-serif-4-latin-wght-normal.woff2'),
]);
const fonts = `
  @font-face { font-family: Figtree; font-weight: 300 900; src: url(data:font/woff2;base64,${figtree}) format('woff2'); }
  @font-face { font-family: 'Source Serif 4'; font-weight: 200 900; src: url(data:font/woff2;base64,${serif}) format('woff2'); }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Figtree, sans-serif; }`;

const wave = `<svg width="150" height="20" viewBox="0 0 150 20" fill="none"><path d="M3 10 Q9 2 15 10 T27 10 T39 10 T51 10 T63 10 T75 10 T87 10 T99 10 T111 10 T123 10 T135 10 T147 10" stroke="#2f6fbf" stroke-width="3.5" stroke-linecap="round"/></svg>`;

const mark = `<svg width="40" height="40" viewBox="0 0 24 24" fill="none"><path d="M4 18 L12 11 L20 5" stroke="#2a3a50" stroke-width="2" stroke-linecap="round"/><circle cx="4" cy="18" r="2.2" fill="#e6edf6"/><circle cx="20" cy="5" r="2.2" fill="#e6edf6"/><circle cx="12" cy="11" r="3.6" fill="#2f6fbf"/></svg>`;

// The hero backdrop (src/components/GridField.astro): a dot grid, with Aquila drawn on grid
// points at the right. Same nodes and edges; shifted so the figure sits beside the headline.
const STEP = 20;
const nodes = [
  [14, 6],
  [15, 7],
  [18, 10],
  [20, 11],
  [21, 13],
  [15, 14],
  [13, 17],
  [21, 17],
  [25, 18],
];
const edges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 7],
  [7, 8],
  [3, 5],
  [5, 6],
];
const at = ([c, r]) => [STEP / 2 + (c + 30) * STEP, STEP / 2 + (r + 4) * STEP];
const backdrop = `<svg class="grid" width="1200" height="630" fill="none">
  <defs><pattern id="d" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><circle cx="${STEP / 2}" cy="${STEP / 2}" r="1.1" fill="#5b6a80" opacity="0.55"/></pattern></defs>
  <rect width="1200" height="630" fill="url(#d)"/>
  <g stroke="#5b6a80" stroke-width="1.5" stroke-linecap="round" opacity="0.6">${edges
    .map(([a, b]) => {
      const [x1, y1] = at(nodes[a]);
      const [x2, y2] = at(nodes[b]);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    })
    .join('')}</g>
  ${nodes
    .map((n, i) => {
      const [x, y] = at(n);
      return `<circle cx="${x}" cy="${y}" r="${i === 3 ? 5 : 3.5}" fill="${i === 3 ? '#2f6fbf' : '#8b99ad'}"/>`;
    })
    .join('')}
</svg>`;

const ogHtml = `<!doctype html><html><head><style>${fonts}
  body { position: relative; width: 1200px; height: 630px; background: #0b111b; color: #cbd4e1; padding: 64px 80px; display: flex; flex-direction: column; }
  body > * { position: relative; }
  .grid { position: absolute; inset: 0; -webkit-mask-image: linear-gradient(100deg, transparent 25%, black 70%); }
  .logo { font-family: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace; font-size: 34px; font-weight: 700; display: flex; align-items: center; gap: 14px; }
  .logo i { display: inline-block; width: 0.55em; height: 0.85em; margin-left: -10px; background: #2f6fbf; }
  .eyebrow { margin-top: 56px; font-size: 22px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #8ab8f0; }
  h1 { margin-top: 14px; font-family: 'Source Serif 4', serif; font-weight: 600; font-size: 76px; line-height: 1.05; letter-spacing: -1px; max-width: 800px; }
  p { margin-top: 24px; font-size: 28px; line-height: 1.5; color: #b4c0cf; max-width: 980px; }
  .wave { margin-top: 28px; }
  .foot { margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 22px; color: #8b99ad; }
  .facts { display: flex; gap: 12px; }
  .facts b { font-weight: 600; color: #bfcad8; padding: 8px 16px; border: 1px solid #1a2638; background: #101927; border-radius: 999px; font-size: 20px; }
</style></head><body>
  ${backdrop}
  <div class="logo">${mark}${og.name}<i></i></div>
  <div class="eyebrow">${og.eyebrow}</div>
  <h1>${og.headline}</h1>
  <p>${og.intro}</p>
  <div class="wave">${wave}</div>
  <div class="foot"><div class="facts">${og.facts.map((f) => `<b>${f}</b>`).join('')}</div><div>${og.url}</div></div>
</body></html>`;

const favicon = await readFile('public/favicon.svg', 'utf8');
const iconHtml = (size) =>
  `<!doctype html><html><head><style>*{margin:0} body{width:${size}px;height:${size}px}</style></head><body>${favicon.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`;

const browser = await chromium.launch();
const shots = [
  { html: ogHtml, w: 1200, h: 630, out: 'public/og.png' },
  { html: iconHtml(180), w: 180, h: 180, out: 'public/apple-touch-icon.png' },
  { html: iconHtml(32), w: 32, h: 32, out: 'public/favicon-32.png' },
];
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h } });
  await page.setContent(s.html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: s.out, omitBackground: s.out.includes('icon') });
  console.log('wrote', s.out);
  await page.close();
}
await browser.close();
