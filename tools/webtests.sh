#!/usr/bin/env bash
# The game's web page in a real browser (Chromium through Playwright, as a phone with touch and as a desktop),
# against the web build in build/cbt served by the local server. Run after every export, before a deploy:
#   - the screens shown when the game cannot start (no WebGL2, a game file cut short, a download that fails,
#     an http address), each with what to do in Thai and a button that works
#   - a browser that gets the server's answers gzipped: the game reads them and signs in
#   - the notice when the phone takes the game's graphics away mid-game (no English alert from the engine)
# One line per test, then a summary; exit 1 if anything failed. Screenshots and logs stay in OUT.
#   WS_MODULE=<node_modules/ws/wrapper.mjs> tools/webtests.sh
set -u
cd "$(dirname "$0")/.."
WS=${WS_MODULE:?set WS_MODULE to the ws package wrapper.mjs}
OUT=${OUT:-/tmp/citylife-web}
PORT=${PORT:-8797}
[ -f build/cbt/index.wasm ] || { echo "no web build in build/cbt: export it first"; exit 1; }
mkdir -p "$OUT"
rm -f "$OUT"/*.log "$OUT"/*.png
env WS_MODULE="$WS" GATE_OFF=1 STATIC=build/cbt node --no-warnings tools/localserver.mjs "$PORT" > "$OUT/server.log" 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
for _ in $(seq 50); do grep -q LOCALSERVER "$OUT/server.log" 2>/dev/null && break; sleep 0.1; done
export NODE_PATH=${NODE_PATH:-$(npm root -g)} PORT OUT
pass=0; failed=()
t0=$(date +%s)
run() {   # name script args...
  local n=$1; shift
  timeout 180 node "$@" > "$OUT/$n.log" 2>&1
  if grep -qE " PASS$" "$OUT/$n.log"; then pass=$((pass + 1)); printf '  ok    %s\n' "$n"
  else failed+=("$n"); printf '  FAIL  %-18s (%s)\n' "$n" "$OUT/$n.log"; fi
}
echo "web page (Chromium, phone and desktop)"
run nowebgl2_phone   tools/web/pagefail.js nowebgl2 mobile
run nowebgl2_desktop tools/web/pagefail.js nowebgl2 desktop
run cut_phone        tools/web/pagefail.js cut mobile
run cut_desktop      tools/web/pagefail.js cut desktop
run net_phone        tools/web/pagefail.js net mobile
run http_phone       tools/web/pagefail.js http mobile
run gzip_phone       tools/web/gzipcheck.js
run lost_portrait    tools/web/lostctx.js mobile
run lost_landscape   tools/web/lostctx.js landscape
run lost_desktop     tools/web/lostctx.js desktop
echo
echo "$pass passed, ${#failed[@]} failed ($(($(date +%s) - t0)) s)${failed:+: ${failed[*]}}"
[ ${#failed[@]} -eq 0 ]
