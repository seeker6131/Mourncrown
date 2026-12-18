extends Node
## press everything: every zone, every spot, every visible button in every window (a few rounds, seeded)
var main
const SKIP := ["ออกจาก", "ลบ", "รีเซ็ต", "Google", "เข้าสู่ระบบ", "ล็อกเอาต์", "เริ่มใหม่", "รายงาน", "ส่งรายงาน"]
var presses := 0
func _ready() -> void:
	seed(int(OS.get_environment("SEED")) if OS.get_environment("SEED") != "" else 7)
	Game.reset_game(); Game.onboarded = true; Game.coins = 99999; Game.hunger = 80.0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _buttons(n: Node, out: Array) -> void:
	if n is CanvasItem and not n.is_visible_in_tree():
		return
	if n is BaseButton and not n.disabled:
		var t: String = n.text if "text" in n else ""
		var tip: String = n.tooltip_text
		for s in SKIP:
			if t.contains(s) or tip.contains(s):
				return
		out.append(n)
	for c in n.get_children():
		_buttons(c, out)
func _mash(times: int) -> void:
	for i in times:
		var bs := []
		_buttons(main.hud, bs)
		if bs.is_empty():
			return
		var b: BaseButton = bs.pick_random()
		if not is_instance_valid(b) or not b.is_inside_tree():
			continue
		presses += 1
		if b.toggle_mode:
			b.button_pressed = not b.button_pressed
		b.pressed.emit()
		await get_tree().process_frame
		await get_tree().process_frame
		if main.hud.typing():
			WebInput.close()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	if OS.get_environment("PORTRAIT") != "":
		get_window().size = Vector2i(400, 860)
	await get_tree().create_timer(0.5).timeout
	for round in 2:
		for z in main.ZONES.keys():
			if z == "jail":
				continue
			await main.travel(z)
			await get_tree().create_timer(0.4).timeout
			print("zone ", main.zone, " round ", round)
			for sp in main.ZONES[z].get("spots", []):
				main.player.position.x = sp[0]
				await get_tree().create_timer(0.15).timeout
				main.hud.use_spot()
				await get_tree().create_timer(0.1).timeout
				await _mash(12)
				main.hud.close_panels()
			for f in ["open_bag", "open_friends", "open_settings", "_open_wardrobe", "open_id_card", "_open_map", "_open_chat"]:
				main.hud.call(f)
				await get_tree().process_frame
				await _mash(8)
				main.hud.close_panels()
			if main.zone != z:
				continue
			# random walking about
			for k in 20:
				main.player.position.x = randf_range(10, main.world_w - 10)
				await get_tree().process_frame
			await _mash(10)
			main.hud.close_panels()
			Game.coins = 99999
			Game.hunger = 80.0
	# locked up: mash everything in the cage, then lying fainted on the street
	Game.jailed = true
	Game.aggression = 100.0
	Game.jail_changed.emit()
	await main.travel("jail")
	await get_tree().create_timer(0.4).timeout
	print("zone ", main.zone, " jailed")
	await _mash(60)
	Game.jailed = false
	Game.aggression = 0.0
	Game.jail_changed.emit()
	await get_tree().create_timer(1.0).timeout
	Game.coins = 0
	Game.hunger = 0.0
	Game.faint()
	await get_tree().create_timer(0.4).timeout
	print("fainted in ", main.zone)
	await _mash(60)
	print("still fainted ", Game.fainted, " amb disabled ", main.hud._amb_btn.disabled)
	print("MONKEY DONE presses ", presses)
	get_tree().quit()
