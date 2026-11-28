// Setup wizard — optional, post-install only. The zero-question install
// never runs this: defaults are seeded automatically, and you can run the
// wizard any time afterwards if you want to answer the questions.
// Asks 3-5 quick questions, or run with --skip to start with defaults.
// Writes profile.json (SEEDED, labelled) next to the repo root.
// No personal data leaves this machine. All prompts and messages are in English.
// Run:  node scripts/setup.mjs [--skip]
// Works both interactively (TTY) and with piped stdin.
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'profile.json');
const SKIP = process.argv.includes('--skip');

// --- Input: interactive readline on a TTY, line-buffered stdin otherwise ---
const isTTY = Boolean(process.stdin.isTTY);
let pipedLines = [];
let pipedIdx = 0;
if (!isTTY) {
  try { pipedLines = readFileSync(0, 'utf8').split(/\r?\n/); } catch { pipedLines = []; }
}
let rl = null;
if (isTTY) rl = createInterface({ input: process.stdin, output: process.stdout });

async function ask(q) {
  if (!isTTY) {
    process.stdout.write(q);
    const a = pipedLines[pipedIdx++] ?? '';
    if (a) process.stdout.write(a + '\n');
    return a.trim();
  }
  return new Promise((res) => rl.question(q, (a) => res(a.trim())));
}
function close() { if (rl) rl.close(); }

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'topic';
}

console.log('Welcome to your Personal Recommender setup.');
console.log('3 quick questions (or run with --skip to start with defaults).');
console.log('Everything stays on this machine; edit or delete any line later.\n');

if (existsSync(outPath) && !SKIP) {
  const again = await ask('profile.json already exists. Overwrite it? (y/N): ');
  if (again.toLowerCase() !== 'y') {
    console.log('Keeping the existing profile. Setup stopped — nothing changed.');
    close();
    process.exit(0);
  }
}

let city = 'Your City';
let tz = 'America/Chicago';
let areas = [{ label: 'General learning', weight: 0.5 }];
let formats = ['article', 'video'];
let minutesPerDay = 20;
let lenses = [{ id: 'self', label: 'Self', ageBand: null }];
let topics = [];
let modules = { familyLenses: false, ageFit: false, local: false };

if (!SKIP) {
  city = (await ask('1. Home city (city only, never a street address) [Your City]: ')) || 'Your City';
  tz = (await ask('   Timezone (IANA, e.g. America/Chicago) [America/Chicago]: ')) || 'America/Chicago';

  console.log('\n2. Interests — name 3 to 6, one per line, empty line to finish.');
  console.log('   Examples: "Machine learning papers", "Short video creation", "Chess", "Cooking".');
  console.log('   All start at weight 0.5 — tune them later in the Context Viewer or with the guide.');
  areas = [];
  while (areas.length < 6) {
    const name = await ask(`   Interest ${areas.length + 1} (or Enter to finish): `);
    if (!name) break;
    areas.push({ label: name, weight: 0.5 });
  }
  if (areas.length === 0) areas = [{ label: 'General learning', weight: 0.5 }];

  const fmt = await ask('\n3. Preferred formats — articles, videos, or both? [both]: ');
  if (/video/i.test(fmt) && !/article/i.test(fmt)) formats = ['video'];
  else if (/article/i.test(fmt) && !/video/i.test(fmt)) formats = ['article'];
  const mins = await ask('   Minutes per day you want to spend on the feed? [20]: ');
  const m = Number(mins);
  if (Number.isFinite(m) && m > 0) minutesPerDay = Math.min(120, Math.round(m));

  // Optional modules — off by default. Nothing here assumes an age,
  // a gender, parenthood, or any life stage.
  const household = await ask('\n4. Optional: household context? (age band / family lens, e.g. "8-9" for a child, or Enter to skip): ');
  if (household) {
    const kidTopic = await ask('   One interest for this family lens (e.g. Chess): ') || 'Chess';
    lenses.push({ id: 'family-1', label: 'Family lens 1', ageBand: household });
    topics.push({
      id: slug(kidTopic), label: kidTopic, area: 'Family', lens: 'family',
      longTermWeight: 0.5, shortTermWeight: 0, origin: 'seeded',
      source: 'Setup wizard', status: 'active', trend: 'stable',
      lastEngagedAt: null, shortExpiresAt: null, subInterests: [],
    });
    modules = { familyLenses: true, ageFit: true, local: false };
    console.log('   Family lens + age-fit filter enabled (optional module — turn off any time in config.json).');
  }
  const local = await ask('   Enable local context (nearby events, classes, store stock)? (y/N): ');
  if (local.toLowerCase() === 'y') {
    modules.local = true;
    console.log('   Local context enabled (optional module).');
  }
}

for (const a of areas) {
  topics.push({
    id: slug(a.label), label: a.label, area: a.label, lens: 'self',
    longTermWeight: a.weight, shortTermWeight: 0, origin: 'seeded',
    source: SKIP ? 'Setup wizard (defaults)' : 'Setup wizard', status: 'active', trend: 'stable',
    lastEngagedAt: null, shortExpiresAt: null, subInterests: [],
  });
}

const profile = {
  userId: 'user-001',
  version: 1,
  updatedAt: new Date().toISOString(),
  longTermText: `SEEDED — Seed profile v1 ${new Date().toISOString().slice(0, 10)} (setup wizard${SKIP ? ', defaults' : ''})`,
  lenses,
  local: { city, timezone: tz, venues: [] },
  topics,
  excludedTopics: [],
  preferences: { formats, minutesPerDay },
  modules,
  about: { interests: [], focusPoints: [], traits: [] },
};

writeFileSync(outPath, JSON.stringify(profile, null, 2));
console.log(`\nSaved ${outPath}`);
console.log(`Seeded ${topics.length} topic(s) across ${lenses.length} lens(es); formats: ${formats.join(', ')}; ${minutesPerDay} min/day.`);
console.log('Modules enabled: ' + (Object.entries(modules).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none (neutral defaults)'));
console.log('Next: run  node scripts/init.mjs  to generate your first feed automatically.');
close();
