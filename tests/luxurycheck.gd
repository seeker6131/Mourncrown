extends Node
## the luxury sets (2026-12-21): tier SSSS above SSS, sold for gold in the VIP boutique; every piece in every pose; wings
## spread wider than the body keep their tips (a wider frame, still centred on the feet); the aura plays around the wearer;
## the town's people never wear them. Also the older wings that lost their tips to the 48 px frame (owner, 2026-12-21)
var main
var fails := 0
const SETS := {
	"male": {"SSS": ["hair_silver_long", "hat_halo_crown", "top_holy_paladin", "wings_seraph_gold"],
		"SSSS": ["hair_hellfire", "hat_demon_horns", "top_demon_lord", "wings_shadow_dragon"]},
	"female": {"SSS": ["hair_starlight_wave", "hat_moon_tiara", "top_moon_goddess", "wings_moon_butterfly"],
		"SSSS": ["hair_vampire_raven", "hat_blood_tiara", "top_vampire_queen", "wings_bat_queen"]},
}
const WIDE_OLD := ["wings_angel_white", "wings_devil_black", "wings_fairy_blue", "wings_devil_purple"]
const TALL_OLD := ["hair_spiky_blonde", "hat_crown_gold", "hair_ponytail_blonde"]
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c: fails += 1

## the frame size a piece's files are cut in: every file of it splits into whole frames of that size
func _frames_whole(id: String) -> bool:
	var fs: Vector2i = Catalog.frame.get(id, Vector2i(48, 64))
	var fw := fs.x
	for pose in ["idle_south", "idle_west", "idle_north", "walk_south", "walk_west", "walk_north", "wave_south", "sit_west"]:
		var t := Catalog.tex("%soutfit/%s_%s.png" % [Catalog.SPRITES, id, pose])
		if t == null or t.get_height() != fs.y or t.get_width() % fw != 0:
			print("     %s %s: %s" % [id, pose, "missing" if t == null else "%dx%d" % [t.get_width(), t.get_height()]])
			return false
		var want: int = {"idle": 1, "walk": 8, "wave": 6, "sit": 7}[pose.get_slice("_", 0)]
		if t.get_width() / fw != want:
			print("     %s %s: %d frames, not %d" % [id, pose, t.get_width() / fw, want])
			return false
	return true

func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	ok(Game.STYLE_ORDER.find("SSSS") == Game.STYLE_ORDER.find("SSS") + 1 and Game.TIER_FASHION["SSSS"] > Game.TIER_FASHION["SSS"], "SSSS is the top tier, worth more fashion than SSS")
	ok(Game.STYLE_TH["SSSS"] == "เทียร์ SSSS", "SSSS has its Thai name")
	ok("SSSS" in Game.shop_tiers("gold", ["hair", "top", "bottom", "shoes", "hat", "glasses", "back"]), "the VIP boutique has an SSSS tab")
	ok(not "SSSS" in Game.shop_tiers("coins", ["hair", "top", "bottom", "shoes", "hat", "glasses", "back"]), "nothing SSSS for coins")
	var row := Node2D.new()
	main.player.get_parent().add_child(row)
	var i := 0
	for sex in SETS:
		for tier in SETS[sex]:
			var o: Dictionary = Catalog.default_outfit(sex)
			for id in SETS[sex][tier]:
				var slot := Catalog.slot_of(id)
				o[slot] = id
				ok(id in Catalog.items[sex][slot], "%s in the %s %s list" % [id, sex, slot])
				ok(Game.style_of(id) == tier and Game.is_premium(id) and Game.item_price(id).amount > 0,
					"%s: %s for gold (%d)" % [id, Game.style_of(id), Game.item_price(id).amount])
				ok(Catalog.item_name(id) != id, "%s has a Thai name (%s)" % [id, Catalog.item_name(id)])
				ok(id in Catalog.NPC_SKIP, "%s is kept off the town's people" % id)
				ok(_frames_whole(id), "%s: every pose, whole frames of %d px" % [id, Catalog.frame.get(id, Vector2i(48, 64)).x])
			ok(Catalog.frame.get(SETS[sex][tier][3], Vector2i(48, 64)).x > 48, "%s spread wider than the body (%d px)" % [SETS[sex][tier][3], Catalog.frame.get(SETS[sex][tier][3], Vector2i(48, 64)).x])
			var a: Avatar = load("res://scripts/avatar.gd").new()
			row.add_child(a)
			a.setup(sex, o, Catalog.item_name(SETS[sex][tier][2]))
			a.position = main.player.position + Vector2(-150 + i * 75, 0)
			for pose in [["wave", "south"], ["sit", "west"]]:
				ok(a.has_pose(pose[0], pose[1]), "the %s %s set has %s" % [sex, tier, pose[0]])
			ok(a._aura.visible, "the %s %s set shows its aura" % [sex, tier])
			var at: Texture2D = a._aura.texture
			if at:
				ok(a._aura.offset == Vector2(-at.get_width() / 16, -(at.get_height() - 10)), "the aura is centred on the feet")
			var w: Sprite2D = a._sprites["back_b"]
			var wf: Vector2i = Catalog.frame.get(SETS[sex][tier][3], Vector2i(48, 64))
			var fw := wf.x
			ok(w.texture != null and w.hframes == 1 and w.offset == Vector2(-fw / 2, -(wf.y - 10)), "the wings stand behind, centred on the feet (%s)" % w.offset)
			for slot in ["hair", "hat"]:      # tall pieces (horns, a halo) keep their tops, still on the head
				var hf: Vector2i = Catalog.frame.get(o[slot], Vector2i(48, 64))
				ok(a._sprites[slot].offset == Vector2(-hf.x / 2, -(hf.y - 10)), "%s sits on the head (%s in %s)" % [o[slot], a._sprites[slot].offset, hf])
			a.set_motion("south", true)
			ok(w.hframes == 8 and w.offset.x == -fw / 2, "walking: 8 frames of %d px" % fw)
			a.set_motion("south", false)
			i += 1
	# the Christmas Secret set: never sold, given by the server to the closed beta's players (tools/gifttest.mjs)
	ok(Game.GIFT_XMAS.size() == 6, "the Christmas set has 6 pieces")
	for id in Game.GIFT_XMAS:
		var sx := "male" if id in ["top_xmas_santa", "bottom_xmas_santa", "hat_xmas_santa"] else "female"
		ok(id in Catalog.items[sx][Catalog.slot_of(id)], "%s in the %s list" % [id, sx])
		ok(Game.style_of(id) == "SECRET" and not Game.for_sale(id) and Game.STYLE_TH["SECRET"].contains("Secret"), "%s: Secret, not sold" % id)
		ok(Catalog.item_name(id) != id and id in Catalog.NPC_SKIP and _frames_whole(id), "%s: Thai name (%s), every pose, NPCs never wear it" % [id, Catalog.item_name(id)])
		ok(not Game.buy_clothes(id) and not Game.owns(id), "%s cannot be bought" % id)
	ok(not "SECRET" in Game.shop_tiers("gold", Catalog.SLOTS) and not "SECRET" in Game.shop_tiers("coins", Catalog.SLOTS), "no shop has a Secret tab")
	for id in WIDE_OLD:
		ok(Catalog.frame.get(id, Vector2i(48, 64)).x > 48 and _frames_whole(id), "%s keeps its tips (%d px)" % [id, Catalog.frame.get(id, Vector2i(48, 64)).x])
	for id in TALL_OLD:
		ok(Catalog.frame.get(id, Vector2i(48, 64)).y > 64 and _frames_whole(id), "%s keeps the top of its head when waving (%s)" % [id, Catalog.frame.get(id, Vector2i(48, 64))])
	# a narrow piece after a wide one on the same body goes back to the body's frame
	var b: Avatar = load("res://scripts/avatar.gd").new()
	row.add_child(b)
	var ob: Dictionary = Catalog.default_outfit("male")
	ob["back"] = "wings_shadow_dragon"
	b.setup("male", ob, "")
	ob["back"] = "cape_hero_red"
	b.setup("male", ob, "")
	ok(b._sprites["back_b"].offset == Vector2(-24, -54), "a cape after the wide wings is back to 48 px")
	# the ground shadow: generated art, faint, under everything, round the feet; not while lying fainted
	var sh: Sprite2D = b._shadow
	ok(sh != null and sh.texture != null and b.get_child(0) == sh, "the shadow is drawn first, under the aura and the body")
	if sh and sh.texture:
		var sw := sh.texture.get_width()
		var shh := sh.texture.get_height()
		ok(sh.offset.x == -sw / 2 and sh.offset.y < 0 and sh.offset.y + shh > 0, "the shadow is centred on the feet (%s, %dx%d)" % [sh.offset, sw, shh])
		ok(sw <= 26 and shh <= 8 and sh.modulate.a < 0.6, "the shadow is thin and faint (%dx%d, %.2f)" % [sw, shh, sh.modulate.a])
	ok(sh.visible and main.player._shadow.visible, "standing: the shadow shows")
	b.fainted = true
	ok(not sh.visible, "lying fainted: no shadow")
	b.fainted = false
	ok(sh.visible, "up again: the shadow is back")
	# a hair colour picked at the salon does not dye the luxury hairstyles (their flame tips, silver, streaks stay)
	ob["hair"] = "hair_hellfire"
	b.setup("male", ob, "", Catalog.HAIR_TINTS[3])
	var hm: ShaderMaterial = b._sprites["hair"].material
	ok(float(hm.get_shader_parameter("amount")) == 0.0, "a dyed player in the hellfire hair: drawn in its own colours")
	ob["hair"] = "hair_messy_brown"
	b.setup("male", ob, "", Catalog.HAIR_TINTS[3])
	ok(float(hm.get_shader_parameter("amount")) == 1.0, "an ordinary hairstyle still takes the dye")
	# a picture of the character in a panel: spread wings fit the boutique stage, the wardrobe and the emote cards
	ok(b.span() == b.BODY_SPAN and b.fit_scale(104) == 2.0, "a cape: drawn at 2x (span %d)" % b.span())
	ob["back"] = "wings_shadow_dragon"
	b.setup("male", ob, "")
	ok(b.span() > 60 and b.fit_scale(104) == 1.5 and b.fit_scale(96) == 1.25, "spread wings (%d px): 1.5x on the stage, 1.25x on an emote card" % b.span())
	var hud = main.hud
	hud.open_boutique("vip")
	await get_tree().create_timer(0.3).timeout
	hud._bq_tab = "SSSS"
	hud._bq_try_on("wings_shadow_dragon" if main.player.sex == "male" else "wings_bat_queen")
	await get_tree().create_timer(0.5).timeout
	var hs: float = (hud._bq_model.get_parent() as Control).scale.x
	ok(hs * hud._bq_model.span() <= hud.BQ_STAGE_W and hs >= 1.5, "the boutique's model with spread wings stays on its stage (%.2fx, %d px)" % [hs, hud._bq_model.span()])
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/luxury_boutique.png")
	hud.close_panels()
	var worn_back: String = main.player.outfit.get("back", "")
	main.player.outfit["back"] = "wings_shadow_dragon" if main.player.sex == "male" else "wings_bat_queen"
	hud._toggle_emotes()
	await get_tree().create_timer(0.4).timeout
	var ea: Avatar = hud._emote_pics["wave"]
	ok(ea.scale.x * ea.span() <= hud.EMOTE_PIC.x and ea.scale.x >= 1.25, "an emote card with spread wings shows them whole (%.2fx)" % ea.scale.x)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/luxury_emotes.png")
	hud.close_emotes()
	main.player.outfit["back"] = worn_back
	# the town's people never get a luxury piece
	var rng := RandomNumberGenerator.new()
	var seen := 0
	for n in 400:
		rng.seed = n
		var sx := "male" if n % 2 == 0 else "female"
		for o in [Catalog.seeded_outfit(sx, rng), Catalog.random_outfit(sx)]:
			for s in o:
				if o[s] in Catalog.NPC_SKIP:
					seen += 1
	ok(seen == 0, "no NPC outfit has a luxury piece (%d seen)" % seen)
	main.player.visible = false
	await get_tree().create_timer(0.9).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/luxury.png")
	print("LUXURY %s" % ("PASS" if fails == 0 else "FAIL %d" % fails))
	get_tree().quit()
