extends Node
## Game state and rules (autoload "Game"): money, charm, friends, shops, farm, animals,
## fishing, lottery, jail and the game clock. Saved to user://save_v2.dat.
## Online (Net.online()) the server owns all of this: each change below is also sent as an action (Net.act)
## and the server's state (apply_server) replaces ours. Random events (pests, thieves, the lottery) are rolled
## on the server only.
## Every number lives here so it is easy to tune.

signal changed                    # money / storage / anything shown in the HUD changed
signal toast(text: String)        # short message for the player
signal farm_log(text: String)     # something happened at the farm (thief, animal...)
signal jail_changed
signal saved(d: Dictionary)       # after every save (the online save follows it)
signal faint_changed              # fainted from hunger / woke up

const SAVE_PATH := "user://save_v2.dat"

# ---------------------------------------------------------------- time
## game minutes per real second. 1.0 means 1 game hour = 1 real minute, 1 game day = 24 real minutes
var time_scale := 1.0
var minutes := 8.0 * 60.0          # game clock since day 1, 00:00

func day() -> int:
	return int(minutes / 1440.0) + 1

func clock_text() -> String:
	var m := int(minutes) % 1440
	return "วันที่ %d  %02d:%02d" % [day(), m / 60, m % 60]

# ---------------------------------------------------------------- items
## kind: seed / crop / tool / feed / med / product / fish / food / ticket
const ITEMS := {
	"seed_spinach": {"name": "เมล็ดผักบุ้ง", "kind": "seed", "buy": 15},
	"seed_tomato": {"name": "เมล็ดมะเขือเทศ", "kind": "seed", "buy": 30},
	"seed_carrot": {"name": "เมล็ดแครอท", "kind": "seed", "buy": 25},
	"seed_corn": {"name": "เมล็ดข้าวโพด", "kind": "seed", "buy": 35},
	"crop_spinach": {"name": "ผักบุ้ง (กก.)", "kind": "crop", "sell": 5, "food": 8},
	"crop_tomato": {"name": "มะเขือเทศ (กก.)", "kind": "crop", "sell": 10, "food": 12},
	"crop_carrot": {"name": "แครอท (กก.)", "kind": "crop", "sell": 8, "food": 10},
	"crop_corn": {"name": "ข้าวโพด (กก.)", "kind": "crop", "sell": 11, "food": 15},
	"pesticide": {"name": "ยาฆ่าแมลง", "kind": "tool", "buy": 15},
	"cleaner": {"name": "น้ำยาล้างสารพิษ/คอก", "kind": "tool", "buy": 12},
	"fertilizer": {"name": "ปุ๋ย (โตเร็วขึ้น)", "kind": "tool", "buy": 20},
	"feed_chicken": {"name": "อาหารไก่", "kind": "feed", "buy": 5},
	"feed_pig": {"name": "อาหารหมู", "kind": "feed", "buy": 20},
	"feed_cow": {"name": "หญ้าวัว", "kind": "feed", "buy": 25},
	"feed_dog": {"name": "อาหารสุนัข", "kind": "feed", "buy": 40},
	"medicine": {"name": "ยารักษาสัตว์", "kind": "med", "buy": 150},
	"egg": {"name": "ไข่ไก่", "kind": "product", "sell": 4, "food": 12},
	"milk": {"name": "นมวัว (ลิตร)", "kind": "product", "sell": 20, "food": 15},
	"bait": {"name": "เหยื่อตกปลา", "kind": "tool", "buy": 2},
	"rod": {"name": "เบ็ดตกปลา", "kind": "tool", "buy": 290},
	"fish_tilapia": {"name": "ปลานิล", "kind": "fish", "sell": 6, "food": 20},
	"fish_mackerel": {"name": "ปลาทู", "kind": "fish", "sell": 4, "food": 25},
	"fish_catfish": {"name": "ปลาดุก", "kind": "fish", "sell": 10, "food": 25},
	"fish_snapper": {"name": "ปลากะพงแดง", "kind": "fish", "sell": 35, "food": 35},
	"fish_goldfish": {"name": "ปลาทองยักษ์ (หายาก)", "kind": "fish", "sell": 250, "food": 40},
	"fish_junk_boot": {"name": "รองเท้าเก่าข้างเดียว", "kind": "fish", "sell": 1},
	"fish_junk_can": {"name": "กระป๋องน้ำอัดลม", "kind": "fish", "sell": 2},
	"fish_junk_bottle": {"name": "ขวดพลาสติก", "kind": "fish", "sell": 2},
	"fish_junk_paper": {"name": "ถุงขยะ", "kind": "fish", "sell": 1},
	# shop food: cheap = a little fuller, expensive = much fuller (bought into the bag, eaten from the bag)
	"food_candy": {"name": "ลูกอม", "kind": "food", "buy": 5, "sell": 2, "food": 3},
	"food_bread": {"name": "ขนมปังนุ่ม", "kind": "food", "buy": 25, "sell": 12, "food": 10},
	"food_banana_fried": {"name": "กล้วยทอด", "kind": "food", "buy": 20, "sell": 10, "food": 10},
	"food_meatball": {"name": "ลูกชิ้นปิ้ง", "kind": "food", "buy": 30, "sell": 15, "food": 13},
	"food_bubble_tea": {"name": "ชานมไข่มุก", "kind": "food", "buy": 45, "sell": 22, "food": 16},
	"food_icecream": {"name": "ไอศกรีมสองลูก", "kind": "food", "buy": 59, "sell": 29, "food": 18},
	"food_croissant": {"name": "ครัวซองต์", "kind": "food", "buy": 69, "sell": 34, "food": 22},
	"food_sticky_pork": {"name": "หมูปิ้งข้าวเหนียว", "kind": "food", "buy": 40, "sell": 20, "food": 28},
	"food_chicken_rice": {"name": "ข้าวมันไก่", "kind": "food", "buy": 55, "sell": 27, "food": 38},
	"food_pad_thai": {"name": "ผัดไทยกุ้งสด", "kind": "food", "buy": 90, "sell": 45, "food": 48},
	"food_cake": {"name": "เค้กสตรอว์เบอร์รี", "kind": "food", "buy": 95, "sell": 47, "food": 30},
	"food_pizza": {"name": "พิซซ่าถาด", "kind": "food", "buy": 299, "sell": 149, "food": 90},
	"food_steak": {"name": "สเต๊กจานใหญ่", "kind": "food", "buy": 259, "sell": 129, "food": 90},
	# the mine (the open beta): the pickaxe wears out after PICK_HITS swings; ores are sold at the mine shop
	"pickaxe": {"name": "อีเต้อขุดแร่", "kind": "tool", "buy": 220},
	"ore_stone": {"name": "ก้อนหิน", "kind": "ore", "sell": 1},
	"ore_coal": {"name": "ถ่านหิน", "kind": "ore", "sell": 2},
	"ore_copper": {"name": "แร่ทองแดง", "kind": "ore", "sell": 3},
	"ore_iron": {"name": "แร่เหล็ก", "kind": "ore", "sell": 5},
	"ore_silver": {"name": "แร่เงิน", "kind": "ore", "sell": 8},
	"ore_gold": {"name": "แร่ทองคำ", "kind": "ore", "sell": 15},
	"ore_gem": {"name": "เพชรดิบ (หายาก)", "kind": "ore", "sell": 150},
	# sea fish, caught only off the island's pier (FISH_SEA); sold like any other fish
	"fish_tuna": {"name": "ปลาทูน่า (หายาก)", "kind": "fish", "sell": 60, "food": 45},
	"fish_grouper": {"name": "ปลาเก๋าแดง", "kind": "fish", "sell": 30, "food": 35},
	"fish_parrot": {"name": "ปลานกแก้ว", "kind": "fish", "sell": 18, "food": 25},
	"fish_octopus": {"name": "หมึกสาย", "kind": "fish", "sell": 22, "food": 30},
}

func item_icon(id: String) -> Texture2D:
	if id == "rod":
		return Catalog.tex("res://assets/sprites/items/item_fishing_rod.png")
	return Catalog.tex("res://assets/sprites/items/item_%s.png" % id)

func item_name(id: String) -> String:
	return ITEMS.get(id, {}).get("name", id)

# ---------------------------------------------------------------- crops
## hours = game hours from seed to ready (with water), yield = harvest at 100% quality
const CROPS := {
	"spinach": {"name": "ผักบุ้ง", "hours": 10.0, "yield": 6},
	"tomato": {"name": "มะเขือเทศ", "hours": 18.0, "yield": 6},
	"carrot": {"name": "แครอท", "hours": 14.0, "yield": 6},
	"corn": {"name": "ข้าวโพด", "hours": 24.0, "yield": 7},
}
## prices: 1 coin is about 1 Thai baht (street food, market and shop prices in Thailand)
const PLOTS_START := 6
## crops grow 10-24 game hours: one watering lasts about 14 game hours, pests come to about 1 crop in 4
const WATER_DRAIN := 0.12
const PEST_CHANCE := 0.0003
const TOXIN_CHANCE := 0.00015
const PLOT_BASE := 1500
const PLOT_STEP := 750
## taxi fare by where you go (35-100, like a Bangkok meter from the city centre). Set by the destination only,
## so the fare does not depend on anything the player could fake
const TAXI_FARES := {"downtown": 35, "plaza": 40, "park": 55, "vip": 60, "hospital": 50, "suburb": 80, "fishing": 85, "farm": 95, "immigration": 100, "jail": 100, "mine": 110, "port": 90}
const PLOTS_MAX := 28
const STORAGE_MAX := 32000
const QUALITY_MIN_FULL := 10.0      # below this the harvest is only 1

# ---------------------------------------------------------------- animals
## an animal is worth its full price at a third of its life (pig ~2.7 h, cow ~4 h real time). Profit per pen slot is
## kept near a crop plot's (about 150 coins an hour) so a full pen is not an idle money printer
const ANIMALS := {
	"chicken": {"name": "ไก่", "slots": 1, "days": 7, "buy": 150, "sell": 120, "product": "egg", "per_hours": 4.0, "feed": "feed_chicken"},
	"pig": {"name": "หมู", "slots": 2, "days": 20, "buy": 1800, "sell": 3200, "product": "", "per_hours": 0.0, "feed": "feed_pig"},
	"cow": {"name": "วัว", "slots": 3, "days": 30, "buy": 15000, "sell": 17500, "product": "milk", "per_hours": 8.0, "feed": "feed_cow"},
	"dog": {"name": "สุนัขเฝ้าฟาร์ม", "slots": 1, "days": 30, "buy": 3000, "sell": 1000, "product": "", "per_hours": 0.0, "feed": "feed_dog"},
}
const PEN_SLOTS := 10

# ---------------------------------------------------------------- fishing
## a cast is about 15 s (bite after 8-18 s): about 8 coins a cast less 2 for bait, roughly 1,200-1,500 an hour of fishing
## (owner: money must not come too easily, or everyone buys every outfit and gets bored).
## "_snap" (the line breaks) and "_escape" (the fish wriggles off) catch nothing; the junk sells for next to nothing
const FISH_TABLE := [["fish_tilapia", 30], ["fish_mackerel", 20], ["fish_catfish", 10], ["fish_snapper", 4], ["fish_goldfish", 1],
	["fish_junk_boot", 5], ["fish_junk_can", 5], ["fish_junk_bottle", 4], ["fish_junk_paper", 3], ["_snap", 6], ["_escape", 12]]
## off the island's pier: bigger sea fish, about 11 coins a cast (half as much again as the town's pier) for
## those who came over in swimwear and paid the ferry
const FISH_SEA := [["fish_tuna", 2], ["fish_grouper", 6], ["fish_parrot", 12], ["fish_octopus", 10], ["fish_snapper", 6],
	["fish_mackerel", 22], ["fish_junk_boot", 4], ["fish_junk_can", 4], ["fish_junk_bottle", 4], ["_snap", 8], ["_escape", 15]]
## what the player hears for each funny outcome (one picked at random)
const FISH_LINES := {
	"_snap": ["เปรี๊ยะ! สายเบ็ดขาด ปลาพาเหยื่อไปเที่ยวแล้ว", "สายขาด! ตัวนี้ต้องใหญ่แน่ๆ (ปลอบใจตัวเอง)", "ฟึ่บ! สายขาด ปลาคงเข้ายิมมา"],
	"_escape": ["ปลาหลุด! ยังโบกครีบบ๊ายบายให้ด้วย", "เกือบได้แล้ว ปลาสะบัดหลุดแบบไม่เกรงใจ", "หลุดไปแล้ว... ปลาฉลาดกว่าเราอีก"],
	"fish_junk_boot": ["ได้รองเท้าข้างเดียว อีกข้างอยู่ไหนเนี่ย", "รองเท้าเก่า! ใครเดินตกน้ำไปเนี่ย"],
	"fish_junk_can": ["ได้กระป๋อง... อย่างน้อยก็รีไซเคิลได้", "กระป๋องน้ำอัดลม ไม่มีน้ำเหลือสักหยด"],
	"fish_junk_bottle": ["ได้ขวดพลาสติก ข้างในไม่มีจดหมายรักด้วย", "ขวดเปล่า! ทะเลสะอาดขึ้นนิดนึงละ"],
	"fish_junk_paper": ["ได้ถุงขยะ... ช่วยโลกไปหนึ่งถุง", "ถุงขยะ! ปลาคงไม่ชอบเลยเอามาคืน"],
}

# ---------------------------------------------------------------- clothes prices
## every piece's tier (SSSS best .. D) and price, from the owner's tier list (2026-12-18). D to A are sold for coins
## (the clothes shop, hair in the salon); S, SS and SSS for gold, the top-up money, only in the VIP boutique (2026-12-21:
## the dearest 99 gold, the rest lower). These are the defaults: the team sets each piece's tier, shop and price in
## the back office (price_over, from the server), and that is what the game and the server use.
## SSSS (2026-12-21): the luxury sets with wings and an aura, the top of the VIP boutique. SECRET: never sold, only
## given (the Christmas set for the closed beta's players, GIFT_XMAS)
const STYLE_ORDER := ["D", "C", "B", "A", "S", "SS", "SSS", "SSSS", "SECRET"]
const STYLE_TH := {"D": "เทียร์ D", "C": "เทียร์ C", "B": "เทียร์ B", "A": "เทียร์ A", "S": "เทียร์ S", "SS": "เทียร์ SS", "SSS": "เทียร์ SSS", "SSSS": "เทียร์ SSSS", "SECRET": "ชุดลับ Secret"}
const TIER_FASHION := {"D": 1, "C": 2, "B": 4, "A": 8, "S": 16, "SS": 30, "SSS": 50, "SSSS": 80, "SECRET": 50}
## the Christmas Secret set: given once by the server to everyone who applied for the closed beta (server/econ.js giftCbt)
const GIFT_XMAS := ["top_xmas_santa", "bottom_xmas_santa", "hat_xmas_santa", "top_xmas_dress", "bottom_xmas_skirt", "hat_xmas_beret"]
const PRICES := {
	"hair_bowlcut": ["C", "coins", 290],
	"hair_messy_brown": ["B", "coins", 890],
	"hair_slick_black": ["A", "coins", 1790],
	"hair_spiky_blonde": ["S", "gold", 29],
	"hair_silver_emo": ["S", "gold", 39],
	"hair_pigtails_brown": ["A", "coins", 2490],
	"hair_ponytail_blonde": ["S", "gold", 39],
	"hair_long_black": ["S", "gold", 39],
	"hair_bob_pink": ["SS", "gold", 59],
	"top_flannel_red": ["A", "coins", 2490],
	"top_tshirt_white": ["D", "coins", 49],
	"top_hoodie_yellow": ["B", "coins", 790],
	"top_sweater_lavender": ["A", "coins", 1690],
	"top_hoodie_camo": ["S", "gold", 39],
	"top_biker_black": ["S", "gold", 39],
	"top_hawaii_orange": ["A", "coins", 2490],
	"top_varsity_white": ["SS", "gold", 59],
	"top_blazer_navy": ["SSS", "gold", 89],
	"top_tuxedo_black": ["SS", "gold", 59],
	"top_royal_crimson": ["SSS", "gold", 99],
	"top_starlight_navy": ["SS", "gold", 69],
	"top_crophoodie_black": ["A", "coins", 2490],
	"top_cardigan_lavender": ["A", "coins", 1490],
	"top_sundress_yellow": ["S", "gold", 39],
	"top_blouse_pink": ["S", "gold", 29],
	"top_denimjacket": ["S", "gold", 29],
	"top_sailor_white": ["S", "gold", 29],
	"top_frilly_pink": ["SS", "gold", 59],
	"top_eveningdress_red": ["SSS", "gold", 89],
	"top_crystal_gown": ["SSS", "gold", 99],
	"top_phoenix_gown": ["SSS", "gold", 99],
	"bottom_shorts_jeans": ["D", "coins", 49],
	"bottom_jeans_black": ["D", "coins", 49],
	"bottom_cargo_brown": ["D", "coins", 149],
	"bottom_jogger_grey": ["D", "coins", 149],
	"bottom_chino_khaki": ["D", "coins", 149],
	"bottom_jeans_ripped": ["B", "coins", 790],
	"bottom_suit_black": ["A", "coins", 2190],
	"bottom_jeans_blue": ["A", "coins", 1490],
	"bottom_jogger_pink": ["A", "coins", 2490],
	"bottom_skirt_blue": ["S", "gold", 39],
	"bottom_plaid_brown": ["S", "gold", 39],
	"bottom_skirt_black": ["S", "gold", 39],
	"bottom_tennis_white": ["S", "gold", 39],
	"shoes_sneakers_red": ["C", "coins", 490],
	"shoes_sneakers_white": ["C", "coins", 490],
	"shoes_dress_black": ["B", "coins", 890],
	"shoes_flats_pink": ["A", "coins", 1990],
	"shoes_sneakers_white_f": ["C", "coins", 490],
	"shoes_maryjane_red": ["S", "gold", 39],
	"shoes_boots_black": ["S", "gold", 39],
	"hat_beanie_black": ["B", "coins", 1090],
	"hat_cap_red": ["A", "coins", 2290],
	"hat_cowboy_brown": ["S", "gold", 39],
	"hat_crown_gold": ["SS", "gold", 59],
	"hat_beret_pink": ["S", "gold", 39],
	"hat_sunhat_straw": ["S", "gold", 39],
	"hat_catears_white": ["SS", "gold", 59],
	"hat_flowercrown": ["SS", "gold", 59],
	"glasses_round_black": ["A", "coins", 2290],
	"glasses_sun_black": ["S", "gold", 39],
	"glasses_star_yellow": ["SS", "gold", 49],
	"glasses_cateye_white": ["SS", "gold", 49],
	"glasses_heart_pink": ["S", "gold", 39],
	"glasses_round_gold": ["A", "coins", 1990],
	"cape_hero_red": ["SS", "gold", 59],
	"cape_wizard_blue": ["SS", "gold", 59],
	"wings_fairy_blue": ["SSS", "gold", 99],
	"wings_angel_white": ["SSS", "gold", 99],
	"wings_devil_black": ["SSS", "gold", 99],
	"cape_fluffy_white": ["SSS", "gold", 99],
	"cape_princess_pink": ["SSS", "gold", 99],
	"wings_angel_white_f": ["SS", "gold", 69],
	"wings_fairy_pink": ["SSS", "gold", 99],
	"wings_devil_purple": ["SSS", "gold", 99],
	# the luxury sets (2026-12-21): SSS holy paladin (male) and moon goddess (female), SSSS demon lord and vampire queen
	"hair_silver_long": ["SSS", "gold", 99],
	"hat_halo_crown": ["SSS", "gold", 99],
	"top_holy_paladin": ["SSS", "gold", 149],
	"wings_seraph_gold": ["SSS", "gold", 149],
	"hair_starlight_wave": ["SSS", "gold", 99],
	"hat_moon_tiara": ["SSS", "gold", 99],
	"top_moon_goddess": ["SSS", "gold", 149],
	"wings_moon_butterfly": ["SSS", "gold", 149],
	"hair_hellfire": ["SSSS", "gold", 149],
	"hat_demon_horns": ["SSSS", "gold", 149],
	"top_demon_lord": ["SSSS", "gold", 249],
	"wings_shadow_dragon": ["SSSS", "gold", 249],
	"hair_vampire_raven": ["SSSS", "gold", 149],
	"hat_blood_tiara": ["SSSS", "gold", 149],
	"top_vampire_queen": ["SSSS", "gold", 249],
	"wings_bat_queen": ["SSSS", "gold", 249],
	# the Christmas Secret set: not sold (GIFT_XMAS)
	"top_xmas_santa": ["SECRET", "none", 0],
	"bottom_xmas_santa": ["SECRET", "none", 0],
	"hat_xmas_santa": ["SECRET", "none", 0],
	"top_xmas_dress": ["SECRET", "none", 0],
	"bottom_xmas_skirt": ["SECRET", "none", 0],
	"hat_xmas_beret": ["SECRET", "none", 0],
	"bubble_cloud": ["C", "coins", 390],
	"bubble_flower": ["B", "coins", 990],
	"bubble_ice": ["B", "coins", 990],
	"bubble_candy": ["B", "coins", 1090],
	"bubble_heart": ["B", "coins", 1190],
	"bubble_ocean": ["B", "coins", 1190],
	"bubble_star": ["S", "gold", 39],
	"bubble_flame": ["S", "gold", 39],
	"bubble_night": ["S", "gold", 39],
	"bubble_vip": ["SS", "gold", 69],
	# swimwear (2026-12-21): sold only in the swim shop at the port (SWIM_SHOP), for coins
	"top_swim_aloha": ["B", "coins", 890],
	"top_swim_aloha_teal": ["B", "coins", 890],
	"bottom_swim_board": ["C", "coins", 490],
	"bottom_swim_board_blue": ["C", "coins", 490],
	"top_swim_tankini": ["B", "coins", 890],
	"top_swim_tankini_blue": ["B", "coins", 890],
	"bottom_swim_skirt": ["C", "coins", 490],
	"bottom_swim_skirt_blue": ["C", "coins", 490],
}
const STYLE := PRICES        # older callers iterate the pieces through STYLE

## the team's settings from the back office, from the server (Net): id -> [tier, cur, amount].
## cur: "coins" (the clothes shop, hair in the salon), "gold" (the VIP boutique) or "none" (not sold)
var price_over := {}
var price_ver := -1.0             # which settings these are (the server says when they change)

func set_price_over(d: Dictionary, ver: float) -> void:
	var out := {}
	for id in d:
		var e = d[id]
		if e is Array and e.size() == 3 and str(e[0]) in STYLE_ORDER and str(e[1]) in ["coins", "gold", "none"]:
			out[str(id)] = [str(e[0]), str(e[1]), int(e[2])]
	price_over = out
	price_ver = ver
	changed.emit()

func style_of(id: String) -> String:
	if price_over.has(id):
		return price_over[id][0]
	return PRICES[id][0] if PRICES.has(id) else "D"

## sold for gold, the top-up money: in the VIP boutique only
func is_premium(id: String) -> bool:
	return item_price(id).cur == "gold"

## sold somewhere at all (the team can take a piece off sale)
func for_sale(id: String) -> bool:
	return item_price(id).cur != "none"

const TINT_PRICE := 499
## the VIP card: the only way into the VIP area (and its boutique), for life. 99 baht = 99 gold
const VIP_PASS_GOLD := 99

func item_price(id: String) -> Dictionary:
	if price_over.has(id):
		return {"cur": price_over[id][1], "amount": price_over[id][2]}
	if PRICES.has(id):
		return {"cur": PRICES[id][1], "amount": PRICES[id][2]}
	return {"cur": "coins", "amount": 199}

## the tiers that have something for sale in this money (and slots), cheapest tier first
func shop_tiers(cur: String, slots: Array) -> Array:
	var out := []
	for t in STYLE_ORDER:
		for sex in Catalog.items:
			for sl in slots:
				for id in Catalog.items[sex].get(sl, []):
					if style_of(id) == t and item_price(id).cur == cur and not t in out:
						out.append(t)
	return out

## fashion points of one piece: by its tier
func item_fashion(id: String) -> int:
	if id == "":
		return 0
	return TIER_FASHION.get(style_of(id), 1)

# ---------------------------------------------------------------- jail
const AGGRO_PER_FIGHT := 30.0       # each fight outside jail (4 fights in a row = jail)
const AGGRO_JAIL := 100.0           # reach this = sent to jail
const AGGRO_RELEASE := 40.0         # community service down to this = free to go
const AGGRO_PER_TRASH := 6.0        # one piece of trash picked up in jail
const AGGRO_FADE_PER_HOUR := 2.0    # calms down slowly outside jail
const BAIL_COINS := 5000
const BAIL_MAX := 20000              # bail grows with each fight in jail, up to this
const JAIL_FIGHT_SLOW := 0.5         # each fight in jail: trash counts 1 / (1 + 0.5 x fights)
## a fight leaves a lump on both heads; only the doctor takes it away (500-1000)
const BUMPS_MAX := 5
const TREAT_BASE := 500
const TREAT_STEP := 100
const TREAT_MAX := 1000
const HUNGER_PER_DAY := 100.0       # a full belly is empty after one game day
## hunger 0 = faint on the ground. Wake up by: a friend's snack, the ambulance (coins), or waiting
const FAINT_WAIT := 300.0           # real seconds lying down before waking up alone
const FAINT_WAKE_HUNGER := 15.0     # waking up alone: still hungry, go and eat
const AMBULANCE_PRICE := 800
const AMBULANCE_HUNGER := 45.0
## new players pick one free way to earn money at the immigration checkpoint
const STARTERS := {
	"rod": {"name": "เบ็ดตกปลา + เหยื่อ 30", "items": {"rod": 1, "bait": 30}},
	"seeds": {"name": "เมล็ดผักบุ้ง 10 + แครอท 4", "items": {"seed_spinach": 10, "seed_carrot": 4}},
}
const AUTOSAVE_EVERY := 30.0        # real seconds

# ---------------------------------------------------------------- lottery (in-game coins only)
const LOTTO_PRICE := 80
const LOTTO_EVERY := 120.0          # game minutes between draws
const LOTTO_MAX_TICKETS := 5
const LOTTO_PRIZE_2 := 2000         # both digits
const LOTTO_PRIZE_1 := 160           # last digit

# ---------------------------------------------------------------- the mine (the open beta, 1 Jan 2027)
## Six rocks in the cave (in through the mine's tunnels, left of the checkpoint). One swing of the pickaxe = one hit off
## that rock. A rock broken gives its ore, and a new rock, rolled by the server, takes its place: you see what each rock
## holds, so you choose, but a rock left alone stays there until it is broken. A swing at most every MINE_HIT_MS (up to
## MINE_TOKENS may wait), and each swing wears the pickaxe (broken after PICK_HITS) and costs a little hunger.
## About 1.3 coins of ore a swing less 0.7 pickaxe and 0.2 food: some 1,300 coins an hour of digging, near fishing.
const MINE_ROCKS := [["stone", 2, 30], ["coal", 3, 25], ["copper", 4, 18], ["iron", 5, 13], ["silver", 6, 8], ["gold", 8, 5], ["gem", 10, 1]]   # kind, hits, weight
const MINE_SLOTS := 6
const MINE_HIT_MS := 1000
const MINE_TOKENS := 4
const PICK_HITS := 300
const MINE_HUNGER := 0.15            # hunger a swing
const MINE_MIN_HUNGER := 5.0          # too hungry to dig below this

# ---------------------------------------------------------------- stocks (the open beta, 1 Jan 2027)
## Six companies of the city. Prices are the same for everyone and only the server moves them (server/econ.js
## stepMarket, every STOCK_TICK real seconds, kept in the database): the game shows them and asks to buy or sell at the
## price it showed. Prices are in satang (1/100 coin); what you pay or get is in whole coins, with a 1% fee each way.
## icon: the generated shop sign of the business the company is about
const STOCKS := [
	{"sym": "FARM", "name": "ฟาร์มสุขใจ", "icon": "ui_sign_farmshop", "base": 4000, "vol": 0.005},
	{"sym": "FISH", "name": "ประมงท่าเรือทอง", "icon": "ui_sign_bait", "base": 2500, "vol": 0.006},
	{"sym": "STYLE", "name": "ไลฟ์ซิตี้แฟชั่น", "icon": "ui_sign_clothes", "base": 12000, "vol": 0.007},
	{"sym": "TAXI", "name": "แท็กซี่เมืองหลวง", "icon": "ui_sign_taxi", "base": 6000, "vol": 0.004},
	{"sym": "FOOD", "name": "ครัวลานเมือง", "icon": "ui_sign_restaurant", "base": 8000, "vol": 0.005},
	{"sym": "MINE", "name": "เหมืองแร่ผาหิน", "icon": "ui_sign_mineshop", "base": 15000, "vol": 0.008},
]
const STOCK_TICK := 300               # real seconds between price moves
const STOCK_MAX := 1000               # shares of one company a player may hold
const STOCK_FEE_PCT := 1              # % of the trade, at least 1 coin, both when buying and selling

# ---------------------------------------------------------------- the port and the island (the open beta)
## the ferry from the port to the island: one fare there, the way back is free. Only in swimwear, both sexes: a swim
## top and a swim bottom (SWIM_WEAR) on. The server checks the outfit it keeps, and while on the island (on_island,
## the server's) the swimwear stays on: the wardrobe there only swaps one swim piece for another
const FERRY_FARE := 60
## sold only in the port's swim shop (not in the clothes shop or the VIP boutique)
const SWIM_SHOP := {"male": ["top_swim_aloha", "top_swim_aloha_teal", "bottom_swim_board", "bottom_swim_board_blue"],
	"female": ["top_swim_tankini", "top_swim_tankini_blue", "bottom_swim_skirt", "bottom_swim_skirt_blue"]}
## what counts as swimwear for the ferry: the swim shop's pieces and the beach shirt of the clothes shop
const SWIM_WEAR := ["top_swim_aloha", "top_swim_aloha_teal", "bottom_swim_board", "bottom_swim_board_blue",
	"top_swim_tankini", "top_swim_tankini_blue", "bottom_swim_skirt", "bottom_swim_skirt_blue", "top_hawaii_orange"]
## the beach bar: drunk at the counter at once (never kept in the bag), each a little fuller. No brands
const DRINKS := {
	"drink_orange": {"name": "น้ำส้มคั้นสด", "price": 35, "food": 10},
	"drink_coconut": {"name": "น้ำมะพร้าวสด", "price": 45, "food": 14},
	"drink_mango": {"name": "สมูทตี้มะม่วง", "price": 65, "food": 18},
	"drink_punch": {"name": "พันช์ผลไม้รวม", "price": 89, "food": 22},
	"drink_blue": {"name": "ค็อกเทลฟ้าทะเล", "price": 129, "food": 25},
}
## the sun loungers are free, for as long as you like (owner, 22 Dec: "นอนฟรีนะ ไม่ต้องคิดตัง"); nothing goes to the
## server, so no charm from them either (it could be farmed lying idle). A surfboard is rented for SURF_SECS: a little
## charm (fun to be seen doing)
const SURF_PRICE := 60
const BEACH_CHARM := 2
const SURF_SECS := 20.0

# ---------------------------------------------------------------- the roadmap
## systems of a later update stay out of the game until their day: their place, sign and talk are not there,
## and the server refuses them whatever the game asks (server/econ.js isOpen, from econ_data.js).
## Unix seconds; 0 = its update is not out yet. The closed beta (22-30 Dec 2026) has neither.
const OPENS := {
	"lotto": 1798736400,     # the lottery: 1 Jan 2027 00:00 Thai time, the open beta
	"mine": 1798736400,      # the mine zone (digging, the mine shop): the open beta
	"stocks": 1798736400,    # the stock market (at the bank): the open beta
	"island": 1798736400,    # the port (swim shop, ferry) and the island: the open beta
	"house": 0,              # houses: the village update, end of January 2027
}
## places (spot actions) and zones that belong to a system of OPENS
const OPEN_OF := {"mine_dig": "mine", "mine_shop": "mine", "cave_rock": "mine",
	"swim_shop": "island", "ferry": "island", "ferry_back": "island", "beach_bar": "island", "sunbed": "island",
	"surf": "island", "sea_fish": "island"}
const ZONE_SYS := {"mine": "mine", "mine_cave": "mine", "port": "island", "island": "island"}

## a system not in OPENS is always open; the time is the server's (Net.now). The team (a developer account) sees a
## dated system before its day, to try it on the real server; one with no date yet (0) stays closed for everyone
func is_open(sys: String) -> bool:
	sys = OPEN_OF.get(sys, sys)
	var t: int = OPENS.get(sys, -1)
	return t < 0 or (t > 0 and (Net.now() >= t or Net.is_dev))

## a zone of a later update is not on the map, the taxi list or the road before its day
func zone_open(z: String) -> bool:
	return is_open(ZONE_SYS.get(z, ""))

# ================================================================ state
var coins := 1000
var gold := 0
var social := 0                     # charm from talking, compliments and games
var owned := []                     # clothes the player owns
var tints := [0]                    # hair colour indexes the player owns
var vip_pass := false
var friends := {}                   # npc name -> friendship points (a friend once >= FRIEND_AT and added)
var acquaint := {}                  # npc name -> points before becoming friends
var storage := {}                   # item id -> count
var plots := []                     # Array of Dictionary
var pen_dirt := 70.0
var animals := []                   # Array of Dictionary
var lotto_tickets := []             # Array[int]
var lotto_next := 0.0
var lotto_last := -1
var on_island := false              # came over on the ferry and not back yet (the server's word online)
var mine := {}                      # the rock face: {"r": [[kind, hits left] x MINE_SLOTS], "wear": swings on this pickaxe}
var stocks := {}                    # sym -> {"n": shares, "cost": coins paid for them} (from the server)
var jailed := false
var aggression := 0.0               # 0..100, fights raise it, community service lowers it
var bumps := 0                      # lumps on the head from fights (the doctor heals them)
var jail_fights := 0                # fights during this stay in jail
var hunger := 100.0                 # 100 = full, 0 = starving (walks slower)
var steal_cd := {}                  # friend name -> game minute when you may steal again
var player := {"sex": "male", "outfit": {}, "name": "ผู้เล่น", "tint": 0}
var log_lines := []
var onboarded := false            # finished the immigration checkpoint (dressed, named, took a starter)
var cbt_wiped := false            # this character was reset for the open beta (the server keeps the paid things)
var fainted := false
var faint_left := 0.0               # real seconds until waking up alone
var _autosave := 0.0
var _away := false                  # catching up on time the game was closed
var citizen := {}                 # game ID card: {"no": "MC-1234-5678", "day": day the card was issued}

const FRIEND_AT := 3

## first steps in the city: each is marked done by the server when the player really does it, and its reward
## is paid by the server when claimed (op guide_claim). Shown as a checklist by the HUD. ("talk", greeting one of the
## townsfolk, went with them on 22 Dec: there is nobody to greet now)
const GUIDE := [
	{"id": "plaza", "text": "ไปลานกลางเมือง", "hint": "เดินตามป้ายลูกศรที่สุดถนน ไปทีละแมพ หรือนั่งแท็กซี่", "reward": 20, "zone": "plaza"},
	{"id": "fish", "text": "ตกปลาให้ได้ 1 ตัว", "hint": "ไปเขตตกปลา กดโยนเบ็ด พอปลากินเบ็ดแล้วกดดึง!", "reward": 30, "zone": "fishing"},
	{"id": "plant", "text": "ปลูกผัก 1 แปลง", "hint": "ไปฟาร์ม ซื้อเมล็ดที่ร้านเมล็ดพันธุ์ แล้วแตะแปลงว่าง", "reward": 20, "zone": "farm"},
	{"id": "sell", "text": "ขายของ 1 อย่าง", "hint": "เปิดกระเป๋า แล้วกด ขาย ปลาหรือผัก", "reward": 20, "zone": ""},
	{"id": "eat", "text": "กินอะไรสักอย่าง", "hint": "ซื้อขนมหรืออาหารที่ลานกลางเมือง แล้วกด กิน ในกระเป๋า", "reward": 20, "zone": "plaza"},
	{"id": "clothes", "text": "ซื้อเสื้อผ้าชิ้นแรก", "hint": "ร้านเสื้อผ้าอยู่ใจกลางเมือง ลองชุดก่อนซื้อได้", "reward": 50, "zone": "downtown"},
	{"id": "like", "text": "กดชอบชุดของผู้เล่นคนอื่น", "hint": "แตะตัวผู้เล่นคนอื่น แล้วกด ชอบชุดนี้", "reward": 20, "zone": "plaza"},
	{"id": "friend", "text": "มีเพื่อนเป็นผู้เล่น 1 คน", "hint": "แตะตัวผู้เล่นคนอื่น แล้วกด ขอเป็นเพื่อน", "reward": 50, "zone": "plaza"},
]
const GUIDE_BONUS := 200            # all steps claimed
var guide := {}                     # step id -> 1 done / 2 reward taken ("all" = the bonus taken), from the server
var gifts := {}                     # gifts from the team: "xmas" when it was given, "seen" once its window was shown (server)
var gift_shown := false             # its window was shown in this visit (an answer already on its way must not open it again)
var star := {}                      # last week's fashion top 3: {"week": n, "rank": 1..3}, from the server

## the Christmas set was given and the player has not been told yet
func gift_waiting() -> bool:
	return not gift_shown and int(gifts.get("xmas", 0)) > 0 and int(gifts.get("seen", 0)) == 0

## the pieces of the Christmas set for this sex: {slot: id}, only those the player has
func gift_outfit(sex: String) -> Dictionary:
	var out := {}
	for id in GIFT_XMAS:
		var sl := Catalog.slot_of(id)
		if owns(id) and id in Catalog.items[sex].get(sl, []):
			out[sl] = id
	return out

func gift_seen() -> void:
	gift_shown = true
	Net.act("gift_seen")

## online, at the pier, no fish caught yet: it bites quickly and does not get away (the server sees to it, econ.js firstFish)
func first_fish() -> bool:
	return Net.online() and onboarded and int(guide.get("fish", 0)) == 0

## the week number the server uses (Monday to Sunday, Thai time)
func thai_week() -> int:
	return int(floor((Net.now() * 1000.0 + 25200000.0 + 259200000.0) / 604800000.0))

## last week's fashion top 3 wear a title this week: the rank, or 0
func star_rank() -> int:
	if star.is_empty() or int(star.get("week", -9)) != thai_week() - 1:
		return 0
	return int(star.get("rank", 0))

func guide_left() -> int:
	var n := 0
	for g in GUIDE:
		if int(guide.get(g.id, 0)) < 2:
			n += 1
	return n

func guide_ready() -> int:          # steps done whose reward is waiting
	var n := 0
	for g in GUIDE:
		if int(guide.get(g.id, 0)) == 1:
			n += 1
	return n

var _acc := 0.0

func _ready() -> void:
	load_game()

func _process(delta: float) -> void:
	if fainted:
		faint_left -= delta
		if faint_left <= 0.0:
			revive("wait")
	_autosave += delta
	if _autosave >= AUTOSAVE_EVERY:
		_autosave = 0.0
		save_game()
	var m := delta * time_scale
	minutes += m
	_acc += m
	if _acc >= 1.0:          # simulate in whole game minutes
		var step := floorf(_acc)
		_acc -= step
		# a long gap between frames = the app was in the background (phone locked, another app):
		# that counts as being away, so it does not make you hungry either
		_away = delta > 5.0
		simulate(step)
		_away = false

# ================================================================ money
## two moneys: coins (earned in the game) and gold (the top-up money: only a checked slip on the server adds it)
func can_pay(cur: String, amount: int) -> bool:
	if cur == "gold":
		return gold >= amount
	return cur == "coins" and coins >= amount

func pay(cur: String, amount: int) -> bool:
	if not can_pay(cur, amount):
		toast.emit("โกลด์ไม่พอ เติมโกลด์ก่อนนะ" if cur == "gold" else "เหรียญไม่พอ")
		Sfx.play("error")
		return false
	if cur == "gold":
		gold -= amount
	else:
		coins -= amount
	Sfx.play("purchase", -3.0)
	changed.emit()
	return true

func earn(amount: int) -> void:
	coins += amount
	Sfx.play("coin")
	changed.emit()

static func comma(n: int) -> String:
	var t := str(absi(n))
	var out := ""
	while t.length() > 3:
		out = "," + t.substr(t.length() - 3) + out
		t = t.substr(0, t.length() - 3)
	return ("-" if n < 0 else "") + t + out

# ================================================================ bank
## What a player keeps at the bank. Online, the server holds the balance (never only the save): a deposit
## rides on the next save (bank_outbox, one transaction there), a withdrawal is taken by the server first and
## comes back as "pending" until a save says the wallet has it (bank_applied, sent back as acks).
## Offline (no server) the balance lives in the save.
var bank_coins := 0
var bank_gold := 0
var bank_outbox := []        # deposits the server has not confirmed yet: {op, c, g}
var bank_applied := []       # withdrawals already put in the wallet (their op ids, newest last)
var bank_history := []       # offline only: {kind, coins, gold, fee_coins, fee_gold, at}
signal bank_changed

## withdrawal fee: 1% of coins (at least 1), 1% of gold rounded down (the server uses the same rule)
static func bank_fee(c: int, g: int) -> Vector2i:
	return Vector2i(maxi(1, ceili(c / 100.0)) if c > 0 else 0, g / 100)

static func _bank_op() -> String:
	return "%08x%08x" % [randi(), randi()]

func bank_deposit(c: int, g: int) -> bool:
	g = 0      # coins only: the game has no gold
	if c < 0 or g < 0 or c + g == 0:
		return false
	if coins < c or gold < g:
		toast.emit("ในกระเป๋าไม่พอ")
		Sfx.play("error")
		return false
	if Net.online():
		var r: Dictionary = await Net.act_wait("bank_in", {"c": c, "g": g})
		if not r.get("ok", false):
			Sfx.play("error")
			return false
		Sfx.play("atm")
		toast.emit("ฝากเข้าธนาคารแล้ว%s" % _amount_text(c, g))
		bank_changed.emit()
		return true
	coins -= c
	gold -= g
	bank_coins += c
	bank_gold += g
	if Net.bank_online():
		bank_outbox.append({"op": _bank_op(), "c": c, "g": g})
	else:
		bank_history.push_front({"kind": "in", "coins": c, "gold": g, "fee_coins": 0, "fee_gold": 0, "at": Time.get_unix_time_from_system() * 1000.0})
		bank_history.resize(mini(bank_history.size(), 12))
	Sfx.play("atm")
	toast.emit("ฝากเข้าธนาคารแล้ว%s" % _amount_text(c, g))
	changed.emit()
	bank_changed.emit()
	save_game()
	return true

func bank_withdraw(c: int, g: int) -> bool:
	g = 0      # coins only: the game has no gold
	if c < 0 or g < 0 or c + g == 0:
		return false
	if c > bank_coins or g > bank_gold:
		toast.emit("ยอดในธนาคารไม่พอ")
		Sfx.play("error")
		return false
	var fee := bank_fee(c, g)
	if Net.bank_online():
		var r: Dictionary = await Net.bank_withdraw(_bank_op(), c, g)
		if r.get("ok", false):
			Sfx.play("atm")
			toast.emit("ถอนแล้ว ได้รับ%s" % _amount_text(int(r.got.coins), int(r.got.gold)))
			bank_changed.emit()
			return true
		Sfx.play("error")
		return false
	bank_coins -= c
	bank_gold -= g
	coins += c - fee.x
	gold += g - fee.y
	bank_history.push_front({"kind": "out", "coins": c - fee.x, "gold": g - fee.y, "fee_coins": fee.x, "fee_gold": fee.y, "at": Time.get_unix_time_from_system() * 1000.0})
	bank_history.resize(mini(bank_history.size(), 12))
	Sfx.play("atm")
	toast.emit("ถอนแล้ว ได้รับ%s" % _amount_text(c - fee.x, g - fee.y))
	changed.emit()
	bank_changed.emit()
	save_game()
	return true

## the server's word on the bank: its balance (plus deposits still on their way) and withdrawals to put in the wallet
func bank_sync(st: Dictionary) -> void:
	if not st.has("coins"):
		return
	var wc := 0
	var wg := 0
	for d in bank_outbox:
		wc += int(d.c)
		wg += int(d.g)
	bank_coins = int(st.coins) + wc
	bank_gold = 0
	var got := false
	for p in st.get("pending", []):
		var op := str(p.get("op", ""))
		if op == "" or op in bank_applied:
			continue
		coins += int(p.get("coins", 0))
		bank_applied.append(op)
		got = true
	while bank_applied.size() > 200:
		bank_applied.pop_front()
	if got:
		changed.emit()
		save_game()
	bank_changed.emit()

## the server took these deposits (their save went through): they are in its balance now
func bank_confirmed(ops: Array) -> void:
	bank_outbox = bank_outbox.filter(func(d): return not str(d.op) in ops)

func _amount_text(c: int, g: int) -> String:
	var parts := []
	if c > 0:
		parts.append("%s เหรียญ" % comma(c))
	if g > 0:
		parts.append("%s โกลด์" % comma(g))
	return " " + " + ".join(parts) if not parts.is_empty() else ""

# ================================================================ storage
func storage_total() -> int:
	var t := 0
	for k in storage:
		t += storage[k]
	return t

func count(id: String) -> int:
	return storage.get(id, 0)

func add_item(id: String, n: int) -> int:
	var room := STORAGE_MAX - storage_total()
	n = mini(n, room)
	if n <= 0:
		toast.emit("โกดังเต็มแล้ว (%d ชิ้น)" % STORAGE_MAX)
		return 0
	storage[id] = count(id) + n
	changed.emit()
	return n

func use_item(id: String, n := 1) -> bool:
	if count(id) < n:
		toast.emit("ไม่มี%s ซื้อได้ที่ร้าน" % item_name(id))
		return false
	storage[id] = count(id) - n
	if storage[id] <= 0:
		storage.erase(id)
	changed.emit()
	return true

func buy_item(id: String, n := 1) -> void:
	var price: int = ITEMS[id].get("buy", 0) * n
	if pay("coins", price):
		Net.act("buy_item", {"id": id, "n": n})
		var got := add_item(id, n)
		if got < n:
			earn(ITEMS[id]["buy"] * (n - got))
		toast.emit("ซื้อ%s x%d" % [item_name(id), got])

## selling price depends on how many you sell (price x amount)
func sell_item(id: String, n: int) -> void:
	n = mini(n, count(id))
	if n <= 0:
		return
	var price: int = ITEMS[id].get("sell", 0) * n
	Net.act("sell_item", {"id": id, "n": n})
	use_item(id, n)
	earn(price)
	toast.emit("ขาย%s x%d ได้ %d เหรียญ" % [item_name(id), n, price])

# ================================================================ clothes / charm
func owns(id: String) -> bool:
	return id in owned

## the free clothes of the checkpoint: a player gets one set of them, the look chosen there (owner, 2026-12-22; the
## server decides, econ.js giveSet), the others are sold in the shops
func is_starter(id: String) -> bool:
	for sex in Catalog.STARTER:
		if id in Catalog.default_outfit(sex).values():
			return true
		for s in Catalog.STARTER[sex]:
			if id in Catalog.STARTER[sex][s]:
				return true
	return false

## the starter set of this sex the player has, the plain piece where there is none
func starter_outfit(sex: String) -> Dictionary:
	var out := Catalog.default_outfit(sex)
	for sl in out:
		for id in owned:
			if is_starter(id) and id in Catalog.items[sex].get(sl, []):
				out[sl] = id
				break
	return out

## outfit: the look chosen at the checkpoint. Without it: the plain set of a sex they have no set of (changing sex)
func give_set(sex: String, outfit := {}) -> void:
	var set_ := starter_outfit(sex)
	for sl in set_:
		var id: String = outfit.get(sl, "")
		if outfit.is_empty():
			id = set_[sl]
		elif not is_starter(id):
			id = Catalog.default_outfit(sex)[sl]
		if not id in owned:
			owned.append(id)

func buy_clothes(id: String) -> bool:
	if owns(id):
		return true
	var p := item_price(id)
	if p.cur == "none":
		toast.emit("ชุดนี้ไม่ได้ขายแล้ว")
		return false
	if p.cur == "gold" and not vip_pass:
		toast.emit("ชุดนี้ขายในย่าน VIP ต้องมีบัตร VIP ก่อน")
		return false
	if pay(p.cur, p.amount):
		# the price seen goes along: if the team changed it meanwhile, the server says so and charges nothing
		Net.act("buy_clothes", {"id": id, "c": p.cur, "p": p.amount})
		owned.append(id)
		toast.emit("ได้%sแล้ว!" % Catalog.item_name(id))
		changed.emit()
		save_game()
		return true
	return false

func buy_tint(i: int) -> void:
	if i in tints:
		return
	if pay("coins", TINT_PRICE):
		Net.act("buy_tint", {"i": i})
		tints.append(i)
		changed.emit()
		save_game()

func fashion() -> int:
	var f := 0
	for s in player.outfit:
		f += item_fashion(player.outfit[s])
	return f

func charm() -> int:
	return fashion() + social + friends.size() * 2

## why: "chat" or "compliment" (the server allows one every few seconds); "" = already counted on the server
func add_social(n: int, why := "") -> void:
	if why != "":
		Net.act("social", {"why": why})
	social += n
	changed.emit()

# ================================================================ friends
func talk_to(npc: String) -> void:
	Net.act("talk", {"npc": npc})
	if friends.has(npc):
		friends[npc] += 1
	else:
		acquaint[npc] = acquaint.get(npc, 0) + 1
	changed.emit()

func add_friend(npc: String) -> bool:
	if friends.has(npc):
		return true
	if acquaint.get(npc, 0) < FRIEND_AT:
		return false
	Net.act("add_friend", {"npc": npc})
	friends[npc] = acquaint[npc]
	acquaint.erase(npc)
	changed.emit()
	return true

func npc_has_dog(npc: String) -> bool:
	return abs(npc.hash()) % 3 == 0

## sneak into a friend's farm and pick some of their crops
func steal_from(npc: String) -> void:
	if steal_cd.get(npc, 0.0) > minutes:
		toast.emit("ผักของ%sยังไม่โต รออีก %d นาที" % [npc, int(steal_cd[npc] - minutes)])
		return
	steal_cd[npc] = minutes + 180.0
	if Net.online():       # the server rolls what you get (and the dog)
		var r: Dictionary = await Net.act_wait("steal", {"npc": npc})
		if r.get("ok", false):
			toast.emit(str(r.get("msg", "")))
		return
	if npc_has_dog(npc) and randf() < 0.5:
		toast.emit("โดนหมาของ%sไล่กัด! วิ่งหนีมือเปล่า" % npc)
		return
	var c: String = CROPS.keys().pick_random()
	var n := randi_range(1, 4)
	n = add_item("crop_" + c, n)
	toast.emit("แอบเก็บ%sจากไร่%sได้ %d" % [CROPS[c].name, npc, n])

# ================================================================ farm: plots
func new_plot() -> Dictionary:
	return {"crop": "", "growth": 0.0, "quality": 100.0, "water": 100.0, "pests": false, "toxin": false, "fert": false, "stolen": 0}

func trash_step() -> float:
	return AGGRO_PER_TRASH / (1.0 + JAIL_FIGHT_SLOW * jail_fights)

func bail_cost() -> int:
	return mini(BAIL_MAX, BAIL_COINS * (1 + jail_fights))

func treat_cost() -> int:
	return mini(TREAT_MAX, TREAT_BASE + TREAT_STEP * maxi(0, bumps - 1))

## the doctor: all lumps gone
func treat() -> bool:
	if bumps <= 0:
		toast.emit("ไม่มีอาการอะไร สุขภาพดี")
		return false
	if not pay("coins", treat_cost()):
		return false
	Net.act("treat")
	bumps = 0
	toast.emit("หมอรักษาให้แล้ว หัวไม่ปูดแล้ว")
	changed.emit()
	return true

func taxi_fare(z: String) -> int:
	return TAXI_FARES.get(z, 100)

func plot_price() -> int:
	return PLOT_BASE + (plots.size() - PLOTS_START) * PLOT_STEP

func buy_plot() -> void:
	if plots.size() >= PLOTS_MAX:
		toast.emit("ครบ %d แปลงแล้ว" % PLOTS_MAX)
		return
	if pay("coins", plot_price()):
		Net.act("buy_plot")
		plots.append(new_plot())
		toast.emit("ได้แปลงที่ %d แล้ว" % plots.size())

func plot_ready(p: Dictionary) -> bool:
	return p.crop != "" and p.growth >= 100.0

func plot_stage(p: Dictionary) -> int:
	## 0 seed, 1 sprout, 2 growing, 3 ready, 4 wilted
	if p.crop == "":
		return -1
	if p.water <= 0.0 and p.growth < 100.0:
		return 4
	if p.growth >= 100.0:
		return 3
	if p.growth >= 50.0:
		return 2
	if p.growth >= 15.0:
		return 1
	return 0

func plot_yield(p: Dictionary) -> int:
	if not plot_ready(p):
		return 0
	var base: int = CROPS[p.crop].yield
	if p.quality < QUALITY_MIN_FULL:
		return 1
	return maxi(1, int(round(base * (0.5 + 0.5 * p.quality / 100.0))) - p.stolen)

func plant(i: int, crop: String) -> void:
	var p: Dictionary = plots[i]
	if p.crop != "":
		return
	if not use_item("seed_" + crop):
		return
	Net.act("plant", {"i": i, "crop": crop})
	plots[i] = new_plot()
	plots[i].crop = crop

func water(i: int) -> void:
	var p: Dictionary = plots[i]
	if p.crop != "":
		Net.act("water", {"i": i})
		p.water = 100.0

func spray(i: int) -> void:
	var p: Dictionary = plots[i]
	if p.pests and use_item("pesticide"):
		Net.act("spray", {"i": i})
		p.pests = false

func clean_plot(i: int) -> void:
	var p: Dictionary = plots[i]
	if p.toxin and use_item("cleaner"):
		Net.act("clean", {"i": i})
		p.toxin = false

func fertilize(i: int) -> void:
	var p: Dictionary = plots[i]
	if p.crop != "" and not p.fert and not plot_ready(p) and use_item("fertilizer"):
		Net.act("fert", {"i": i})
		p.fert = true

func harvest(i: int) -> int:
	var p: Dictionary = plots[i]
	if not plot_ready(p):
		return 0
	var n := add_item("crop_" + p.crop, plot_yield(p))
	if n > 0:
		Net.act("harvest", {"i": i})
		plots[i] = new_plot()
	return n

func clear_plot(i: int) -> void:
	Net.act("clear", {"i": i})
	plots[i] = new_plot()

# ================================================================ farm: animals
func slots_used() -> int:
	var u := 0
	for a in animals:
		u += ANIMALS[a.kind].slots
	return u

## the 9-slot rule: you may always buy when the animal fits, and once more when exactly 9 are used
func can_buy_animal(kind: String) -> String:
	if pen_dirt >= 30.0:
		return "ต้องทำความสะอาดคอกก่อน"
	if kind == "dog":
		for a in animals:
			if a.kind == "dog":
				return "มีสุนัขเฝ้าฟาร์มได้ 1 ตัว"
	var used := slots_used()
	if used + ANIMALS[kind].slots <= PEN_SLOTS or used == PEN_SLOTS - 1:
		return ""
	return "คอกเต็ม (ใช้ %d/%d ช่อง)" % [used, PEN_SLOTS]

func buy_animal(kind: String) -> void:
	var why := can_buy_animal(kind)
	if why != "":
		toast.emit(why)
		return
	if pay("coins", ANIMALS[kind].buy):
		Net.act("buy_animal", {"kind": kind})
		animals.append({"kind": kind, "age": 0.0, "health": 100.0, "food": 100.0, "sick": false, "product": 0.0, "id": randi()})
		farm_log.emit("ได้%sตัวใหม่" % ANIMALS[kind].name)
		changed.emit()

func clean_pen() -> void:
	if pen_dirt < 5.0:
		toast.emit("คอกสะอาดอยู่แล้ว")
		return
	if use_item("cleaner"):
		Net.act("clean_pen")
		pen_dirt = 0.0
		toast.emit("คอกสะอาดแล้ว")
		changed.emit()

func feed(a: Dictionary) -> void:
	if use_item(ANIMALS[a.kind].feed):
		Net.act("feed", {"id": a.id})
		a.food = 100.0

func cure(a: Dictionary) -> void:
	if a.sick and use_item("medicine"):
		Net.act("cure", {"id": a.id})
		a.sick = false
		toast.emit("รักษา%sหายแล้ว" % ANIMALS[a.kind].name)

func collect(a: Dictionary) -> void:
	var prod: String = ANIMALS[a.kind].product
	var n := int(a.product)
	if prod == "" or n <= 0:
		return
	n = add_item(prod, n)
	Net.act("collect", {"id": a.id})
	a.product -= n

func animal_price(a: Dictionary) -> int:
	var d: Dictionary = ANIMALS[a.kind]
	var grown := clampf(a.age / (d.days * 1440.0) * 3.0, 0.3, 1.0)   # grows up in the first third of its life
	return int(d.sell * grown * (0.5 + a.health / 200.0))

func sell_animal(a: Dictionary) -> void:
	var p := animal_price(a)
	Net.act("sell_animal", {"id": a.id})
	animals.erase(a)
	earn(p)
	toast.emit("ขาย%sได้ %d เหรียญ" % [ANIMALS[a.kind].name, p])

func has_dog() -> bool:
	for a in animals:
		if a.kind == "dog":
			return true
	return false

# ================================================================ fishing
func roll_fish() -> String:
	var total := 0
	for f in FISH_TABLE:
		total += f[1]
	var r := randi() % total
	for f in FISH_TABLE:
		r -= f[1]
		if r < 0:
			return f[0]
	return FISH_TABLE[0][0]

## a sea fish off the island's pier (offline: online the server rolls it)
func roll_sea_fish() -> String:
	var total := 0
	for f in FISH_SEA:
		total += f[1]
	var r := randi() % total
	for f in FISH_SEA:
		r -= f[1]
		if r < 0:
			return f[0]
	return FISH_SEA[0][0]

# ================================================================ the port and the island
## why this outfit may not board the ferry ("" = it may): a swim top and a swim bottom on
func swim_block(outfit: Dictionary) -> String:
	var top_ok: bool = str(outfit.get("top", "")) in SWIM_WEAR
	var bottom_ok: bool = str(outfit.get("bottom", "")) in SWIM_WEAR
	if top_ok and bottom_ok:
		return ""
	var miss := "เสื้อและท่อนล่าง" if not top_ok and not bottom_ok else ("เสื้อ" if not top_ok else "ท่อนล่าง")
	return "ต้องใส่ชุดว่ายน้ำก่อนขึ้นเรือ (ยังขาด%s) ซื้อได้ที่ร้านชุดว่ายน้ำ แล้วใส่ที่ตู้เสื้อผ้า" % miss

## the swim top and bottom of this sex the player owns (the first of each), {} when one of them is missing:
## changing sex on the island puts these on (the swimwear stays on there)
func swim_outfit(sex: String) -> Dictionary:
	var out := {}
	for slot in ["top", "bottom"]:
		for id in Catalog.items[sex][slot]:
			if id in SWIM_WEAR and owns(id):
				out[slot] = id
				break
	return out if out.size() == 2 else {}

## take the ferry: "island" (pays the fare, only in swimwear) or "port" (back, free). Online it waits for the
## server's yes (the island's zone lets in only those the server has on the island). Call with await
func ferry(to: String) -> bool:
	if to == "island":
		if not is_open("island"):
			toast.emit("เกาะเปิด 1 ม.ค. 2027")
			return false
		var why := swim_block(player.get("outfit", {}))
		if why != "":
			toast.emit(why)
			Sfx.play("error")
			return false
		if not can_pay("coins", FERRY_FARE):
			toast.emit("เหรียญไม่พอ")
			return false
	if Net.online():
		var r: Dictionary = await Net.act_wait("ferry", {"to": to})
		if not r.get("ok", false):       # (Net shows the server's reason)
			if str(r.get("msg", "")) == "":
				toast.emit("ขึ้นเรือไม่ได้ ลองอีกครั้งนะ")
			return false
	if to == "island":
		pay("coins", FERRY_FARE)
	on_island = to == "island"
	changed.emit()
	save_game()
	return true

var _beach_cd := {}       # "drink" -> msec when the next sip may start
var _beach_until := {}    # "surf" -> msec when the rented board is due back
## paid fun on the island: "drink" (id of DRINKS) or "surf". False if it could not be paid.
## A board is rented for SURF_SECS: off it early and back on in that time is free (nothing paid, nothing asked of the
## server), see beach_left. The loungers are free and need nothing from here (main.sunbathe)
func beach(what: String, id := "") -> bool:
	if not on_island:
		toast.emit("ต้องอยู่บนเกาะ")
		return false
	if fainted:
		return false
	var price := 0
	match what:
		"drink":
			if not DRINKS.has(id):
				return false
			price = DRINKS[id].price
		"surf":
			price = SURF_PRICE
		_:
			return false
	if what != "drink" and beach_left(what) > 0.5:
		return true                 # still rented: back on it, free
	if what == "drink" and Time.get_ticks_msec() < int(_beach_cd.get("drink", 0)):
		toast.emit("รอสักครู่นะ")    # a drink every 1.5 s, like the server
		return false
	if not pay("coins", price):
		return false
	if what == "drink":
		_beach_cd["drink"] = Time.get_ticks_msec() + 1500
	else:
		_beach_until[what] = Time.get_ticks_msec() + int(SURF_SECS * 1000.0)
	Net.act("beach", {"what": what, "id": id})
	if what == "drink":
		hunger = minf(100.0, hunger + DRINKS[id].food)
	else:
		social += BEACH_CHARM
	changed.emit()
	return true

## seconds left on the board rented ("surf"), 0 when none is
func beach_left(what: String) -> float:
	return maxf(0.0, float(int(_beach_until.get(what, 0)) - Time.get_ticks_msec()) / 1000.0)

# ================================================================ lottery
func buy_ticket(n: int) -> void:
	if not is_open("lotto"):
		toast.emit("ร้านหวยเปิด 1 ม.ค. 2027")
		return
	if lotto_tickets.size() >= LOTTO_MAX_TICKETS:
		toast.emit("ซื้อได้งวดละ %d ใบ" % LOTTO_MAX_TICKETS)
		return
	if pay("coins", LOTTO_PRICE):
		Net.act("lotto", {"n": n})
		lotto_tickets.append(n)
		toast.emit("ซื้อเลข %02d แล้ว" % n)

func _draw_lotto() -> void:
	lotto_last = randi() % 100
	var won := 0
	for t in lotto_tickets:
		if t == lotto_last:
			won += LOTTO_PRIZE_2
		elif t % 10 == lotto_last % 10:
			won += LOTTO_PRIZE_1
	if lotto_tickets.size() > 0:
		if won > 0:
			earn(won)
			Sfx.play("reward")
			toast.emit("หวยออก %02d ถูกรางวัล %d เหรียญ!" % [lotto_last, won])
		else:
			toast.emit("หวยออก %02d ไม่ถูกรางวัล" % lotto_last)
	lotto_tickets.clear()
	changed.emit()

# ================================================================ the mine
## one rock kind: [kind, hits, weight]
func mine_rock(kind: String) -> Array:
	for r in MINE_ROCKS:
		if r[0] == kind:
			return r
	return MINE_ROCKS[0]

## a new rock (offline: online the server rolls every rock)
func mine_roll() -> Array:
	var total := 0
	for r in MINE_ROCKS:
		total += r[2]
	var x := randi() % total
	for r in MINE_ROCKS:
		x -= r[2]
		if x < 0:
			return [r[0], r[1]]
	return [MINE_ROCKS[0][0], MINE_ROCKS[0][1]]

func mine_rocks() -> Array:
	return mine.get("r", [])

## the rock face is there (online: asked from the server once, it rolls the rocks)
func mine_open() -> void:
	if not is_open("mine") or mine_rocks().size() == MINE_SLOTS:
		return
	if Net.online():
		var a: Dictionary = await Net.act_wait("mine_open")
		if a.get("ok", false) and typeof(a.get("r")) == TYPE_ARRAY:
			mine = {"r": a.r, "wear": int(a.get("wear", 0))}
			changed.emit()
		return
	var r := []
	for i in MINE_SLOTS:
		r.append(mine_roll())
	mine = {"r": r, "wear": 0}
	changed.emit()

## swings ready: the server's bucket (one back every MINE_HIT_MS) but holding one less, so a swing that reaches the
## server a little early (a slow phone network, then a quick one) still finds one there
var _mine_tok := float(MINE_TOKENS - 1)
var _mine_tok_at := 0

func _mine_tokens() -> float:
	var t := Time.get_ticks_msec()
	_mine_tok = minf(float(MINE_TOKENS - 1), _mine_tok + float(t - _mine_tok_at) / MINE_HIT_MS)
	_mine_tok_at = t
	return _mine_tok

## why a swing cannot be made now ("" = it can)
func mine_block() -> String:
	if not is_open("mine"):
		return "เหมืองเปิด 1 ม.ค. 2027"
	if fainted:
		return "เป็นลมอยู่"
	if count("pickaxe") <= 0:
		return "ต้องมีอีเต้อก่อน ซื้อได้ที่ร้านอุปกรณ์เหมือง"
	if hunger < MINE_MIN_HUNGER:
		return "หิวจนไม่มีแรงขุด กินอะไรก่อนนะ"
	if storage_total() >= STORAGE_MAX:
		return "โกดังเต็มแล้ว (%d ชิ้น) ขายของก่อนนะ" % STORAGE_MAX
	return ""

## one swing at rock i (await it). Returns {"ok", "broke", "got" (the ore, "" if none), "worn", "msg"}.
## Online the swing is sent to the server; the ore of a broken rock and the rock that takes its place are the
## server's answer (the game waits for it on the swing that breaks a rock, the others go on without waiting).
func mine_hit(i: int) -> Dictionary:
	var why := mine_block()
	if why != "":
		toast.emit(why)
		return {"ok": false, "msg": why}
	var rocks := mine_rocks()
	if i < 0 or i >= rocks.size() or int(rocks[i][1]) <= 0:
		return {"ok": false, "msg": ""}
	if _mine_tokens() < 1.0:
		return {"ok": false, "msg": "busy"}
	_mine_tok -= 1.0
	var rock: Array = rocks[i]
	rock[1] = int(rock[1]) - 1
	hunger = maxf(0.0, hunger - MINE_HUNGER)
	mine["wear"] = int(mine.get("wear", 0)) + 1
	var out := {"ok": true, "broke": int(rock[1]) <= 0, "got": "", "worn": false}
	if int(mine.wear) >= PICK_HITS:
		mine.wear = 0
		use_item("pickaxe")
		out.worn = true
		toast.emit("อีเต้อพังแล้ว" + (" ยังมีอีก %d อัน" % count("pickaxe") if count("pickaxe") > 0 else " ซื้ออันใหม่ที่ร้านอุปกรณ์เหมือง"))
	if Net.online():
		if not out.broke:
			Net.act("mine_hit", {"i": i})
			changed.emit()
			return out
		changed.emit()
		var r: Dictionary = await Net.act_wait("mine_hit", {"i": i})
		var now_rocks := mine_rocks()
		if r.get("ok", false) and int(r.get("hp", -1)) == 0:
			out.got = str(r.get("got", ""))
			if out.got != "":
				add_item(out.got, 1)
			if typeof(r.get("rock")) == TYPE_ARRAY and i < now_rocks.size():
				now_rocks[i] = r.rock
		else:
			out.broke = false
			if r.get("ok", false) and i < now_rocks.size():     # the server's rock still stands (a swing it did not count)
				now_rocks[i][1] = int(r.get("hp", 1))
			else:
				out.ok = false
				Net.refresh()      # take the server's rocks again
		changed.emit()
		return out
	if out.broke:
		var ore := "ore_" + str(rock[0])
		if add_item(ore, 1) > 0:
			out.got = ore
		rocks[i] = mine_roll()
	changed.emit()
	return out

# ================================================================ stocks
## a company of STOCKS by its symbol ({} if none)
func stock_info(sym: String) -> Dictionary:
	for c in STOCKS:
		if c.sym == sym:
			return c
	return {}

func stock_held(sym: String) -> int:
	return int(stocks.get(sym, {}).get("n", 0))

## coins for n shares at a price in satang: [coins before the fee, fee]. The same sums as the server's (whole numbers)
func stock_fee(gross_satang: int) -> int:
	return maxi(1, (gross_satang * STOCK_FEE_PCT + 9999) / 10000)

func stock_buy_cost(px: int, n: int) -> int:
	var g := px * n
	return (g + 99) / 100 + stock_fee(g)

func stock_sell_gets(px: int, n: int) -> int:
	var g := px * n
	return maxi(0, g / 100 - stock_fee(g))

static func satang_text(px: int) -> String:
	return "%s.%02d" % [comma(px / 100), px % 100]

# ================================================================ jail
func is_jailed() -> bool:
	return jailed

## called every time the player starts a fight. Returns true if the system sends them to jail.
## Only the system can jail (no player can jail another one). Fights inside jail are allowed
## but never count down: the only ways out are community service or bail.
## send = false: a fight with another player, which the server settles for both (no /api/act here)
func record_brawl(send := true) -> bool:
	if send:
		Net.act("brawl")
	bumps = mini(BUMPS_MAX, bumps + 1)
	aggression = minf(AGGRO_JAIL, aggression + AGGRO_PER_FIGHT)
	if jailed:
		jail_fights += 1
		toast.emit("ต่อยกันในกรง! บำเพ็ญประโยชน์ลดได้น้อยลง ประกันตัวแพงขึ้น (%s เหรียญ)" % comma(bail_cost()))
		changed.emit()
		jail_changed.emit()
		return false
	changed.emit()
	if aggression >= AGGRO_JAIL:
		jail_fights = 0
		jailed = true
		jail_changed.emit()
		return true
	return false

## community service: one piece of trash picked up in the park (the trip out of the cage)
func pick_trash() -> void:
	Net.act("trash")
	aggression = maxf(0.0, aggression - trash_step())
	changed.emit()

## pieces of trash still needed to come down to the release level
func trash_needed() -> int:
	return maxi(0, ceili((aggression - AGGRO_RELEASE) / trash_step() - 0.0001))

## back in the cage after the service and the 10 second wait: free if the aggression came down enough
func try_release() -> bool:
	if jailed and aggression <= AGGRO_RELEASE:
		Net.act("release")
		jailed = false
		jail_fights = 0
		toast.emit("บำเพ็ญประโยชน์ครบแล้ว ได้ออกจากกรง!")
		jail_changed.emit()
		return true
	return false

func pay_bail() -> void:
	if jailed and pay("coins", bail_cost()):
		Net.act("bail")
		jail_fights = 0
		jailed = false
		aggression = AGGRO_RELEASE
		jail_changed.emit()

## eat something from the bag
func eat(id: String) -> void:
	if fainted:
		return
	var f: int = ITEMS.get(id, {}).get("food", 0)
	if f > 0 and use_item(id, 1):
		Net.act("eat", {"id": id})
		hunger = minf(100.0, hunger + f)
		toast.emit("กิน%s อิ่ม +%d (ตอนนี้ %d/100)" % [item_name(id), f, int(hunger)])
		changed.emit()

func is_food(id: String) -> bool:
	return ITEMS.get(id, {}).get("food", 0) > 0

# ================================================================ fainting
func faint() -> void:
	fainted = true
	faint_left = FAINT_WAIT
	toast.emit("หิวจนเป็นลม! รอเพื่อนเอาขนมมาให้ เรียกรถพยาบาล หรือรอ 5 นาที")
	faint_changed.emit()
	changed.emit()

## how: "wait" (alone, still hungry), "ambulance" (paid), "friend" (fed by someone: food = what they gave)
func revive(how: String, food := 0.0, who := "") -> bool:
	if not fainted:
		return false
	match how:
		"ambulance":
			if not pay("coins", AMBULANCE_PRICE):
				return false
			Net.act("ambulance")
			hunger = maxf(hunger, AMBULANCE_HUNGER)
			toast.emit("รถพยาบาลมารับแล้ว ฟื้นแล้ว!")
		"friend":
			hunger = minf(100.0, maxf(hunger, 0.0) + maxf(food, 20.0))
			toast.emit("%sเอาของกินมาให้ ฟื้นแล้ว!" % who if who != "" else "มีคนเอาของกินมาให้ ฟื้นแล้ว!")
		_:
			Net.act("wake")
			hunger = maxf(hunger, FAINT_WAKE_HUNGER)
			toast.emit("ฟื้นแล้ว แต่ยังหิวอยู่ รีบหาอะไรกินนะ")
	fainted = false
	faint_left = 0.0
	faint_changed.emit()
	changed.emit()
	save_game()
	return true

# ================================================================ new player
func take_starter(kind: String) -> void:
	Net.act("starter", {"kind": kind})
	if not Net.online():
		owned = owned.filter(func(id): return not is_starter(id))
	give_set(str(player.get("sex", "male")), player.get("outfit", {}))
	for id in STARTERS[kind].items:
		add_item(id, STARTERS[kind].items[id])
	onboarded = true
	changed.emit()
	save_game()

# ================================================================ simulation (whole game minutes)
func simulate(m: float) -> void:
	var was_hungry := hunger <= 25.0
	if not fainted and not _away:       # time spent out of the game does not make you hungry
		hunger = maxf(0.0, hunger - HUNGER_PER_DAY / 1440.0 * m)
	if _away:
		pass
	elif hunger <= 25.0 and not was_hungry:
		toast.emit("เริ่มหิวแล้ว เปิดกระเป๋ากินของ หรือไปซื้ออาหารที่ลานกลางเมือง")
	if not _away and hunger <= 10.0 and hunger + HUNGER_PER_DAY / 1440.0 * m > 10.0:
		toast.emit("หิวมาก! ถ้าไม่กินจะเป็นลม")
	if hunger <= 0.0 and not fainted and onboarded and not jailed and not _away:
		faint()
	if not jailed:
		aggression = maxf(0.0, aggression - AGGRO_FADE_PER_HOUR / 60.0 * m)
	# crops
	for p in plots:
		if p.crop == "" or p.growth >= 100.0:
			continue
		p.water = maxf(0.0, p.water - WATER_DRAIN * m)
		if p.water > 0.0:
			var speed: float = 100.0 / (CROPS[p.crop].hours * 60.0) * (1.5 if p.fert else 1.0)
			p.growth = minf(100.0, p.growth + speed * m)
		else:
			p.quality -= 0.05 * m
		if not p.pests and not Net.online() and randf() < PEST_CHANCE * m:
			p.pests = true
		if not p.toxin and not Net.online() and randf() < TOXIN_CHANCE * m:
			p.toxin = true
		if p.pests:
			p.quality -= 0.03 * m
		if p.toxin:
			p.quality -= 0.02 * m
		p.quality = clampf(p.quality, 0.0, 100.0)
	# animals
	pen_dirt = minf(100.0, pen_dirt + 0.004 * slots_used() * m)
	for a in animals.duplicate():
		var d: Dictionary = ANIMALS[a.kind]
		a.age += m
		a.food = maxf(0.0, a.food - 0.12 * m)
		if a.food <= 0.0:
			a.health -= 0.08 * m
		if not a.sick and not Net.online() and randf() < 0.0005 * m:
			a.sick = true
			farm_log.emit("%sป่วย ต้องใช้ยารักษา" % d.name)
		if a.sick:
			a.health -= 0.06 * m
		if pen_dirt > 60.0:
			a.health -= 0.02 * m
		a.health = clampf(a.health, 0.0, 100.0)   # never dies from health, only from old age
		if d.per_hours > 0.0:
			a.product = minf(5.0, a.product + m / (d.per_hours * 60.0) * (a.health / 100.0))
		if a.age >= d.days * 1440.0 and not Net.online():
			animals.erase(a)
			farm_log.emit("%sหมดอายุขัยแล้ว (%d วัน)" % [d.name, d.days])
	# thieves: friends sneak in about once every few hours
	if friends.size() > 0 and not Net.online() and randf() < 0.004 * m:
		_thief_visit()
	# lottery
	if minutes >= lotto_next and not Net.online():
		if lotto_next > 0.0:
			_draw_lotto()
		lotto_next = (floorf(minutes / LOTTO_EVERY) + 1.0) * LOTTO_EVERY

func _thief_visit() -> void:
	var who: String = friends.keys().pick_random()
	if has_dog():
		farm_log.emit("สุนัขเฝ้าฟาร์มไล่%sออกไปแล้ว!" % who)
		return
	var ready := []
	for p in plots:
		if plot_ready(p) and plot_yield(p) > 1:
			ready.append(p)
	if ready.size() > 0:
		var p: Dictionary = ready.pick_random()
		var n := maxi(1, plot_yield(p) / 4)
		p.stolen += n
		farm_log.emit("%sแอบขโมย%s %d (ซื้อสุนัขไว้เฝ้าสิ)" % [who, CROPS[p.crop].name, n])
		return
	for a in animals:
		if a.product >= 1.0:
			a.product -= 1.0
			farm_log.emit("%sแอบเก็บ%sไป 1 (ซื้อสุนัขไว้เฝ้าสิ)" % [who, item_name(ANIMALS[a.kind].product)])
			return

func _on_farm_log(t: String) -> void:
	log_lines.push_front("[%s] %s" % [clock_text().substr(clock_text().find(" ") + 2), t])
	log_lines.resize(mini(log_lines.size(), 8))

# ================================================================ save / load
func save_dict() -> Dictionary:
	return {
		"v": 2, "time": minutes, "real": Time.get_unix_time_from_system(),
		"coins": coins, "gold": gold, "social": social, "owned": owned, "tints": tints, "vip": vip_pass,
		"friends": friends, "acquaint": acquaint, "storage": storage, "plots": plots, "pen_dirt": pen_dirt,
		"animals": animals, "lotto": lotto_tickets, "lotto_next": lotto_next, "mine": mine, "island": on_island, "jailed": jailed, "aggro": aggression, "bumps": bumps, "jail_fights": jail_fights, "hunger": hunger,
		"player": player, "log": log_lines, "citizen": citizen, "scale": time_scale, "steal": steal_cd,
		"onboarded": onboarded, "fainted": fainted, "faint_left": faint_left, "dev_granted": dev_granted,
		"bank_coins": bank_coins, "bank_gold": bank_gold, "bank_outbox": bank_outbox, "bank_applied": bank_applied, "bank_history": bank_history,
	}

func save_game() -> void:
	var d := save_dict()
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_var(d)
		f.close()
	saved.emit(d)

func load_game() -> void:
	if not farm_log.is_connected(_on_farm_log):
		farm_log.connect(_on_farm_log)
	_defaults()
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return
	var d = f.get_var()
	if typeof(d) != TYPE_DICTIONARY:
		return
	apply_save(d)

## put a saved game in place (from the local file or from the server), then catch up on the time away
func apply_save(d: Dictionary) -> void:
	_defaults()
	minutes = d.get("time", minutes)
	coins = d.get("coins", coins)
	gold = 0
	social = d.get("social", 0)
	owned = d.get("owned", owned)
	tints = d.get("tints", tints)
	vip_pass = d.get("vip", false)
	friends = d.get("friends", {})
	acquaint = d.get("acquaint", {})
	storage = d.get("storage", storage)
	plots = d.get("plots", plots)
	if plots.size() > PLOTS_MAX:      # the farm got smaller (one screen wide): keep the first ones
		plots.resize(PLOTS_MAX)
	pen_dirt = d.get("pen_dirt", pen_dirt)
	animals = d.get("animals", [])
	lotto_tickets = d.get("lotto", [])
	lotto_next = d.get("lotto_next", 0.0)
	mine = d.get("mine", {})
	on_island = bool(d.get("island", false))
	jailed = d.get("jailed", false)
	aggression = d.get("aggro", 0.0)
	bumps = int(d.get("bumps", 0))
	jail_fights = int(d.get("jail_fights", 0))
	hunger = d.get("hunger", 100.0)
	player = d.get("player", player)
	log_lines = d.get("log", [])
	citizen = d.get("citizen", citizen)
	time_scale = d.get("scale", 1.0)
	steal_cd = d.get("steal", {})
	dev_granted = d.get("dev_granted", false)
	onboarded = d.get("onboarded", true)     # saves from before the checkpoint existed: already playing
	fainted = d.get("fainted", false)
	faint_left = d.get("faint_left", 0.0)
	bank_coins = int(d.get("bank_coins", 0))
	bank_gold = 0
	bank_outbox = d.get("bank_outbox", [])
	bank_applied = d.get("bank_applied", [])
	bank_history = d.get("bank_history", [])
	# catch up for the time the game was closed (at most one game day)
	var away := Time.get_unix_time_from_system() - float(d.get("real", Time.get_unix_time_from_system()))
	if fainted:
		faint_left -= away
	var catch_up := clampf(away * time_scale, 0.0, 1440.0)
	minutes += catch_up
	var left := catch_up
	_away = true
	while left > 0.0:
		var step := minf(10.0, left)
		simulate(step)
		left -= step
	_away = false
	changed.emit()

## the server's state (online): it replaces everything of value here
func apply_server(v: Dictionary, _full: bool) -> void:
	var was_fainted := fainted
	var was_jailed := jailed
	minutes = float(v.get("t", minutes))
	time_scale = float(v.get("scale", 1.0))
	coins = int(v.get("coins", 0))
	gold = int(v.get("gold", 0))
	bank_coins = int(v.get("bank_c", 0))
	bank_gold = 0
	social = int(v.get("social", 0))
	owned = Array(v.get("owned", [])).map(func(x): return str(x))
	tints = Array(v.get("tints", [0])).map(func(x): return int(x))
	vip_pass = bool(v.get("vip", false))
	friends = _ints(v.get("friends", {}))
	acquaint = _ints(v.get("acquaint", {}))
	storage = _ints(v.get("storage", {}))
	plots = []
	for p in v.get("plots", []):
		plots.append({"crop": str(p.crop), "growth": float(p.growth), "quality": float(p.quality), "water": float(p.water),
			"pests": bool(p.pests), "toxin": bool(p.toxin), "fert": bool(p.fert), "stolen": int(p.stolen)})
	pen_dirt = float(v.get("pen_dirt", 0.0))
	animals = []
	for a in v.get("animals", []):
		animals.append({"kind": str(a.kind), "age": float(a.age), "health": float(a.health), "food": float(a.food),
			"sick": bool(a.sick), "product": float(a.product), "id": int(a.id)})
	lotto_tickets = Array(v.get("lotto", [])).map(func(x): return int(x))
	lotto_next = float(v.get("lotto_next", 0.0))
	lotto_last = int(v.get("lotto_last", -1))
	mine = {}
	var mn = v.get("mine")
	if typeof(mn) == TYPE_DICTIONARY:
		var rs := []
		for r in mn.get("r", []):
			if r is Array and r.size() == 2:
				rs.append([str(r[0]), int(r[1])])
		mine = {"r": rs, "wear": int(mn.get("wear", 0))}
	stocks = {}
	var sk = v.get("stocks")
	if typeof(sk) == TYPE_DICTIONARY:
		for k in sk:
			if typeof(sk[k]) == TYPE_DICTIONARY and int(sk[k].get("n", 0)) > 0:
				stocks[str(k)] = {"n": int(sk[k].get("n", 0)), "cost": int(sk[k].get("cost", 0))}
	on_island = bool(v.get("island", false))
	jailed = bool(v.get("jailed", false))
	aggression = float(v.get("aggro", 0.0))
	bumps = int(v.get("bumps", 0))
	jail_fights = int(v.get("jail_fights", 0))
	hunger = float(v.get("hunger", 100.0))
	fainted = bool(v.get("fainted", false))
	faint_left = float(v.get("faint_left", 0.0))
	steal_cd = {}
	var st: Dictionary = v.get("steal", {})
	for k in st:
		steal_cd[str(k)] = float(st[k])
	var pl: Dictionary = v.get("player", {})
	# the name over your head is your account's, the one everyone else sees (the zone server shows that one)
	player = {"sex": str(pl.get("sex", "male")), "outfit": pl.get("outfit", {}),
		"name": Net.account_name if Net.account_name != "" else str(pl.get("name", "ผู้เล่น")),
		"tint": int(pl.get("tint", 0)), "top_tint": int(pl.get("top_tint", 0))}
	log_lines = Array(v.get("log", [])).map(func(x): return str(x))
	var cz: Dictionary = v.get("citizen", {})
	citizen = {"no": str(cz.get("no", "")), "day": int(cz.get("day", 1))}
	onboarded = bool(v.get("onboarded", false))
	cbt_wiped = float(v.get("cbt_wiped", 0)) > 0
	dev_granted = bool(v.get("dev_granted", false))
	gifts = _ints(v.get("gifts", {}))
	guide = {}
	var gd = v.get("guide", {})
	if typeof(gd) == TYPE_DICTIONARY:
		for k in gd:
			guide[str(k)] = int(gd[k])
	star = v.get("star", {}) if typeof(v.get("star", {})) == TYPE_DICTIONARY else {}
	if was_fainted != fainted:
		faint_changed.emit()
	if was_jailed != jailed:
		jail_changed.emit()
	changed.emit()
	bank_changed.emit()

static func _ints(d) -> Dictionary:
	var o := {}
	if typeof(d) == TYPE_DICTIONARY:
		for k in d:
			o[str(k)] = int(d[k])
	return o

func _defaults() -> void:
	bank_coins = 0
	bank_gold = 0
	bank_outbox = []
	bank_applied = []
	bank_history = []
	coins = 0                    # everyone arrives with nothing and earns their first coins
	time_scale = 1.0             # a new game runs at normal speed (a sped-up clock from before must not carry over)
	onboarded = false
	fainted = false
	faint_left = 0.0
	gifts = {}
	gift_shown = false
	hunger = 100.0
	gold = 0
	social = 0
	minutes = 8.0 * 60.0
	plots = []
	for i in PLOTS_START:
		plots.append(new_plot())
	storage = {}
	animals = []
	mine = {}
	on_island = false
	stocks = {}
	pen_dirt = 70.0
	friends = {}
	acquaint = {}
	owned = []
	give_set("male")
	tints = [0]
	player = {"sex": "male", "outfit": Catalog.default_outfit("male"), "name": "ผู้เล่น", "tint": 0}
	log_lines = []
	citizen = {"no": "MC-%04d-%04d" % [randi() % 10000, randi() % 10000], "day": day()}

## developer account: 10 million coins the first time, then every outfit, hair colour, the VIP pass, rod and bait
const DEV_MONEY := 10_000_000
var dev_granted := false
func grant_dev() -> void:
	if Net.online():      # the server gives the team grant itself
		return
	if not dev_granted:
		coins = DEV_MONEY
		dev_granted = true
	for sex in Catalog.items:
		for slot in Catalog.items[sex]:
			for id in Catalog.items[sex][slot]:
				if not id in owned:
					owned.append(id)
	tints = range(Catalog.HAIR_TINTS.size())
	vip_pass = true
	if count("rod") <= 0:
		add_item("rod", 1)
	if count("bait") < 50:
		add_item("bait", 50 - count("bait"))

func reset_game() -> void:
	dev_granted = false
	DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
	_defaults()
	jailed = false
	aggression = 0.0
	bumps = 0
	jail_fights = 0
	hunger = 100.0
	lotto_tickets = []
	lotto_next = 0.0
	vip_pass = false
	changed.emit()
