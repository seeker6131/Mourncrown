extends Node
## Lists of characters and clothes, read from assets/manifest.json
## Registered as an autoload named Catalog

const SPRITES := "res://assets/sprites/"
const SLOTS := ["hair", "top", "bottom", "shoes", "hat", "glasses", "back", "bubble"]
const SLOT_TH := {"hair": "ผม", "top": "เสื้อ", "bottom": "ท่อนล่าง", "shoes": "รองเท้า", "hat": "หมวก", "glasses": "แว่นตา", "back": "ผ้าคลุม/ปีก", "bubble": "ฟองแชท"}
## slots that can be left empty
const OPTIONAL := ["hat", "glasses", "back", "bubble"]

## Thai names for each piece of clothing (anything missing falls back to the file name)
const ITEM_TH := {
	"hair_messy_brown": "ผมยุ่งสีน้ำตาล", "hair_bowlcut": "ผมทรงกะลา", "hair_spiky_blonde": "ผมตั้งสีทอง",
	"hair_slick_black": "ผมเสยดำ", "hair_silver_emo": "ผมเงินปิดตา", "hair_pigtails_brown": "ผมแกละ",
	"hair_long_black": "ผมยาวดำหน้าม้า", "hair_bob_pink": "ผมบ๊อบชมพู", "hair_ponytail_blonde": "หางม้าสีทอง",
	"top_tshirt_white": "เสื้อยืดขาว", "top_hoodie_yellow": "ฮู้ดเหลือง", "top_biker_black": "แจ็กเก็ตหนัง",
	"top_flannel_red": "เชิ้ตสก็อตแดง", "top_blazer_navy": "เบลเซอร์นักเรียน", "top_varsity_white": "แจ็กเก็ตวาร์ซิตี้",
	"top_hoodie_camo": "ฮู้ดลายพราง", "top_sweater_lavender": "สเวตเตอร์ม่วง", "top_hawaii_orange": "เชิ้ตฮาวาย",
	"top_swim_aloha": "เสื้อชายหาดลายดอกฟ้า", "top_swim_aloha_teal": "เสื้อชายหาดลายดอกเขียวน้ำทะเล",
	"bottom_swim_board": "กางเกงเซิร์ฟส้ม", "bottom_swim_board_blue": "กางเกงเซิร์ฟน้ำเงิน",
	"top_swim_tankini": "ชุดว่ายน้ำแทงกินีสีปะการัง", "top_swim_tankini_blue": "ชุดว่ายน้ำแทงกินีสีฟ้า",
	"bottom_swim_skirt": "กระโปรงว่ายน้ำสีปะการัง", "bottom_swim_skirt_blue": "กระโปรงว่ายน้ำสีฟ้า",
	"top_tuxedo_black": "ทักซิโด้", "top_royal_crimson": "เสื้อคลุมราชันย์แดงทอง", "top_starlight_navy": "ทักซิโด้ดวงดาว",
	"top_crystal_gown": "ชุดราตรีคริสตัล", "top_phoenix_gown": "ชุดราตรีฟีนิกซ์", "top_blouse_pink": "เสื้อชมพูคอบัว", "top_sailor_white": "ชุดกะลาสี",
	"top_sundress_yellow": "เดรสเหลือง", "top_crophoodie_black": "ฮู้ดครอปดำ", "top_cardigan_lavender": "คาร์ดิแกนม่วง",
	"top_eveningdress_red": "ชุดราตรีแดง", "top_denimjacket": "แจ็กเก็ตยีนส์", "top_frilly_pink": "เดรสระบายชมพู",
	"bottom_shorts_jeans": "ยีนส์ขาสั้น", "bottom_cargo_brown": "คาร์โก้น้ำตาล", "bottom_jeans_black": "ยีนส์ดำ",
	"bottom_chino_khaki": "ชิโน่กากี", "bottom_jogger_grey": "จ๊อกเกอร์เทา", "bottom_jeans_ripped": "ยีนส์ขาด",
	"bottom_suit_black": "กางเกงสูท", "bottom_skirt_blue": "กระโปรงจีบฟ้า", "bottom_skirt_black": "กระโปรงนักเรียน",
	"bottom_jeans_blue": "ยีนส์เอวสูง", "bottom_tennis_white": "กระโปรงเทนนิส", "bottom_jogger_pink": "จ๊อกเกอร์ชมพู",
	"bottom_plaid_brown": "กระโปรงสก็อต", "shoes_sneakers_red": "ผ้าใบแดง", "shoes_sneakers_white": "ผ้าใบขาว",
	"shoes_dress_black": "รองเท้าหนัง", "shoes_maryjane_red": "แมรี่เจนแดง", "shoes_sneakers_white_f": "ผ้าใบขาว",
	"shoes_boots_black": "บูทยาวดำ", "shoes_flats_pink": "บัลเลต์แฟลตชมพู",
	"hat_cap_red": "หมวกแก๊ปแดง", "hat_beanie_black": "บีนนี่ดำ", "hat_cowboy_brown": "หมวกคาวบอย", "hat_crown_gold": "มงกุฎทอง",
	"hat_beret_pink": "เบเร่ต์ชมพู", "hat_sunhat_straw": "หมวกสานริบบิ้น", "hat_catears_white": "ที่คาดหูแมว", "hat_flowercrown": "มงกุฎดอกไม้",
	"glasses_round_black": "แว่นกลมดำ", "glasses_sun_black": "แว่นกันแดดเท่", "glasses_star_yellow": "แว่นดาวปาร์ตี้",
	"glasses_round_gold": "แว่นกลมทอง", "glasses_heart_pink": "แว่นหัวใจชมพู", "glasses_cateye_white": "แว่นแคทอายขาว",
	"cape_hero_red": "ผ้าคลุมฮีโร่", "cape_wizard_blue": "เสื้อคลุมพ่อมด", "cape_princess_pink": "ผ้าคลุมเจ้าหญิง", "cape_fluffy_white": "เสื้อคลุมขนฟู",
	"wings_angel_white": "ปีกนางฟ้า", "wings_angel_white_f": "ปีกนางฟ้า", "wings_devil_black": "ปีกปีศาจดำ", "wings_devil_purple": "ปีกปีศาจม่วง",
	"wings_fairy_blue": "ปีกภูตฟ้า", "wings_fairy_pink": "ปีกภูตชมพู",
	"hair_silver_long": "ผมยาวสีเงิน", "hat_halo_crown": "มงกุฎวงแหวนเทวา", "top_holy_paladin": "เกราะอัศวินศักดิ์สิทธิ์",
	"wings_seraph_gold": "ปีกเทวดาทองคำ", "hair_starlight_wave": "ผมลอนแสงดาว", "hat_moon_tiara": "มงกุฎจันทรา",
	"top_moon_goddess": "ชุดเทพธิดาจันทรา", "wings_moon_butterfly": "ปีกผีเสื้อแสงจันทร์",
	"hair_hellfire": "ผมไฟนรก", "hat_demon_horns": "เขาจอมมาร", "top_demon_lord": "เกราะจอมมาร", "wings_shadow_dragon": "ปีกมังกรเงา",
	"hair_vampire_raven": "ผมยาวราชินีแวมไพร์", "hat_blood_tiara": "มงกุฎหนามโลหิต", "top_vampire_queen": "ชุดราชินีแวมไพร์",
	"wings_bat_queen": "ปีกค้างคาวราชินี",
	"top_xmas_santa": "โค้ตซานต้า", "bottom_xmas_santa": "กางเกงซานต้า", "hat_xmas_santa": "หมวกซานต้า",
	"top_xmas_dress": "เดรสคริสต์มาส", "bottom_xmas_skirt": "กระโปรงคริสต์มาส", "hat_xmas_beret": "เบเร่ต์คริสต์มาส",
}

## which slot a piece goes in, from its id (cape_* and wings_* share the back slot)
static func slot_of(id: String) -> String:
	var p := id.get_slice("_", 0)
	return "back" if p in ["cape", "wings"] else p   # bubble_* -> "bubble"

## recolour targets for hair and the starter top (index 0 = as drawn). Free at the checkpoint, sold in the salon later
const HAIR_TINTS := [Color(1, 1, 1), Color("#ff9ab4"), Color("#6f9ff0"), Color("#6fd6a0"), Color("#ffd85a"), Color("#8a8296"),
	Color("#3a3040"), Color("#c0603a"), Color("#e84a4a"), Color("#a070e0"), Color("#e8e4f0"), Color("#ff9a4a")]
const TOP_TINTS := [Color(1, 1, 1), Color("#ff9ab4"), Color("#6f9ff0"), Color("#6fd6a0"), Color("#ffd85a"), Color("#a070e0"),
	Color("#e84a4a"), Color("#ff9a4a"), Color("#4a4a5a")]
## the pieces a new player can choose from at the checkpoint (free, not sold)
## premium pieces with a generated effect around the wearer (fx/fx_aura_<kind>.png, 8 looping frames side by side;
## any frame size: the feet are 10 px above the bottom of the frame, in the middle)
const AURA := {"top_royal_crimson": "gold", "top_starlight_navy": "gold", "top_crystal_gown": "gold", "top_phoenix_gown": "flame",
	"top_holy_paladin": "holy", "wings_seraph_gold": "holy", "top_moon_goddess": "moon", "wings_moon_butterfly": "moon",
	"top_demon_lord": "dark", "wings_shadow_dragon": "dark", "top_vampire_queen": "blood", "wings_bat_queen": "blood"}
## each aura's glow along the wearer's outline (assets/shaders/aura_rim.gdshader): the colour right on the outline,
## the fainter one a pixel further out, how fast it breathes. Thin on purpose: a crowded map stays readable
const AURA_RIM := {
	"gold": [Color(1.0, 0.93, 0.55, 0.85), Color(1.0, 0.72, 0.18, 0.5), 2.0],
	"flame": [Color(1.0, 0.78, 0.3, 0.9), Color(1.0, 0.32, 0.08, 0.55), 3.2],
	"holy": [Color(1.0, 0.97, 0.75, 0.95), Color(1.0, 0.8, 0.25, 0.6), 1.8],
	"moon": [Color(0.86, 0.93, 1.0, 0.9), Color(0.62, 0.52, 1.0, 0.6), 1.6],
	"dark": [Color(0.75, 0.12, 0.28, 0.95), Color(0.3, 0.05, 0.42, 0.75), 2.6],
	"blood": [Color(0.95, 0.1, 0.16, 0.95), Color(0.42, 0.0, 0.06, 0.75), 2.8],
}
## the luxury pieces the town's people (NPCs) never wear, so they stay special
const NPC_SKIP := ["hair_silver_long", "hat_halo_crown", "top_holy_paladin", "wings_seraph_gold", "hair_starlight_wave",
	"hat_moon_tiara", "top_moon_goddess", "wings_moon_butterfly", "hair_hellfire", "hat_demon_horns", "top_demon_lord",
	"wings_shadow_dragon", "hair_vampire_raven", "hat_blood_tiara", "top_vampire_queen", "wings_bat_queen",
	"top_xmas_santa", "bottom_xmas_santa", "hat_xmas_santa", "top_xmas_dress", "bottom_xmas_skirt", "hat_xmas_beret",
	# swimwear: on the island's people only (main.gd dresses them in it there)
	"top_swim_aloha", "top_swim_aloha_teal", "bottom_swim_board", "bottom_swim_board_blue",
	"top_swim_tankini", "top_swim_tankini_blue", "bottom_swim_skirt", "bottom_swim_skirt_blue"]
## hairstyles drawn in their own colours (flame tips, silver, lavender, red streaks): a hair colour picked at the salon
## does not dye them, or the design would be lost
const OWN_COLOUR_HAIR := ["hair_hellfire", "hair_silver_long", "hair_starlight_wave", "hair_vampire_raven"]

const STARTER := {
	"male": {"hair": ["hair_messy_brown", "hair_bowlcut", "hair_slick_black", "hair_spiky_blonde"], "top": ["top_tshirt_white", "top_hoodie_yellow", "top_flannel_red"]},
	"female": {"hair": ["hair_pigtails_brown", "hair_long_black", "hair_ponytail_blonde"], "top": ["top_blouse_pink", "top_sundress_yellow", "top_sailor_white"]},
}

var items := {"male": {}, "female": {}}  # sex -> slot -> Array[String]
## pieces drawn bigger than the body's 48x64 frame (wings spread wide, horns, a halo): id -> frame size in px. The feet
## are always in the middle across and 10 px above the bottom of the frame, as on the body (24, 54)
var frame := {}
## chat bubble styles (a fashion item too): id -> {name, margins, size, inside, particle}
var bubbles := {}
var _tex_cache := {}

var font: FontFile
var font_world: FontFile   # bold MSDF: names and chat bubbles stay sharp at any camera zoom and screen density

func _ready() -> void:
	# Noto Sans Thai (OFL): latin subset + thai subset as fallback. Set as the global fallback font
	# before any Label exists (web builds have no system font to fall back on)
	font = load("res://assets/fonts/noto-sans-thai-latin-400-normal.woff")
	font.fallbacks = [load("res://assets/fonts/noto-sans-thai-thai-400-normal.woff")]
	ThemeDB.fallback_font = font
	font_world = load("res://assets/fonts/noto-sans-thai-latin-700-normal.woff")
	font_world.fallbacks = [load("res://assets/fonts/noto-sans-thai-thai-700-normal.woff")]
	ThemeDB.fallback_font_size = 10
	ThemeDB.get_default_theme().default_font = font
	if ThemeDB.get_project_theme():
		ThemeDB.get_project_theme().default_font = font
	for sex in items:
		for s in SLOTS:
			items[sex][s] = []
	var f := FileAccess.open("res://assets/manifest.json", FileAccess.READ)
	if f == null:
		push_error("manifest.json not found")
		return
	var data = JSON.parse_string(f.get_as_text())
	for a in data["assets"]:
		var id: String = a.get("id", "")
		var layer: String = a.get("layer_of", "")
		if not id.ends_with("_idle") or not layer.begins_with("characters_base_"):
			continue
		var sex := "female" if layer.ends_with("female") else "male"
		var slot: String = a.get("slot", "")
		if slot in SLOTS:
			items[sex][slot].append(id.trim_suffix("_idle"))
			var fs: Array = a.get("frame_size", [48, 64])
			if int(fs[0]) != 48 or int(fs[1]) != 64:
				frame[id.trim_suffix("_idle")] = Vector2i(int(fs[0]), int(fs[1]))
	var bf := FileAccess.open("res://assets/bubbles.json", FileAccess.READ)
	if bf:
		bubbles = JSON.parse_string(bf.get_as_text())
	for sex in items:
		items[sex]["bubble"] = bubbles.keys()
		for s in SLOTS:
			items[sex][s].sort()

func item_name(id: String) -> String:
	if bubbles.has(id):
		return bubbles[id].name
	return ITEM_TH.get(id, id)

func default_outfit(sex: String) -> Dictionary:
	if sex == "female":
		return {"hair": "hair_pigtails_brown", "top": "top_blouse_pink", "bottom": "bottom_skirt_blue", "shoes": "shoes_maryjane_red"}
	return {"hair": "hair_messy_brown", "top": "top_tshirt_white", "bottom": "bottom_shorts_jeans", "shoes": "shoes_sneakers_red"}

## the same outfit on every device for the same rng seed (the shared NPCs)
func seeded_outfit(sex: String, rng: RandomNumberGenerator) -> Dictionary:
	var o := {}
	for s in SLOTS:
		var lst: Array = items[sex][s].filter(func(id): return not id in NPC_SKIP)
		var pick := rng.randi_range(0, maxi(0, lst.size() - 1))
		if lst.size() > 0 and (not s in OPTIONAL or rng.randf() < 0.3):
			o[s] = lst[pick]
	return o

func random_outfit(sex: String) -> Dictionary:
	var o := {}
	for s in SLOTS:
		var lst: Array = items[sex][s].filter(func(id): return not id in NPC_SKIP)
		if lst.size() > 0 and (not s in OPTIONAL or randf() < 0.3):
			o[s] = lst.pick_random()
	return o

func tex(path: String) -> Texture2D:
	if _tex_cache.has(path):
		return _tex_cache[path]
	var t: Texture2D = null
	if ResourceLoader.exists(path):
		t = load(path)
	_tex_cache[path] = t
	return t

func ui(name: String) -> Texture2D:
	return tex(SPRITES + "ui/" + name + ".png")


## A label over a character: bold MSDF font, smooth filtering (MSDF needs it), thick outline
func world_label(l: Label, size: int, color: String, outline: String, outline_px := 5) -> Label:
	l.add_theme_font_override("font", font_world)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", Color(color))
	if outline != "":
		l.add_theme_color_override("font_outline_color", Color(outline))
		l.add_theme_constant_override("outline_size", outline_px)
	l.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	return l
