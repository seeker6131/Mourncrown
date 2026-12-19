extends Node
## OX offline: the house plays (nearly) perfectly, a draw gives 80% back, random play mostly loses
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 100000
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	var h = main.hud
	h._ox_bet = 100
	h.open_sheet("เกม OX", h._build_ox)
	var res := {"win": 0, "lose": 0, "draw": 0}
	var c0 := Game.coins
	for g in 150:
		h._ox_reset()
		while h._ox_over == "":
			var free := []
			for k in 9:
				if h._ox[k] == "":
					free.append(k)
			await h._ox_move(free.pick_random())
		if h._ox_over.begins_with("ชนะ"): res.win += 1
		elif h._ox_over.begins_with("เสมอ"): res.draw += 1
		else: res.lose += 1
	print("results ", res, " net ", Game.coins - c0)
	var ok: bool = res.lose > res.win * 3 and Game.coins < c0
	print("OXCHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
