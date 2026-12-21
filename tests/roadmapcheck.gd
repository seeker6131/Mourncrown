extends Node
## the roadmap: a system of a later update is not in the closed beta (Game.OPENS): the lottery, the mine (a zone
## of its own) and the stock market (a tab of the bank) open with the open beta. Before its day its place has
## no sign, standing there gives no place button, NPCs do not talk about it and the game does not sell it;
## from its day (the server's clock, Net.now) it is all there. Houses wait for their update in any case.
var main
var bad := 0

func _ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

func _signs_of(action: String) -> int:
	var n := 0
	for s in main._signs:
		if is_instance_valid(s) and s.get_meta("spot")[1] == action:
			n += 1
	return n

func _at(action: String) -> bool:
	return not main.spot.is_empty() and main.spot[1] == action

func _stand(x: float) -> void:
	main.hud.close_panels()
	main.player.position = Vector2(x, 262)
	await get_tree().create_timer(0.3).timeout

func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/roadmap_%s.png" % n)

func _check(open: bool, tag: String) -> void:
	var yes := "there" if open else "not there"
	# the park: the lottery
	main.travel("park")
	await get_tree().create_timer(1.0).timeout
	await _stand(146)
	_ok((_signs_of("lotto") == 1) == open, "%s: lottery sign %s" % [tag, yes])
	_ok(_at("lotto") == open and main.hud.spot_btn.visible == open, "%s: lottery place button %s" % [tag, yes])
	await _shot(tag + "_park")
	main.hud.use_spot()
	await get_tree().create_timer(0.2).timeout
	_ok(main.hud.sheet.visible == open, "%s: the lottery shop opens: %s" % [tag, main.hud.sheet.visible])
	main.hud.close_panels()
	var coins: int = Game.coins
	Game.buy_ticket(7)
	_ok((Game.lotto_tickets.size() == 1) == open and (Game.coins == coins - Game.LOTTO_PRICE) == open,
		"%s: buying a ticket %s" % [tag, "works" if open else "is refused, nothing paid"])
	Game.lotto_tickets.clear()
	Game.coins = coins
	_ok(("ซื้อหวยยัง" in main.zone_lines("park")) == open, "%s: NPCs talk about the lottery: %s" % [tag, open])
	var lines := {}
	for i in 200:
		lines[main._npc_line()] = true
	_ok(lines.has("ซื้อหวยยัง") == open and lines.has("มาเล่น OX กัน"), "%s: passers-by say %s" % [tag, ", ".join(lines.keys())])
	await _stand(515)
	_ok(_at("ox"), "%s: the OX table is there" % tag)
	await _stand(590)
	_ok(_at("bench"), "%s: the bench is there" % tag)
	# the suburb: houses (their update is not out yet, so never in this build)
	main.travel("suburb")
	await get_tree().create_timer(1.0).timeout
	await _stand(548)
	_ok(_signs_of("house") == 0 and not _at("house") and not main.hud.spot_btn.visible, "%s: no house place or sign" % tag)
	_ok(not ("บ้านหลังนั้นขายอยู่นะ" in main.zone_lines("suburb")), "%s: NPCs do not talk about houses for sale" % tag)
	await _shot(tag + "_suburb")
	await _stand(76)
	_ok(_at("bus"), "%s: the bus stop is there" % tag)
	# the mine, past the checkpoint on the left: on the way, in the taxi, reachable only from its day
	_ok((main.neighbour("immigration", -1) == "mine") == open, "%s: left of the checkpoint the mine is %s" % [tag, yes])
	_ok(("mine" in main.hud.zone_order()) == open, "%s: the taxi goes to the mine: %s" % [tag, open])
	main.travel("mine")
	await get_tree().create_timer(1.0).timeout
	_ok((main.zone == "mine") == open, "%s: travelling to the mine %s" % [tag, "works" if open else "is refused"])
	if open:
		await _stand(76)
		_ok(_at("mine_dig") and _signs_of("mine_dig") == 2 and _signs_of("mine_shop") == 1, "%s: the tunnels and the tools shop with their signs" % tag)
		await _shot(tag + "_mine")
	# the stock market: a tab of the bank
	main.travel("downtown")
	await get_tree().create_timer(1.0).timeout
	main.hud.open_bank()
	await get_tree().create_timer(0.4).timeout
	var tab := false
	for b in main.hud._sheet_rows.find_children("*", "Button", true, false):
		if b.text == "หุ้น":
			tab = true
	_ok(tab == open, "%s: the bank's stock tab %s" % [tag, yes])
	main.hud.close_panels()

func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	# the closed beta: 25 Dec 2026, noon Thai time
	Net._clock_off = 1798174800.0 - Time.get_unix_time_from_system()
	_ok(not Game.is_open("lotto") and not Game.is_open("house") and Game.is_open("fish"), "closed beta: lottery and houses closed, the rest open")
	_ok(not Game.is_open("mine") and not Game.is_open("stocks") and not Game.is_open("mine_dig") and not Game.zone_open("mine"), "closed beta: the mine and the stock market closed")
	await _check(false, "cbt")
	# a second before the open beta, then the open beta: 1 Jan 2027 00:00 Thai time
	Net._clock_off = float(Game.OPENS.lotto) - 1.0 - Time.get_unix_time_from_system()
	_ok(not Game.is_open("lotto"), "31 Dec 2026 23:59:59: still closed")
	Net._clock_off = float(Game.OPENS.lotto) + 1.0 - Time.get_unix_time_from_system()
	_ok(Game.is_open("lotto") and Game.is_open("mine") and Game.is_open("stocks") and not Game.is_open("house"), "1 Jan 2027 00:00:01: the lottery, the mine and the stock market open, houses still wait")
	await _check(true, "obt")
	Net._clock_off = 0.0
	print("ROADMAPCHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
