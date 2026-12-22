extends Node
## Online play (autoload Net). Only switched on in the web build served by the game server (a *.workers.dev
## address, or any page opened with ?online=1); everywhere else the game stays offline as before.
##  - Google sign-in through the page's Google button (index.html: window.mcLogin), or a guest account for the
##    closed beta; the session token is kept in localStorage
##  - the game state lives on the server: every buy/sell/harvest/catch is sent as an action (act) and the
##    server's answer is the truth (anti-cheat); the game only shows it sooner
##  - one WebSocket per zone: other players' position, look, chat and emotes

signal logged_in
signal need_name
signal login_failed(msg: String)
signal status(text: String)
signal zone_welcome(peers: Array)
signal peer_join(p: Dictionary)
signal peer_move(id: String, x: float, y: float, dir: String, walking: bool)
signal peer_say(id: String, text: String)
signal peer_emo(id: String, kind: String)
signal peer_look(id: String, look: Dictionary)
signal peer_leave(id: String)
signal peer_brawl(id: String, to: String, attacker_wins: bool)   # a fight started by `id` against `to`
signal fed(who: String, food: float)
signal ox_event(m: Dictionary)      # O-X between players: an invite, a message, or the game from the zone server
signal npc_event(n: int, kind: String, m: Dictionary)   # someone made a shared NPC talk / come over / stop
## linking a guest account to Google finished: ok, or a message (used_name = the character already on that Google)
signal link_done(ok: bool, msg: String, used_name: String)    # someone gave us food while we were fainted

const HOST_SUFFIX := ".workers.dev"
const HOME_DOMAIN := "lifecityth.com"    # the game's own address
const ACT_EVERY := 0.25      # seconds between sends of queued actions
const TICK_EVERY := 20.0     # ask for the state at least this often (keeps the server's clock 'online')

var enabled := false
var origin := ""
var token := ""
var account_name := ""
var ready_to_play := false
var my_id := ""
var is_guest := false      # a guest account (no Google yet): settings offer to link one
var _linking := false
var _link_cred := ""
var is_dev := false        # a developer account (the server says so): everything unlocked

## closed beta: the server only lets in whitelisted accounts; others apply with one tap and wait
signal cbt_changed
signal social_event(m: Dictionary)   # pushed to us: a friend request / accepted, a private message, a heart for our outfit
signal social_changed                # Net.social was fetched again (friends, requests, head counts)
## this account just came into the zone from another device or tab: that one plays now, this one waits
## (reconnecting on its own would push the other out, and it would push this one out again, every few seconds)
signal replaced
signal closed_now                    # the server closed while playing (Net.maint says until when)
var cbt_gate := false        # the whitelist is on (no guest accounts then)
var cbt_apply_open := true   # applications are taken
var cbt_blocked := false     # signed in, but not (yet) on the whitelist
var cbt_applied := false     # applied, waiting for the team
var cbt_google := false      # this account signs in with Google (needed to apply)
var cbt_approved := false    # on the whitelist, but the closed beta has not opened yet
var cbt_open_at := 0         # when it opens (unix ms, from the server)
## the server is closed for players (ปิดเซิร์ฟ, e.g. between the closed and the open beta): the start screen shows
## the notice and when it opens again; a game being played goes back to the start screen at its next tick
var maint := false
var maint_msg := ""
var maint_until := 0         # unix ms, 0 = until the team opens it again

var _waiting_google := false
var _client_id := ""
var _queue := []            # actions waiting to be sent: {op, a, id}
var _inflight := false
var _act_t := 0.0
var _tick_t := 0.0
var _next_id := 0
var _results := {}          # action id -> the server's answer (for callers that wait)
signal _answered
signal state_applied        # the server's state was just put in place
var _ws: WebSocketPeer
var _ws_zone := ""
var _ws_hi := {}
var _ws_open := false
var _retry_at := -1.0
## keepalive: 'ping' every ping_every s, answered 'pong' (by Cloudflare). The zone lets a connection go after about
## 70 s of nothing; this end gives up on one that has said nothing for dead_after s and joins again (a phone that
## lost its network: otherwise it would keep waiting on a connection that is gone, everyone frozen)
var ping_every := 20.0
var dead_after := 45.0
var _ping_t := 0.0
var _heard_at := 0.0
var _frame_at := 0.0
var _last_state := PackedByteArray()
var social := {}            # the last /api/social: friends [{name, zone, online, unread, look}], asks, sent, counts
var social_at := -100.0     # when it was fetched (seconds since start)
var _social_busy := false
const SOCIAL_EVERY := 60.0  # friends' places and unread messages are fetched again this often while playing

func _ready() -> void:
	if not OS.has_feature("web"):
		# tests only: a desktop build joins the server named in CITYLIFE_SERVER (e.g. a local `wrangler dev`)
		origin = OS.get_environment("CITYLIFE_SERVER")
		enabled = origin != ""
		return
	var host := str(JavaScriptBridge.eval("location.hostname"))
	var forced := str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('online') || ''")) == "1"
	enabled = host.ends_with(HOST_SUFFIX) or host == HOME_DOMAIN or host.ends_with("." + HOME_DOMAIN) or forced
	if not enabled:
		return
	origin = str(JavaScriptBridge.eval("location.origin"))
	token = str(JavaScriptBridge.eval("localStorage.getItem('mc_token') || ''"))

# ================================================================ login

## Start: use the stored session if it still works, else ask for Google sign-in
func start_login() -> void:
	if token != "":
		status.emit("กำลังเชื่อมต่อ...")
		var r := await _request("/api/me", HTTPClient.METHOD_GET)
		if r.code == 200:
			cbt_blocked = false
			_got_account(r.data)
			return
		if _maint_block(r) or _whitelist_block(r):
			return
		_set_token("")
	status.emit("")

## the server's switches (whitelist on, applications open) and the Google client id
func fetch_config() -> void:
	var c := await _request("/api/config", HTTPClient.METHOD_GET)
	if c.code != 200:
		return
	_client_id = str(c.data.get("google_client_id", ""))
	cbt_gate = bool(c.data.get("gate", false))
	cbt_apply_open = bool(c.data.get("apply", true))
	var m = c.data.get("maint", {})
	if typeof(m) == TYPE_DICTIONARY:
		_set_maint(m)
	cbt_changed.emit()

func _set_maint(m: Dictionary) -> void:
	maint = bool(m.get("closed", false))
	maint_msg = str(m.get("msg", ""))
	maint_until = int(m.get("until", 0))

## the server said it is closed: keep the sign-in (it opens again by itself) and show the notice
func _maint_block(r: Dictionary) -> bool:
	if r.code != 403 or typeof(r.data) != TYPE_DICTIONARY or str(r.data.get("error", "")) != "maint":
		return false
	_set_maint({"closed": true, "msg": r.data.get("msg", ""), "until": r.data.get("until", 0)})
	login_failed.emit("")
	cbt_changed.emit()
	return true

## apply for the closed beta with the Google account signed in now
func apply_cbt() -> void:
	status.emit("กำลังสมัคร...")
	var r := await _request("/api/cbt/apply", HTTPClient.METHOD_POST, "{}")
	if r.code == 200 and bool(r.data.get("approved", false)):
		start_login()
		return
	if r.code == 200:
		cbt_applied = true
		status.emit("")
	elif str(r.data.get("error", "")) == "closed":
		cbt_apply_open = false
		status.emit("ปิดรับสมัครแล้ว")
	else:
		status.emit("สมัครไม่สำเร็จ ลองใหม่อีกครั้ง")
	cbt_changed.emit()

## sign out (to apply with another Google account)
func sign_out() -> void:
	_set_token("")
	cbt_blocked = false
	cbt_applied = false
	cbt_approved = false
	status.emit("")
	cbt_changed.emit()

## closed beta: play without Google (an account kept by this browser only)
func guest_login() -> void:
	status.emit("กำลังสร้างบัญชีทดลอง...")
	var r := await _request("/api/auth/guest", HTTPClient.METHOD_POST, "{}")
	if r.code != 200:
		login_failed.emit("เข้าแบบทดลองไม่สำเร็จ ลองใหม่อีกครั้ง")
		return
	_set_token(str(r.data.get("token", "")))
	var me := await _request("/api/me", HTTPClient.METHOD_GET)
	if _maint_block(me) or _whitelist_block(me):
		return
	if me.code != 200:
		login_failed.emit("โหลดข้อมูลตัวละครไม่สำเร็จ")
		return
	_got_account(me.data)

## closed beta: the server lets in only whitelisted accounts. Say so, with the player number to give the team
func _whitelist_block(r: Dictionary) -> bool:
	if r.code != 403 or typeof(r.data) != TYPE_DICTIONARY or str(r.data.get("error", "")) != "whitelist":
		return false
	cbt_blocked = true
	cbt_gate = true
	cbt_applied = bool(r.data.get("applied", false))
	cbt_google = bool(r.data.get("google", false))
	cbt_apply_open = bool(r.data.get("apply_open", true))
	cbt_approved = bool(r.data.get("approved", false))
	cbt_open_at = int(r.data.get("open_at", 0))
	login_failed.emit("")      # the start screen shows the apply button
	cbt_changed.emit()
	return true

func google_login() -> void:
	if _client_id == "":
		var c := await _request("/api/config", HTTPClient.METHOD_GET)
		_client_id = str(c.data.get("google_client_id", "")) if c.code == 200 else ""
	if _client_id == "":
		login_failed.emit("ยังไม่เปิดล็อกอิน Google ตอนนี้กด \"เล่นแบบทดลอง\" ไปก่อนนะ")
		return
	JavaScriptBridge.eval("window.mcLogin && window.mcLogin.show(%s)" % JSON.stringify(_client_id))
	_waiting_google = true
	status.emit("กดปุ่ม Google เพื่อเข้าสู่ระบบ")

## a guest links Google: same character, same save, and it can be opened from any device after that
func link_google() -> void:
	if _client_id == "":
		var c := await _request("/api/config", HTTPClient.METHOD_GET)
		_client_id = str(c.data.get("google_client_id", "")) if c.code == 200 else ""
	if _client_id == "":
		link_done.emit(false, "ตอนนี้ยังผูก Google ไม่ได้ ลองใหม่ภายหลังนะ", "")
		return
	_linking = true
	JavaScriptBridge.eval("window.mcLogin && window.mcLogin.show(%s, true)" % JSON.stringify(_client_id))
	_waiting_google = true

func _finish_link(cred: String) -> void:
	_linking = false
	var r := await _request("/api/auth/link", HTTPClient.METHOD_POST, JSON.stringify({"credential": cred}))
	if r.code == 200:
		is_guest = false
		if bool(r.data.get("dev", false)) and not is_dev:
			is_dev = true
			refresh()            # the server gives the team grant
		link_done.emit(true, "ผูก Google แล้ว ตัวละครนี้เข้าเล่นจากเครื่องไหนก็ได้", "")
	elif r.code == 409:
		_link_cred = cred
		link_done.emit(false, "Google นี้มีตัวละครอยู่แล้ว", str(r.data.get("name", "")))
	else:
		link_done.emit(false, "ผูก Google ไม่สำเร็จ ลองใหม่อีกครั้ง", "")

## the Google account already has a character: leave this guest one and play that one instead
func switch_to_google_account() -> void:
	if _link_cred == "":
		return
	var r := await _request("/api/auth/google", HTTPClient.METHOD_POST, JSON.stringify({"credential": _link_cred}))
	_link_cred = ""
	if r.code != 200:
		link_done.emit(false, "เปลี่ยนตัวละครไม่สำเร็จ ลองผูกใหม่อีกครั้ง", "")
		return
	_set_token(str(r.data.get("token", "")))
	JavaScriptBridge.eval("location.reload()")

func _poll_google() -> void:
	var st := str(JavaScriptBridge.eval("window.mcLogin ? window.mcLogin.state : ''"))
	if st == "cancel":
		_waiting_google = false
		JavaScriptBridge.eval("window.mcLogin.state = ''")
		if _linking:
			_linking = false
			link_done.emit(false, "ยกเลิกการผูก Google", "")
			return
		login_failed.emit("ยกเลิกการเข้าสู่ระบบ")
	elif st == "ok":
		_waiting_google = false
		var cred := str(JavaScriptBridge.eval("(()=>{const c = window.mcLogin.cred; window.mcLogin.cred = ''; window.mcLogin.state = ''; return c;})()"))
		if _linking:
			_finish_link(cred)
			return
		status.emit("กำลังเข้าสู่ระบบ...")
		var r := await _request("/api/auth/google", HTTPClient.METHOD_POST, JSON.stringify({"credential": cred}))
		if r.code != 200:
			login_failed.emit("เข้าสู่ระบบด้วย Google ไม่สำเร็จ")
			return
		_set_token(str(r.data.get("token", "")))
		var me := await _request("/api/me", HTTPClient.METHOD_GET)
		if _maint_block(me) or _whitelist_block(me):
			return
		if me.code != 200:
			login_failed.emit("โหลดข้อมูลตัวละครไม่สำเร็จ")
			return
		_got_account(me.data)

## the server's state is the real one: a new account starts fresh at the checkpoint (names are chosen there)
func _got_account(d: Dictionary) -> void:
	account_name = str(d.get("name", ""))
	my_id = str(d.get("id", ""))
	is_guest = bool(d.get("guest", false))
	is_dev = bool(d.get("dev", false))
	ready_to_play = true
	maint = false              # in: open, or this account is on the team
	_queue.clear()
	if typeof(d.get("clothes")) == TYPE_DICTIONARY and typeof(d.clothes.get("over")) == TYPE_DICTIONARY:
		Game.set_price_over(d.clothes.over, float(d.clothes.get("v", 0)))
	if typeof(d.get("state")) == TYPE_DICTIONARY:
		Game.apply_server(d.state, true)
	else:
		Game.reset_game()
	if account_name != "":
		Game.player["name"] = account_name
	_events(d.get("ev", []))
	logged_in.emit()

## first time: pick a character name (unique)
func choose_name(n: String) -> String:
	var r := await _request("/api/name", HTTPClient.METHOD_POST, JSON.stringify({"name": n.strip_edges()}))
	if r.code == 200:
		account_name = str(r.data.get("name", n))
		_finish()
		return ""
	match str(r.data.get("error", "")):
		"name_taken":
			return "ชื่อนี้มีคนใช้แล้ว"
		"name_bad":
			return "ชื่อต้องยาว 2-16 ตัว ใช้ได้แค่ตัวอักษรไทย/อังกฤษ ตัวเลข และ _"
	return "ตั้งชื่อไม่สำเร็จ ลองใหม่อีกครั้ง"

func _finish() -> void:
	Game.player["name"] = account_name

func logout() -> void:
	_set_token("")
	JavaScriptBridge.eval("location.reload()")

func _set_token(t: String) -> void:
	token = t
	if OS.has_feature("web"):
		JavaScriptBridge.eval("localStorage.setItem('mc_token', %s)" % JSON.stringify(t) if t != "" else "localStorage.removeItem('mc_token')")

# ================================================================ actions (the server decides)

## signed in and playing online: everything of value goes through the server
func online() -> bool:
	return enabled and ready_to_play and token != ""

## kept for older callers
func bank_online() -> bool:
	return online()

## send an action; the game has already shown it, the server's answer replaces the state when it comes
func act(op: String, a := {}) -> int:
	if not online():
		return -1
	_next_id += 1
	_queue.append({"op": op, "a": a, "id": _next_id})
	return _next_id

## send an action and wait for the server's answer: {ok, msg, ...}
func act_wait(op: String, a := {}) -> Dictionary:
	var id := act(op, a)
	if id < 0:
		return {"ok": false, "err": "offline", "msg": "ไม่ได้เชื่อมต่อเซิร์ฟเวอร์"}
	_act_t = 0.0       # send now
	while not _results.has(id):
		await _answered
	var r: Dictionary = _results[id]
	_results.erase(id)
	return r

## ask for the state now (after someone fed us, a lost answer...)
func refresh() -> void:
	if online():
		act("tick")
		_act_t = 0.0

func _flush() -> void:
	if _inflight or _queue.is_empty():
		return
	_inflight = true
	var batch: Array = _queue.slice(0, 30)
	var rid := "%08x%04x" % [randi(), randi() % 65536]
	var body := JSON.stringify({"rid": rid, "ops": batch.map(func(o): return {"op": o.op, "a": o.a})})
	var r := {}
	for attempt in 4:      # a lost answer is resent with the same rid: the server never counts it twice
		r = await _request("/api/act", HTTPClient.METHOD_POST, body)
		if r.code == 200 or r.code == 401 or r.code == 403 or r.code == 400:
			break
		# a random part so a crowd refused together does not come back together
		await get_tree().create_timer(1.0 + attempt * 2.0 + randf() * 1.5).timeout
	_inflight = false
	_tick_t = 0.0
	for o in batch:
		_queue.erase(o)
	if r.code == 401 or (r.code == 403 and typeof(r.data) == TYPE_DICTIONARY and str(r.data.get("error", "")) == "whitelist"):
		# signed out by the server, or no longer allowed to play: straight back to the sign-in screen
		logout()
		return
	if r.code == 403 and typeof(r.data) == TYPE_DICTIONARY and str(r.data.get("error", "")) == "maint":
		# the server closed while playing: back to the start screen, still signed in, which shows the notice
		_set_maint({"closed": true, "msg": r.data.get("msg", ""), "until": r.data.get("until", 0)})
		for o in batch:
			_results[o.id] = {"ok": false, "err": "maint", "msg": maint_msg}
		_answered.emit()
		_queue.clear()
		ready_to_play = false
		closed_now.emit()
		if OS.has_feature("web"):
			JavaScriptBridge.eval("location.reload()")
		return
	if r.code != 200:
		Game.toast.emit("ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง")
		for o in batch:
			_results[o.id] = {"ok": false, "err": "net", "msg": "ติดต่อเซิร์ฟเวอร์ไม่ได้"}
		_answered.emit()
		_queue.clear()
		act("tick")        # take the server's state again as soon as it answers
		return
	var res: Array = r.data.get("res", [])
	for i in batch.size():
		var x: Dictionary = res[i] if i < res.size() and typeof(res[i]) == TYPE_DICTIONARY else {"ok": false}
		_results[batch[i].id] = x
		if not bool(x.get("ok", false)) and str(x.get("msg", "")) != "" and str(x.get("err", "")) != "busy":
			Game.toast.emit(str(x.msg))
	_answered.emit()
	_events(r.data.get("ev", []))
	# the team changed the clothes' tiers / shops / prices in the back office: take the new ones
	var cv = r.data.get("cv")
	if (cv is float or cv is int) and float(cv) != Game.price_ver:
		_fetch_clothes()
	# only when nothing newer is waiting: the queued actions already show on screen and the next answer has them
	if _queue.is_empty() and typeof(r.data.get("state")) == TYPE_DICTIONARY:
		Game.apply_server(r.data.state, false)
		state_applied.emit()
	# answers nobody waited for are dropped after a while
	if _results.size() > 200:
		_results.clear()

## things that happened on the server: lottery results, farm news, waking up
func _events(ev) -> void:
	if typeof(ev) != TYPE_ARRAY:
		return
	for e in ev:
		if typeof(e) != TYPE_DICTIONARY:
			continue
		match str(e.get("t", "")):
			"farm":
				Game.farm_log.emit(str(e.get("text", "")))
			"lotto":
				Sfx.play("reward")
				Game.toast.emit(str(e.get("text", "")))
			_:
				Game.toast.emit(str(e.get("text", "")))

func bank_withdraw(_op: String, c: int, g: int) -> Dictionary:
	return await act_wait("bank_out", {"c": c, "g": g})

## the bank's recent moves (history) from the server
func bank_fetch() -> Array:
	if not online():
		return Game.bank_history
	var r := await _request("/api/bank", HTTPClient.METHOD_GET)
	if r.code != 200:
		return []
	Game.bank_coins = int(r.data.get("coins", Game.bank_coins))
	Game.bank_gold = 0
	Game.bank_changed.emit()
	return r.data.get("history", [])

## the stock market as the server has it now: {open, t, now, next (ms), px {sym: satang}, h {sym: [satang...]},
## news [{at, sym, up, text}]}; {} offline or when it could not be read
func stocks_fetch() -> Dictionary:
	if not online():
		return {}
	var r := await _request("/api/stocks", HTTPClient.METHOD_GET)
	if r.code != 200 or typeof(r.data) != TYPE_DICTIONARY:
		return {}
	return r.data

## the clothes as the team set them (tier, where sold, price)
var _clothes_busy := false
func _fetch_clothes() -> void:
	if _clothes_busy:
		return
	_clothes_busy = true
	var r := await _request("/api/clothes", HTTPClient.METHOD_GET)
	_clothes_busy = false
	if r.code == 200 and typeof(r.data.get("over")) == TYPE_DICTIONARY:
		Game.set_price_over(r.data.over, float(r.data.get("v", 0)))

## top-ups: where to transfer, the rate and my last top-ups {ok, open, guest, bank, number, name, promptpay, amounts, vip_pass, history}
func topup_info() -> Dictionary:
	if not online():
		return {"ok": false, "open": false}
	var r := await _request("/api/topup", HTTPClient.METHOD_GET)
	return r.data if r.code == 200 and r.data.get("ok", false) else {"ok": false, "open": false, "net": r.code == 0}

## the PromptPay QR to pay baht (0 = no amount, the player types it in the bank app), made by the server from the
## game's own account: {ok, baht, name, payload, rows (one string of 0/1 a row)} or {ok: false, code, msg}
func topup_qr(baht: int) -> Dictionary:
	if not online():
		return {"ok": false, "msg": "ไม่ได้เชื่อมต่อเซิร์ฟเวอร์"}
	var r := await _request("/api/topup/qr?baht=%s" % ("any" if baht <= 0 else str(baht)), HTTPClient.METHOD_GET)
	if r.code == 0:
		return {"ok": false, "msg": "สร้าง QR ไม่สำเร็จ เน็ตหลุดหรือเปล่า"}
	if not r.data.has("ok"):
		return {"ok": false, "msg": "สร้าง QR ไม่สำเร็จ"}
	return r.data

## a slip's picture (base64 JPEG) for the server to check: {ok, gold_added, gold, baht} or {ok: false, code, msg}.
## The gold itself arrives with the state (asked for right after)
func topup_send(img: String) -> Dictionary:
	if not online():
		return {"ok": false, "msg": "ไม่ได้เชื่อมต่อเซิร์ฟเวอร์"}
	var r := await _request("/api/topup", HTTPClient.METHOD_POST, JSON.stringify({"img": img}), "application/json", PackedStringArray(), 60.0)
	refresh()
	if r.code == 0:
		return {"ok": false, "msg": "ส่งสลิปไม่สำเร็จ เน็ตหลุดหรือเปล่า ลองใหม่อีกครั้ง"}
	if not r.data.has("ok"):
		return {"ok": false, "msg": "ส่งสลิปไม่สำเร็จ ลองใหม่อีกครั้ง"}
	return r.data

## a bug report written by the player (settings > แจ้งปัญหา); returns true when the server took it
## a bug report with up to 3 pictures (base64 JPEG / PNG) and what the game knows about itself (see hud.report_context):
## {"id": the report's number} or {"error": why}. Pictures make it big: a slow phone network gets a minute and a half
func send_report(cat: String, text: String, ctx: Dictionary, imgs: Array) -> Dictionary:
	if not enabled:
		return {"error": "offline"}
	var r := await _request("/api/report", HTTPClient.METHOD_POST, JSON.stringify({"cat": cat, "msg": text, "ctx": ctx, "imgs": imgs}),
		"application/json", PackedStringArray(), 90.0)
	if r.code == 200 and r.data.has("id"):
		return {"id": int(r.data.id)}
	return {"error": str(r.data.get("error", "net" if r.code == 0 else str(r.code)))}

## the player's own last reports and how far the team got: [{id, at, cat, status, msg}]
func my_reports() -> Array:
	if not online():
		return []
	var r := await _request("/api/report/mine", HTTPClient.METHOD_GET)
	return r.data.get("reports", []) if r.code == 200 else []

func report(text: String) -> bool:
	if not enabled:
		return false
	var r := await _request("/api/log", HTTPClient.METHOD_POST, JSON.stringify({"kind": "report", "msg": text,
		"ctx": "%s | %s | %dx%d" % [Engine.get_version_info().string, OS.get_name(), get_viewport().size.x, get_viewport().size.y]}))
	return r.code == 200

# ================================================================ friends, private messages, hearts for outfits

## friends (online, where), requests, head counts per zone; also kept in `social`
func social_fetch() -> Dictionary:
	if not online() or _social_busy:
		return social
	_social_busy = true
	var r := await _request("/api/social", HTTPClient.METHOD_GET)
	_social_busy = false
	if r.code == 200 and r.data.get("ok", false):
		social = r.data
		social_at = Time.get_ticks_msec() / 1000.0
		social_changed.emit()
	return social

## ask / yes / no / cancel / remove / dm a player by name: {ok, msg, ...}
func social_do(op: String, who: String, text := "") -> Dictionary:
	if not online():
		return {"ok": false, "msg": "ไม่ได้เชื่อมต่อเซิร์ฟเวอร์"}
	var r := await _request("/api/social", HTTPClient.METHOD_POST, JSON.stringify({"op": op, "name": who, "text": text}))
	if r.code != 200:
		return {"ok": false, "msg": "ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง"}
	return r.data

## the last private messages with a friend (marks them read): {ok, name, zone, friend, msgs: [{mine, text, at}]}
func dm_fetch(who: String) -> Dictionary:
	if not online():
		return {"ok": false}
	var r := await _request("/api/dm?with=" + who.uri_encode(), HTTPClient.METHOD_GET)
	return r.data if r.code == 200 else {"ok": false}

## this week's fashion board: {top, me {likes, rank, left}, last, ends, prizes, min, per_day}
func fashion_fetch() -> Dictionary:
	if not online():
		return {"ok": false}
	var r := await _request("/api/fashion", HTTPClient.METHOD_GET)
	return r.data if r.code == 200 else {"ok": false}

## a heart for the outfit of someone in this zone (the zone checks and counts it on the server)
func like(to_id: String) -> void:
	send({"t": "like", "to": to_id})

## friend requests waiting + private messages not read yet (the badge on the friends button)
func social_badge() -> int:
	var n: int = social.get("asks", []).size()
	for f in social.get("friends", []):
		n += int(f.get("unread", 0))
	return n

func friend_names() -> Array:
	return social.get("friends", []).map(func(f): return str(f.get("name", "")))

# ================================================================ zone socket

## enter a zone: drop the old socket, open one for the new zone; "hi" carries where we stand and what we wear
func join(zone: String, hi: Dictionary) -> void:
	if not ready_to_play:
		return
	leave()
	_ws_zone = zone
	_ws_hi = hi
	_connect()

## a zone of your own (your farm): no socket, nobody else comes in
func alone() -> void:
	leave()
	_ws_zone = ""

func leave() -> void:
	if _ws:
		_ws.close()
	_ws = null
	_ws_open = false
	_retry_at = -1.0

func _connect() -> void:
	_ws = WebSocketPeer.new()
	_ws.inbound_buffer_size = 1 << 20
	var url := origin.replace("https://", "wss://").replace("http://", "ws://") + "/api/ws?zone=%s&token=%s" % [_ws_zone, token]
	if _ws.connect_to_url(url) != OK:
		_retry_at = 3.0
	_ws_open = false

func update_hi(hi: Dictionary) -> void:
	_ws_hi = hi

## play online on this device again after another one took over (that one is the one that waits then)
func rejoin() -> void:
	if _ws_zone != "" and ready_to_play and _ws == null:
		_connect()

func send(m: Dictionary) -> void:
	if _ws and _ws_open:
		_ws.send_text(JSON.stringify(m))

func move(x: float, y: float, dir: String, walking: bool) -> void:
	_ws_hi["x"] = x
	_ws_hi["y"] = y
	_ws_hi["dir"] = dir
	var st := var_to_bytes([roundi(x), roundi(y), dir, walking])
	if st == _last_state:
		return
	_last_state = st
	send({"t": "mv", "x": roundi(x), "y": roundi(y), "dir": dir, "w": walking})

func say(text: String) -> void:
	send({"t": "say", "text": text})

func emote(kind: String) -> void:
	send({"t": "emo", "k": kind})

func look(l: Dictionary) -> void:
	_ws_hi["look"] = l
	send({"t": "look", "look": l})

func feed(to_id: String, item: String, food: float) -> void:
	send({"t": "feed", "to": to_id, "item": item, "food": food})

## a shared NPC reacted to something you did: everyone in the zone sees the same
## kind "say" {text}, "go" {x, y, s} (walk over and stay s seconds), "hold" {s} (stand still)
func npc(n: int, kind: String, m := {}) -> void:
	var d := m.duplicate()
	d["t"] = "npc"
	d["n"] = n
	d["k"] = kind
	send(d)

## seconds since 1970 on the server's clock (this device's clock until a zone has said hello):
## the shared NPCs walk by it, so every player sees them in the same place
var _clock_off := 0.0
func now() -> float:
	return Time.get_unix_time_from_system() + _clock_off

func brawl(to_id: String, win: bool) -> void:
	send({"t": "brawl", "to": to_id, "win": win})

func in_zone() -> bool:
	return _ws_open

# ================================================================ loop

var _upd_t := 0.0

## the page says a new version is up and it will reload soon (server/web_head.html): save now, here and on the server
func _check_update(delta: float) -> void:
	_upd_t -= delta
	if _upd_t > 0.0 or not OS.has_feature("web"):
		return
	_upd_t = 0.5
	if str(JavaScriptBridge.eval("(window.clUpdate && window.clUpdate.save) ? (window.clUpdate.save = false, '1') : ''")) == "1":
		if Game.onboarded:
			Game.save_game()
		if online():
			_flush()

func _process(delta: float) -> void:
	_check_update(delta)
	if not enabled:
		return
	if _waiting_google:
		_poll_google()
	if online():
		_act_t -= delta
		_tick_t += delta
		if _tick_t >= TICK_EVERY and _queue.is_empty() and not _inflight:
			act("tick")
		if ready_to_play and Time.get_ticks_msec() / 1000.0 - social_at > SOCIAL_EVERY:
			social_at = Time.get_ticks_msec() / 1000.0
			social_fetch()
		if _act_t <= 0.0 and not _queue.is_empty():
			_act_t = ACT_EVERY
			_flush()
	if _retry_at >= 0.0:
		_retry_at -= delta
		if _retry_at < 0.0 and _ws_zone != "":
			_connect()
	if _ws == null:
		return
	_ws.poll()
	var st := _ws.get_ready_state()
	var t := Time.get_ticks_msec() / 1000.0
	if st == WebSocketPeer.STATE_OPEN:
		if not _ws_open:
			_ws_open = true
			_last_state = PackedByteArray()
			_ws.send_text(JSON.stringify({"t": "hi", "x": _ws_hi.get("x", 330), "y": _ws_hi.get("y", 262), "dir": _ws_hi.get("dir", "south"), "look": _ws_hi.get("look", {})}))
			_heard_at = t
			_ping_t = 0.0     # the first keepalive at once: from then on the zone knows this connection is looked after
		if t - _frame_at > 5.0:
			_heard_at = t     # the page was hidden and the game asleep: ask again before judging the connection
			_ping_t = 0.0
		_frame_at = t
		while _ws.get_available_packet_count() > 0:
			_heard_at = t
			_handle(_ws.get_packet().get_string_from_utf8())
		_ping_t -= delta
		if _ping_t <= 0.0:
			_ping_t = ping_every
			_ws.send_text("ping")
		if t - _heard_at > dead_after:
			_ws.close()       # nothing for too long: this connection is gone, join again (the zone replaces it)
			_ws = null
			_ws_open = false
			_retry_at = 0.5
	elif st == WebSocketPeer.STATE_CLOSED:
		var code := _ws.get_close_code()
		_ws_open = false
		_ws = null
		if code == 4000:
			replaced.emit()   # the zone took a newer connection of this account: wait for the player (rejoin)
		elif _ws_zone != "" and ready_to_play:
			# dropped: reconnect (the server sends everyone again on welcome); at once when the zone let a quiet
			# connection go (4001: the page was hidden a while), the player is back now
			_retry_at = 0.5 if code == 4001 else 3.0

func _handle(raw: String) -> void:
	if raw == "pong":
		return
	var m = JSON.parse_string(raw)
	if typeof(m) != TYPE_DICTIONARY:
		return
	match str(m.get("t", "")):
		"welcome":
			if m.has("you"):
				my_id = str(m.you)
			if m.has("now"):
				_clock_off = float(m.now) / 1000.0 - Time.get_unix_time_from_system()
			zone_welcome.emit(m.get("peers", []))
		"news":     # an announcement from the team
			Game.toast.emit("ประกาศจากทีมงาน: " + str(m.get("text", "")))
		"fed":       # someone fed us: the server already woke us up, show it and take the new state
			fed.emit(str(m.get("from", "")), float(m.get("food", 20)))
			refresh()
		"fed_done":  # our food went to someone (or not): the bag changed on the server
			refresh()
		"join":
			peer_join.emit(m.get("p", {}))
		"mvs":     # everyone's latest step, 10 times a second: [[id, x, y, dir, walking], ...]
			for e in m.get("l", []):
				if typeof(e) == TYPE_ARRAY and e.size() >= 5 and str(e[0]) != my_id:
					peer_move.emit(str(e[0]), float(e[1]), float(e[2]), str(e[3]), bool(e[4]))
		"mv":
			peer_move.emit(str(m.id), float(m.x), float(m.y), str(m.dir), bool(m.w))
		"say":
			peer_say.emit(str(m.id), str(m.text))
		"emo":
			peer_emo.emit(str(m.id), str(m.k))
		"look":
			peer_look.emit(str(m.id), m.get("look", {}))
		"leave":
			peer_leave.emit(str(m.id))
		"npc":
			npc_event.emit(int(m.get("n", -1)), str(m.get("k", "")), m)
		"brawl":
			peer_brawl.emit(str(m.id), str(m.get("to", "")), bool(m.get("win", false)))
		"ox", "ox_ask", "ox_msg":
			ox_event.emit(m)
		"social", "dm", "like", "liked":
			social_event.emit(m)

# ================================================================ http

func _request(path: String, method: int, body := "", ctype := "application/json", extra := PackedStringArray(), wait := 20.0) -> Dictionary:
	var h := HTTPRequest.new()
	h.timeout = wait
	if OS.has_feature("web"):     # the browser has unpacked the answer already: unpacking it again here left nothing to
		h.accept_gzip = false     # read, on every browser that gets gzip from the server (a player's tablet, 22 Dec)
	add_child(h)
	var headers := PackedStringArray(["Content-Type: " + ctype])
	headers.append_array(extra)
	if token != "":
		headers.append("Authorization: Bearer " + token)
	var err := h.request(origin + path, headers, method, body)
	if err != OK:
		h.queue_free()
		return {"code": 0, "data": {}}
	var res: Array = await h.request_completed
	h.queue_free()
	var data = JSON.parse_string((res[3] as PackedByteArray).get_string_from_utf8())
	return {"code": int(res[1]), "data": data if typeof(data) == TYPE_DICTIONARY else {}}
