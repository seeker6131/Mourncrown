extends Node
## Changing clothes and hair colour online (tools/localserver.mjs): every change on screen must be what the
## server keeps, also after quick taps and after signing in again. CITYLIFE_SERVER / CITYLIFE_TOKEN as onlinecheck.
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func settle() -> void:
	for i in 60:
		await wait(0.1)
		if Net._queue.is_empty() and not Net._inflight:
			break
	Net.refresh()
	await Net.state_applied
func server(set := {}) -> Dictionary:
	var r: Dictionary = await Net._request("/__state", HTTPClient.METHOD_POST if not set.is_empty() else HTTPClient.METHOD_GET, JSON.stringify(set))
	return r.data
func same_look(m: String) -> void:
	await settle()
	var s: Dictionary = await server()
	var pl = main.player
	var want: Dictionary = pl.outfit
	var got: Dictionary = s.player.outfit
	var same := want.size() == got.size()
	for k in want:
		same = same and str(got.get(k, "")) == str(want[k])
	var tint := Catalog.HAIR_TINTS.find(pl.hair_tint)
	ok(same and int(s.player.tint) == tint, "%s: screen %s tint %d / server %s tint %d" % [m, JSON.stringify(want), tint, JSON.stringify(got), int(s.player.tint)])

func _ready() -> void:
	if not Net.enabled:
		print("DRESSONLINE SKIP"); get_tree().quit(); return
	main = load("res://scenes/main.tscn").instantiate(); add_child(main)
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Net.start_login()
	await Net.logged_in
	await wait(0.5)
	await server({"coins": 20000, "onboarded": true})
	await settle()
	main.reload_from_game()
	main.start_screen.enter()
	await wait(0.5)
	var hud = main.hud
	# salon: buy a hair colour and use it
	hud.open_boutique("salon")
	hud._bq_tab = "tint"
	hud._bq_try_tint(3)
	await wait(0.1)
	hud._bq_act()
	await same_look("salon: hair colour 4")
	# a colour you already have, again and again quickly
	hud._bq_try_tint(0); hud._bq_act()
	hud._bq_try_tint(3); hud._bq_act()
	hud._bq_try_tint(0); hud._bq_act()
	await same_look("salon: quick colour changes")
	# shop: buy and wear two tops
	hud.open_boutique("shop")
	var tops: Array = Catalog.items[main.player.sex]["top"].filter(func(x): return not Game.owns(x) and Game.item_price(x).cur == "coins")
	for id in tops.slice(0, 2):
		hud._bq_try_on(id)
		await wait(0.05)
		hud._bq_act()
		await wait(0.05)
	await same_look("shop: bought and wore 2 tops")
	# wardrobe: tap tiles quickly
	hud.boutique.visible = false
	hud._open_wardrobe()
	for sl in ["top", "hair", "shoes", "top"]:
		hud._ward_slot = sl
		hud._sync_wardrobe()
		await wait(0.05)
		var n: int = hud._ward_grid.get_child_count()
		for i in n:
			var kids: Array = hud._ward_grid.get_children().filter(func(c): return not c.is_queued_for_deletion())
			if i < kids.size() and kids[i] is Button:
				kids[i].pressed.emit()
			await wait(0.03)
	await same_look("wardrobe: every tile tapped quickly")
	hud._cycle("tint", 1)
	await same_look("wardrobe: hair colour arrow")
	hud._cycle("sex", 1)
	await same_look("wardrobe: other sex")
	hud._cycle("sex", 1)
	await same_look("wardrobe: back")
	hud.wardrobe.visible = false
	main.save_player()
	# sign in again: the character comes back as it was
	var before: Dictionary = main.player.outfit.duplicate()
	var t0 := Catalog.HAIR_TINTS.find(main.player.hair_tint)
	Net.start_login()
	await Net.logged_in
	main.reload_from_game()
	await wait(0.3)
	ok(main.player.outfit == before and Catalog.HAIR_TINTS.find(main.player.hair_tint) == t0, "after signing in again: same clothes and hair")
	print("DRESSONLINE PASS" if bad == 0 else "DRESSONLINE FAIL %d" % bad)
	get_tree().quit()
