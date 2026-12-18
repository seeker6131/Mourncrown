extends Node
## a game closed for hours: hunger stays where it was, crops still grow
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	Game.hunger = 30.0
	var d := Game.save_dict()
	d["real"] = float(d["real"]) - 6 * 3600.0       # closed six hours ago
	Game.apply_save(d)
	var ok := absf(Game.hunger - 30.0) < 0.01 and not Game.fainted
	print("hunger after 6h away ", Game.hunger, " fainted ", Game.fainted)
	Game.hunger = 0.5
	d = Game.save_dict()
	d["real"] = float(d["real"]) - 20 * 3600.0
	Game.apply_save(d)
	print("nearly starving, 20h away: ", Game.hunger, " fainted ", Game.fainted)
	ok = ok and not Game.fainted and absf(Game.hunger - 0.5) < 0.01
	# playing still makes you hungry
	Game.hunger = 50.0
	Game.simulate(60.0)
	print("one game hour played: ", Game.hunger)
	ok = ok and Game.hunger < 50.0
	# the app sat in the background for ten minutes: one long frame
	Game.hunger = 40.0
	Game._process(600.0)
	print("ten minutes in the background: ", Game.hunger)
	ok = ok and absf(Game.hunger - 40.0) < 0.01
	print("AWAYCHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
