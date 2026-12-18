extends Node
## the wardrobe grid: own everything, switch tabs, put things on and take them off by tapping the cards
var main
var bad := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/ward_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	for sx in ["male", "female"]:
		for sl in Catalog.items[sx]:
			for id in Catalog.items[sx][sl]:
				if not Game.owns(id):
					Game.owned.append(id)
	var hud = main.hud
	hud._open_wardrobe()
	for sl in ["top", "back", "hat", "bubble"]:
		hud._ward_tabs[sl].pressed.emit()
		await get_tree().create_timer(0.1).timeout
		var cards: Array = hud._ward_grid.get_children().filter(func(c): return not c.is_queued_for_deletion())
		var want: int = Catalog.items[main.player.sex][sl].size() + (1 if sl in Catalog.OPTIONAL else 0)
		print(sl, " cards ", cards.size(), " want ", want)
		if cards.size() != want: bad += 1
		await _shot(sl)
		# tap the last card: it is worn
		var last: Button = cards[-1]
		last.pressed.emit()
		await get_tree().create_timer(0.1).timeout
		var worn: String = main.player.outfit.get(sl, "")
		print("  wore ", worn, " = ", Catalog.items[main.player.sex][sl][-1])
		if worn != Catalog.items[main.player.sex][sl][-1]: bad += 1
		if sl in Catalog.OPTIONAL:
			cards = hud._ward_grid.get_children().filter(func(c): return not c.is_queued_for_deletion())
			cards[0].pressed.emit()
			await get_tree().create_timer(0.1).timeout
			print("  took off: ", not main.player.outfit.has(sl))
			if main.player.outfit.has(sl): bad += 1
	hud._ward_sex.pressed.emit()
	await get_tree().create_timer(0.2).timeout
	print("sex now ", main.player.sex)
	await _shot("female")
	get_window().size = Vector2i(720, 1280)
	await get_tree().create_timer(1.0).timeout
	hud._open_wardrobe(); hud._open_wardrobe()
	await _shot("portrait")
	print("WARDCHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
