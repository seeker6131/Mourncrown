"""Join the night tiles PixelLab made of a zone into its night picture (zones/zone_<z>_night.png).

Each zone's day picture (640x216, the plaza 1280x216) was given to PixelLab edit_image_pixen in overlapping
216x216 tiles (4 per 640 px, 8 for the plaza; x positions below) with the same night prompt (see
assets/generation_log.md). The tiles are kept in assets/sprites/_src_pixen/night/<z>_t<i>.png.
Here each tile only has its colours evened out to the picture so far (per channel mean / spread over the overlap)
and is joined along the cut where the two tiles differ least. Nothing is drawn.

Usage: python3 tools/night_stitch.py zone [zone...]
"""
import os
import sys
import numpy as np
from PIL import Image

T = 216
GLO, GHI = 0.85, 1.15          # how far a tile's colour spread may be stretched to match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZDIR = os.path.join(ROOT, "assets/sprites/zones")
SRC = os.path.join(ROOT, "assets/sprites/_src_pixen/night")


# immigration: the white building is one tile (x 344) so it is lit the same all over; the last tile is matched on
# the sky and the pavement only, and cut in the gap right of that building
TONE_ROWS = {('immigration', 3): np.r_[0:40, 196:216]}
SEAMWIN = {('immigration', 3): (553, 560)}
POS = {'immigration': [0, 141, 344, 424]}
def xs(w, z=''):
    if z in POS:
        return POS[z]
    n = 4 if w <= 640 else 8
    step = (w - T) / (n - 1)
    return [round(i * step) for i in range(n)]


def seam(diff):
    """diff: HxW cost; returns per-row column of a connected min-cost seam."""
    h, w = diff.shape
    cost = diff.copy()
    back = np.zeros((h, w), dtype=int)
    for y in range(1, h):
        for x in range(w):
            lo, hi = max(0, x - 1), min(w, x + 2)
            j = lo + int(np.argmin(cost[y - 1, lo:hi]))
            back[y, x] = j
            cost[y, x] += cost[y - 1, j]
    cols = np.zeros(h, dtype=int)
    cols[-1] = int(np.argmin(cost[-1]))
    for y in range(h - 1, 0, -1):
        cols[y - 1] = back[y, cols[y]]
    return cols


def stitch(z):
    day = Image.open(f"{ZDIR}/zone_{z}_main.png").convert("RGBA")
    w, h = day.size
    canvas = np.zeros((h, w, 4), dtype=np.float32)
    filled = 0
    for i, x in enumerate(xs(w, z)):
        t = np.asarray(Image.open(f"{SRC}/{z}_t{i}.png").convert("RGBA").resize((T, T), Image.NEAREST), dtype=np.float32)
        if i == 0:
            canvas[:, x:x + T] = t
            filled = x + T
            continue
        ov = filled - x  # overlap width
        a = canvas[:, x:filled, :3]
        b = t[:, :ov, :3]
        if (z, i) in TONE_ROWS:   # match on sky and pavement only (the buildings in the overlap differ too much)
            rows = TONE_ROWS[(z, i)]
            a, b = a[rows], b[rows]
        # tone match tile to canvas over the overlap (per channel gain/offset, gentle)
        for c in range(3):
            ma, sa = a[..., c].mean(), a[..., c].std() + 1e-3
            mb, sb = b[..., c].mean(), b[..., c].std() + 1e-3
            g = np.clip(sa / sb, GLO, GHI)
            t[..., c] = np.clip((t[..., c] - mb) * g + ma, 0, 255)
        a = canvas[:, x:filled, :3]
        b = t[:, :ov, :3]
        d = np.abs(a - b).sum(axis=2)
        # keep the seam away from the overlap edges
        m = max(4, ov // 6)
        if (z, i) in SEAMWIN:
            lo, hi = SEAMWIN[(z, i)]
            d[:, :lo - x] += 1e6
            d[:, hi - x:] += 1e6
        else:
            d[:, :m] += 1e6
            d[:, ov - m:] += 1e6
        cols = seam(d)
        for y in range(h):
            c0 = x + cols[y]
            canvas[y, c0:x + T] = t[y, cols[y]:]
        filled = x + T
    out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8), "RGBA")
    # night art must stay opaque like the day art
    alpha = np.asarray(day)[..., 3]
    arr = np.asarray(out).copy()
    arr[..., 3] = alpha
    night = Image.fromarray(arr, "RGBA")
    # PixelLab inpaint_image repairs made on the finished night picture, pasted back where they were cut from
    for name, at in PATCH.get(z, []):
        night.paste(Image.open(os.path.join(ROOT, "assets/sprites/_src_pixen", name)).convert("RGBA"), at)
    night.save(f"{ZDIR}/zone_{z}_night.png")
    print("stitched", z, w, h)


# the island's two middle loungers turned side-on (as in its day picture, see tools/build_island_art.py)
PATCH = {'island': [("island/island_night_beds_inpaint.png", (160, 0))]}


if __name__ == "__main__":
    for z in sys.argv[1:]:
        stitch(z)
