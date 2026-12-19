extends Node
## O-X between players, the screens (messages from the zone server are played in): lobby with a player near,
## the person menu's challenge, an invite, a game in progress, a win; the old house game is gone
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/oxui_%s.png" % [d, n])
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.5)
	main.travel("plaza")
	await wait(1.0)
	var h = main.hud
	var ok := true
	# offline: the table says it needs other players
	h.open_ox()
	await wait(0.3)
	await _shot("offline")
	ok = ok and h._sheet_title.text == "เกม OX"
	# a player standing near (as the zone server would add one)
	var p := Avatar.new()
	main.world.add_child(p)
	p.setup("female", Catalog.random_outfit("female"), "มะปราง")
	p.position = main.player.position + Vector2(40, 0)
	p.set_meta("peer", "pz")
	main.peers["pz"] = p
	h.open_person_menu(p)
	await wait(0.3)
	var has_btn := false
	for c in h._menu_btns.get_children() + h._menu_btns2.get_children():
		if c is Button and c.text == "ชวนเล่น OX":
			has_btn = true
	print("menu has challenge: ", has_btn)
	ok = ok and has_btn
	await _shot("menu")
	h.close_person_menu()
	h.ox_challenge(p)
	await wait(0.3)
	await _shot("challenge")
	# an invite arrives
	h.on_ox({"t": "ox_ask", "from": "pz", "name": "มะปราง", "bet": 100})
	await wait(0.3)
	await _shot("invite")
	ok = ok and h._sheet_title.text == "มีคนชวนเล่น OX"
	# the game starts, it is our turn
	h.on_ox({"t": "ox", "g": {"b": ["", "", "", "", "", "", "", "", ""], "turn": "X", "x": "ผู้เล่น", "o": "มะปราง", "bet": 100, "you": "X", "over": "", "left": 30000}})
	await wait(0.3)
	await _shot("start")
	h.on_ox({"t": "ox", "g": {"b": ["X", "O", "", "", "X", "", "", "O", ""], "turn": "X", "x": "ผู้เล่น", "o": "มะปราง", "bet": 100, "you": "X", "over": "", "left": 18000}})
	await wait(0.3)
	await _shot("mid")
	h.on_ox({"t": "ox", "g": {"b": ["X", "O", "", "", "X", "", "", "O", "X"], "turn": "X", "x": "ผู้เล่น", "o": "มะปราง", "bet": 100, "you": "X", "over": "win", "win": "X", "why": "board", "got": 180, "left": 0}})
	await wait(0.3)
	await _shot("win")
	ok = ok and str(h._oxg.over) == "win"
	# the other side's view of a loss by time
	h.on_ox({"t": "ox", "g": {"b": ["X", "", "", "", "", "", "", "", ""], "turn": "O", "x": "มะปราง", "o": "ผู้เล่น", "bet": 50, "you": "O", "over": "win", "win": "X", "why": "time", "got": 0, "left": 0}})
	await wait(0.3)
	await _shot("lose_time")
	print("OXUI ", "PASS" if ok else "FAIL")
	get_tree().quit()
