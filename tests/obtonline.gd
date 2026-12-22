extends Node
## The open beta's mine, stock market, port and island against the local server, as a developer (they try both before
## 1 Jan 2027; run with ADMIN=1): the server rolls the rocks and the ore, quick taps never leave the game's rocks
## different from the server's, the pickaxe is bought from the server; the bank's stock tab shows the six companies
## with their prices and lines, buying and selling go through at the price on screen (the server's sums), a price
## that moved is refused and the window takes the new one. Shots in landscape and portrait.
##   CITYLIFE_SERVER=http://127.0.0.1:8799 CITYLIFE_TOKEN=cccc...   (Tester, account 1, a developer)
var main
var h
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func shot(n: String) -> void:
	await wait(0.3)
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/obt_%s.png" % [d, n])
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func buttons(n: Node, out := []) -> Array:
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree():
			out.append(c)
		buttons(c, out)
	return out
func button(n: Node, prefix: String) -> Button:
	for b in buttons(n):
		if b.text.begins_with(prefix):
			return b
	return null
func press(n: Node, prefix: String) -> bool:
	var b := button(n, prefix)
	if b and not b.disabled:
		b.pressed.emit()
		return true
	return false
func server_state() -> Dictionary:
	var r := await Net._request("/__state", HTTPClient.METHOD_GET)
	return r.data if typeof(r.data) == TYPE_DICTIONARY else {}
## the queue sent and the server's state in place
func synced() -> void:
	for i in 40:
		if Net._queue.is_empty() and not Net._inflight:
			break
		await wait(0.1)
	Net.refresh()
	await Net.state_applied

func _ready() -> void:
	if not Net.enabled:
		print("OBTONLINE SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	get_window().size = Vector2i(1280, 720)
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func _run() -> void:
	await wait(1.0)
	for i in 60:
		if Net.ready_to_play:
			break
		await wait(0.1)
	ok(Net.ready_to_play and Net.is_dev, "signed in as Tester, a developer")
	await Net._request("/__state", HTTPClient.METHOD_POST, JSON.stringify({"onboarded": true, "coins": 60000, "hunger": 100}))
	Net.refresh()
	await Net.state_applied
	main.start_screen.enter()
	await wait(1.0)
	h = main.hud
	ok(Game.is_open("mine") and Game.is_open("stocks"), "a developer sees the mine and the market before 1 Jan 2027")
	# ---- the mine
	main.travel("mine")
	await wait(1.2)
	ok(main.zone == "mine" and Net._ws_zone == "mine", "in the mine, and in its zone on the server")
	Game.buy_item("pickaxe", 1)
	await synced()
	ok(Game.count("pickaxe") == 1 and Game.coins == 60000 - Game.ITEMS.pickaxe.buy, "a pickaxe bought from the server")
	main.player.position = Vector2(76, 262)
	await wait(0.4)
	h.use_spot()                 # the tunnel: into the cave, its own zone on the server
	await wait(1.2)
	ok(main.zone == "mine_cave" and Net._ws_zone == "mine_cave", "through the tunnel into the cave, and in its zone on the server")
	for i in 30:
		if Game.mine_rocks().size() == Game.MINE_SLOTS:
			break
		await wait(0.1)
	await wait(0.3)
	var srv := await server_state()
	ok(Game.mine_rocks().size() == Game.MINE_SLOTS and str(srv.get("mine", {}).get("r", [])) == str(Game.mine_rocks()),
		"the cave's rocks are the server's: %s" % [Game.mine_rocks()])
	ok(main._cave_rocks.size() == Game.MINE_SLOTS and main._cave_rocks.all(func(r): return r.get_meta("kind", "") != ""),
		"the cave floor shows them")
	await shot("tunnel")
	# break rock 0, a swing a second
	var kind := str(Game.mine_rocks()[0][0])
	var need := int(Game.mine_rocks()[0][1])
	var ore := "ore_" + kind
	var had := Game.count(ore)
	for k in need:
		main.cave_swing(0)
		await wait(1.05)
	await wait(0.6)
	ok(Game.count(ore) == had + 1, "the %s rock broke after %d swings: the server's ore %s in the bag" % [kind, need, Game.item_name(ore)])
	await synced()
	srv = await server_state()
	ok(int(srv.get("storage", {}).get(ore, 0)) == Game.count(ore) and str(srv.mine.r) == str(Game.mine_rocks()), "the server agrees: the ore, the new rock")
	ok(int(srv.mine.get("wear", 0)) == need and int(Game.mine.get("wear", 0)) == need, "the pickaxe wore %d swings on both" % need)
	# a burst of taps on one rock, then a calm swing: the game never shows rocks the server does not have
	for k in 6:
		main.cave_swing(1)
	await wait(1.2)
	main.cave_swing(2)
	await wait(1.5)
	await synced()
	srv = await server_state()
	ok(str(srv.mine.r) == str(Game.mine_rocks()) and int(srv.mine.wear) == int(Game.mine.wear), "after a burst of taps the game's rocks are still the server's (%s)" % [srv.mine.r])
	h.close_panels()
	# ---- the stock market (a tab of the bank)
	main.travel("downtown")
	await wait(1.2)
	h.open_bank()
	await wait(0.5)
	ok(press(h._sheet_rows, "หุ้น"), "the bank has the stock tab")
	for i in 40:
		if not h._stock.is_empty():
			break
		await wait(0.1)
	await wait(0.4)
	var px: Dictionary = h._stock.get("px", {})
	var cards := Game.STOCKS.filter(func(c): return h._sheet_rows.find_child("stock_" + c.sym, true, false) != null)
	ok(bool(h._stock.get("open", false)) and cards.size() == Game.STOCKS.size() and px.size() == Game.STOCKS.size(), "six companies with their prices")
	ok(h._stock.get("h", {}).get("FARM", []).size() >= 2, "each with the line of its last hours")
	await shot("stocks")
	var card: Control = h._sheet_rows.find_child("stock_FARM", true, false)
	ok(press(card, "ซื้อ / ขาย"), "a company's buy / sell row opens")
	await wait(0.3)
	card = h._sheet_rows.find_child("stock_FARM", true, false)
	press(card, "+10")
	await wait(0.2)
	card = h._sheet_rows.find_child("stock_FARM", true, false)
	ok(h._stock_n == 11, "the amount: 1 + 10 = %d" % h._stock_n)
	var p := int(px.FARM)
	var cost := Game.stock_buy_cost(p, 11)
	var c0 := Game.coins
	await shot("stocks_trade")
	ok(press(card, "ซื้อ "), "buy pressed")
	for i in 40:
		if not h._stock_busy and Game.stock_held("FARM") > 0:
			break
		await wait(0.1)
	ok(Game.stock_held("FARM") == 11 and Game.coins == c0 - cost, "11 shares at %s: paid %d coins (coins %d -> %d)" % [Game.satang_text(p), cost, c0, Game.coins])
	await synced()
	srv = await server_state()
	ok(int(srv.get("stocks", {}).get("FARM", {}).get("n", 0)) == 11 and int(srv.coins) == Game.coins, "the server holds the same 11 shares and coins")
	# sell 1
	h._stock_pick = "FARM"
	h._stock_n = 1
	h.refresh_sheet()
	await wait(0.3)
	card = h._sheet_rows.find_child("stock_FARM", true, false)
	var gets := Game.stock_sell_gets(p, 1)
	c0 = Game.coins
	ok(press(card, "ขาย ได้"), "sell pressed")
	for i in 40:
		if not h._stock_busy and Game.stock_held("FARM") == 10:
			break
		await wait(0.1)
	ok(Game.stock_held("FARM") == 10 and Game.coins == c0 + gets, "sold 1: got %d coins" % gets)
	# a price that is not the market's any more
	var r: Dictionary = await Net.act_wait("stock_buy", {"sym": "FARM", "n": 1, "p": p + 1})
	ok(not r.get("ok", false) and str(r.get("err", "")) == "price", "a price the market does not have: refused (%s)" % r.get("msg", ""))
	# portrait
	get_window().size = Vector2i(720, 1280)
	await wait(0.8)
	h.refresh_sheet()
	await wait(0.4)
	await shot("stocks_portrait")
	var win := _rect(h.sheet)
	var small := buttons(h._sheet_rows).filter(func(b): var rr := _rect(b); return rr.size.y < 32)
	ok(small.is_empty(), "portrait: every button of the market at least 32 px tall")
	ok(win.size.x <= 720 and _rect(h._sheet_rows).size.x <= win.size.x, "portrait: the market fits the window's width")
	get_window().size = Vector2i(1280, 720)
	await wait(0.6)
	# ---- the port and the island: swimwear from the server, the ferry waits for the server's yes before landing
	h.close_panels()
	main.travel("port")
	await wait(1.2)
	ok(main.zone == "port" and Net._ws_zone == "port", "at the port, and in its zone on the server")
	var sx: String = main.player.sex
	var top: String = Game.SWIM_SHOP[sx][0]
	var bottom: String = Game.SWIM_SHOP[sx][2]
	c0 = Game.coins
	var ok_ferry: bool = await Game.ferry("island")
	ok(not ok_ferry and not Game.on_island, "no swimwear on: the ferry refuses")
	Game.buy_clothes(top)
	Game.buy_clothes(bottom)
	main.player.outfit["top"] = top
	main.player.outfit["bottom"] = bottom
	main.player.refresh()
	main.save_player()
	await synced()
	srv = await server_state()
	ok(srv.get("player", {}).get("outfit", {}).get("top", "") == top and top in srv.get("owned", []), "the swimwear bought and worn on the server")
	c0 = Game.coins
	await h._take_ferry("island")
	await wait(1.4)
	srv = await server_state()
	ok(main.zone == "island" and Net._ws_zone == "island" and bool(srv.get("island", false)) and int(srv.coins) == c0 - Game.FERRY_FARE,
		"the ferry: the server took the fare and has us on the island, its zone let us in")
	main.player.position = Vector2(133, 262)
	await wait(0.4)
	c0 = Game.coins
	main.drink("drink_punch")
	await synced()
	srv = await server_state()
	ok(int(srv.coins) == c0 - Game.DRINKS.drink_punch.price and Game.coins == int(srv.coins), "a fruit punch paid on the server")
	var bad_outfit: Dictionary = main.player.outfit.duplicate()
	bad_outfit["top"] = Catalog.default_outfit(sx).top
	r = await Net.act_wait("profile", {"sex": sx, "outfit": bad_outfit, "name": main.player.display_name})
	ok(not r.get("ok", false) and str(r.get("err", "")) == "swim", "on the island the server keeps the swimwear on")
	await shot("island_online")
	await h._take_ferry("port")
	await wait(1.4)
	srv = await server_state()
	ok(main.zone == "port" and not bool(srv.get("island", true)), "back at the port, off the island on the server too")
	print("OBTONLINE ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
