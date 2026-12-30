#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v rtk >/dev/null; then
  function rtk { command "$@"; }
fi
if rtk curl -fsS http://127.0.0.1:4868/api/status 2>/dev/null | rtk grep -q '"native"'; then
  rtk open http://127.0.0.1:4868
  exit 0
fi
if [[ ! -d node_modules ]]; then
  rtk npm ci --ignore-scripts --no-audit --no-fund
fi
if [[ ! -f dist/index.html || ! -x build/reader ]]; then
  rtk npm run build
fi
(rtk sleep 1 && rtk open http://127.0.0.1:4868) &
rtk node server.mjs
