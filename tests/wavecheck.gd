extends Node
## wave in every outfit piece: either every layer has waving frames, or the character stays standing whole
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	var pl: Avatar = main.player
	var bad := 0
	var waved := 0
	var spoke := 0
	for sex in ["male", "female"]:
		for slot in Catalog.SLOTS:
			for item in Catalog.items[sex][slot]:
				var o: Dictionary = pl.outfit.duplicate()
				o[slot] = item
				pl.setup(sex, o, "T")
				pl.dir = "south"
				pl.walking = false
				pl.action = ""
				main.player_emote("wave")
				await get_tree().process_frame
				if pl.action == "wave":
					waved += 1
					# every layer shown must be a waving sheet
					for l in ["base", "bottom", "shoes", "top", "hair", "glasses", "hat", "back_b"]:
						var s: Sprite2D = pl._sprites[l]
						if s.texture and not s.texture.resource_path.contains("_wave_"):
							print("MIXED ", item, " layer ", l, " ", s.texture.resource_path)
							bad += 1
				else:
					spoke += 1
					for l in ["base", "top", "hair"]:
						var s: Sprite2D = pl._sprites[l]
						if s.texture and not s.texture.resource_path.contains("_idle_"):
							print("NOT STANDING ", item, " ", l)
							bad += 1
				pl.action = ""
	var menu: Array = main.hud.emote_win.find_children("*", "Button", true, false) \
		.filter(func(b): return b.has_meta("label")).map(func(b): return b.get_meta("label"))
	print("waved ", waved, " greeted instead ", spoke, " menu ", menu)
	if menu.has("หัวปูด") or menu.has("เลือดกำเดา"):
		bad += 1
	print("WAVECHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
