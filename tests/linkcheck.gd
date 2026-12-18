extends Node
## guest -> Google link against a local server with a fake Google (CITYLIFE_SERVER=http://localhost:8799):
## settings show the link button for a guest, linking keeps the character, a Google that has a character offers a switch
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/link_%s.png" % n)
func _has_text(node: Node, t: String) -> bool:
	if (node is Button or node is Label) and t in node.text:
		return true
	for c in node.get_children():
		if _has_text(c, t):
			return true
	return false
func _run() -> void:
	await wait(0.5)
	await Net.guest_login()
	await Net.choose_name("Link" + str(randi() % 9000 + 1000))
	Game.onboarded = true
	main.reload_from_game()
	main.start_screen.enter()
	await wait(0.5)
	print("guest: ", Net.is_guest)
	main.hud.open_settings()
	await wait(0.3)
	print("settings has link button: ", _has_text(main.hud.sheet, "ผูกบัญชี Google"))
	await shot("settings_guest")
	var msgs := []
	Net.link_done.connect(func(ok, m, used): msgs.append([ok, m, used]))
	var sub := "s%d" % randi()
	Net._finish_link("fake:%s:x@example.com" % sub)
	await wait(1.5)
	print("link result: ", msgs, " guest now: ", Net.is_guest)
	main.hud.open_settings()
	await wait(0.3)
	print("settings link button after linking (want false): ", _has_text(main.hud.sheet, "ผูกบัญชี Google"))
	# a second guest tries the same Google
	Net._set_token("")
	await Net.guest_login()
	print("second guest: ", Net.is_guest)
	msgs.clear()
	Net._finish_link("fake:%s:x@example.com" % sub)
	await wait(1.5)
	print("same Google again: ", msgs, " switch sheet shown: ", main.hud.sheet.visible and _has_text(main.hud.sheet, "ไปเล่นตัว"))
	await shot("google_used")
	get_tree().quit()
func _ready() -> void:
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
