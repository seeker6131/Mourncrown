extends Node
## the pictures of the "CBT is open" poster (user://shots/cbt_*.png, at 3 or 4 screen pixels to a game pixel):
## an evening in the plaza (talk, clothes to show off), then the day's work at the pier and on the farm. Real screens of
## the game, only the moment is set up; no buttons. Laid out by tools/promo/cbt.html.
var main
var cast: Array = []

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _ready() -> void:
	seed(23)
	Game.reset_game(); Game.onboarded = true; Game.vip_pass = true
	Prefs.orientation = "landscape"; Prefs.ui_size = 0; Prefs.font_size = 0; Prefs.walked = true
	Prefs.news_seen = Updates.newest()
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

## go: the zone at that hour, the camera on x, nobody else in the street
func _go(z: String, x: float, hour: float) -> void:
	for a in cast:
		a.queue_free()
	cast.clear()
	main.hud.close_panels()
	Game.minutes = hour * 60.0
	if main.zone != z:
		main.travel(z)
	await wait(1.3)
	main.hud.close_panels()
	main.hud.visible = false
	main.player.position = Vector2(x, main.walk_max - 20)
	for n in main.npcs:
		n.visible = false
	for nd in main.front.get_children():
		if nd.has_meta("exit_arrow"):
			nd.visible = false
	await wait(0.4)

func _who(nm: String, sex: String, o: Dictionary, x: float, y: float, dir := "south", tint := Color.WHITE) -> Avatar:
	var a := Avatar.new()
	main.world.add_child(a)
	a.setup(sex, o, nm, tint)
	a.position = Vector2(main.player.position.x + x, y)
	a.set_motion(dir, false)
	cast.append(a)
	return a

func _shot(n: String) -> void:
	for npc in main.npcs:
		if npc._bubble and is_instance_valid(npc._bubble):
			npc._bubble.visible = false
	for a in cast + [main.player]:          # the bubble's little candies and flakes would sit on a letter
		if a._bubble and is_instance_valid(a._bubble):
			for c in a._bubble.find_children("*", "CPUParticles2D", true, false):
				c.visible = false
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/cbt_%s.png" % [d, n])
	print("shot ", n, " ", get_viewport().get_texture().get_size())

func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.6)
	get_window().size = Vector2i(2560, 1440)
	Prefs.zoom = 1
	main.apply_display()
	main._compliment_cd = 1e9
	var pl: Avatar = main.player

	# ---- the evening: the plaza by the fountain. Two newcomers in the Christmas set (the gift for signing up) meet people
	# in the top clothes. Twice: 4 screen pixels to a game pixel for the tall story, 3 for the feed
	pl.visible = false
	var fem := {"bottom": "bottom_skirt_black", "shoes": "shoes_maryjane_red"}
	var mal := {"bottom": "bottom_suit_black", "shoes": "shoes_sneakers_red"}
	for tall in [true, false]:
		get_window().size = Vector2i(2560, 1440) if tall else Vector2i(1920, 1080)
		main.apply_display()
		await _go("plaza", 480, 21.0)
		pl.visible = false
		if not tall:
			_who("ราเชน", "male", {"hair": "hair_hellfire", "top": "top_demon_lord", "hat": "hat_demon_horns", "back": "wings_shadow_dragon"}.merged(mal), -135, 296)
			_who("ลูน่า", "female", {"hair": "hair_vampire_raven", "top": "top_vampire_queen", "hat": "hat_blood_tiara", "back": "wings_bat_queen"}.merged(fem), 148, 296)
		_who("เซน", "male", {"hair": "hair_silver_long", "top": "top_holy_paladin", "hat": "hat_halo_crown", "back": "wings_seraph_gold"}.merged(mal), -32, 296 if tall else 288)
		_who("มูน", "female", {"hair": "hair_starlight_wave", "top": "top_moon_goddess", "hat": "hat_moon_tiara", "back": "wings_moon_butterfly"}.merged(fem), 33, 296 if tall else 288)
		var a := _who("มินนี่", "female", {"hair": "hair_pigtails_brown", "top": "top_xmas_dress", "bottom": "bottom_xmas_skirt", "shoes": "shoes_maryjane_red", "hat": "hat_xmas_beret", "bubble": "bubble_heart"}, -92, 278 if tall else 272, "east")
		var b := _who("ปาย", "male", {"hair": "hair_messy_brown", "top": "top_xmas_santa", "bottom": "bottom_xmas_santa", "shoes": "shoes_sneakers_red", "hat": "hat_xmas_santa", "bubble": "bubble_candy"}, 60 if tall else 92, 254 if tall else 272, "west")
		await wait(0.6)
		a.say("ชุดสวยมากกก!", 60.0)
		b.say("ไปหาเงินก่อน!", 60.0)
		await wait(0.9)
		await _shot("night4" if tall else "night3")

	# ---- the day's work, 3 screen pixels to a game pixel: a catch at the pier, the harvest on the farm
	await _go("fishing", 330, 12.0)
	pl.visible = true
	pl.sex = "male"
	pl.outfit = {"hair": "hair_messy_brown", "top": "top_flannel_red", "bottom": "bottom_shorts_jeans", "shoes": "shoes_sneakers_red", "hat": "hat_cap_red", "bubble": "bubble_ice"}
	pl.display_name = "ต้น"
	pl.refresh()
	Game.add_item("rod", 1); Game.add_item("bait", 20)
	main.hud._fish_cast()
	await wait(1.0)
	main.bobber_bite(true)
	pl.say("ได้ปลาตัวใหญ่!", 60.0)
	await wait(0.7)
	await _shot("fish")
	main.hud._fish_end("")
	await _go("farm", 250, 11.0)
	while Game.plots.size() < 21:
		Game.plots.append(Game.new_plot())
	var ks: Array = Game.CROPS.keys()
	for i in Game.plots.size():
		Game.plots[i].crop = ks[(i / 3) % ks.size()]
		Game.plots[i].growth = 100.0
		Game.plots[i].water = 80.0
	main.refresh_farm()
	pl.sex = "female"
	pl.outfit = {"hair": "hair_ponytail_blonde", "top": "top_blouse_pink", "bottom": "bottom_jeans_blue", "shoes": "shoes_flats_pink", "bubble": "bubble_flower"}
	pl.display_name = "ข้าวหอม"
	pl.refresh()
	pl.position = Vector2(262, main.walk_max - 2)
	await wait(0.6)
	pl.say("ผักโตแล้ว!", 60.0)
	await wait(0.7)
	await _shot("farm")
	print("CBTPOSTER DONE")
	get_tree().quit()
