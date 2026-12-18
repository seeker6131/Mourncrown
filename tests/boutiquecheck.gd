extends Node
## the dressing room: tabs per style, try-on changes only the model, buy+wear, salon styles and colours
var main
var hud
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [d, n])
func _tiles() -> Array:
	return hud._bq_grid.get_children().filter(func(c): return c is Button and not c.is_queued_for_deletion())
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.8)
	hud = main.hud
	var ok := true
	Game.coins = 5000
	Game.gold = 100
	var before: Dictionary = main.player.outfit.duplicate()
	hud.open_boutique("shop")
	await wait(0.4)
	_shot("bq_shop_basic")
	for t in Game.STYLE_ORDER:
		hud._bq_tab = t
		hud._sync_boutique()
		await wait(0.2)
		print("tab ", t, " items=", _tiles().size())
	hud._bq_tab = "B"
	hud._sync_boutique()
	await wait(0.3)
	for t in _tiles():         # the first piece not owned yet (starter pieces are owned from the start)
		t.pressed.emit()
		await wait(0.3)
		if not Game.owns(hud._bq_pick) and Game.item_price(hud._bq_pick).cur == "coins":
			break
	var pick: String = hud._bq_pick
	print("tried ", pick, " model=", hud._bq_model.outfit.get(Catalog.slot_of(pick), ""), " player=", main.player.outfit.get(Catalog.slot_of(pick), ""))
	ok = ok and hud._bq_model.outfit.get(Catalog.slot_of(pick), "") == pick and main.player.outfit == before
	_shot("bq_shop_try")
	var c0: int = Game.coins
	hud._bq_buy.pressed.emit()
	await wait(0.4)
	print("bought: owns=", Game.owns(pick), " wearing=", main.player.outfit.get(Catalog.slot_of(pick), "") == pick, " coins ", c0, "->", Game.coins)
	ok = ok and Game.owns(pick) and main.player.outfit.get(Catalog.slot_of(pick), "") == pick and Game.coins < c0
	_shot("bq_shop_bought")
	hud._bq_tab = "SSS"
	hud._sync_boutique()
	await wait(0.3)
	_shot("bq_shop_premium")
	# broke: the button is off
	Game.coins = 0
	Game.gold = 0
	hud._bq_tab = "SS"
	hud._sync_boutique()
	await wait(0.3)
	var ft: Array = _tiles()
	if not ft.is_empty():
		ft[0].pressed.emit()
		await wait(0.3)
		print("broke: button disabled=", hud._bq_buy.disabled, " text=", hud._bq_buy.text)
		ok = ok and hud._bq_buy.disabled
	hud.close_panels()
	await wait(0.3)
	print("closed: model try-on did not stick, player outfit=", main.player.outfit)
	Game.coins = 5000
	hud.open_boutique("salon")
	await wait(0.4)
	_shot("bq_salon_hair")
	_tiles()[0].pressed.emit()
	await wait(0.3)
	_shot("bq_salon_try")
	hud._bq_tab = "tint"
	hud._sync_boutique()
	await wait(0.3)
	_tiles()[3].pressed.emit()
	await wait(0.3)
	_shot("bq_salon_tint")
	hud._bq_buy.pressed.emit()
	await wait(0.4)
	print("tint bought: ", 3 in Game.tints, " used=", main.player.hair_tint == Catalog.HAIR_TINTS[3])
	ok = ok and 3 in Game.tints and main.player.hair_tint == Catalog.HAIR_TINTS[3]
	hud.open_boutique("vip")
	await wait(0.4)
	_shot("bq_vip")
	get_window().size = Vector2i(720, 1280)
	await wait(0.6)
	hud.open_boutique("shop")
	await wait(0.4)
	_shot("bq_portrait")
	print("BOUTIQUECHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
