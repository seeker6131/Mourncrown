#!/usr/bin/env bash
# The whole of tools/testall.sh, shared by several workers at the same time (about 10 minutes instead of 28). Each
# worker has its own copy of the project, its own saved games and its own local server, so they never touch each
# other's files. A test that failed is then run once more on its own: with every worker drawing on the same
# processor a test that waits for something can come up short, and that is said in the summary, never hidden.
#   GODOT=<Godot 4.3 binary> WS_MODULE=<node_modules/ws/wrapper.mjs> WORK=<an empty folder> [N=3] tools/testpar.sh
set -u
cd "$(dirname "$0")/.."
ROOT=$PWD
: "${GODOT:?set GODOT to the Godot 4.3 binary}" "${WS_MODULE:?set WS_MODULE to the ws package wrapper.mjs}" "${WORK:?set WORK to a folder for the copies}"
N=${N:-3}
RUN=$WORK/testpar
rm -rf "$RUN"; mkdir -p "$RUN/claim"
t0=$(date +%s)
copy() {   # worker
  mkdir -p "$RUN/$1/home"
  tar -C "$ROOT" --exclude=./.git --exclude=./build --exclude=./promo -cf - . | tar -C "$RUN/$1" -xf -
}
pids=()
for i in $(seq "$N"); do
  copy "$i"
  ( cd "$RUN/$i" && XDG_DATA_HOME=$RUN/$i/home OUT=$RUN/$i/out PORT=$((8830 + i)) CLAIM=$RUN/claim bash tools/testall.sh > "$RUN/$i.log" 2>&1 ) &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
grep -h "^  ok \|^  FAIL" "$RUN"/[0-9]*.log | sort -u
ran=$(grep -h "^  ok \|^  FAIL" "$RUN"/[0-9]*.log | wc -l)
failed=$(grep -h "^  FAIL" "$RUN"/[0-9]*.log | awk '{print $2}' | sort -u)
echo
echo "$ran tests by $N workers in $(($(date +%s) - t0)) s, failed: ${failed:-none}" | tr '\n' ' '; echo
bad=""
for n in $failed; do       # once more, alone (only the offline scenes: anything else is looked at by hand)
  if [ -f "tests/$n.tscn" ] && ! grep -q "CITYLIFE_SERVER" "tests/$n.gd"; then
    ( cd "$RUN/1" && XDG_DATA_HOME=$RUN/1/home timeout 240 xvfb-run -a -s "-screen 0 1280x1280x24" "$GODOT" --path . \
      --rendering-driver opengl3 "res://tests/$n.tscn" > "$RUN/again_$n.log" 2>&1 )
    if [ $? -eq 0 ] && ! grep -qE "SCRIPT ERROR|^FAIL|[A-Z] FAIL" "$RUN/again_$n.log"; then echo "  alone it passes: $n"; continue; fi
  fi
  bad="$bad $n"
done
echo "TESTPAR $([ -z "$bad" ] && echo PASS || echo "FAIL:$bad") ($ran tests, $(($(date +%s) - t0)) s)"
[ -z "$bad" ]
