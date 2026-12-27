#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PROJECT_DIR
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (received: $PORT)." >&2
  exit 1
fi

if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci
  else
    /usr/bin/time -p npm install
  fi
else
  echo "No package.json; this static site has no external dependencies to install."
fi

/usr/bin/time -p node scripts/build-static.mjs

WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
export WEB_DIR
/usr/bin/time -p mkdir -p "$WEB_DIR"
/usr/bin/time -p node --input-type=module -e '
import { writeFile } from "node:fs/promises";
const project = process.env.PROJECT_DIR;
const directory = `${project}/dist`;
await writeFile(`${process.env.WEB_DIR}/deployment-output.json`, JSON.stringify({ project, directory }));
'
/usr/bin/time -p node scripts/serve-static.mjs
