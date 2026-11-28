// init — one-command end-to-end setup for muse-personal-llm-recommender-skill.
//   node scripts/init.mjs [--skip | --wizard]
// Zero-question by default: with no flags it seeds neutral defaults and
// generates the first feed. --wizard asks the 3 setup questions instead
// (optional, post-install style). --skip is the same as the default.
// Does everything, in order:
//   1. Ensures config.json exists (copies config.example.json).
//   2. Seeds a neutral profile with defaults (or runs the setup wizard with --wizard).
//   3. Starts the reference server, waits for it to be healthy.
//   4. Generates the first feed automatically (zero-config: public RSS sources).
//   5. Prints the feed and stops the server.
// The first feed is ready within minutes of install. All messages in English.
import { spawn } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Zero-question by default: the wizard runs only when --wizard is passed.
// --skip (kept for compatibility) means the same as the default.
const WIZARD = process.argv.includes('--wizard');
const SKIP = !WIZARD;

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', ...opts });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('== muse-personal-llm-recommender-skill init ==');

if (!existsSync(join(root, 'config.json'))) {
  copyFileSync(join(root, 'config.example.json'), join(root, 'config.json'));
  console.log('Created config.json (defaults — edit any time, see config.md).');
}
if (!existsSync(join(root, 'profile.json'))) {
  if (WIZARD) {
    console.log('No profile yet — running the setup wizard (3 quick questions).');
  } else {
    console.log('No profile yet — seeding neutral defaults (no questions asked; run with --wizard to answer the setup questions instead).');
  }
  await run('node', [join(root, 'scripts', 'setup.mjs'), ...(SKIP ? ['--skip'] : [])]);
} else {
  console.log('profile.json found — keeping it.');
}

console.log('\nStarting the reference server to generate your first feed...');
const server = spawn('node', [join(root, 'deploy', 'server-skeleton', 'server.mjs')], { stdio: 'pipe' });
server.stdout.on('data', (d) => process.stdout.write('[server] ' + d));
server.stderr.on('data', (d) => process.stderr.write('[server] ' + d));

let healthy = false;
for (let i = 0; i < 20; i++) {
  await sleep(500);
  try {
    const r = await fetch('http://localhost:3000/health');
    if (r.ok) { healthy = true; break; }
  } catch { /* not up yet */ }
}
if (!healthy) {
  server.kill();
  console.error('ERROR: the reference server did not start. Run it manually: cd deploy/server-skeleton && npm start');
  process.exit(1);
}

try {
  const res = await fetch('http://localhost:3000/actions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'generateFeed', args: {} }),
  });
  const data = await res.json();
  const items = data?.feed?.items ?? [];
  console.log(`\nYour first feed is ready: ${items.length} item(s).`);
  items.slice(0, 10).forEach((it, i) => console.log(`  ${i + 1}. [${it.kind}] ${it.title}`));
  if (items.length === 0) {
    console.log('  (No items — the public sources may be unreachable from here. Check your network and run: node scripts/init.mjs)');
  }
  console.log('\nFeed saved locally. To keep using it: cd deploy/server-skeleton && npm start, then open http://localhost:3000');
  console.log('To customise: run  node scripts/guide.mjs  (guided suggestions) or apply a preset:  node scripts/apply-preset.mjs <name>');
} finally {
  server.kill();
}
