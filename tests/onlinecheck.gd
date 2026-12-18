extends Node
## The real game client against the real server code (tools/localserver.mjs): everything of value is the
## server's. Run with CITYLIFE_SERVER=http://127.0.0.1:8787 and CITYLIFE_TOKEN=<the token it prints>.
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
## let the queued actions reach the server and its answer come back
func settle() -> void:
	for i in 40:
		await wait(0.1)
		if Net._queue.is_empty() and not Net._inflight:
			break
	Net.refresh()
	await Net.state_applied
func server(set := {}) -> Dictionary:
	var r: Dictionary = await Net._request("/__state", HTTPClient.METHOD_POST if not set.is_empty() else HTTPClient.METHOD_GET, JSON.stringify(set))
	return r.data

func _ready() -> void:
	if not Net.enabled:
		print("ONLINECHECK SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Net.start_login()
	await Net.logged_in
	ok(Net.online() and Game.coins == 0 and not Game.onboarded, "signed in: a fresh character from the server, 0 coins")
	Game.take_starter("rod")
	await settle()
	ok(Game.count("bait") == 15 and Game.count("rod") == 1 and Game.onboarded, "starter gift taken on the server")
	await server({"coins": 1000})
	await settle()
	ok(Game.coins == 1000, "the server's coins show in the game")
	Game.buy_item("bait", 10)
	ok(Game.coins == 980, "buying shows at once (980)")
	await settle()
	ok(Game.coins == 980 and Game.count("bait") == 25 and int((await server()).coins) == 980, "and the server agrees")
	# a cheat: money and gold typed into memory buy nothing that sticks
	Game.coins = 999999
	Game.gold = 999
	var gold_piece := ""
	for id in Game.STYLE:
		if Game.item_price(id).cur == "gold" and not Game.owns(id):
			gold_piece = id
			break
	Game.buy_clothes(gold_piece)
	ok(Game.owns(gold_piece), "(the hacked game thinks it bought %s)" % gold_piece)
	await settle()
	ok(Game.coins == 980 and Game.gold == 0 and not Game.owns(gold_piece), "after the server answers: coins 980, gold 0, no %s" % gold_piece)
	# fishing: the server picks the fish
	var c: Dictionary = await Net.act_wait("fish_cast")
	var early: Dictionary = await Net.act_wait("fish_pull")
	ok(c.ok and not early.ok, "a pull right after the cast catches nothing")
	await Net.act_wait("fish_cast")
	await wait(2.2)
	var p: Dictionary = await Net.act_wait("fish_pull")
	ok(p.ok and str(p.get("fish", "")).begins_with("fish_"), "after the bite: the server's fish " + str(p.get("fish", "")))
	await settle()
	ok(Game.count(str(p.fish)) == 1, "the fish is in the bag")
	# bank
	var d: bool = await Game.bank_deposit(100, 0)
	await settle()
	ok(d and Game.bank_coins == 100 and Game.coins == 880, "deposit 100: bank 100, wallet 880")
	var w: bool = await Game.bank_withdraw(50, 0)
	await settle()
	ok(w and Game.bank_coins == 50 and Game.coins == 929, "withdraw 50: wallet +49 (fee 1)")
	var o: bool = await Game.bank_withdraw(5000, 0)
	ok(not o and Game.bank_coins == 50, "overdraft refused")
	# free gold: 100 a day
	await Game.buy_gold_pack(100)
	await Game.buy_gold_pack(10)
	await settle()
	ok(Game.gold == 100, "free gold capped at 100 a day (gold %d)" % Game.gold)
	# hunger and the clock come from the server
	await server({"hunger": 40})
	await settle()
	ok(absf(Game.hunger - 40.0) < 1.0, "hunger is the server's (%.1f)" % Game.hunger)
	print("ONLINECHECK PASS" if bad == 0 else "ONLINECHECK FAIL %d" % bad)
	get_tree().quit()
