extends Node
## Plays every system automatically and saves screenshots to user://shots/ (for automated checks)

var main
var hud

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(OS.get_user_data_dir() + "/shots")
	Game.reset_game()
	# an established player (the checkpoint has its own test: tests/onboard.gd)
	Game.onboarded = true
	Game.coins = 1000
	Game.storage = {"seed_spinach": 6, "bait": 10, "cleaner": 1, "rod": 1}
	seed(3)
	main = load("res://scenes/main.tscn").instantiate()
	main.npcs_on = true     # with the townsfolk (off in the game)
	add_child(main)
	hud = main.hud
	_run()

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png(OS.get_user_data_dir() + "/shots/" + n + ".png")
	print("shot ", n, " ", img.get_size())

## send a real touch at a point given in game (content) coordinates
func _touch(p: Vector2, down: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = 0
	e.pressed = down
	e.position = get_viewport().get_final_transform() * p
	Input.parse_input_event(e)

func _drag(p: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = 0
	e.position = get_viewport().get_final_transform() * p
	Input.parse_input_event(e)

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func goto(z: String) -> void:
	main.travel(z)
	await wait(0.8)

func _run() -> void:
	await wait(1.0)
	await shot("00_start")
	main.start_screen._gear_view = true
	main.start_screen.build()
	await wait(0.2)
	await shot("00b_start_settings")
	main.start_screen._gear_view = false
	main.start_screen.enter()
	await wait(0.3)
	await shot("01_downtown")
	# tap another character (real touch event) → menu over their head
	var n0 = main.npcs[0]
	n0.set_meta("hold", 1e12)
	n0.position = main.player.position + Vector2(80, 0)
	await wait(0.1)
	_touch(main.get_viewport().get_canvas_transform() * (n0.position + Vector2(0, -20)), true)
	_touch(main.get_viewport().get_canvas_transform() * (n0.position + Vector2(0, -20)), false)
	await wait(0.3)
	print("menu open: ", hud.person_menu.visible)
	await shot("01b_person_menu")
	hud.close_person_menu()
	# walk stick: hold right
	var c: Vector2 = Vector2(120, 260)      # anywhere in the left half
	var x0: float = main.player.position.x
	print("stick hidden before touch: ", not hud.joystick.shown(), " rect ", hud.joystick.get_global_rect(), " at ", get_viewport().gui_find_control(c) if get_viewport().has_method("gui_find_control") else "")
	_touch(c, true)
	_drag(c + Vector2(30, 0))
	await wait(0.6)
	await shot("01c_joystick")
	print("stick shown while held: ", hud.joystick.shown())
	_touch(c + Vector2(30, 0), false)
	print("stick moved player by ", main.player.position.x - x0, " target ", main.target, " hidden after: ", not hud.joystick.shown())
	# a quick tap on the ground (no drag) does nothing: walking is only with the stick
	await wait(0.1)
	_touch(Vector2(60, 300), true)
	await wait(0.05)
	_touch(Vector2(60, 300), false)
	await wait(0.1)
	print("quick tap on the ground, walk target (want null): ", main.target)
	_touch(Vector2(500, 300), true)
	await wait(0.05)
	_touch(Vector2(500, 300), false)
	await wait(0.1)
	print("tap on the right half, walk target (want null): ", main.target)
	main.target = null
	# clothes shop
	main.player.position.x = 96
	await wait(0.2)
	hud.use_spot()
	await wait(0.3)
	await shot("02_clothes_shop")
	Game.buy_clothes(Catalog.items.male.top[2])
	hud._wear(Catalog.items.male.top[2])
	hud.refresh_sheet()
	await wait(0.3)
	await shot("03_bought")
	# accessories (hat, glasses, wings) and a fancy chat bubble with its sparkles
	hud.close_panels()
	for id in ["hat_crown_gold", "glasses_sun_black", "wings_angel_white", "bubble_heart"]:
		Game.owned.append(id)
		hud._wear(id)
	main.player.say("ปีกใหม่สวยมั้ย!")
	main.npcs[1].outfit["bubble"] = "bubble_flame"
	main.npcs[1].position = main.player.position + Vector2(-90, 10)
	main.npcs[1].set_meta("hold", 1e12)
	main.npcs[1].say("ร้อนแรงมาก!")
	await wait(1.0)
	await shot("03b_accessories")
	hud.open_boutique("vip")
	await wait(0.3)
	await shot("03c_vip_items")
	hud.close_panels()
	# ATM
	main.player.position.x = 280
	await wait(0.2)
	hud.use_spot()
	pass
	await wait(0.3)
	await shot("04_atm")
	hud.close_panels()
	# park: lottery + OX
	await goto("park")
	await shot("05_park")
	# the lottery opens with the open beta (Game.OPENS): the clock goes there for its shot
	Net._clock_off = float(Game.OPENS.lotto) + 60.0 - Time.get_unix_time_from_system()
	main.travel("downtown")
	await wait(0.3)
	await goto("park")
	main.player.position.x = 188
	await wait(0.2)
	hud.use_spot()
	Game.buy_ticket(42)
	hud.refresh_sheet()
	await wait(0.3)
	await shot("06_lotto_obt")
	Net._clock_off = 0.0
	hud.on_ox({"t": "ox", "g": {"b": ["X", "", "", "", "O", "", "", "", "X"], "turn": "O", "x": "ผู้เล่น", "o": "มะปราง", "bet": 50, "you": "X", "over": "", "left": 21000}})
	await wait(0.3)
	await shot("07_ox")
	hud.close_panels()
	# fishing
	await goto("fishing")
	main.player.position.x = 400
	await wait(0.3)
	for fj in main.front.get_children():
		if fj is AnimatedSprite2D and fj.sprite_frames.has_animation("jump"):
			fj.position = Vector2(main.player.position.x + 60 - 32, 352 - 64)
			fj.visible = true
			fj.play("jump")
			fj.pause()
			fj.frame = 4
	await shot("07b_fish_jump")
	await shot("07c_fish_buttons")
	hud._fish_cast()
	hud._fish_t = 0.01
	await wait(0.3)
	await shot("08_fishing")
	hud._fish_pull()
	await wait(0.2)
	await shot("09_fish_caught")
	hud._open_fish_sell()
	await wait(0.2)
	await shot("09b_fish_sell")
	hud.close_panels()
	# farm
	Game.coins += 5000
	Game.add_item("seed_tomato", 5)
	Game.add_item("seed_corn", 5)
	Game.add_item("seed_carrot", 5)
	Game.add_item("cleaner", 3)
	Game.add_item("feed_chicken", 5)
	Game.coins = maxi(Game.coins, 100000)   # plots cost real prices now
	for i in 6:
		Game.buy_plot()
	var crops := ["spinach", "tomato", "carrot", "corn", "spinach", "tomato", "carrot", "corn", "spinach", "tomato", "spinach", "corn"]
	for i in 12:
		Game.plots[i] = Game.new_plot()
		Game.plots[i].crop = crops[i]
		Game.plots[i].growth = [0.0, 20.0, 60.0, 100.0][i % 4]
	Game.plots[5].water = 0.0
	Game.plots[6].pests = true
	Game.plots[9].toxin = true
	Game.clean_pen()
	Game.buy_animal("chicken")
	Game.buy_animal("cow")
	Game.buy_animal("pig")
	Game.buy_animal("dog")
	await goto("farm")
	main.player.position.x = 240
	await wait(0.6)
	main.refresh_farm()
	hud._set_tool("look")
	hud.farm_tap(3)
	await wait(0.3)
	await shot("10_farm")
	main.player.position.x = 900
	await wait(0.8)
	await shot("11_farm_animals")
	main.player.position.x = 425
	await wait(0.2)
	hud.use_spot()
	await wait(0.3)
	await shot("12_pen")
	hud.close_panels()
	hud._set_tool("harvest")
	hud._farm_all()
	hud.open_bag()
	await wait(0.3)
	await shot("13_bag")
	# friends
	hud.close_panels()
	await goto("downtown")
	var n = main.npcs[0]
	n.position = main.player.position + Vector2(30, 0)
	n.set_meta("hold", 1e12)
	for i in 3:
		Game.talk_to(n.display_name)
	hud.social_win.open("town")      # offline: the townsfolk tab of the friends window
	await wait(0.3)
	await shot("14_friends")
	hud._ask_friend(n)
	hud.refresh_sheet()
	await wait(0.3)
	await shot("15_friend_added")
	hud.close_panels()
	# VIP gate
	main.travel("vip")
	await wait(0.3)
	await shot("16_vip_gate")
	Game.vip_pass = true
	hud.close_panels()
	await goto("vip")
	await shot("17_vip")
	await goto("suburb")
	await shot("18_suburb")
	await goto("immigration")
	await shot("18b_immigration")
	await goto("plaza")
	main.player.position.x = 1500
	await wait(0.5)
	await shot("18c_plaza")
	# jail: four fights push aggression to 100
	await goto("downtown")
	for i in 4:
		var foe = main.npcs[i]
		foe.position = main.player.position + Vector2(30, 0)
		foe.set_meta("hold", 1e12)
		main.start_brawl()
		await wait(3.3)
	await wait(2.5)
	await shot("19_jail")
	print("jailed: ", Game.jailed, " aggro: ", Game.aggression)
	main.player.position = Vector2(330, 262)
	await wait(0.2)
	await shot("19b_jail_trash")
	# community service: walk over trash until released
	var guard := 0
	while Game.jailed and guard < 80:
		if main._trash.size() > 0:
			main.player.position = main._trash[0].position
		await wait(0.25)
		guard += 1
	await wait(0.8)
	print("after service jailed: ", Game.jailed, " aggro: ", Game.aggression, " zone: ", main.zone)
	# map + settings
	hud._open_map()
	await wait(0.3)
	await shot("20_map")
	hud.close_panels()
	hud.open_settings()
	await wait(0.3)
	await shot("21_settings")
	hud.close_panels()
	Game.jailed = false
	await wait(1.5)
	await goto("farm")
	get_window().size = Vector2i(720, 1280)
	main.player.position.x = 200
	await wait(0.8)
	await shot("22_portrait_farm")
	hud.open_boutique("shop")
	await wait(0.3)
	await shot("23_portrait_shop")
	hud.close_panels()
	hud._open_wardrobe()
	await wait(0.3)
	await shot("24_portrait_wardrobe")
	get_window().size = Vector2i(1280, 720)
	await wait(0.4)
	await shot("25_wardrobe")
	hud.close_panels()
	await wait(0.2)
	var pp: Vector2 = main.get_viewport().get_canvas_transform() * (main.player.position + Vector2(0, -24))
	_touch(pp, true)
	_touch(pp, false)
	await wait(0.3)
	print("id card open: ", hud.id_card.visible)
	Game.hunger = 22.0
	Game.aggression = 45.0
	hud.open_id_card()
	await wait(0.2)
	await shot("26_id_card")
	hud.close_panels()
	# walk into the right edge → straight on to the zone next door on that side (no list of places)
	var was: String = main.zone
	main.player.position.x = main.world_w - 40
	main.target = Vector2(main.world_w + 50, main.player.position.y)
	await wait(1.4)
	print("walked off the right edge: ", was, " -> ", main.zone, " (list of places open: ", hud.map_panel.visible, ")")
	await shot("27_next_zone")
	hud.close_panels()
	get_window().size = Vector2i(720, 1280)
	await wait(0.4)
	hud._open_map()
	await wait(0.2)
	await shot("28_taxi_portrait")
	hud.close_panels()
	get_window().size = Vector2i(1280, 720)
	# display settings: zoom 2x, big UI + big text, forced portrait on a landscape window
	await goto("downtown")
	Prefs.zoom = 2
	main.apply_display()
	await wait(0.3)
	await shot("29_zoom2x")
	Prefs.zoom = 0
	Prefs.ui_size = 2
	Prefs.font_size = 2
	main.rebuild_hud()
	hud = main.hud
	main.apply_display()
	await wait(0.3)
	await shot("30_big_ui")
	hud.open_settings()
	await wait(0.3)
	await shot("30b_big_ui_settings")
	hud.close_panels()
	Prefs.ui_size = 0
	Prefs.font_size = 0
	main.rebuild_hud()
	hud = main.hud
	Prefs.orientation = "portrait"
	main.apply_display()
	await wait(0.4)
	await shot("31_forced_portrait")
	Prefs.orientation = "auto"
	main.apply_display()
	var btns: Array = hud.find_children("*", "BaseButton", true, false)
	print("buttons with tap sound: ", btns.filter(func(b): return b.pressed.get_connections().size() > 1).size(), "/", btns.size())
	print("sfx played: ", Sfx.played)
	get_tree().quit()
