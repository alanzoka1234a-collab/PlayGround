#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project}"

if [[ "$(uname -s)" == Linux && -z "${DISPLAY:-}" ]]; then
  DISPLAY_FILE="${HOME:?}/.local/share/omgithub-playwright/display"
  if [[ -r "$DISPLAY_FILE" ]]; then
    DISPLAY=":$(/usr/bin/time -p cat "$DISPLAY_FILE")"
    export DISPLAY
  fi
fi

/usr/bin/time -p node scripts/capture.mjs
