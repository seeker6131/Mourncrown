extends Node
## the rod held while fishing: the generated long rod (not the shop icon) with its grip in the hand, the tip out
## over the water above the head, the line from the tip to the bobber (and down with it on a bite), the bobber in
## the sea under the tip and not under a button; held out to the left, to the right at the left end of the pier
## so the line stays in the picture; gone again when fishing stops. The shop / bag icon is the new 32x32 one.
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/rod_%s.png" % [d, n])
	print("shot ", n)
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 50
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _cast_at(x: float, tag: String, zoom: int) -> void:
	var h = main.hud
	var pl: Avatar = main.player
	Prefs.zoom = zoom
	main.apply_display()
	pl.position.x = x
	await wait(0.5)
	Game.add_item("rod", 1)
	Game.add_item("bait", 5)
	h._fish_cast()
	await wait(0.8)
	var rod: Sprite2D = main._rod
	ok(rod != null and is_instance_valid(rod), tag + ": a rod in the hand")
	if rod == null:
		return
	ok(rod.texture != null and rod.texture.resource_path.ends_with("fish/fish_rod_held.png") and rod.texture.get_size() == Vector2(48, 48),
		tag + ": it is the long held rod (%s)" % (rod.texture.resource_path if rod.texture else "none"))
	var side := -1.0 if rod.flip_h else 1.0
	var half := rod.texture.get_size() / 2.0
	var grip := rod.position + Vector2((main.ROD_GRIP.x - half.x) * side, main.ROD_GRIP.y - half.y)
	ok(grip.distance_to(Vector2(main.ROD_HAND.x * side, main.ROD_HAND.y)) < 0.6, tag + ": the grip is in the hand (%s)" % grip)
	var tip := rod.position + Vector2((main.ROD_TIP.x - half.x) * side, main.ROD_TIP.y - half.y)
	ok(tip.y < -41.0 and absf(tip.x) > 40.0, tag + ": the tip is out at the side above the head (%s)" % tip)
	var line: Line2D = main._line
	var bob: Sprite2D = main._bobber
	ok(line.points[0].distance_to(pl.position + tip) < 0.6, tag + ": the line starts at the tip")
	ok(absf(bob.position.x - (pl.position.x + tip.x)) <= 64.0 and bob.position.y >= main.BOBBER_Y_MIN, tag + ": the bobber is in the sea under the tip or cast a little out (%s, tip x %.0f)" % [bob.position, pl.position.x + tip.x])
	ok(bob.position.x > 8.0 and bob.position.x < main.world_w - 8.0, tag + ": the bobber is inside the zone (x %.0f of %d)" % [bob.position.x, main.world_w])
	# the bobber's dip is the bite: on the screen, no button over it (the bar at the bottom, the fishing buttons);
	# lifted as near the pier as it goes, a dip may touch the edge of a button by a few pixels
	var br: Rect2 = bob.get_global_transform_with_canvas() * Rect2(-4, -6, 8, 12)
	var px: float = br.size.y / 12.0
	var vis := get_viewport().get_visible_rect()
	ok(vis.encloses(br.grow_individual(0, 0, 0, 4.0 * px)), tag + ": the bobber %s is on the screen %s, dipped too" % [br, vis])
	for c: Control in [h.bar, h.action_box, h.fish_box]:
		if c.is_visible_in_tree():
			var cr := c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
			ok(not cr.intersects(br.grow_individual(0, 0, 0, 4.0 * px).grow(-3.0 * px)), tag + ": the bobber %s is not under %s %s" % [br, c.name, cr])
	main.bobber_bite(true)
	ok(line.points[1].distance_to(bob.position + Vector2(0, -3)) < 0.6, tag + ": on a bite the line goes down with the bobber")
	await wait(0.3)
	await _shot(tag)
	main.bobber_bite(false)
	h._fish_state = ""
	main.stop_fishing()
	await wait(0.2)
	ok(main._rod == null and main._line == null and main._bobber == null, tag + ": fishing stopped, rod and line gone")
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	get_window().size = Vector2i(1280, 720)
	main.travel("fishing")
	await wait(1.2)
	for n in main.npcs:     # nobody standing in front of the picture
		n.visible = false
	main.player.set_motion("south", false)
	await _cast_at(330.0, "middle_z2", 2)
	ok(not main._rod, "between casts there is no rod")
	await _cast_at(330.0, "middle_z1", 1)
	await _cast_at(main.world_w - 24.0, "right_end_z2", 2)
	await _cast_at(24.0, "left_end_z2", 2)
	for shape in [Vector2i(900, 415), Vector2i(915, 330), Vector2i(412, 860)]:
		get_window().size = shape
		await wait(0.5)
		for z in [1, 2]:
			await _cast_at(330.0, "%dx%d_z%d" % [shape.x, shape.y, z], z)
	get_window().size = Vector2i(1280, 720)
	await wait(0.3)
	var ic: Texture2D = Game.item_icon("rod")
	ok(ic != null and ic.get_size() == Vector2(32, 32), "the shop / bag icon is the new 32x32 rod")
	print("RODCHECK %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
