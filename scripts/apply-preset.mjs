// apply-preset — one-tap preset apply for muse-personal-llm-recommender-skill.
//   node scripts/apply-preset.mjs <name> [--replace]
//   node scripts/apply-preset.mjs --list
// Merges a preset from presets/<name>.json into profile.json (adds its
// topics; --replace removes existing self-lens topics first) and applies
// its modules/preferences to profile.json and config.json.
// Presets are EXAMPLE starting points — edit them freely. All messages in English.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [name, ...flags] = process.argv.slice(2);
const REPLACE = flags.includes('--replace');

if (!name || name === '--list') {
  const list = readdirSync(join(root, 'presets')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
  console.log('Available presets: ' + list.join(', '));
  console.log('Usage: node scripts/apply-preset.mjs <name> [--replace]');
  process.exit(0);
}
const presetPath = join(root, 'presets', `${name}.json`);
if (!existsSync(presetPath)) {
  console.error(`ERROR: no preset named "${name}". Run with --list to see available presets.`);
  process.exit(1);
}
const profilePath = join(root, 'profile.json');
if (!existsSync(profilePath)) {
  console.error('ERROR: no profile.json found. Run node scripts/setup.mjs first.');
  process.exit(1);
}
const preset = JSON.parse(readFileSync(presetPath, 'utf8'));
const profile = JSON.parse(readFileSync(profilePath, 'utf8'));

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
if (REPLACE) profile.topics = profile.topics.filter((t) => t.lens !== 'self');
let added = 0;
for (const t of preset.topics ?? []) {
  const id = slug(t.label);
  if (profile.topics.some((x) => x.id === id)) continue;
  profile.topics.push({
    id, label: t.label, area: t.label, lens: t.lens ?? 'self',
    longTermWeight: Math.min(0.7, t.weight ?? 0.5), shortTermWeight: 0,
    origin: 'seeded', source: `Preset: ${preset.name}`, status: 'active',
    trend: 'stable', lastEngagedAt: null, shortExpiresAt: null, subInterests: [],
  });
  added++;
}
if (preset.formats || preset.minutesPerDay) {
  profile.preferences = {
    formats: preset.formats ?? profile.preferences?.formats ?? ['article', 'video'],
    minutesPerDay: preset.minutesPerDay ?? profile.preferences?.minutesPerDay ?? 20,
  };
}
if (preset.modules) {
  profile.modules = { ...(profile.modules ?? {}), ...preset.modules };
  const configPath = join(root, 'config.json');
  if (existsSync(configPath)) {
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.modules = { ...(config.modules ?? {}), ...preset.modules };
    writeFileSync(configPath, JSON.stringify(config, null, 2));
  }
}
profile.updatedAt = new Date().toISOString();
writeFileSync(profilePath, JSON.stringify(profile, null, 2));
console.log(`Applied preset "${preset.name}" (${preset.description})`);
console.log(`Added ${added} new topic(s). Modules now: ${JSON.stringify(profile.modules ?? {})}`);
console.log('Generate a fresh feed to see the change: node scripts/init.mjs');
