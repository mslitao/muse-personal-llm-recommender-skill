// guide — guided customisation for muse-personal-llm-recommender-skill.
//   node scripts/guide.mjs
// Reads your profile + local events, proposes changes in plain language,
// and applies only the ones you accept. For users who do not know how to
// customise: it suggests, you say yes or no, one tap each.
// Proposals: "You seem to like X — want more of it?" (raise a weight),
// "You keep skipping Y — want less of it?", "Try preset Z?", and
// "Turn on the local module?" when local topics are missing.
// All messages in English. Nothing is applied without a yes.
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isTTY = Boolean(process.stdin.isTTY);
let pipedLines = [];
let pipedIdx = 0;
if (!isTTY) { try { pipedLines = readFileSync(0, 'utf8').split(/\r?\n/); } catch { pipedLines = []; } }
let rl = null;
if (isTTY) rl = createInterface({ input: process.stdin, output: process.stdout });
async function ask(q) {
  if (!isTTY) { process.stdout.write(q); const a = pipedLines[pipedIdx++] ?? ''; if (a) process.stdout.write(a + '\n'); return a.trim(); }
  return new Promise((res) => rl.question(q, (a) => res(a.trim())));
}
const clamp = (w) => Math.max(0, Math.min(0.7, w));

const profilePath = join(root, 'profile.json');
if (!existsSync(profilePath)) {
  console.error('ERROR: no profile.json found. Run node scripts/setup.mjs first.');
  process.exit(1);
}
const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
const dataDir = join(root, 'deploy', 'server-skeleton', 'data');
const events = existsSync(join(dataDir, 'events.json')) ? JSON.parse(readFileSync(join(dataDir, 'events.json'), 'utf8')) : [];

console.log('Guided customisation — I will suggest changes, you say yes or no.\n');

const proposals = [];
// 1. Topics with the most likes/saves -> "want more of it?"
const liked = {};
for (const e of events) {
  if (e.type === 'like' || e.type === 'save') liked[e.topicId] = (liked[e.topicId] ?? 0) + 1;
}
for (const [topicId, n] of Object.entries(liked).sort((a, b) => b[1] - a[1]).slice(0, 3)) {
  const t = profile.topics.find((x) => x.id === topicId);
  if (t && t.longTermWeight < 0.7) {
    proposals.push({
      text: `You seem to like "${t.label}" (${n} like/save${n > 1 ? 's' : ''}) — want more of it in your feed? (raises weight ${t.longTermWeight.toFixed(2)} -> ${clamp(t.longTermWeight + 0.1).toFixed(2)})`,
      apply: () => { t.longTermWeight = clamp(t.longTermWeight + 0.1); },
    });
  }
}
// 2. Topics with the most skips -> "want less of it?"
const skipped = {};
for (const e of events) {
  if (e.type === 'skip' || e.type === 'not_interested') skipped[e.topicId] = (skipped[e.topicId] ?? 0) + 1;
}
for (const [topicId, n] of Object.entries(skipped).sort((a, b) => b[1] - a[1]).slice(0, 2)) {
  const t = profile.topics.find((x) => x.id === topicId);
  if (t && t.longTermWeight > 0.1) {
    proposals.push({
      text: `You keep skipping "${t.label}" (${n} skip${n > 1 ? 's' : ''}) — want less of it? (lowers weight ${t.longTermWeight.toFixed(2)} -> ${clamp(t.longTermWeight - 0.1).toFixed(2)})`,
      apply: () => { t.longTermWeight = clamp(t.longTermWeight - 0.1); },
    });
  }
}
// 3. No events yet -> suggest a preset.
if (events.length === 0) {
  proposals.push({
    text: 'No engagement yet — want to try a preset pack to get started? (news-reader, video-creator, parent, student, fitness). I can apply one for you.',
    apply: async () => {
      const which = await ask('   Which preset? (news-reader / video-creator / parent / student / fitness): ');
      if (which) {
        const { spawnSync } = await import('node:child_process');
        spawnSync('node', [join(root, 'scripts', 'apply-preset.mjs'), which], { stdio: 'inherit' });
        return 'preset-applied';
      }
      return 'skipped';
    },
  });
}
// 4. Local module off and no local topics -> suggest it.
if (!profile.modules?.local) {
  proposals.push({
    text: 'Local context is off — want nearby events, classes, and store stock in your feed? (turns on the optional local module)',
    apply: () => {
      profile.modules = { ...(profile.modules ?? {}), local: true };
      const configPath = join(root, 'config.json');
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, 'utf8'));
        config.modules = { ...(config.modules ?? {}), local: true };
        writeFileSync(configPath, JSON.stringify(config, null, 2));
      }
    },
  });
}

if (proposals.length === 0) {
  console.log('Nothing to suggest right now — your feed looks balanced. Use it for a few days and run me again.');
} else {
  let applied = 0;
  for (const p of proposals) {
    const ans = await ask(p.text + ' (y/N): ');
    if (ans.toLowerCase() === 'y') {
      const r = await p.apply();
      if (r !== 'skipped') applied++;
      console.log('   Applied.');
    } else {
      console.log('   Skipped.');
    }
  }
  console.log(`\nDone — applied ${applied} of ${proposals.length} suggestion(s).`);
}
profile.updatedAt = new Date().toISOString();
writeFileSync(profilePath, JSON.stringify(profile, null, 2));
if (rl) rl.close();
