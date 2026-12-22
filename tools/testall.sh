#!/usr/bin/env bash
# Every automatic test of Life City in one go, before every deploy:
#   1. the server's own tests (economy, whitelist, friends, serving the game's files, bug reports) and that its item data
#      matches the game's
#   2. every game script loads without an error
#   3. every test scene of the game, offline (each system: farm, fishing, food, fights, jail, bank, taxi, poses...)
#   4. the online ones, each against a fresh local server: two real game clients meeting, O-X, clothes, friends
#      and chat, the same account on two devices, a phone coming back after its connection died, connections
#      that went quiet (page hidden, network lost) leaving the zone instead of standing there frozen, the bug
#      report form (pictures and all) as the team then sees it
# One line per test, then a summary; exit 1 if anything failed. Logs and screenshots stay for a look.
#   GODOT=<Godot 4.3 binary> WS_MODULE=<node_modules/ws/wrapper.mjs> tools/testall.sh [quick]
#   quick: leaves out the slow ones (the monkey test, the screenshot sets)
# Several of these can share the work, each in its own copy of the project: tools/testpar.sh (about 3 times as fast)
set -u
cd "$(dirname "$0")/.."
G=${GODOT:?set GODOT to the Godot 4.3 binary}
WS=${WS_MODULE:?set WS_MODULE to the ws package wrapper.mjs}
OUT=${OUT:-/tmp/citylife-tests}
PORT=${PORT:-8799}
QUICK=${1:-}
mkdir -p "$OUT"
# the scenes save their screenshots under user://shots (a fresh machine does not have it yet)
mkdir -p "${XDG_DATA_HOME:-$HOME/.local/share}/citylife/shots"
rm -f "$OUT"/*.log
pass=0; failed=()
t0=$(date +%s)

# a test passed when it ran to its end without a script error, an engine error or a failed check
# (the engine errors this machine always prints are not counted: no sound card, things still loaded at exit)
NOISE='status < 0" is true. Returning: ERR_CANT_OPEN|still in use at exit|Pages in use exist at exit'
verdict() {   # name exit-code log
  local n=$1 code=$2 log=$3 why=""
  grep -q "SCRIPT ERROR" "$log" && why="script error"
  grep -E "^(USER )?ERROR:" "$log" | grep -qvE "$NOISE" && why="${why:+$why, }engine error"
  grep -qE "^FAIL|[A-Z] FAIL" "$log" && why="${why:+$why, }failed checks"
  [ "$code" -eq 124 ] && why="${why:+$why, }timed out"
  [ -z "$why" ] && [ "$code" -ne 0 ] && why="exit $code"
  if [ -z "$why" ]; then pass=$((pass + 1)); printf '  ok    %s\n' "$n"
  else failed+=("$n"); printf '  FAIL  %-14s %s  (%s)\n' "$n" "$why" "$log"; fi
}
scene() {     # name [VAR=value ...]: one game test scene (AS=<label> before it: its line and log are named so)
  local n=$1 label=${AS:-$1}; shift
  env "$@" timeout "${T:-240}" xvfb-run -a -s "-screen 0 1280x1280x24" "$G" --path . --rendering-driver opengl3 \
    "res://tests/$n.tscn" > "$OUT/$label.log" 2>&1
  verdict "$label" $? "$OUT/$label.log"
}
server_up() { # [VAR=value ...]: a fresh local server (an empty database every time)
  server_down
  env WS_MODULE="$WS" GATE_OFF=1 BOTS="$OUT/bots.json" "$@" node --no-warnings tools/localserver.mjs "$PORT" > "$OUT/server.log" 2>&1 &
  SERVER=$!
  for _ in $(seq 50); do grep -q LOCALSERVER "$OUT/server.log" 2>/dev/null && return 0; sleep 0.1; done
  echo "  the local server did not start: $OUT/server.log"; return 1
}
server_down() { [ -n "${SERVER:-}" ] && kill "$SERVER" 2>/dev/null; wait "${SERVER:-0}" 2>/dev/null; SERVER=""; pkill -f "socialseed.mjs" 2>/dev/null; true; }
trap server_down EXIT
URL=http://127.0.0.1:$PORT
TOKEN=$(printf 'c%.0s' $(seq 64))
# the bot players the online tests meet (test tokens, only ever valid on the local server)
node -e 'const n=["มะปราง","ต้นกล้า","Mint","Bank","ข้าวหอม","Nine","ใบเตย","Krit"];
  console.log(JSON.stringify(n.map((name,i)=>({name,token:String(i+1).padStart(2,"0").repeat(32)}))))' > "$OUT/bots.json"

# CLAIM=<dir> (tools/testpar.sh): the workers share the list, each test is run by the one that claims it first
claim() { [ -z "${CLAIM:-}" ] || mkdir "$CLAIM/$1" 2>/dev/null; }

server_part() {
echo "1. server"
for t in econtest wltest socialtest statictest apptest reporttest thundertest topuptest obtwipetest gifttest; do
  timeout 300 node --no-warnings "tools/$t.mjs" > "$OUT/$t.log" 2>&1
  verdict "$t" $? "$OUT/$t.log"
done
cp server/econ_data.js "$OUT/econ_data.before.js"
timeout 120 "$G" --headless --path . res://tests/econexport.tscn > "$OUT/econexport.log" 2>&1
if cmp -s server/econ_data.js "$OUT/econ_data.before.js"; then verdict econ_data 0 "$OUT/econexport.log"
else echo "FAIL the game's items, prices or rewards changed: server/econ_data.js was out of date (now rewritten, commit it)" >> "$OUT/econexport.log"
  verdict econ_data 1 "$OUT/econexport.log"; fi

echo "2. every game script loads"
scene loadall
}

scenes_part() {
echo "3. game systems (offline)"
SLOW="monkey shots postershots promoshot premiumshot systemshots"
LONG="emotewin btnaudit monkey fullscreenbtn systemshots shots waycheck edgewalk"      # first, so the workers end together
for f in $(for n in $LONG; do echo "tests/$n.tscn"; done) tests/*.tscn; do
  n=$(basename "$f" .tscn)
  case " loadall econexport adminicons online onlinecheck dressonline linkcheck oxonline socialui replaced keepalive reportform obtonline firstminutes oneset " in *" $n "*) continue;; esac
  [ -n "$QUICK" ] && case " $SLOW " in *" $n "*) continue;; esac
  [ -f "$OUT/$n.log" ] && continue        # done already (the long ones are listed twice)
  claim "$n" && scene "$n"
done
[ -z "$QUICK" ] && claim monkey_portrait && AS=monkey_portrait scene monkey PORTRAIT=1 SEED=11
}

online_part() {
echo "4. online (a fresh local server each)"
server_up && scene onlinecheck CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN
server_up && scene firstminutes CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN      # a new player's first minutes, the gift, what is new
server_up && scene oneset CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN             # one starter outfit, the look chosen at the checkpoint
server_up && scene dressonline CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN
server_up && scene replaced CITYLIFE_SERVER=$URL
server_up ADMIN=1 && scene reportform CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN     # the bug report form, read back as the team
server_up ADMIN=1 && scene obtonline CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN      # the open beta's mine and stocks, tried as the team
server_up && { timeout 60 env WS_MODULE="$WS" node --no-warnings tools/ghosttest.mjs "$URL" "$OUT/bots.json" > "$OUT/ghosttest.log" 2>&1; verdict ghosttest $? "$OUT/ghosttest.log"; }
# quiet connections leave the zone: the keepalive answered by Cloudflare, then by the zone itself
for mode in idletest idletest_self; do
  v=(ZONE_IDLE_MS=1500 ZONE_SWEEP_MS=500); [ $mode = idletest_self ] && v+=(NO_AUTORESPONSE=1)
  server_up "${v[@]}" && { timeout 60 env WS_MODULE="$WS" "${v[@]}" node --no-warnings tools/idletest.mjs "$URL" "$OUT/bots.json" > "$OUT/$mode.log" 2>&1; verdict $mode $? "$OUT/$mode.log"; }
done
server_up ZONE_IDLE_MS=6000 ZONE_SWEEP_MS=1000 && scene keepalive CITYLIFE_SERVER=$URL
for pair in online oxonline; do      # two game clients at once
  server_up || continue
  env CITYLIFE_SERVER=$URL CITYLIFE_ROLE=b timeout 240 xvfb-run -a -s "-screen 0 1280x1280x24" "$G" --path . \
    --rendering-driver opengl3 "res://tests/$pair.tscn" > "$OUT/${pair}_b.log" 2>&1 &
  B=$!
  scene "$pair" CITYLIFE_SERVER=$URL CITYLIFE_ROLE=a
  wait $B; verdict "${pair}_b" $? "$OUT/${pair}_b.log"
done
if server_up; then
  node --no-warnings tools/socialseed.mjs "$URL" "$OUT/bots.json" > "$OUT/socialseed.log" 2>&1 &
  for _ in $(seq 600); do grep -q "SEED READY" "$OUT/socialseed.log" 2>/dev/null && break; sleep 0.1; done
  scene socialui CITYLIFE_SERVER=$URL CITYLIFE_TOKEN=$TOKEN
fi
server_down
}

if [ -n "${CLAIM:-}" ]; then
  claim server && server_part
  claim online && online_part
  scenes_part
else
  server_part; scenes_part; online_part
fi

echo
echo "$pass passed, ${#failed[@]} failed, $(( $(date +%s) - t0 )) s   (logs and screenshots: $OUT, ~/.local/share/citylife/shots)"
[ ${#failed[@]} -eq 0 ] || { echo "failed: ${failed[*]}"; exit 1; }
