"""Add only the named characters from a fresh import manifest to src/assets/td/chars.json (the full re-import rewrites
other sheets — never commit that). python3 -I tools/merge_chars.py <new chars.json> key ..."""
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'src', 'assets', 'td', 'chars.json')
new = json.load(open(sys.argv[1])); old = json.load(open(P))
for k in sys.argv[2:]: old[k] = new[k]; print('merged', k)
json.dump(old, open(P, 'w'), indent=0)
