#!/usr/bin/env bash
# One-command install for muse-personal-llm-recommender-skill.
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/mslitao/muse-personal-llm-recommender-skill/main/install.sh | bash
#   or, from a local clone: ./install.sh
# What it does:
#   1. Checks for node >= 18.
#   2. Copies config.example.json -> config.json (if missing).
#   3. Runs the setup wizard (scripts/setup.mjs) unless --no-wizard is passed.
#   4. Installs the reference server dependencies and prints next steps.
# It never writes personal data anywhere except the local config.json /
# profile.json it creates in this directory. It does not push, publish,
# or send anything anywhere.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

echo "== muse-personal-llm-recommender-skill installer =="

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is not installed. Install Node.js 18 or newer from https://nodejs.org/ and run ./install.sh again."
  exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "ERROR: node $NODE_MAJOR is too old. Install Node.js 18 or newer and run ./install.sh again."
  exit 1
fi
echo "Node $(node --version) OK."

if [ ! -f config.json ]; then
  cp config.example.json config.json
  echo "Created config.json from config.example.json (defaults — edit it any time)."
else
  echo "config.json already exists — leaving it untouched."
fi

DID_INIT=0
if [ "${1:-}" != "--no-init" ]; then
  echo ""
  echo "Running init (setup wizard + first feed, end to end)..."
  node scripts/init.mjs
  DID_INIT=1
fi

if [ -d deploy/server-skeleton ]; then
  echo ""
  echo "Installing reference server dependencies..."
  (cd deploy/server-skeleton && npm install --no-audit --no-fund)
fi

echo ""
echo "Done. Next steps:"
if [ "$DID_INIT" = "1" ]; then
  echo "  1. Your first feed is already generated (init did it). Review it above."
else
  echo "  1. Init was skipped (--no-init). Run it when ready: node scripts/init.mjs"
fi
echo "  2. Review your profile: cat profile.json"
echo "  3. Start the reference server any time: cd deploy/server-skeleton && npm start"
echo "     then open http://localhost:3000"
echo "  4. Customise: node scripts/guide.mjs (guided suggestions) or"
echo "     node scripts/apply-preset.mjs <news-reader|video-creator|parent|student|fitness>"
echo "  5. Or install the skill only: copy SKILL.md into your Muse skills folder."
echo "  6. Use it for 7 days, then read SKILL.md > ML Scientist role before tuning anything."
