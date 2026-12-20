extends Node
## Gold (the top-up money) in the game, offline: the gold counter opens the top-up window (not before the checkpoint
## window is done), the settings has a way in too, offline the window says top-ups need the server; the VIP card costs
## 99 gold (short: the top-up window instead); a premium piece needs the card and enough gold; the team's clothes
## form (tier / shop / price, as the server sends it) changes where a piece is sold and for what
var main
var h
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func texts(n: Node, out := []) -> Array:
	for c in n.get_children():
		if (c is Label or c is Button) and c.is_visible_in_tree():
			out.append(c.text)
		texts(c, out)
	return out
func sheet_has(t: String) -> bool:
	return texts(h._sheet_rows).any(func(x): return t in x)
func _ready() -> void:
	Game.reset_game()
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(1.0)
	h = main.hud
	# a new character at the checkpoint: the gold counter does nothing yet
	ok(not Game.onboarded, "a new character starts at the checkpoint")
	h.open_topup()
	await wait(0.2)
	ok(not h.sheet.visible, "before the checkpoint window is done, the top-up window does not open")
	Game.onboarded = true
	for c in main.get_children():
		if c.get_script() == preload("res://scripts/onboarding.gd"):
			c.queue_free()
	await wait(0.3)
	# the gold counter: a tap opens the window
	Game.gold = 0
	h.refresh_money()
	ok(h.gold_lbl.text == "0", "gold counter shows 0")
	var box: Control = h.gold_lbl.get_parent()
	ok(box.mouse_filter == Control.MOUSE_FILTER_STOP and box.size.y >= 20, "the gold counter takes taps (%s)" % box.size)
	var tap := InputEventScreenTouch.new()
	tap.pressed = true
	box.gui_input.emit(tap)
	await wait(0.4)
	ok(h.sheet.visible and h._sheet_title.text == "เติมโกลด์", "tapping the gold counter opens the top-up window")
	ok(sheet_has("0 โกลด์"), "the window shows the gold the player has")
	ok(sheet_has("เติมโกลด์ได้เฉพาะตอนเล่นออนไลน์"), "offline: top-ups need the server")
	h.close_panels()
	# the settings: a way in too
	h.open_settings()
	await wait(0.3)
	var b: Button = h._sheet_rows.find_child("TopupOpen", true, false)
	# (the settings' top-up button is for the online game; offline the gold counter still opens the window)
	ok((b != null and "เติมโกลด์" in b.text) == Net.enabled, "settings has a top-up button when online (online %s)" % Net.enabled)
	if b:
		b.pressed.emit()
		await wait(0.4)
		ok(h._sheet_title.text == "เติมโกลด์", "the settings button opens the top-up window")
	h.close_panels()
	# the VIP card: 99 gold, for life
	Game.vip_pass = false
	Game.gold = 50
	h._buy_vip_pass()
	await wait(0.4)
	ok(not Game.vip_pass and Game.gold == 50, "not enough gold: no card, no gold taken")
	ok(h.sheet.visible and h._sheet_title.text == "เติมโกลด์", "not enough gold: the top-up window opens")
	h.close_panels()
	ok(main.travel_block("vip") == "vip", "no card: the VIP quarter is closed")
	Game.gold = 120
	h._buy_vip_pass()
	ok(Game.vip_pass and Game.gold == 21, "120 gold: the card for 99, 21 left (%d)" % Game.gold)
	ok(main.travel_block("vip") == "", "with the card the VIP quarter is open")
	# a premium piece: sold for gold in the VIP boutique only
	var prem := ""
	for id in Catalog.items[main.player.sex]["top"]:
		if Game.is_premium(id) and not Game.owns(id):
			prem = id
			break
	ok(prem != "", "a premium top for this character: %s" % prem)
	var price: int = Game.item_price(prem).amount
	ok(price >= 1 and price <= 99, "a premium piece costs 1-99 gold (%d)" % price)
	Game.gold = price - 1
	ok(not Game.buy_clothes(prem) and not Game.owns(prem) and Game.gold == price - 1, "one gold short: not bought")
	Game.vip_pass = false
	Game.gold = 500
	ok(not Game.buy_clothes(prem) and Game.gold == 500, "no VIP card: a premium piece is not sold")
	Game.vip_pass = true
	ok(Game.buy_clothes(prem) and Game.owns(prem) and Game.gold == 500 - price, "with the card and the gold: bought (%d left)" % Game.gold)
	# the team's form, as the server sends it: a coin piece moved to the boutique, another taken off sale
	var coin_top := ""
	for id in Catalog.items[main.player.sex]["top"]:
		if Game.item_price(id).cur == "coins" and not Game.owns(id):
			coin_top = id
			break
	var other := ""
	for id in Catalog.items[main.player.sex]["bottom"]:
		if Game.item_price(id).cur == "coins" and not Game.owns(id):
			other = id
			break
	Game.set_price_over({coin_top: ["SS", "gold", 45], other: ["B", "none", 0], "nonsense": ["X", "gold", 1]}, 2.0)
	ok(Game.is_premium(coin_top) and Game.item_price(coin_top).amount == 45 and Game.style_of(coin_top) == "SS", "%s now 45 gold, tier SS" % coin_top)
	ok(not Game.for_sale(other) and not Game.buy_clothes(other), "%s off sale: cannot be bought" % other)
	ok(not Game.price_over.has("nonsense"), "a bad entry from the server is ignored")
	ok(Game.item_fashion(coin_top) == Game.TIER_FASHION["SS"], "fashion points follow the tier set by the team")
	# the shops follow: the clothes shop no longer has it, the VIP boutique does
	h.open_boutique("shop")
	await wait(0.4)
	var in_shop := false
	for t in h._bq_tab_list():
		h._bq_tab = t[0]
		if coin_top in h._bq_items() or other in h._bq_items():
			in_shop = true
	ok(not in_shop, "the clothes shop sells neither piece now")
	h.open_boutique("vip")
	await wait(0.4)
	var in_vip := false
	for t in h._bq_tab_list():
		h._bq_tab = t[0]
		if coin_top in h._bq_items():
			in_vip = true
	ok(in_vip, "the VIP boutique sells %s" % coin_top)
	h.close_panels()
	Game.set_price_over({}, 3.0)
	ok(Game.item_price(coin_top).cur == "coins", "back to the game's own table")
	# the QR (the server makes it: here a small made-up one) drawn black on white with a white edge of 4 squares
	var rows := []
	for y in 21:
		var line := ""
		for x in 21:
			line += "1" if (x + y) % 3 == 0 else "0"
		rows.append(line)
	var img: Image = h.qr_image(rows, 3)
	ok(img.get_width() == (21 + 8) * 3 and img.get_height() == img.get_width(), "QR picture: 21 squares + white edge, 3 px a square (%d)" % img.get_width())
	var right := true
	for y in 21:
		for x in 21:
			var dark: bool = img.get_pixel((x + 4) * 3 + 1, (y + 4) * 3 + 1).r < 0.5
			right = right and dark == (rows[y][x] == "1")
	ok(right, "every square in its place")
	ok(img.get_pixel(5, 5) == Color.WHITE and img.get_pixel(img.get_width() - 2, img.get_height() - 2) == Color.WHITE, "white edge around it")
	# the QR part of the window: the picked amount, the QR, the account name to check in the bank app
	h._tu_info = {"ok": true, "open": true, "name": "ร้าน ไลฟ์ซิตี้", "amounts": [29, 99]}
	h._tu_amt = 99
	h._tu_qr = {99: {"payload": "x", "rows": rows, "tex": ImageTexture.create_from_image(h.qr_image(rows, 1))}}
	var vb := VBoxContainer.new()
	h.add_child(vb)
	h._topup_qr_view(vb)
	await wait(0.2)
	var qr: TextureRect = vb.find_child("TopupQR", true, false)
	ok(qr != null and qr.texture != null and qr.size.x >= 170 and qr.texture_filter == CanvasItem.TEXTURE_FILTER_NEAREST, "QR shown big and sharp (%s)" % (qr.size if qr else Vector2.ZERO))
	var all := " ".join(texts(vb))
	ok("จ่าย 99 บาท ได้ 99 โกลด์" in all and "ร้าน ไลฟ์ซิตี้" in all, "says the amount, the gold and the name to check")
	vb.queue_free()
	h._tu_amt = 0
	h._tu_qr = {}
	vb = VBoxContainer.new()
	h.add_child(vb)
	h._topup_qr_view(vb)
	await wait(0.1)
	ok("กำลังสร้าง QR" in " ".join(texts(vb)), "another amount: waits for its QR (no amount inside, typed in the bank app)")
	vb.queue_free()
	h._tu_qr = {0: {"err": "สร้าง QR ไม่สำเร็จ"}}
	vb = VBoxContainer.new()
	h.add_child(vb)
	h._topup_qr_view(vb)
	await wait(0.1)
	ok("ลองใหม่" in " ".join(texts(vb)), "a QR that failed: try again")
	vb.queue_free()
	h._tu_qr = {}
	h._tu_info = {}
	h._tu_amt = -1
	print("GOLDCHECK %s" % ("PASS" if bad == 0 else "FAIL %d" % bad))
	get_tree().quit()
