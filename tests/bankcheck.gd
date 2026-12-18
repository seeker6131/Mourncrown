extends Node
## the bank offline (balance in the save): deposit, withdraw with a fee, history, save and load, the panel
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 5000; Game.gold = 20
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.4).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/bank_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	var ok := true
	ok = ok and await Game.bank_deposit(3000, 10)
	ok = ok and Game.coins == 2000 and Game.bank_coins == 3000 and Game.gold == 10 and Game.bank_gold == 10
	print("after deposit wallet ", Game.coins, "/", Game.gold, " bank ", Game.bank_coins, "/", Game.bank_gold)
	ok = ok and not (await Game.bank_deposit(999999, 0))            # more than the wallet
	ok = ok and not (await Game.bank_withdraw(5000, 0))     # more than the bank
	ok = ok and await Game.bank_withdraw(1000, 0)           # fee 10: gets 990
	print("after withdraw wallet ", Game.coins, " bank ", Game.bank_coins)
	ok = ok and Game.coins == 2990 and Game.bank_coins == 2000
	ok = ok and await Game.bank_withdraw(0, 10)             # gold 10: fee 0
	ok = ok and Game.gold == 20 and Game.bank_gold == 0
	# save and load keep it
	var d := Game.save_dict()
	Game.apply_save(d)
	print("after load bank ", Game.bank_coins, " history ", Game.bank_history.size())
	ok = ok and Game.bank_coins == 2000 and Game.bank_history.size() == 3
	# the panel, every tab
	main.player.position.x = 247
	await get_tree().create_timer(0.3).timeout
	main.hud.use_spot()
	await get_tree().create_timer(0.5).timeout
	await _shot("dep")
	main.hud._bank_amt = 1500
	main.hud._bank_update()
	await _shot("dep_amount")
	for t in ["wd", "pack", "log"]:
		main.hud._bank_tab = t
		main.hud._bank_amt = 1000
		main.hud.refresh_sheet()
		await get_tree().create_timer(0.2).timeout
		if t == "wd":
			main.hud._bank_update()
		await _shot(t)
	# the big button through the panel
	main.hud._bank_tab = "dep"
	main.hud._bank_amt = 0
	main.hud.refresh_sheet()
	await get_tree().create_timer(0.2).timeout
	main.hud._bank_amt = 500
	main.hud._bank_update()
	main.hud._bank_go.pressed.emit()
	await get_tree().create_timer(0.3).timeout
	print("button deposit: bank ", Game.bank_coins)
	ok = ok and Game.bank_coins == 2500
	# packs
	var g0 := Game.gold
	Game.buy_coin_pack(10, 1100)
	ok = ok and Game.gold == g0 - 10
	print("BANKCHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
