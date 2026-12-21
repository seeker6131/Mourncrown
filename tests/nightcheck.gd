extends Node
## Day and night: the clock's darkness, every outdoor zone's night picture and lights, the street darkened as the
## night picture's pavement while people stay much lighter (body only: names untouched), lamps glowing, someone
## walking in at night lit at once, dusk with a sunset blush, the sea darkened through its own shader, no night in
## the cage, and the morning putting everything back. Screenshots: user://shots/night_*.png
var main
var fails := 0

func _ready() -> void:
	Game.reset_game()
	Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1

func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/night_%s.png" % n)
	print("shot ", n)

## the clock at h o'clock today, then a moment for the street to take the light
func _at(h: float) -> void:
	Game.minutes = floorf(Game.minutes / 1440.0) * 1440.0 + h * 60.0
	await get_tree().create_timer(0.3).timeout

func _lum(c: Color) -> float:
	return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b

func _near(a: Color, b: Color, e := 0.02) -> bool:
	return absf(a.r - b.r) < e and absf(a.g - b.g) < e and absf(a.b - b.b) < e

## the parallax layer in bg showing this texture
func _layer_of(t: Texture2D) -> CanvasItem:
	for c in main.bg.get_children():
		if c is Parallax2D and not c.is_queued_for_deletion() and c.get_child_count() > 0 and c.get_child(0) is Sprite2D \
				and (c.get_child(0) as Sprite2D).texture == t:
			return c
	return null

func _fx_shown() -> int:
	var k := 0
	for f in main._night_fx:
		if (f[0] as Sprite2D).visible and (f[0] as Sprite2D).modulate.a > 0.05:
			k += 1
	return k

func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout

	# the clock
	ok(DayNight.amount(12 * 60.0) == 0.0 and DayNight.amount(7 * 60.0) == 0.0, "noon and 07:00 are day")
	ok(DayNight.amount(23 * 60.0) == 1.0 and DayNight.amount(2 * 60.0) == 1.0 and DayNight.amount(1460 * 60.0) == 1.0,
		"23:00 and 02:00 are night (any day)")
	var dusk := DayNight.amount(18.5 * 60.0)
	var dawn := DayNight.amount(5.75 * 60.0)
	ok(dusk > 0.2 and dusk < 0.8 and dawn > 0.2 and dawn < 0.8, "dusk 18:30 (%.2f) and dawn 05:45 (%.2f) are part way" % [dusk, dawn])
	ok(DayNight.warmth(12 * 60.0) == 0.0 and DayNight.warmth(23 * 60.0) == 0.0 and DayNight.warmth(18.5 * 60.0) > 0.5,
		"the sunset blush only while the night comes in")

	# every outdoor zone has its night picture (same size as the day one) and its lights; the cage has none
	for z: String in main.ZONES:
		var d: Dictionary = DayNight.zone(z)
		if z in DayNight.INDOOR:
			ok(d.is_empty(), "%s: no night indoors" % z)
			continue
		var day: Texture2D = Catalog.tex(main.S + main.ZONES[z].main)
		var night: Texture2D = Catalog.tex(main.S + "zones/zone_%s_night.png" % z)
		ok(not d.is_empty() and night != null and night.get_size() == day.get_size(), "%s: night picture %s" % [z, night.get_size() if night else "none"])
		ok(d.get("lamps", []).size() >= 4, "%s: %d lamps" % [z, d.get("lamps", []).size()])
		ok(_lum(d.get("tint", Color.WHITE)) < 0.45 and _lum(d.get("sky", Color.WHITE)) < 0.2, "%s: the night darkens the street and the sky" % z)
		for l in d.get("lamps", []):
			if float(l[0]) < 0 or float(l[0]) >= day.get_width() or float(l[1]) < 0 or float(l[1]) >= day.get_height():
				ok(false, "%s: lamp %s inside the picture" % [z, l])

	# noon downtown: daylight, nothing changed
	main.travel("downtown")
	await get_tree().create_timer(1.2).timeout
	await _at(12)
	var d: Dictionary = main.ZONES.downtown
	var ground := _layer_of(Catalog.tex(main.S + d.ground))
	ok(main._night_sprite != null and not main._night_sprite.visible, "noon: the night picture is hidden")
	ok(main.player._light == Color.WHITE and ground != null and ground.modulate == Color.WHITE, "noon: people and the ground in daylight")
	ok(_near(RenderingServer.get_default_clear_color(), Color(d.sky)), "noon: the zone's day sky")
	ok(_fx_shown() == 0, "noon: no lamp glows")
	await _shot("downtown_noon")

	# midnight
	await _at(23)
	var night: Dictionary = DayNight.zone("downtown")
	ok(main._night_sprite.visible and main._night_sprite.modulate.a > 0.99, "23:00: the night picture is in")
	ok(_near(ground.modulate, night.tint), "23:00: the ground is as dark as the night picture's pavement %s" % ground.modulate)
	ok(main.player._light == DayNight.PEOPLE and main.player._body.modulate == DayNight.PEOPLE, "23:00: the player's body is lit as people at night")
	ok(_lum(DayNight.PEOPLE) > _lum(night.tint) + 0.35, "people stay much lighter than the street (%.2f vs %.2f)" % [_lum(DayNight.PEOPLE), _lum(night.tint)])
	ok(main.player._name_label.modulate == Color.WHITE and main.player.modulate == Color.WHITE, "the name above the head is not darkened")
	var lamps: int = night.lamps.size()
	ok(_fx_shown() >= lamps, "a glow over every lamp (%d shown, %d lamps)" % [_fx_shown(), lamps])
	var front_glows := 0
	for c in main.front.get_children():
		if c.has_meta("night_fx") and (c as CanvasItem).visible:
			front_glows += 1
	ok(front_glows == night.fore_lamps.size() and front_glows == 2, "the lamp posts in front glow too (%d)" % front_glows)
	ok(_near(RenderingServer.get_default_clear_color(), night.sky), "the sky above the picture is the night sky")
	var arrows_white := true
	for c in main.front.get_children():
		if c.has_meta("exit_arrow") and (c as CanvasItem).modulate != Color.WHITE:
			arrows_white = false
	ok(arrows_white, "the exit arrows are not darkened")
	for c in main.bg.get_children():
		if c.has_meta("spot") and not c.is_queued_for_deletion():
			ok(_near((c as CanvasItem).modulate, DayNight.SIGNS), "a shop sign is only dimmed a little")
			break
	# someone walking in at night takes the light at once
	var a := Avatar.new()
	main.world.add_child(a)
	a.setup("female", Catalog.default_outfit("female"), "ทดสอบ")
	a.position = Vector2(200, 260)
	await get_tree().process_frame
	await get_tree().process_frame
	ok(a._light == DayNight.PEOPLE, "someone arriving at night is lit at once")
	a.queue_free()
	await _shot("downtown_night")

	# dusk: part way, the day picture blushes
	await _at(18.5)
	ok(main._night_sprite.modulate.a > 0.2 and main._night_sprite.modulate.a < 0.8, "18:30: the night is coming in (%.2f)" % main._night_sprite.modulate.a)
	ok(main._day_sprite.modulate != Color.WHITE and main._day_sprite.modulate.r > main._day_sprite.modulate.b, "18:30: a warm sunset on the day picture")
	await _shot("downtown_dusk")

	# the sea at night: darkened through its own shader
	main.travel("fishing")
	await get_tree().create_timer(1.2).timeout
	await _at(23)
	var water := _layer_of(Catalog.tex(main.S + "zones/zone_fishing_water.png"))
	ok(water != null and _near(water.modulate, DayNight.zone("fishing").tint), "the sea is darkened at night")
	await _shot("fishing_night")
	for z in ["park", "plaza", "mine", "farm", "vip", "suburb", "immigration", "hospital"]:
		main._build_zone(z)            # straight in (the VIP card, the mine's opening day are not what is tested)
		await get_tree().create_timer(0.5).timeout
		await _at(23)
		ok(main.zone == z and main._night_sprite != null and main._night_sprite.visible, "%s: night at 23:00" % z)
		await _shot(z + "_night")

	# the cage: no night
	main._build_zone("jail")
	await get_tree().create_timer(0.4).timeout
	ok(main._night_sprite == null and main.night_amount() == 0.0, "the cage has no night")
	ok(main.player._light == Color.WHITE and _near(RenderingServer.get_default_clear_color(), Color(main.ZONES.jail.sky)), "the cage: people and the sky as always")

	# morning: everything back
	main._build_zone("downtown")
	await get_tree().create_timer(0.4).timeout
	await _at(8)
	ground = _layer_of(Catalog.tex(main.S + d.ground))
	ok(not main._night_sprite.visible and main.player._light == Color.WHITE and ground.modulate == Color.WHITE and _fx_shown() == 0,
		"08:00: daylight again everywhere")
	print("NIGHT %s" % ("PASS" if fails == 0 else "FAIL %d" % fails))
	get_tree().quit()
