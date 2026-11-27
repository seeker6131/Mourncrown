"""Facebook page promo set v2 (director 27 Nov): 1080x1350, Kanit, real game art, short plain captions (no hype)."""
FONT = '../fonts'
CSS = f"""
@font-face{{font-family:K;src:url({FONT}/Kanit-500.ttf);font-weight:500}}
@font-face{{font-family:K;src:url({FONT}/Kanit-700.ttf);font-weight:700}}
@font-face{{font-family:K;src:url({FONT}/Kanit-800.ttf);font-weight:800}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1350px;overflow:hidden;font-family:K,sans-serif;font-weight:500;color:#f3e6c4;background:#0b0810}}
.bg{{position:absolute;inset:0;background:url(a/cover.webp) center/cover;image-rendering:pixelated;opacity:.22}}
.bg2{{position:absolute;inset:0;background:linear-gradient(180deg,#0b0810cc 0%,#0b0810ee 40%,#0b0810 100%)}}
.wrap{{position:absolute;inset:0;padding:52px 56px 0}}
.brand{{font-family:Georgia,serif;font-weight:bold;font-size:30px;letter-spacing:7px;color:#ffe7a0;text-shadow:0 3px 0 #2a1408}}
.brand span{{font-family:K;font-size:20px;letter-spacing:2px;margin-left:12px;padding:3px 12px;border:2px solid #ffd84a;border-radius:8px;color:#ffd84a;vertical-align:4px}}
h1{{font-weight:800;font-size:68px;line-height:1.12;margin-top:14px;color:#fff3cf;text-shadow:0 4px 0 #3a1a08}}
h1 b{{color:#ffd84a;font-weight:800}}
.sub{{font-size:28px;color:#d8c8a8;margin-top:8px;line-height:1.35}}
.foot{{position:absolute;left:56px;right:56px;bottom:30px;display:flex;justify-content:space-between;align-items:center;font-size:24px;color:#c8b898}}
.foot b{{color:#ffd84a;font-weight:700}}
img.px{{image-rendering:pixelated}}
.card{{background:linear-gradient(180deg,#24191aee,#120c0eee);border:2px solid #7a5a32;border-radius:16px}}
.pts{{margin-top:22px;display:grid;gap:12px}}
.pt{{font-size:30px;line-height:1.35;padding:12px 20px 12px 22px;border-left:5px solid #ffd84a;background:#1a1214cc;border-radius:0 12px 12px 0}}
.pt b{{color:#ffd84a;font-weight:700}}
.lbl{{font-size:22px;color:#d8c8a8;text-align:center;margin-top:6px}}
.tag{{display:inline-block;font-size:18px;font-weight:700;padding:1px 10px;border-radius:8px;color:#1a0f06}}
"""
def page(n, title, sub, body):
    open(f'v2_{n}.html', 'w').write(f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="bg"></div><div class="bg2"></div>
<div class="wrap"><div class="brand">MOURNCROWN<span>OPEN BETA</span></div><h1>{title}</h1><div class="sub">{sub}</div>{body}</div>
<div class="foot"><span>🎮 เล่นฟรีบนเว็บ ไม่ต้องโหลด • มือถือ / คอม</span><b>mourncrown.pages.dev</b></div></body></html>""")
def pts(*xs): return '<div class="pts">' + ''.join(f'<div class="pt">{x}</div>' for x in xs) + '</div>'
def im(src, h, extra=''): return f'<img class="px" src="a/{src}" style="height:{h}px;{extra}">'

# 1 heroes — 4 lines x 5 forms
CL = [('sword', 'สายดาบ', ['hero', 'hr1', 'hr2', 'hr3', 'hr13']), ('archer', 'สายธนู', ['hero', 'hr4', 'hr5', 'hr6', 'hr14']),
      ('mage', 'สายเวท', ['hero', 'hr7', 'hr8', 'hr9', 'hr15']), ('cleric', 'สายผู้<br>พิทักษ์', ['hero', 'hr10', 'hr11', 'hr12', 'hr16'])]
rows = ''.join(f"""<div class="card" style="display:flex;align-items:flex-end;gap:6px;padding:10px 18px 10px">
<div style="width:120px;font-size:28px;line-height:1.15;font-weight:700;color:#ffd84a;align-self:center">{nm}</div>
{''.join(f'<div style="flex:1;display:flex;justify-content:center;align-items:flex-end;height:172px">{im(k + ".png", 96 + i * 18 if k != "hero" else 88)}</div>' for i, k in enumerate(ks))}</div>""" for _, nm, ks in CL)
page(1, 'ฮีโร่ <b>4 สายอาชีพ</b><br>เปลี่ยนร่างได้ <b>5 ร่าง</b>', 'เริ่มจากชาวบ้านธรรมดา เลือกสายเมื่อพร้อม แล้วค่อยๆ โตไปจนถึงร่างสุดท้าย',
     f'<div style="display:grid;gap:12px;margin-top:26px">{rows}</div>' + pts('แต่ละสายมี <b>สกิลโจมตี 4 ช่อง</b> + <b>สกิลติดตัว</b> ให้ลงแต้มเอง'))

# 2 lands
LANDS = [('ป่าเอลเดอร์โกรฟ', 'bs1', 'map_1'), ('ป่าผีสิง', 'bs2', 'map_11'), ('ดินแดนลาวา', 'bs3', 'map_21'), ('ภูเขาหิมะนิรันดร์', 'bs4', 'map_31'), ('คุกใต้ดินเหวลึก', 'bs5', 'map_41')]
tiles = ''.join(f"""<div class="card" style="position:relative;overflow:hidden;height:{300 if i == 0 else 190}px;{'grid-column:1/3' if i == 0 else ''}">
<img src="a/{m}.jpg" style="width:100%;height:100%;object-fit:cover">
<div style="position:absolute;inset:auto 0 0 0;padding:10px 16px;background:linear-gradient(0deg,#000d,#0000);display:flex;align-items:flex-end;justify-content:space-between">
<div><div style="font-size:19px;color:#ffd84a">ดินแดน {i + 1} • แผนที่ {i * 10 + 1}–{i * 10 + 10}</div><div style="font-size:28px;font-weight:700">{n}</div></div>
{im(b + '.png', 110 if i == 0 else 84, 'filter:drop-shadow(0 0 10px #ff4a2acc)')}</div></div>""" for i, (n, b, m) in enumerate(LANDS))
page(2, '<b>50 แผนที่</b> ใน 5 ดินแดนต้องสาป', 'เลเวลสูงขึ้น ไปได้ไกลขึ้น แต่ละดินแดนมีมอนและบอสของตัวเอง',
     f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:24px">{tiles}</div>' + pts('<b>มอนทอง</b> สุ่มเกิด เลือดหนา ของดีกว่า', '<b>บอสเร่ร่อน</b> สุ่มโผล่ตามแผนที่ ใครอยู่แถวนั้นช่วยกันตีได้'))

# 3 world boss
page(3, '<b>บอสโลก</b><br>ตัวเดียวทั้งเซิร์ฟ', 'ราชันย์มงกุฎไว้ทุกข์ — ทุกคนช่วยกันตีตัวเดียวกัน ล้มได้ก็ได้ด้วยกัน',
     f"""<div style="position:relative;height:610px;margin-top:6px;display:flex;justify-content:center;align-items:flex-end">
<div style="position:absolute;width:560px;height:340px;bottom:30px;background:radial-gradient(ellipse,#9a3aff55,#0000 70%)"></div>{im('bs7.png', 600, 'position:relative;filter:drop-shadow(0 0 24px #b05affaa)')}</div>"""
     + pts('ตีสะสมดาเมจ ได้รางวัล <b>ตามอันดับ</b> แบ่งตามช่วงเลเวล (มือใหม่ไม่ต้องแข่งกับคนเลเวลสูง)', 'ดาเมจถึงเป้าได้ <b>ของรางวัลระหว่างทาง</b> ทันที', 'ถ้าบอสล้ม ทุกคนที่ร่วมตีได้ <b>รางวัลปราบบอส</b> + คนตีปิดได้ฉายา'))

# 4 cave dungeon
page(4, '<b>ดันเจี้ยนถ้ำ</b> รายวัน', 'อุโมงค์มืดยาว คลื่นมอนดักรอเป็นช่วงๆ ยิ่งลึกยิ่งแรง',
     f"""<div class="card" style="margin-top:24px;overflow:hidden;height:620px;position:relative"><img class="px" src="a/cave.png" style="width:100%;height:100%;object-fit:cover">
<div style="position:absolute;right:18px;bottom:10px;display:flex;align-items:flex-end;gap:4px">{im('bs3.png', 200, 'filter:drop-shadow(0 0 12px #ff4a2a)')}</div></div>"""
     + pts('เข้าได้ <b>วันละ 2 รอบ</b> (VIP 3 รอบ) • จำกัดเวลา 8 นาที', 'ฝ่าคลื่นมอนไปจนสุดถ้ำ เจอ <b>บอส + ลูกน้อง 2 ตัว</b>', 'ผ่านแล้วเปิด <b>หีบสมบัติ</b> ลุ้นชิ้นส่วนชุดเซ็ต'))

# 5 guild
page(5, '<b>กิลด์</b> & กิลด์วอร์', 'รวมเพื่อนสร้างหมู่บ้านของตัวเอง แล้วไปบุกกิลด์อื่น',
     f"""<div style="display:grid;gap:12px;margin-top:24px"><div class="card" style="overflow:hidden;height:390px"><img src="a/guild_village.jpg" style="width:100%;height:100%;object-fit:cover"></div>
<div class="card" style="overflow:hidden;height:390px"><img src="a/war_crowd_1.jpg" style="width:100%;height:100%;object-fit:cover"></div></div>"""
     + pts('กิลด์ละ <b>10 คน</b> • ช่วยกันสร้าง/อัปอาคารในหมู่บ้านกิลด์', '<b>กิลด์วอร์</b> บุกปล้นหมู่บ้านกิลด์จริง ชิงอันดับประจำฤดูกาล'))

# 6 easy play + VIP (plain, no hype)
perks = ['EXP x1.5 • ทองจากมอน +30%', 'ดันเจี้ยนรายวัน 3 รอบ (ปกติ 2)', 'ตั้งค่า AUTO ละเอียด (เลือกเป้า, วงฟาร์ม, ตีบอสก่อน)', 'ซื้อยาได้ทุกที่ + ให้ระบบซื้อยาเองเมื่อหมด',
         'กระเป๋า +20 ช่อง • เดินเร็วขึ้น 15%', 'ลงขายตลาดได้ทุกที่ ไม่ต้องกลับหมู่บ้าน']
page(6, 'อยาก<b>เล่นสบาย</b><br>มี AUTO ให้ทุกคน', 'ไม่ต้องจิ้มทั้งวัน — แต่จะเล่นมือเองก็ได้ ไม่บังคับ',
     pts('<b>AUTO</b> ตีมอน เก็บของ กินยาเอง • ตายแล้วพากลับไปฟาร์มต่อ', '<b>ฟาร์มออฟไลน์</b> ปิดเกมแล้วฮีโร่ยังล่าต่อ (Lv15 ขึ้นไป)')
     + f"""<div class="card" style="margin-top:26px;padding:22px 26px;border-color:#ffd84a;background:linear-gradient(180deg,#2e2210ee,#140e08ee)">
<div style="font-size:34px;font-weight:800;color:#ffd84a">👑 VIP — ถ้าอยากสบายขึ้นอีกนิด</div>
<div style="display:grid;gap:6px;margin-top:12px">{''.join(f'<div style="font-size:26px">✔ {p}</div>' for p in perks)}</div>
<div style="display:flex;gap:12px;margin-top:16px">{''.join(f'<div class="card" style="flex:1;text-align:center;padding:8px;border-color:#ffd84a"><div style="font-size:24px">{d} วัน</div><div style="font-size:34px;font-weight:800;color:#ffd84a">฿{p}</div></div>' for d, p in [(3, 39), (7, 79), (15, 149)])}</div>
<div style="font-size:22px;color:#c8b898;margin-top:12px">ไม่มี VIP ก็เล่นได้ครบทุกระบบ • VIP ไม่ได้เพิ่มพลังโจมตี</div></div>""")

# 7 fashion
SK = ['sk_s_sl2', 'sk_s_lt2', 'sk_a_sl2', 'sk_a_lt2', 'sk_m_sl2', 'sk_m_lt2', 'sk_t_sl2', 'sk_t_lt2']
MT = [('mt_horse', 'ม้าศึก'), ('mt_wolf2', 'หมาป่าเงาจันทร์'), ('mt_bear2', 'หมีศึกเกราะเหล็ก'), ('mt_stag2', 'กวางวิญญาณ'), ('mt_panther2', 'เสือดำทมิฬ'), ('mt_dragon', 'มังกรเพลิง'), ('mt_gdragon2', 'มังกรทอง')]
WG = ['legend', 'l_hawk', 'l_fairy', 'l_bat', 'l_leaf', 'sl', 's_ice', 's_dragon', 's_moon', 's_gold', 's_naga', 'ltd', 'x_cosmos', 'x_fallen', 'x_garuda', 'x_time']
sec = lambda t, inner: f'<div class="card" style="padding:12px 16px 14px;margin-top:14px"><div style="font-size:28px;font-weight:700;color:#ffd84a">{t}</div>{inner}</div>'
page(7, 'แฟชั่น <b>สกิน • ปีก • สัตว์ขี่</b>', 'แต่งตัวไม่เพิ่มพลังเกินเหตุ — เน้นสวย โชว์ให้คนในแมพเห็น',
     sec('🎭 สกินฮีโร่ (8 แบบ)', f'<div style="display:flex;justify-content:space-between;align-items:flex-end;height:130px">{"".join(im(s + ".png", 118) for s in SK)}</div>')
     + sec('🪽 ปีก (16 แบบ)', f'<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin-top:6px">{"".join(f"<div style=\"display:flex;justify-content:center;align-items:center;height:76px;overflow:hidden\">{im(f'w_{w}.png', 60, 'max-width:110px;object-fit:contain')}</div>" for w in WG)}</div>')
     + sec('🐎 สัตว์ขี่ (7 แบบ)', f'<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:4px;margin-top:4px">{"".join(f"<div style=\"text-align:center\">{im(m + '.png', 104)}<div style=\"font-size:16px;color:#d8c8a8\">{n}</div></div>" for m, n in MT)}</div>')
     + sec('🐾 สัตว์เลี้ยง', f'<div style="display:flex;gap:40px;align-items:flex-end;margin-top:6px">{"".join(f"<div style=\"text-align:center\">{im(p + '.png', 120)}<div style=\"font-size:18px;color:#d8c8a8\">{n}</div></div>" for p, n in [("pet_cloud", "เมฆพายุ"), ("pet_fox", "จิ้งจอกวิญญาณ"), ("pet_snake", "งูน้อยนาคราช")])}</div>'))

# 8 rare gear
RC = {4: ('#ffa53a', 'Legend'), 5: ('#ff4a5a', 'SL')}
GEAR = [('sword5', 'ดาบอวสานคำสาป'), ('bow5', 'ธนูพายุสวรรค์'), ('staff5', 'คทาเหวนิรันดร์'), ('hammer5', 'ค้อนพสุธาแหลก'),
        ('helm5', 'มงกุฎเทพสวรรค์'), ('armor5', 'เกราะเทพสวรรค์'), ('boots5', 'รองเท้าปีกสวรรค์'), ('gem5', 'ดวงตาอรุณ'),
        ('sword4', 'ดาบรุ่งอรุณราชันย์'), ('bow4', 'ธนูวิหคเพลิง'), ('staff4', 'คทาดาราจักร'), ('hammer4', 'ค้อนสุริยะ')]
cells = ''.join(f"""<div style="text-align:center"><div style="height:118px;display:flex;align-items:center;justify-content:center;border-radius:14px;border:3px solid {RC[5 if i < 8 else 4][0]};
background:radial-gradient(circle,{RC[5 if i < 8 else 4][0]}44,#120c0e 70%);box-shadow:0 0 18px {RC[5 if i < 8 else 4][0]}66">{im('ic_' + ic + '.png', 84)}</div>
<div style="font-size:19px;margin-top:6px;line-height:1.2">{n}</div><span class="tag" style="background:{RC[5 if i < 8 else 4][0]};margin-top:4px">{RC[5 if i < 8 else 4][1]}</span></div>""" for i, (ic, n) in enumerate(GEAR))
page(8, 'ไอเท็ม<b>แรร์</b> & ชุดเซ็ต', 'ของดีหลุดจากมอนจริง บอส ดันเจี้ยน — ร้านเพชรไม่ขายอุปกรณ์',
     f'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px 14px;margin-top:26px">{cells}</div>'
     + pts('ระดับของ: Common → Uncommon → Rare → Super Rare → <b style="color:#ffa53a">Legend</b> → <b style="color:#ff4a5a">SL</b>',
           '<b>ชุดเซ็ต 5 แบบ</b> ตามบอสแต่ละดินแดน ใส่ครบได้โบนัส', '<b>ตีบวกได้ถึง +10</b> • ซื้อขายในตลาด / เทรดกับผู้เล่นได้'))
print('ok')
