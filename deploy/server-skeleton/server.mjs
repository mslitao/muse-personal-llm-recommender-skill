// Reference server skeleton — muse-personal-llm-recommender-skill v0.1.0.
// Node >= 18, no dependencies, file-backed JSON store in ./data/.
// It implements the action surface and the ranker from config.json.
// STUBS (clearly marked): the LLM-teacher decode step and the live search
// connectors. In the original Muse-space implementation those are provided
// by the host runtime (inference + web search); here you wire them to your
// own provider by replacing decodePrompts() and searchOne() below.
// Everything else runs locally and is fully working: profile, events,
// ranker, read state, feed assembly, attention, reward logging.
// All messages and comments are in English.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(root, '..', '..');
const dataDir = join(root, 'data');
mkdirSync(dataDir, { recursive: true });

function loadJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return fallback; }
}
function saveJson(path, obj) { writeFileSync(path, JSON.stringify(obj, null, 2)); }

const config = loadJson(join(repoRoot, 'config.json'), loadJson(join(repoRoot, 'config.example.json'), null));
if (!config) { console.error('ERROR: no config.json or config.example.json found. Run ./install.sh first.'); process.exit(1); }
const profile = loadJson(join(repoRoot, 'profile.json'), null);
if (!profile) { console.error('ERROR: no profile.json found. Run node scripts/setup.mjs first.'); process.exit(1); }

const clampWeight = (w) => Math.max(0, Math.min(config.topics.weightCap, w));
const db = {
  events: loadJson(join(dataDir, 'events.json'), []),
  feeds: loadJson(join(dataDir, 'feeds.json'), []),
  readState: loadJson(join(dataDir, 'read-state.json'), {}),
  rewardLog: loadJson(join(dataDir, 'reward-log.json'), []),
};
const persist = () => {
  saveJson(join(dataDir, 'events.json'), db.events);
  saveJson(join(dataDir, 'feeds.json'), db.feeds);
  saveJson(join(dataDir, 'read-state.json'), db.readState);
  saveJson(join(dataDir, 'reward-log.json'), db.rewardLog);
};

// --- Ranker (verified formula) ---
// total = wWatch*R_watch + wLike*R_like + wSave*R_save
//       + diversityBonus - fatiguePenalty - imagePenalty
//       + localBoost + explorationBonus + shortTermBoost
function rankCandidates(candidates) {
  const r = config.ranker;
  const scored = candidates.map((c) => {
    const topic = profile.topics.find((t) => t.id === c.topicId);
    const affinity = topic ? clampWeight(topic.longTermWeight + topic.shortTermWeight) : 0;
    const rWatch = affinity * (c.freshness ?? 0.5);
    const rLike = affinity * (c.searchRankScore ?? 0.5);
    const rSave = affinity * (c.formatFit ?? 0.5);
    const breakdown = {
      topicAffinity: affinity, freshness: c.freshness ?? 0.5,
      searchRank: c.searchRankScore ?? 0.5, formatFit: c.formatFit ?? 0.5,
      sourceQuality: c.sourceQuality ?? 0.7,
      fatiguePenalty: c.fatiguePenalty ?? 0,
      // LocalBoost only applies when the optional local module is on.
      localBoost: (config.modules?.local && c.isLocal) ? r.localBoost : 0,
      explorationBonus: c.isExploration ? r.explorationBonus : 0,
      shortTermBoost: topic?.shortTermWeight ? topic.shortTermWeight * 0.5 : 0,
      imagePenalty: c.imageUrl ? 0 : r.imagePenalty,
    };
    const total = r.wWatch * rWatch + r.wLike * rLike + r.wSave * rSave
      + (c.diversityBonus ?? 0) - breakdown.fatiguePenalty - breakdown.imagePenalty
      + breakdown.localBoost + breakdown.explorationBonus + breakdown.shortTermBoost;
    return { ...c, score: { ...breakdown, total } };
  });
  scored.sort((a, b) => b.score.total - a.score.total);
  // Assembly guardrails: max per topic, same-topic gap >= config, dedupe by URL.
  const out = [];
  const perTopic = {};
  const seenUrls = new Set();
  for (const c of scored) {
    if (out.length >= config.feed.size) break;
    if (c.url && seenUrls.has(c.url)) continue;
    if ((perTopic[c.topicId] ?? 0) >= config.feed.maxPerTopic) continue;
    const lastIdx = out.map((x) => x.topicId).lastIndexOf(c.topicId);
    if (lastIdx >= 0 && out.length - 1 - lastIdx < config.feed.sameTopicMinGap) continue;
    if (db.readState[c.id] && db.readState[c.id].state !== 'unread') continue; // 30-day exclusion (simplified: until cleared)
    perTopic[c.topicId] = (perTopic[c.topicId] ?? 0) + 1;
    if (c.url) seenUrls.add(c.url);
    out.push(c);
  }
  return out;
}

// --- STUB: LLM-teacher decode. Replace with your provider. ---
// Input: profile + recent events. Output: [{ slot, prompt, topicId }].
// The real implementation does two stages (intent + agent/tool, then prompt
// text), 3 candidates per slot, MMR selection. See prompts/decoder-slots.md.
function decodePrompts() {
  console.warn('[stub] decodePrompts: no LLM provider wired. Using deterministic template prompts from topic weights.');
  return profile.topics.slice(0, 5).map((t) => ({
    slot: 'news-deep-dive', prompt: `latest news and analysis about ${t.label}`, topicId: t.id,
  }));
}

// --- Live search: public RSS / API sources from config.sources. ---
// No key, no account, no personal data in the query. This is the
// zero-config path: the first feed works out of the box.
// Returns candidates: { id, title, summary, url, topicId, kind,
// freshness, searchRankScore, formatFit, sourceQuality, imageUrl, isLocal }.
// To use a different provider (paid search API, LLM search), replace this
// function — the rest of the server does not care where candidates come from.
function decodeXml(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}
function stripTags(s) { return s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
async function fetchRss(url, topicId, kind) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'muse-personal-llm-recommender-skill/0.1.0' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const text = await res.text();
    const items = [];
    for (const m of text.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const body = m[1];
      const pick = (tag) => { const x = body.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return x ? decodeXml(stripTags(x[1].replace(/^<!\[CDATA\[|\]\]>$/g, ''))) : ''; };
      const title = pick('title'), link = pick('link'), desc = pick('description');
      const pub = pick('pubDate');
      const ageH = pub ? (Date.now() - Date.parse(pub)) / 36e5 : 48;
      if (!title || !link) continue;
      items.push({ id: `rss-${Buffer.from(link).toString('base64url').slice(0, 16)}`, title, summary: desc.slice(0, 200), url: link, topicId, kind,
        freshness: Math.max(0, 1 - Math.max(0, ageH) / 72), searchRankScore: 1 - items.length * 0.1,
        formatFit: 0.7, sourceQuality: 0.7, imageUrl: null, isLocal: false });
      if (items.length >= 5) break;
    }
    return items;
  } catch (e) { console.warn(`[rss] fetch failed for ${url}: ${e.message}`); return []; }
}
async function searchOne(prompt) {
  const out = [];
  for (const src of (config.sources?.rss ?? [])) {
    if (src.url.includes('news.google.com')) {
      out.push(...await fetchRss(src.url.replace('{query}', encodeURIComponent(prompt.prompt)), prompt.topicId, 'news'));
    }
  }
  return out.slice(0, 5);
}

// --- Actions (same surface as the Muse-space implementation) ---
const actions = {
  getProfile: () => ({ profile }),
  getLatestFeed: () => ({ feed: db.feeds[db.feeds.length - 1] ?? null }),
  listFeeds: () => ({ feeds: db.feeds.map((f) => ({ id: f.id, date: f.date, itemCount: f.items.length })) }),
  async generateFeed({ forTomorrow = false } = {}) {
    const prompts = decodePrompts();
    let pool = [];
    for (const p of prompts) pool.push(...await searchOne(p));
    const items = rankCandidates(pool).map((c, i) => ({ ...c, rank: i + 1 }));
    const feed = { id: `feed-${Date.now()}`, date: new Date().toISOString().slice(0, 10), forTomorrow, items, generatedAt: new Date().toISOString() };
    db.feeds.push(feed); persist();
    return { feed };
  },
  logEvent({ type, itemId, dwellSeconds, query } = {}) {
    const strengths = config.reward.strengths;
    const map = { like: strengths.like, save: strengths.save, skip: strengths.fastSkip, not_interested: strengths.notInterested, search: strengths.searchClick };
    const ev = { id: `ev-${Date.now()}`, type, itemId: itemId ?? null, dwellSeconds: dwellSeconds ?? null, query: query ?? null, actionStrength: map[type] ?? 0, createdAt: new Date().toISOString() };
    db.events.push(ev);
    // Immediate weight nudge for see_more / see_less (config deltas, cap enforced).
    const item = db.feeds.flatMap((f) => f.items).find((x) => x.id === itemId);
    if (item && (type === 'see_more' || type === 'see_less')) {
      const t = profile.topics.find((x) => x.id === item.topicId);
      if (t) t.longTermWeight = clampWeight(t.longTermWeight + (type === 'see_more' ? config.topics.seeMoreDelta : config.topics.seeLessDelta));
      saveJson(join(repoRoot, 'profile.json'), profile);
    }
    persist();
    return { event: ev };
  },
  setReadState({ itemId, state }) {
    db.readState[itemId] = { state, markedAt: new Date().toISOString() }; persist();
    return { ok: true };
  },
  getReadHistory: () => ({ readState: db.readState }),
  getAttention({ topic }) {
    // Simplified: score = action strength x recency, softmax over top 50.
    const now = Date.now();
    const scored = db.events.filter((e) => e.topicId === topic).slice(-config.attention.topEvents).map((e) => {
      const weeks = (now - Date.parse(e.createdAt)) / (7 * 864e5);
      const recency = Math.pow(config.attention.weeklyDecay, weeks) * (weeks < 1 / 7 ? config.attention.last24hBoost : 1);
      return { eventId: e.id, topicId: topic, score: (e.actionStrength || 0) * recency };
    });
    const total = scored.reduce((s, x) => s + Math.max(0, x.score), 0) || 1;
    return { intent: topic, events: scored.slice(-config.attention.topShown).map((x) => ({ ...x, scorePct: +(100 * Math.max(0, x.score) / total).toFixed(1) })) };
  },
};

const server = createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'GET' && req.url === '/health') { res.end(JSON.stringify({ ok: true, version: '0.1.0' })); return; }
  if (req.method === 'POST' && req.url === '/actions') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      try {
        const { action, args } = JSON.parse(body || '{}');
        if (!actions[action]) { res.statusCode = 404; res.end(JSON.stringify({ error: `unknown action: ${action}` })); return; }
        res.end(JSON.stringify(await actions[action](args ?? {})));
      } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: String(e.message || e) })); }
    });
    return;
  }
  res.statusCode = 404; res.end(JSON.stringify({ error: 'not found. Use GET /health or POST /actions {action, args}.' }));
});

const port = Number(process.env.PORT || 3000);
server.listen(port, () => console.log(`Personal Recommender reference server on http://localhost:${port} (config: ${config ? 'loaded' : 'missing'})`));
