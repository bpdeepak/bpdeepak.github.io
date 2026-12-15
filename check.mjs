// Static checks for the portfolio. No dependencies, no build step.
//
//   node scripts/check.mjs           structure, metadata, local assets, anchors
//   node scripts/check.mjs --links   also request every external link
//
// Exits non-zero on the first category of failure, so it can gate a publish.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(root, 'index.html'), 'utf8');

const problems = [];
const fail = (msg) => problems.push(msg);

// 1. Metadata that crawlers and link previews read.
const required = [
  ['<title>', /<title>[^<]{10,}<\/title>/],
  ['meta description', /<meta name="description" content="[^"]{50,}"/],
  ['canonical', /<link rel="canonical" href="https:\/\/bpdeepak\.github\.io\/"/],
  ['og:title', /<meta property="og:title" content="[^"]+"/],
  ['og:description', /<meta property="og:description" content="[^"]+"/],
  ['og:url', /<meta property="og:url" content="[^"]+"/],
  ['og:image', /<meta property="og:image" content="https:\/\/bpdeepak\.github\.io\/[^"]+"/],
  ['og:image:alt', /<meta property="og:image:alt" content="[^"]+"/],
  ['twitter:card', /<meta name="twitter:card" content="summary_large_image"/],
  ['favicon', /<link rel="icon"/],
  ['lang attribute', /<html lang="en"/],
];
for (const [name, re] of required) if (!re.test(html)) fail(`missing ${name}`);

// 2. Every local file the page points at has to exist in the repo.
const localRefs = [...html.matchAll(/(?:href|src)="(?!https?:|mailto:|#)([^"]+)"/g)].map((m) => m[1]);
for (const ref of new Set(localRefs)) {
  const path = join(root, ref.split(/[?#]/)[0]);
  if (!existsSync(path)) fail(`missing local file: ${ref}`);
}

// 3. In-page links must land on an id that exists.
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
  if (!ids.has(target)) fail(`anchor with no target: #${target}`);
}

// 4. No placeholder text, no leaked secrets or numbers.
const banned = [/lorem ipsum/i, /\bTODO\b/, /example\.com/, /placeholder/i, /\b0000\b/];
for (const re of banned) if (re.test(html)) fail(`placeholder text matched ${re}`);
if (/\+91[\s-]?\d{5}/.test(html)) fail('a phone number appears in the page');

// 5. Fonts are self-hosted, so no third-party stylesheet is loaded at render time.
if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html)) fail('page still requests Google Fonts');

// 6. External links, optional because it needs the network.
const external = [...new Set([...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];
if (process.argv.includes('--links')) {
  for (const url of external) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (check)' } });
      const ok = res.status < 400 || res.status === 999; // 999: LinkedIn refuses non-browser clients
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${res.status} ${url}`);
      if (!ok) fail(`external link ${res.status}: ${url}`);
    } catch (err) {
      fail(`external link unreachable: ${url} (${err.message})`);
    }
  }
}

console.log(`checked ${required.length} metadata rules, ${new Set(localRefs).size} local files, ${ids.size} anchors, ${external.length} external links`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}
console.log('all checks passed');
