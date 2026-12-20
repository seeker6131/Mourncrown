extends Node
## A game whose connection goes quiet leaves the zone for everyone and comes back as one player, never as a
## frozen copy left standing:
##  - while it plays, its keepalive keeps it in the zone (the zone lets quiet connections go)
##  - the page hidden a while (the game asleep): the zone lets it go; awake again, it joins again by itself
##  - its network gone (nothing reaches it any more): it gives up on that connection and joins again
## Local server with WS_MODULE, GATE_OFF, BOTS (tools/testall.sh), ZONE_IDLE_MS=6000, ZONE_SWEEP_MS=1000;
## CITYLIFE_SERVER=http://127.0.0.1:8799. The game's own clock is made quick here: ping 0.5 s, gives up after 1.5 s.
var main
var fails := 0
var me := ""
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _ready() -> void:
	get_tree().create_timer(120.0).timeout.connect(func(): print("KEEPALIVE TIMEOUT"); get_tree().quit(1))
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

## someone else in the zone (a bot account), read by hand: who it sees
var obs: WebSocketPeer
var obs_peers := {}       # id -> name
var obs_left: Array = []  # ids it was told left
func _process(_d: float) -> void:
	if obs == null:
		return
	obs.poll()
	if obs.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	while obs.get_available_packet_count() > 0:
		var m = JSON.parse_string(obs.get_packet().get_string_from_utf8())
		if typeof(m) != TYPE_DICTIONARY:
			continue
		match str(m.get("t", "")):
			"welcome":
				obs_peers.clear()
				for p in m.get("peers", []):
					obs_peers[str(p.id)] = str(p.name)
			"join":
				obs_peers[str(m.p.id)] = str(m.p.name)
			"leave":
				obs_peers.erase(str(m.id))
				obs_left.append(str(m.id))
func seen_by_obs() -> int:
	return obs_peers.values().count(me)
func my_copies() -> int:
	var n := 0
	for id in main.peers:
		if main.peers[id].display_name == me:
			n += 1
	return n
func until(f: Callable, secs: float) -> float:
	var t0 := Time.get_ticks_msec()
	while not f.call() and Time.get_ticks_msec() - t0 < secs * 1000.0:
		await wait(0.05)
	return (Time.get_ticks_msec() - t0) / 1000.0

func _run() -> void:
	await wait(0.5)
	await Net.guest_login()
	me = "Kal" + str(randi() % 900 + 100)
	await Net.choose_name(me)
	Game.onboarded = true
	main.reload_from_game()
	main.start_screen.enter()
	Net.ping_every = 0.5
	Net.dead_after = 1.5
	obs = WebSocketPeer.new()
	obs.connect_to_url(Net.origin.replace("http", "ws") + "/api/ws?zone=downtown&token=" + "01".repeat(32))
	await until(func(): return obs.get_ready_state() == WebSocketPeer.STATE_OPEN, 5.0)
	obs.send_text(JSON.stringify({"t": "hi", "x": 300, "y": 262, "dir": "south", "look": {"sex": "female", "outfit": {}}}))
	main.travel("downtown")
	await until(func(): return Net.in_zone() and seen_by_obs() == 1, 8.0)
	ok(Net.in_zone() and seen_by_obs() == 1, "the game is in the zone, the others see it")
	var id0 := Net.my_id

	# 1. playing: the keepalive keeps it here, longer than the zone waits on a quiet connection
	await wait(8.0)
	ok(Net.my_id == id0 and Net.in_zone() and not obs_left.has(id0) and seen_by_obs() == 1, "8 s of play (the zone lets a quiet one go after 6): still here, the same connection")

	# 2. the page hidden: the game asleep, nothing sent or read
	Net.set_process(false)
	await until(func(): return obs_left.has(id0), 12.0)
	ok(obs_left.has(id0) and seen_by_obs() == 0, "the page hidden a while: the zone lets it go, the others see it leave (no frozen copy)")
	Net.set_process(true)
	var took := await until(func(): return Net.in_zone() and Net.my_id != id0, 6.0)
	ok(Net.in_zone() and Net.my_id != id0, "awake again: it joins again by itself (%.1f s)" % took)
	await until(func(): return seen_by_obs() == 1, 3.0)
	ok(seen_by_obs() == 1 and my_copies() == 0, "one of it for the others, none of itself in its own view")
	ok(main.peers.size() == 1, "and it sees the one other player here (%d)" % main.peers.size())
	var id1 := Net.my_id

	# 3. its network gone: nothing reaches it any more, nothing it sends arrives
	var h := HTTPRequest.new()
	add_child(h)
	h.request(Net.origin + "/__test/mute?zone=downtown&id=" + id1, [], HTTPClient.METHOD_POST, "")
	var r = await h.request_completed
	ok(str(r[3].get_string_from_utf8()).contains("true"), "(its connection is cut on the server's side)")
	took = await until(func(): return Net.in_zone() and Net.my_id != id1, 8.0)
	ok(Net.in_zone() and Net.my_id != id1, "it gives up on the dead connection and joins again (%.1f s)" % took)
	ok(took < 4.5, "on its own (1.5 s without a word), not only when the zone lets go after 6 s")
	await until(func(): return obs_left.has(id1) and seen_by_obs() == 1, 3.0)
	ok(obs_left.has(id1) and seen_by_obs() == 1, "the others: the old connection left, one of it here")
	ok(my_copies() == 0 and main.peers.size() == 1, "none of itself in its own view")
	print("KEEPALIVE ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
