extends Node
## Online play (autoload Net). Only switched on in the web build served by the game server (a *.workers.dev
## address, or any page opened with ?online=1); everywhere else the game stays offline as before.
##  - Google sign-in through the page's Google button (index.html: window.mcLogin), or a guest account for the
##    closed beta; the session token is kept in localStorage
##  - the save lives on the server (/api/save), pushed a few seconds after each local save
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
signal npc_event(n: int, kind: String, m: Dictionary)   # someone made a shared NPC talk / come over / stop
## linking a guest account to Google finished: ok, or a message (used_name = the character already on that Google)
signal link_done(ok: bool, msg: String, used_name: String)    # someone gave us food while we were fainted

const HOST_SUFFIX := ".workers.dev"
const HOME_DOMAIN := "lifecityth.com"    # the game's own address
const SAVE_DELAY := 4.0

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
var cbt_gate := false        # the whitelist is on (no guest accounts then)
var cbt_apply_open := true   # applications are taken
var cbt_blocked := false     # signed in, but not (yet) on the whitelist
var cbt_applied := false     # applied, waiting for the team
var cbt_google := false      # this account signs in with Google (needed to apply)

var _waiting_google := false
var _client_id := ""
var _save_due := -1.0
var _saving := false
var _ws: WebSocketPeer
var _ws_zone := ""
var _ws_hi := {}
var _ws_open := false
var _retry_at := -1.0
var _last_state := PackedByteArray()

func _ready() -> void:
	if not OS.has_feature("web"):
		# tests only: a desktop build joins the server named in CITYLIFE_SERVER (e.g. a local `wrangler dev`)
		origin = OS.get_environment("CITYLIFE_SERVER")
		enabled = origin != ""
		if enabled:
			Game.saved.connect(_on_local_save)
		return
	var host := str(JavaScriptBridge.eval("location.hostname"))
	var forced := str(JavaScriptBridge.eval("new URLSearchParams(location.search).get('online') || ''")) == "1"
	enabled = host.ends_with(HOST_SUFFIX) or host == HOME_DOMAIN or host.ends_with("." + HOME_DOMAIN) or forced
	if not enabled:
		return
	origin = str(JavaScriptBridge.eval("location.origin"))
	token = str(JavaScriptBridge.eval("localStorage.getItem('mc_token') || ''"))
	Game.saved.connect(_on_local_save)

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
		if _whitelist_block(r):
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
	cbt_changed.emit()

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
	if _whitelist_block(me):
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
	JavaScriptBridge.eval("window.mcLogin && window.mcLogin.show(%s)" % JSON.stringify(_client_id))
	_waiting_google = true

func _finish_link(cred: String) -> void:
	_linking = false
	var r := await _request("/api/auth/link", HTTPClient.METHOD_POST, JSON.stringify({"credential": cred}))
	if r.code == 200:
		is_guest = false
		if bool(r.data.get("dev", false)) and not is_dev:
			is_dev = true
			Game.grant_dev()
			Game.save_game()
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
		if _whitelist_block(me):
			return
		if me.code != 200:
			login_failed.emit("โหลดข้อมูลตัวละครไม่สำเร็จ")
			return
		_got_account(me.data)

## the server's save is the real one: a new account starts fresh at the checkpoint (names are chosen there)
func _got_account(d: Dictionary) -> void:
	account_name = str(d.get("name", ""))
	my_id = str(d.get("id", ""))
	var blob := str(d.get("save", ""))
	var v = Marshalls.base64_to_variant(blob) if blob != "" else null
	if typeof(v) == TYPE_DICTIONARY:
		Game.apply_save(v)
	else:
		Game.reset_game()
	if account_name != "":
		Game.player["name"] = account_name
	is_guest = bool(d.get("guest", false))
	is_dev = bool(d.get("dev", false))
	if is_dev:
		Game.grant_dev()
		Game.save_game()
	ready_to_play = true
	if typeof(d.get("bank")) == TYPE_DICTIONARY:
		Game.bank_sync(d.bank)       # also hands back any withdrawal the wallet did not get last time
	save_soon()                      # deposits still on their way go now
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

# ================================================================ save

func _on_local_save(_d: Dictionary) -> void:
	if ready_to_play and _save_due < 0.0:
		_save_due = SAVE_DELAY

func _push_save() -> void:
	if _saving:
		_save_due = 1.0
		return
	_saving = true
	var headers := PackedStringArray(["x-stats: " + JSON.stringify(_stats())])
	# bank moves ride on the save: deposits waiting for the server, and withdrawals the wallet now has
	var deps: Array = Game.bank_outbox.duplicate(true).slice(0, 20)
	var acks: Array = Game.bank_applied.slice(maxi(0, Game.bank_applied.size() - 20))
	if not deps.is_empty() or not acks.is_empty():
		headers.append("x-bank: " + JSON.stringify({"dep": deps, "ack": acks}))
	var r := await _request("/api/save", HTTPClient.METHOD_PUT, Marshalls.variant_to_base64(Game.save_dict()), "text/plain", headers)
	_saving = false
	if r.code == 200 and not deps.is_empty():
		Game.bank_confirmed(deps.map(func(d): return str(d.op)))
	if r.code == 200 and r.data.has("bank"):
		Game.bank_sync(r.data.bank)
	if r.code == 401:
		status.emit("หลุดจากระบบ กรุณาเข้าสู่ระบบใหม่")
	elif r.code != 200:
		_save_due = 15.0   # try again later

## the bank is kept by the server (signed in and online)
func bank_online() -> bool:
	return enabled and ready_to_play and token != ""

## save to the server in a moment (a bank move should not wait for the usual delay)
func save_soon() -> void:
	if bank_online():
		_save_due = 0.3 if _save_due < 0.0 else minf(_save_due, 0.3)

func bank_withdraw(op: String, c: int, g: int) -> Dictionary:
	return await _request("/api/bank/withdraw", HTTPClient.METHOD_POST, JSON.stringify({"op": op, "coins": c, "gold": g}))

## the bank's balance and recent moves (history) from the server
func bank_fetch() -> Array:
	if not bank_online():
		return Game.bank_history
	var r := await _request("/api/bank", HTTPClient.METHOD_GET)
	if r.code != 200:
		return []
	Game.bank_sync(r.data)
	return r.data.get("history", [])

## a small readable summary of the save for the team's back office (the save itself is a Godot blob)
func _stats() -> Dictionary:
	return {"coins": Game.coins, "gold": Game.gold, "bank_coins": Game.bank_coins, "bank_gold": Game.bank_gold, "hunger": int(Game.hunger), "charm": Game.charm(), "day": Game.day(),
		"items": Game.storage_total(), "clothes": Game.owned.size(), "friends": Game.friends.size(), "vip": Game.vip_pass,
		"jailed": Game.jailed, "fainted": Game.fainted, "aggro": int(Game.aggression)}

## a bug report written by the player (settings > แจ้งปัญหา); returns true when the server took it
func report(text: String) -> bool:
	if not enabled:
		return false
	var r := await _request("/api/log", HTTPClient.METHOD_POST, JSON.stringify({"kind": "report", "msg": text,
		"ctx": "%s | %s | %dx%d" % [Engine.get_version_info().string, OS.get_name(), get_viewport().size.x, get_viewport().size.y]}))
	return r.code == 200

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
		if enabled and ready_to_play:
			_save_due = -1.0
			_push_save()

func _process(delta: float) -> void:
	_check_update(delta)
	if not enabled:
		return
	if _waiting_google:
		_poll_google()
	if _save_due >= 0.0:
		_save_due -= delta
		if _save_due < 0.0:
			_push_save()
	if _retry_at >= 0.0:
		_retry_at -= delta
		if _retry_at < 0.0 and _ws_zone != "":
			_connect()
	if _ws == null:
		return
	_ws.poll()
	var st := _ws.get_ready_state()
	if st == WebSocketPeer.STATE_OPEN:
		if not _ws_open:
			_ws_open = true
			_last_state = PackedByteArray()
			_ws.send_text(JSON.stringify({"t": "hi", "x": _ws_hi.get("x", 330), "y": _ws_hi.get("y", 262), "dir": _ws_hi.get("dir", "south"), "look": _ws_hi.get("look", {})}))
		while _ws.get_available_packet_count() > 0:
			_handle(_ws.get_packet().get_string_from_utf8())
	elif st == WebSocketPeer.STATE_CLOSED:
		_ws_open = false
		_ws = null
		if _ws_zone != "" and ready_to_play:
			_retry_at = 3.0   # dropped: reconnect (the server sends everyone again on welcome)

func _handle(raw: String) -> void:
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
		"fed":
			fed.emit(str(m.get("from", "")), float(m.get("food", 20)))
		"join":
			peer_join.emit(m.get("p", {}))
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

# ================================================================ http

func _request(path: String, method: int, body := "", ctype := "application/json", extra := PackedStringArray()) -> Dictionary:
	var h := HTTPRequest.new()
	h.timeout = 20.0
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
