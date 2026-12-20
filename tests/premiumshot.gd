extends Node
## the premium tops: every pose present, the generated aura loops behind the wearer
var main
var fails := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c: fails += 1
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	var row := Node2D.new()
	main.player.get_parent().add_child(row)
	var i := 0
	for p in [["male", "top_royal_crimson"], ["male", "top_starlight_navy"], ["female", "top_crystal_gown"], ["female", "top_phoenix_gown"]]:
		ok(p[1] in Catalog.items[p[0]]["top"], "%s in the %s catalog" % [p[1], p[0]])
		ok(Game.item_price(p[1]).cur == "gold" and Game.style_of(p[1]) in ["SS", "SSS"] and Game.is_premium(p[1]),
			"%s sold for gold in the VIP boutique, top tier (%s %d)" % [p[1], Game.item_price(p[1]).cur, Game.item_price(p[1]).amount])
		var a: Avatar = load("res://scripts/avatar.gd").new()
		row.add_child(a)
		var o: Dictionary = Catalog.default_outfit(p[0])
		o["top"] = p[1]
		a.setup(p[0], o, Catalog.item_name(p[1]))
		a.position = main.player.position + Vector2(-90 + i * 60, 0)
		for pose in [["wave", "south"], ["sit", "west"]]:
			ok(a.has_pose(pose[0], pose[1]), "%s has %s" % [p[1], pose[0]])
		ok(a._aura.visible, "%s shows its aura" % p[1])
		i += 1
	main.player.visible = false
	await get_tree().create_timer(0.7).timeout
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var sc: Vector2 = Vector2(img.get_size()) / get_viewport().get_visible_rect().size
	var at: Vector2 = (get_viewport().get_canvas_transform() * main.player.global_position) * sc
	img.save_png("user://shots/premium.png")
	print("PREMIUM %s" % ("PASS" if fails == 0 else "FAIL %d" % fails))
	get_tree().quit()
