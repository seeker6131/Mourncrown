extends Node
## Friends between players, private chat, the fashion board, the first steps and the head counts on the map:
## the real game against the local server filled by tools/socialseed.mjs (friends, a request each way, unread
## messages, hearts this week and last week, players standing in zones). Screens in landscape and portrait.
##   CITYLIFE_SERVER=http://127.0.0.1:8799 CITYLIFE_TOKEN=cccc...  (Tester, account 1)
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
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/social_%s.png" % [d, n])
	print("shot ", n)
func server(set := {}) -> Dictionary:
	var r: Dictionary = await Net._request("/__state", HTTPClient.METHOD_POST if not set.is_empty() else HTTPClient.METHOD_GET, JSON.stringify(set))
	return r.data
func settle() -> void:
	for i in 40:
		await wait(0.1)
		if Net._queue.is_empty() and not Net._inflight:
			break
	Net.refresh()
	await Net.state_applied
func friend(nm: String) -> Dictionary:
	for f in Net.social.get("friends", []):
		if f.name == nm:
			return f
	return {}
func peer(nm: String) -> Avatar:
	for id in main.peers:
		if main.peers[id].display_name == nm:
			return main.peers[id]
	return null
## the visible buttons under a node, by their text
func buttons(n: Node, out := []) -> Array:
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree():
			out.append(c)
		buttons(c, out)
	return out
func press(n: Node, text: String) -> bool:
	for b in buttons(n):
		if b.text.begins_with(text) and not b.disabled:
			b.pressed.emit()
			return true
	return false

func _ready() -> void:
	if not Net.enabled:
		print("SOCIALUI SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Prefs.orientation = "auto"      # whatever an earlier test left in the settings file
	Prefs.zoom = 0
	Prefs.ui_size = 0
	Prefs.font_size = int(OS.get_environment("FONT_SIZE")) if OS.get_environment("FONT_SIZE") != "" else 0
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func _run() -> void:
	await Net.logged_in
	# a player a little way in: onboarded, some coins, three first steps done (one already paid)
	await server({"onboarded": true, "coins": 1200, "guide": {"plaza": 2, "eat": 1, "fish": 1}})
	await settle()
	main.reload_from_game()
	main.start_screen.enter()
	h = main.hud
	await wait(0.5)
	main.travel("plaza")
	await wait(2.5)
	ok(main.npcs.is_empty(), "no townsfolk in the plaza, only real players (%d)" % main.npcs.size())
	await Net.social_fetch()
	var s: Dictionary = Net.social
	ok(s.friends.size() == 3 and s.asks.size() == 1 and s.sent.size() == 1, "3 friends, 1 request in, 1 out (%d %d %d)" % [s.friends.size(), s.asks.size(), s.sent.size()])
	ok(friend("มะปราง").get("zone", "") == "plaza" and friend("ต้นกล้า").get("zone", "") == "fishing", "friends' places: plaza, fishing")
	ok(not friend("ข้าวหอม").get("online", true), "a friend who left two hours ago is offline")
	ok(int(friend("มะปราง").get("unread", 0)) == 3 and Net.social_badge() == 5, "unread 3 from มะปราง, badge 5 (%d)" % Net.social_badge())
	ok(h._social_badge.visible and h._social_badge.text == "5", "the red number on the friends button")
	ok(int(s.counts.get("plaza", 0)) >= 4, "head count in the plaza: %d (counted again every few seconds)" % int(s.counts.get("plaza", 0)))
	var mint := peer("Mint")
	ok(mint != null and mint.tag == "ดาวแฟชั่น อันดับ 1", "last week's winner wears the title in the plaza")
	ok(peer("มะปราง") != null and peer("มะปราง").friend, "a friend's name is in mint")
	ok(h.guide_pill.visible and h.guide_pill.text.begins_with("รับรางวัล"), "first steps: a reward is waiting (%s)" % h.guide_pill.text)
	# two players like our outfit (the seed does it when we arrive)
	var t := 0.0
	while t < 14.0 and not h.toast_lbl.text.contains("ชอบชุดของคุณ"):
		await wait(0.25)
		t += 0.25
	ok(h.toast_lbl.text.contains("ชอบชุดของคุณ"), "a heart for our outfit: " + h.toast_lbl.text)
	await wait(0.3)
	await shot("01_plaza_liked")

	for shape in [Vector2i(1280, 720), Vector2i(720, 1280)]:
		get_window().size = shape
		await wait(0.6)
		var tag := "land" if shape.x > shape.y else "port"
		# requests first (one is waiting)
		h.open_friends()
		await wait(0.4)
		ok(h.social_win.is_open() and h.social_win.tab == "asks", "the friends button opens the requests first")
		await shot("02_asks_" + tag)
		h.social_win._switch("friends")
		await wait(0.4)
		await shot("03_friends_" + tag)
		# private chat with มะปราง: three unread, then read
		h.social_win.open("chat", "มะปราง")
		await wait(1.0)
		ok(h.social_win._thread.get("msgs", []).size() >= 4, "the chat shows the messages (%d)" % h.social_win._thread.get("msgs", []).size())
		if tag == "land":
			await h.social_win._send("มะปราง", "ไปถึงแล้ว เจอกันที่น้ำพุนะ ชุดสวยมากเลย")
			await wait(0.5)
			ok(h.social_win._thread.msgs.size() == 5, "a message sent shows at once")
		await shot("04_chat_" + tag)
		h.social_win._switch("fashion")
		await wait(1.2)
		var fb: Dictionary = h.social_win._fashion
		ok(fb.get("top", []).size() >= 5 and fb.top[0].name == "มะปราง", "this week's board: มะปราง first")
		ok(fb.get("last", []).size() == 3 and fb.last[0].name == "Mint", "last week's top 3, Mint first")
		await shot("05_fashion_" + tag)
		h.social_win._scroll.scroll_vertical = 400
		await wait(0.3)
		await shot("06_fashion_more_" + tag)
		var tab_names := []
		for b in h.social_win.find_children("*", "Button", true, false):
			tab_names.append(b.text)
		ok(not tab_names.has("ชาวเมือง"), "no townsfolk tab (only real players in the city)")
		h.close_panels()
		await wait(0.2)
		ok(not h.social_win.is_open(), "closed")
		# first steps
		h.open_guide()
		await wait(0.3)
		await shot("08_guide_" + tag)
		h.close_panels()
		# the taxi with head counts
		h.call_taxi()
		await wait(1.0)
		print("  head counts ", Net.social.get("counts", {}), " fetched ", snappedf(Time.get_ticks_msec() / 1000.0 - Net.social_at, 0.1), " s ago")
		await shot("09_taxi_counts_" + tag)
		h.close_panels()
		await wait(0.2)

	get_window().size = Vector2i(1280, 720)
	await wait(0.6)
	# after reading: the badge goes down to the request + ต้นกล้า's one
	await Net.social_fetch()
	ok(Net.social_badge() == 2, "after reading มะปราง's messages the badge is 2 (%d)" % Net.social_badge())
	# claim a first step: the server pays
	var c0 := Game.coins
	h.open_guide()
	await wait(0.2)
	await h._guide_claim("eat")
	await wait(0.6)
	ok(Game.coins == c0 + 20 and int(Game.guide.get("eat", 0)) == 2, "first step paid by the server: +20 (%d -> %d)" % [c0, Game.coins])
	await shot("10_guide_claimed")
	h.close_panels()
	# another player's menu: like their outfit, ask to be friends
	var nine := peer("Nine")
	ok(nine != null, "Nine is here")
	if nine:
		main.player.position.x = nine.position.x - 40
		h.open_person_menu(nine)
		await wait(0.3)
		await shot("11_menu_player")
		ok(press(h.person_menu, "ชอบชุดนี้"), "the like button")
		t = 0.0
		while t < 6.0 and not h.toast_lbl.text.begins_with("ส่งหัวใจ"):
			await wait(0.2)
			t += 0.2
		ok(h.toast_lbl.text.begins_with("ส่งหัวใจให้ Nine"), "heart sent: " + h.toast_lbl.text)
		await wait(0.4)
		await shot("12_like_sent")
		h.open_person_menu(nine)
		await wait(0.2)
		ok(press(h.person_menu, "ขอเป็นเพื่อน"), "the friend request button")
		await wait(1.5)
		ok("Nine" in Net.social.get("sent", []), "the request is out")
		h.open_person_menu(nine)
		await wait(0.2)
		var waiting := false
		for b in buttons(h.person_menu):
			waiting = waiting or (b.text == "รอตอบ" and b.disabled)
		ok(waiting, "the menu now says the request is waiting")
		await shot("13_menu_waiting")
		h.close_person_menu()
	# the like counted as a first step on the server
	await settle()
	ok(int(Game.guide.get("like", 0)) >= 1, "liking an outfit counts as a first step")
	# accept the request from Mint (in the requests tab)
	h.open_friends()
	await wait(0.4)
	ok(press(h.social_win.panel, "รับ"), "accept Mint")
	await wait(1.5)
	ok(friend("Mint").size() > 0, "Mint is a friend now")
	await settle()
	ok(int(Game.guide.get("friend", 0)) >= 1, "having a friend counts as a first step")
	# go to a friend by taxi: ต้นกล้า is fishing
	h.social_win._switch("friends")
	await wait(0.4)
	var before := Game.coins
	ok(press(h.social_win.panel, "ไปหา"), "the go-to button on ต้นกล้า's card")
	await wait(2.5)
	ok(main.zone == "fishing", "taken to the fishing zone")
	await settle()
	ok(Game.coins == before - Game.taxi_fare("fishing"), "the fare was paid on the server (%d -> %d)" % [before, Game.coins])
	await shot("14_went_to_friend")
	# the first steps from another place: a step already paid has no button, one not done yet takes you there
	h.open_guide()
	await wait(0.3)
	var go := 0
	for b in buttons(h.sheet):
		if b.text == "ไปเลย":
			go += 1
	var want := 0
	for g in Game.GUIDE:
		if int(Game.guide.get(g.id, 0)) == 0 and g.zone != "" and g.zone != main.zone:
			want += 1
	ok(go == want, "the go buttons are only on steps not done yet (%d, want %d)" % [go, want])
	await shot("15_guide_elsewhere")
	h.close_panels()
	print("SOCIALUI ", "PASS" if bad == 0 else "FAIL (%d)" % bad)
	get_tree().quit()
