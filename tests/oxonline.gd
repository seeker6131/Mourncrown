extends Node
## O-X between two real game clients over the zone socket (tools/localserver.mjs with WS_MODULE and GATE_OFF;
## CITYLIFE_SERVER=http://127.0.0.1:8799, CITYLIFE_ROLE=a|b). A asks B for 20, B accepts, A wins the top row:
## A ends with 100 - 20 + 36 = 116, B with 80, on the server
var main
var role := OS.get_environment("CITYLIFE_ROLE")
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	DirAccess.make_dir_recursive_absolute("user://online")
	get_viewport().get_texture().get_image().save_png("user://online/ox_%s_%s.png" % [role, n])
func server_state(post := {}) -> Dictionary:
	var h := HTTPRequest.new()
	add_child(h)
	var url := Net.origin + "/__state?name=" + Net.account_name.uri_encode()
	if post.is_empty():
		h.request(url)
	else:
		h.request(url, PackedStringArray(["Content-Type: application/json"]), HTTPClient.METHOD_POST, JSON.stringify(post))
	var r: Array = await h.request_completed
	h.queue_free()
	var d = JSON.parse_string((r[3] as PackedByteArray).get_string_from_utf8())
	return d if typeof(d) == TYPE_DICTIONARY else {}
func _ready() -> void:
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()
func _run() -> void:
	await wait(0.5)
	await Net.guest_login()
	await Net.choose_name(("Ploy" if role == "a" else "Beam") + str(randi() % 900 + 100))
	Game.onboarded = true
	main.reload_from_game()
	main.start_screen.enter()
	await server_state({"coins": 100, "onboarded": true})
	Net.refresh()
	await wait(0.5)
	main.travel("plaza")
	await wait(1.0)
	main.player.position = Vector2(300.0 if role == "a" else 345.0, 262.0)
	Net.move(main.player.position.x, main.player.position.y, "south", false)
	var t := 0.0
	while main.peers.is_empty() and t < 20.0:
		await wait(0.25)
		t += 0.25
	if main.peers.is_empty():
		print(role, " OXONLINE FAIL no peer"); get_tree().quit(1); return
	await wait(1.5)
	var h = main.hud
	if role == "a":
		h._ox_bet = 20
		h._ox_ask(main.peers.values()[0])
	else:
		t = 0.0
		while h._ox_invite.is_empty() and t < 15.0:
			await wait(0.1); t += 0.1
		print(role, " invite: ", h._ox_invite)
		await shot("1_invite")
		Net.send({"t": "ox_yes", "from": h._ox_invite.get("from", "")})
		h._ox_invite = {}
	# play: A takes 0, 1, 2; B takes 3, 4
	var mine := [0, 1, 2] if role == "a" else [3, 4]
	var k := 0
	t = 0.0
	while t < 30.0:
		await wait(0.2); t += 0.2
		var g: Dictionary = h._oxg
		if g.is_empty():
			continue
		if str(g.get("over", "")) != "":
			break
		if str(g.turn) == str(g.you) and k < mine.size():
			Net.send({"t": "ox_move", "i": mine[k]}); k += 1
			await wait(0.4)
	await wait(1.0)
	await shot("2_end")
	var st := await server_state()
	var want := 116 if role == "a" else 80
	print(role, " result ", h._oxg.get("win", "?"), " got ", h._oxg.get("got", 0), " server coins ", st.get("coins", -1), " game coins ", Game.coins)
	print(role, " OXONLINE ", "PASS" if int(st.get("coins", -1)) == want and Game.coins == want else "FAIL")
	await wait(1.0)
	get_tree().quit()
