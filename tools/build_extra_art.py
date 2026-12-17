"""Second batch of art. Everything here comes from PixelLab (pixen) images in
assets/sprites/_src_pixen/; this script only crops them and copies them into place
(no drawing in code)."""
from PIL import Image
R = 'assets/sprites/'
SRC = R + '_src_pixen/'
L = lambda p: Image.open(p).convert('RGBA')

def crop(im):
    return im.crop(im.getchannel('A').getbbox())

PUT = {
    'fx_fence': 'farm/farm_fence.png',
    'fx_pests': 'farm/farm_fx_pests.png',
    'fx_bobber': 'fish/fish_bobber.png',
    'fix_water': 'farm/farm_fx_water.png',
    'fix_toxin': 'farm/farm_fx_toxin.png',
    'fix_dirt': 'farm/farm_fx_dirt.png',
    'fix_joy_knob': 'ui/ui_joystick_knob_normal.png',
}
for src, dst in PUT.items():
    crop(L(SRC + src + '.png')).save(R + dst)
L(SRC + 'fix_joy_base.png').save(R + 'ui/ui_joystick_base_normal.png')   # keep the 56x56 square
L(SRC + 'fix_rod.png').save(R + 'items/item_fishing_rod.png')
bars = L(SRC + 'fix_bars.png')                                           # keep full height, trim sides
bb = bars.getchannel('A').getbbox()
bars.crop((bb[0], 0, bb[2], bars.height)).save(R + 'zones/zone_jail_bars.png')
print('ok')

# fishing minigame pieces (pixen): meter frame, green zone, marker; the line is the middle of a
# generated vertical line, turned sideways so Line2D can repeat it along the cast
for n in ('fish_meter', 'fish_zone', 'fish_marker'):
    crop(L(SRC + 'ui_%s.png' % n)).save(R + 'ui/ui_%s_normal.png' % n)
line = crop(L(SRC + 'ui_fish_line.png'))
line = line.crop((0, line.height // 2, line.width, line.height))     # straight part, below the hook
line = line.crop(line.getchannel('A').getbbox()).transpose(Image.ROTATE_90)
line.save(R + 'fish/fish_line.png')
print('fish ui', line.size)
