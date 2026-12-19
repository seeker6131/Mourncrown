extends Node
## fishing outcomes offline: the line snaps, the fish gets away, cans / bottles / bags / boots, and real fish
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [d, n])
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000
	Game.add_item("rod", 1); Game.add_item("bait", 400)
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.6)
	main.travel("fishing")
	await wait(1.0)
	var seen := {}
	var shot := {}
	for i in 200:
		var before := Game.storage.duplicate()
		main.hud._fish_cast()
		if main.hud._fish_state != "wait":
			print("cast refused at ", i); break
		main.hud._fish_state = "bite"
		var msg_before: String = main.hud.toast_label.text if "toast_label" in main.hud else ""
		await main.hud._fish_pull()
		var got := ""
		for k in Game.storage:
			if Game.storage[k] > before.get(k, 0):
				got = k
		var key := got if got != "" else "miss"
		seen[key] = seen.get(key, 0) + 1
		var tag := got if got.begins_with("fish_junk") else ("miss" if got == "" else "fish")
		if not shot.has(tag):
			shot[tag] = true
			await wait(0.15)
			_shot("fishfun_" + tag)
		await wait(0.05)
	print("outcomes ", seen)
	var ok: bool = seen.get("miss", 0) > 0 and seen.get("fish_junk_can", 0) > 0 and seen.get("fish_junk_bottle", 0) > 0 and seen.get("fish_tilapia", 0) > 0
	print("FISHFUN ", "PASS" if ok else "FAIL")
	get_tree().quit()
