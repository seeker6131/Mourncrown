extends Node
## One starter outfit (owner, 22 Dec: "ต้องมีแค่ชุดเริ่มต้น 1 ชุดเท่านั้น ที่ได้จาก ตม."), the real game against the real server
## code (CITYLIFE_SERVER, CITYLIFE_TOKEN: a fresh account): a look chosen by tapping at the checkpoint is all a new player
## owns (with the Christmas set, a gift); the wardrobe shows that; the shops sell the rest; the sex button still works both
## ways; signing in again brings the same look back
var main
var bad := 0

func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/shots/oneset_%s.png" % [OS.get_user_data_dir(), n])

func settle() -> void:
	for i in 40:
		await wait(0.1)
		if Net._queue.is_empty() and not Net._inflight:
			break
	Net.refresh()
	await Net.state_applied

func server(set_ := {}) -> Dictionary:
	var r: Dictionary = await Net._request("/__state", HTTPClient.METHOD_POST if not set_.is_empty() else HTTPClient.METHOD_GET, JSON.stringify(set_))
	return r.data

func starters(owned: Array) -> Array:
	var out := owned.filter(func(id): return Game.is_starter(str(id)))
	out.sort()
	return out

func same(a: Dictionary, b: Dictionary) -> bool:
	return a.size() == b.size() and a.keys().all(func(k): return str(a[k]) == str(b.get(k, "")))

func _ready() -> void:
	if not Net.enabled:
		print("ONESET SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Prefs.walked = true; Prefs.news_seen = Updates.newest(); Prefs.ui_size = 0; Prefs.orientation = "auto"
	get_window().size = Vector2i(412, 860)
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Net.start_login()
	await Net.logged_in
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	var h = main.hud
	# the checkpoint: every free piece can be tried, the last one tapped is the one
	var ob = main.checkpoint
	for id in Catalog.STARTER.male.hair + ["hair_bowlcut"]:
		ob._set_piece("hair", id)
	for id in Catalog.STARTER.male.top:
		ob._set_piece("top", id)
	await wait(0.2)
	await shot("checkpoint")
	ob._name_edit.text = "Tester"
	ob._confirm_look()
	await wait(0.8)
	ob._take("rod")
	await settle()
	var look := {"hair": "hair_bowlcut", "top": "top_flannel_red", "bottom": "bottom_shorts_jeans", "shoes": "shoes_sneakers_red"}
	var set_ := look.values()
	set_.sort()
	var st := await server()
	ok(starters(st.owned) == set_, "the server gave the chosen look only: %s" % [starters(st.owned)])
	ok(st.owned.size() == 4 + Game.GIFT_XMAS.size() and st.owned.size() == Game.owned.size(), "and the gift, nothing else (%d pieces)" % st.owned.size())
	ok(same(main.player.outfit, look) and same(st.player.outfit, look), "it is on, here and on the server")
	await wait(0.8)
	h.close_panels()
	h._open_wardrobe()
	await wait(0.3)
	for sl in ["hair", "top", "bottom", "shoes"]:
		h._ward_slot = sl
		h._sync_wardrobe()
		await wait(0.2)
		var cards: Array = h._ward_grid.get_children().filter(func(c): return not c.is_queued_for_deletion())
		var gift := 1 if sl in ["top", "bottom"] else 0
		ok(cards.size() == 1 + gift, "the wardrobe's %s: %d (one, and the gift's %d)" % [sl, cards.size(), gift])
	await shot("wardrobe")
	# the other sex and back
	h._cycle("sex", 1)
	await settle()
	st = await server()
	ok(st.player.sex == "female" and same(st.player.outfit, main.player.outfit) and same(main.player.outfit, Catalog.default_outfit("female")), "the sex button: the other sex in its plain set, the server agrees")
	ok(starters(st.owned).size() == 8, "that set is the only thing it added (%d)" % starters(st.owned).size())
	h._sex_outfit = {}                # (as on another visit: what was worn before is not remembered)
	h._cycle("sex", 1)
	await settle()
	st = await server()
	ok(st.player.sex == "male" and same(st.player.outfit, look) and same(main.player.outfit, look), "and back: the look chosen at the checkpoint (%s)" % [main.player.outfit])
	h._cycle("sex", 1)
	h._cycle("sex", 1)
	await settle()
	st = await server()
	ok(starters(st.owned).size() == 8 and same(st.player.outfit, look), "back and forth again: nothing more")
	h.close_panels()
	# the rest is for sale
	await server({"coins": 2000})
	await settle()
	main._build_zone("downtown")
	await wait(0.4)
	h.open_boutique("shop")
	h._bq_tab = "B"
	await wait(0.3)
	ok("top_hoodie_yellow" in h._bq_items() and not Game.owns("top_hoodie_yellow"), "a piece not chosen is in the clothes shop")
	var price: int = Game.item_price("top_hoodie_yellow").amount
	Game.buy_clothes("top_hoodie_yellow")
	await settle()
	st = await server()
	ok("top_hoodie_yellow" in st.owned and int(st.coins) == 2000 - price, "bought for %d" % price)
	h.close_panels()
	h.open_boutique("salon")
	h._bq_tab = "hair"
	ok("hair_slick_black" in h._bq_items() and not Game.owns("hair_slick_black"), "a hairstyle not chosen is in the salon")
	h.close_panels()
	# a character from before the rule: everything free, in the Christmas set; the next answer has it down to one
	var all: Array = Game.GIFT_XMAS.duplicate()
	for sex in ["male", "female"]:
		for id in Catalog.default_outfit(sex).values() + Catalog.STARTER[sex].hair + Catalog.STARTER[sex].top:
			if not id in all:
				all.append(id)
	ok(all.size() == 23, "before: 23 pieces like the first night's players")
	var worn: Dictionary = look.merged({"top": "top_xmas_santa", "bottom": "bottom_xmas_santa", "hat": "hat_xmas_santa"}, true)
	await server({"owned": all, "set1": 0, "player": {"sex": "male", "outfit": worn, "name": "Tester", "tint": 0, "top_tint": 0}})
	await settle()
	st = await server()
	ok(st.owned.size() == 10 and starters(st.owned) == ["bottom_shorts_jeans", "hair_bowlcut", "shoes_sneakers_red", "top_tshirt_white"], "after: %d, one set and the gift: %s" % [st.owned.size(), starters(st.owned)])
	ok(same(st.player.outfit, worn), "what they had on is still on")
	print("ONESET PASS" if bad == 0 else "ONESET FAIL %d" % bad)
	get_tree().quit()
