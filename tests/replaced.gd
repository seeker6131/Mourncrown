extends Node
## the same account opened on a second device (or tab): one of them plays in the zone, the other waits and
## says so, instead of the two pushing each other out every few seconds (and leaving copies of the player).
## Local server with WS_MODULE and GATE_OFF; CITYLIFE_SERVER=http://127.0.0.1:8799
var main
var fails := 0
var replaced := 0
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/replaced_%s.png" % n)
func _find(n: Node, text: String) -> Node:
	if (n is Button or n is Label) and n.text == text and n.is_visible_in_tree():
		return n
	for c in n.get_children():
		var f := _find(c, text)
		if f:
			return f
	return null
func _ready() -> void:
	get_tree().create_timer(90.0).timeout.connect(func(): print("REPLACED TIMEOUT"); get_tree().quit(1))
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	Net.replaced.connect(func(): replaced += 1)
	_run()

## the other device: a socket of the same account in the same zone, read by hand
var other: WebSocketPeer
var other_msgs: Array = []
func _poll_other() -> void:
	if other == null:
		return
	other.poll()
	if other.get_ready_state() == WebSocketPeer.STATE_OPEN:
		while other.get_available_packet_count() > 0:
			other_msgs.append(JSON.parse_string(other.get_packet().get_string_from_utf8()))
func _process(_d: float) -> void:
	_poll_other()

func _run() -> void:
	await wait(0.5)
	await Net.guest_login()
	var me := "Rep" + str(randi() % 900 + 100)
	await Net.choose_name(me)
	Game.onboarded = true
	main.reload_from_game()
	main.start_screen.enter()
	main.travel("downtown")
	for i in 50:
		await wait(0.1)
		if Net.in_zone():
			break
	ok(Net.in_zone(), "this device is in the zone")
	# the same account comes in from another device
	other = WebSocketPeer.new()
	other.connect_to_url(Net.origin.replace("http", "ws") + "/api/ws?zone=downtown&token=" + Net.token)
	for i in 50:
		await wait(0.1)
		if other.get_ready_state() == WebSocketPeer.STATE_OPEN:
			break
	other.send_text(JSON.stringify({"t": "hi", "x": 300, "y": 262, "dir": "south", "look": {"sex": "male", "outfit": {}}}))
	for i in 40:
		await wait(0.1)
		if replaced > 0:
			break
	ok(replaced == 1 and not Net.in_zone(), "this device was told another one took over, and is out of the zone")
	ok(_find(main.hud, "เล่นอยู่อีกเครื่อง") != null and _find(main.hud, "เล่นที่เครื่องนี้") != null, "it says so, with a button to play here")
	await shot("notice")
	var welcome = null
	for m in other_msgs:
		if typeof(m) == TYPE_DICTIONARY and m.get("t") == "welcome":
			welcome = m
	var copies := 0
	if welcome:
		for p in welcome.get("peers", []):
			if str(p.get("name", "")) == me:
				copies += 1
	ok(welcome != null and copies == 0, "the other device sees no second copy of the player")
	# no tug of war: nothing reconnects on its own
	await wait(5.0)
	ok(replaced == 1 and not Net.in_zone() and other.get_ready_state() == WebSocketPeer.STATE_OPEN, "5 s later: this device still waits, the other still plays")
	# the player picks this device
	var btn: Button = _find(main.hud, "เล่นที่เครื่องนี้")
	btn.pressed.emit()
	for i in 50:
		await wait(0.1)
		if Net.in_zone() and other.get_ready_state() == WebSocketPeer.STATE_CLOSED:
			break
	ok(Net.in_zone(), "play here: this device is back in the zone")
	ok(other.get_ready_state() == WebSocketPeer.STATE_CLOSED and other.get_close_code() == 4000, "and the other device was the one replaced (%d)" % other.get_close_code())
	var mine := 0
	for id in main.peers:
		if main.peers[id].display_name == me:
			mine += 1
	ok(mine == 0, "no copy of me among the people here")
	await shot("back")
	print("REPLACED ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
