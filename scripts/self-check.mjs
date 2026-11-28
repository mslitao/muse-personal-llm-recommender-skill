// self-check — verify a Personal Recommender install, in plain language.
//   node scripts/self-check.mjs [--fix]
// Checks, in order:
//   1. SKILL.md is present.
//   2. config.json exists and parses as JSON (nightly job enabled).
//   3. profile.json exists, parses, and has at least 1 topic.
//   4. The reference server starts and answers GET /health.
//   5. A first feed exists (feeds.json) — or is generated on the spot.
// With --fix, any missing piece is repaired by re-running init with
// defaults (node scripts/init.mjs --skip), then the checks run again.
// Exit 0 when every check passes, 1 otherwise. All messages in English.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIX = process.argv.includes('--fix');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}
function readJson(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; }
}
function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runChecks() {
  results.length = 0;
  console.log('== Personal Recommender self-check ==\n');

  check('Skill file present (SKILL.md)', existsSync(join(root, 'SKILL.md')),
    existsSync(join(root, 'SKILL.md')) ? 'the playbook is installed' : 'SKILL.md is missing from the repo root');

  const config = existsSync(join(root, 'config.json')) ? readJson(join(root, 'config.json')) : null;
  check('Config present and valid (config.json)', config !== null,
    config ? `nightly job ${config.nightly?.enabled ? 'enabled' : 'disabled'}, feed size ${config.feed?.size ?? '?'}` : 'config.json is missing or not valid JSON — run ./install.sh');

  const profile = existsSync(join(root, 'profile.json')) ? readJson(join(root, 'profile.json')) : null;
  const topicCount = profile?.topics?.length ?? 0;
  check('Profile seeded (profile.json)', profile !== null && topicCount >= 1,
    profile ? `${topicCount} topic(s) seeded` : 'profile.json is missing — run node scripts/init.mjs --skip');

  // Reference server: start it, check /health, check for a feed.
  console.log('\nStarting the reference server to check health and the first feed...');
  const server = spawn('node', [join(root, 'deploy', 'server-skeleton', 'server.mjs')], { stdio: 'pipe' });
  server.stdout.on('data', () => {});
  server.stderr.on('data', () => {});
  let healthy = false;
  try {
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      try {
        const r = await fetch('http://localhost:3000/health');
        if (r.ok) { healthy = true; break; }
      } catch { /* not up yet */ }
    }
    check('Reference server answers (GET /health)', healthy,
      healthy ? 'server is up' : 'server did not start — check Node 18+ and that port 3000 is free');

    let feedCount = 0;
    let itemCount = 0;
    if (healthy) {
      const feeds = readJson(join(root, 'deploy', 'server-skeleton', 'data', 'feeds.json')) ?? [];
      feedCount = feeds.length;
      itemCount = feeds.reduce((n, f) => n + (f.items?.length ?? 0), 0);
      if (feedCount === 0) {
        console.log('No feed saved yet — generating the first feed now...');
        const res = await fetch('http://localhost:3000/actions', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'generateFeed', args: {} }),
        });
        const data = await res.json();
        itemCount = data?.feed?.items?.length ?? 0;
        feedCount = 1; // a feed was generated; the check below still requires >= 1 item
      }
    }
    check('First feed generated', feedCount >= 1 && itemCount >= 1,
      feedCount >= 1 ? `${itemCount} item(s) in the latest feed` : 'no feed yet — public sources may be unreachable; try again in a few minutes');
  } finally {
    server.kill();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    console.log('To fix automatically, run: node scripts/self-check.mjs --fix');
    console.log('Or re-run the zero-question install: ./install.sh');
  } else {
    console.log('Your Personal Recommender is ready. Open the feed and start swiping.');
  }
  return failed.length === 0;
}

let ok = await runChecks();
if (!ok && FIX) {
  console.log('\n--fix: repairing by re-running init with defaults (no questions)...\n');
  try {
    await run('node', [join(root, 'scripts', 'init.mjs'), '--skip']);
  } catch (e) {
    console.error(`Repair failed: ${e.message}`);
    process.exit(1);
  }
  console.log('');
  ok = await runChecks();
}
process.exit(ok ? 0 : 1);
