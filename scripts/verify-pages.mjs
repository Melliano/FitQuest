// Checks that a deployed site serves every file of the build exactly as built.
//
//   node scripts/verify-pages.mjs https://melliano.github.io/FitQuest/
//
// The service worker only installs a new version when every file in ngsw.json matches its hash.
// If the host serves even one file wrong (GitHub Pages once served some files as empty after a
// burst of deploys), phones silently stay on the old version. This retries for a while, since a
// stale cached copy clears by itself, then fails so the deploy shows red. See docs/contributing.md.
import { createHash } from 'node:crypto';

const [siteArg] = process.argv.slice(2);
if (siteArg === undefined) {
  console.error('Usage: node scripts/verify-pages.mjs <site url>');
  process.exit(2);
}
const site = new URL(siteArg.endsWith('/') ? siteArg : `${siteArg}/`);

const ROUNDS = 15;
const WAIT_MS = 60_000;

/** The URL with the same cache-busting query the service worker adds. */
function busted(path) {
  const url = new URL(path, site.origin);
  url.searchParams.set('ngsw-cache-bust', String(Math.random()));
  return url;
}

async function sha1Of(path) {
  const response = await fetch(busted(path), { cache: 'no-store' });
  if (!response.ok) return `HTTP ${response.status}`;
  return createHash('sha1')
    .update(Buffer.from(await response.arrayBuffer()))
    .digest('hex');
}

/** The files whose content doesn't match the manifest, as `path (got …)`. */
async function mismatches(hashTable) {
  const wrong = [];
  for (const [path, expected] of Object.entries(hashTable)) {
    const actual = await sha1Of(path);
    if (actual !== expected) wrong.push(`${path} (got ${actual})`);
  }
  return wrong;
}

const manifestResponse = await fetch(busted(new URL('ngsw.json', site).pathname));
if (!manifestResponse.ok) {
  console.error(`No ngsw.json at ${site}: HTTP ${manifestResponse.status}`);
  process.exit(1);
}
const { hashTable } = await manifestResponse.json();
const total = Object.keys(hashTable).length;

for (let round = 1; round <= ROUNDS; round++) {
  const wrong = await mismatches(hashTable);
  if (wrong.length === 0) {
    console.log(`All ${total} files match the build.`);
    process.exit(0);
  }
  console.log(`Round ${round}/${ROUNDS}: ${wrong.length} of ${total} files don't match:`);
  for (const line of wrong) console.log(`  ${line}`);
  if (round < ROUNDS) await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
}
console.error(
  'The site still serves files that differ from the build, so phones will stay on the old ' +
    'version. Re-run the "Deploy to GitHub Pages" workflow.',
);
process.exit(1);
