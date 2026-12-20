"""Where the head is in every frame of a pose, measured from the art.

The face effects (lump, bump, angry, nosebleed) are drawn once over the standing frame. When a pose moves
the head (waving, sitting down, the bob of a step), the effect has to move with it or it floats off the
head. This finds the head of the standing frame in each pose frame (template match on the bare base body)
and prints the offsets as GDScript for scripts/avatar.gd (HEAD_AT), plus each pose's shift that puts its
feet back where the standing feet are (POSE_FEET).

python3 tools/head_offsets.py [--sheet out.png]   (the sheet draws the lump at the found spot on every frame)
"""
import sys
from PIL import Image

S = 'assets/sprites/'
POSES = [('wave', 'south'), ('sit', 'west'), ('walk', 'south'), ('walk', 'west')]
FX_DIR = {'south': 'south', 'west': 'west'}


def frames(path):
    im = Image.open(S + path).convert('RGBA')
    return [im.crop((i * 48, 0, i * 48 + 48, 64)) for i in range(im.width // 48)]


def head_box(fr):
    """the standing frame's head: from the top of the body down to the narrowest row of the neck"""
    a = fr.getchannel('A')
    rows = [[x for x in range(48) if a.getpixel((x, y)) > 0] for y in range(64)]
    top = next(y for y in range(64) if rows[y])
    widths = [(max(r) - min(r) + 1) if r else 0 for r in rows]
    neck = min(range(top + 10, top + 24), key=lambda y: widths[y])
    xs = [x for y in range(top, neck) for x in rows[y]]
    return min(xs), top, max(xs) + 1, neck


def match(tpl, box, fr, rng=14):
    x0, y0, x1, y1 = box
    tp = tpl.load()
    fp = fr.load()
    best = None
    for dy in range(-rng, rng + 1):
        for dx in range(-rng, rng + 1):
            cost = 0
            for y in range(y0, y1):
                for x in range(x0, x1):
                    px, py = x + dx, y + dy
                    t = tp[x, y]
                    f = fp[px, py] if 0 <= px < 48 and 0 <= py < 64 else (0, 0, 0, 0)
                    if t[3] > 0:
                        cost += 765 if f[3] == 0 else abs(t[0] - f[0]) + abs(t[1] - f[1]) + abs(t[2] - f[2])
                    elif f[3] > 0:
                        cost += 120
            if best is None or cost < best[0]:
                best = (cost, dx, dy)
    return best[1], best[2]


def feet(fr):
    bb = fr.getbbox()
    a = fr.getchannel('A')
    xs = [x for y in range(bb[3] - 3, bb[3]) for x in range(48) if a.getpixel((x, y)) > 0]
    return (min(xs) + max(xs)) / 2.0, bb[3]


def main():
    head, shift, sheet_rows = {}, {}, []
    for sex in ['male', 'female']:
        for anim, d in POSES:
            idle = frames('characters/characters_base_%s_idle_%s.png' % (sex, FX_DIR[d]))[0]
            box = head_box(idle)
            fs = frames('characters/characters_base_%s_%s_%s.png' % (sex, anim, d))
            offs = [match(idle, box, f) for f in fs]
            head['%s_%s_%s' % (sex, anim, d)] = offs
            ix, iy = feet(idle)
            fx, fy = feet(fs[0])
            shift['%s_%s_%s' % (sex, anim, d)] = (round(ix - fx), iy - fy)
            sheet_rows.append((sex, anim, d, idle, fs, offs))
    print('const HEAD_AT := {')
    for k, v in head.items():
        print('\t"%s": [%s],' % (k, ', '.join('Vector2(%d, %d)' % o for o in v)))
    print('}')
    print('# feet of the first frame vs the standing feet (dx, dy):', shift)
    if '--sheet' in sys.argv:
        out_path = sys.argv[sys.argv.index('--sheet') + 1]
        lump = {d: Image.open(S + 'fx/fx_face_lump_%s.png' % d).convert('RGBA') for d in ['south', 'west']}
        w = max(len(r[4]) + 1 for r in sheet_rows) * 48
        out = Image.new('RGBA', (w, 64 * len(sheet_rows)), (200, 220, 240, 255))
        for i, (sex, anim, d, idle, fs, offs) in enumerate(sheet_rows):
            cells = [(idle, (0, 0))] + list(zip(fs, offs))
            for j, (f, o) in enumerate(cells):
                c = Image.new('RGBA', (48, 64), (0, 0, 0, 0))
                c.alpha_composite(f)
                l2 = Image.new('RGBA', (48, 64), (0, 0, 0, 0))
                l2.alpha_composite(lump[FX_DIR[d]], (max(0, o[0]), max(0, o[1])), (max(0, -o[0]), max(0, -o[1])))
                c.alpha_composite(l2)
                out.alpha_composite(c, (j * 48, i * 64))
        out.resize((out.width * 3, out.height * 3), Image.NEAREST).save(out_path)


main()
