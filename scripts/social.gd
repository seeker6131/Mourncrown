extends Control
## The friends window: friends between players (online or not, which zone, private chat, go to them),
## friend requests, the townsfolk (NPC friends) and the weekly fashion board with its podium.
## Everything of value (who is a friend, hearts, prizes) is decided by the server; this only shows it.
## Built in code like the rest of the HUD, re-laid out for portrait and landscape every time it opens.

var hud        # hud.gd: shared helpers (window frame, styles, toasts)
var main       # main.gd
var panel: NinePatchRect
var tab := "friends"            # friends / asks / town / fashion / chat
var chat_with := ""             # the friend whose private chat is open
var _list: VBoxContainer
var _scroll: ScrollContainer
var _foot: HBoxContainer
var _head: HBoxContainer        # the private chat's friend line, pinned above the messages
var _render_pending := false
var _edit: LineEdit             # desktop typing (the browser uses the page's own text box, WebInput)
var _fashion := {}
var _thread := {}
var _loading := false
var _remove_armed := ""         # unfriend needs a second tap
const PAD := 22
const INK := Color("#3b2d3f")
const SOFT := Color("#7a6a7e")
const GREEN := Color("#2f8a6e")
const PINK := Color("#a8304a")

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	Net.social_changed.connect(_on_social_changed)
	Net.social_event.connect(_on_event)
	Game.changed.connect(_on_game_changed)
	get_window().size_changed.connect(_on_resize, CONNECT_DEFERRED)   # after main has set the new base size

func _on_game_changed() -> void:
	if is_open() and tab == "town":
		_render()

func _on_resize() -> void:
	if is_open():
		_build()

func is_open() -> bool:
	return panel != null and is_instance_valid(panel) and panel.visible

func close() -> void:
	if is_open():
		panel.visible = false
	if chat_with != "" and WebInput.is_open():
		WebInput.close()
	chat_with = ""

func typing() -> bool:
	return _edit != null and is_instance_valid(_edit) and _edit.has_focus()

## open on a tab; a name opens that friend's private chat
func open(t := "friends", with_name := "") -> void:
	hud.close_panels()
	tab = t
	chat_with = with_name
	if with_name != "":
		tab = "chat"
	_build()
	Sfx.play("open", -4.0)
	if tab == "chat":
		_load_thread()
	elif tab == "fashion":
		_load_fashion()
	if Time.get_ticks_msec() / 1000.0 - Net.social_at > 5.0:
		Net.social_fetch()

# ================================================================ window

func _build() -> void:
	if panel and is_instance_valid(panel):
		panel.queue_free()
	var vs := get_viewport().get_visible_rect().size
	var portrait := vs.y > vs.x
	var w := int(clampf(vs.x - 14.0, 300.0, 470.0))
	var h := int(clampf(vs.y - (110.0 if portrait else 14.0), 250.0, 600.0 if portrait else 350.0))
	panel = hud._panel(w, h)
	panel.visible = true
	add_child(panel)
	var title: Label = hud._win_title(panel, w - 30)
	title.text = "เพื่อนและสังคม"
	# tabs
	var tabs := HBoxContainer.new()
	tabs.position = Vector2(PAD - 2, PAD + 17)
	tabs.size = Vector2(w - PAD * 2 + 4, 26)
	tabs.add_theme_constant_override("separation", 3)
	panel.add_child(tabs)
	var asks: int = Net.social.get("asks", []).size()
	var names := [["friends", "เพื่อน"], ["asks", "คำขอ" + (" %d" % asks if asks > 0 else "")], ["town", "ชาวเมือง"], ["fashion", "แฟชั่น"]]
	if not main.npcs_on and Game.friends.is_empty():
		names.remove_at(2)       # no townsfolk in the city any more (main.npcs_on): no tab for them
	for t in names:
		var k: String = t[0]
		var b := _btn(t[1], func(): _switch(k))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if k == tab or (k == "friends" and tab == "chat"):
			hud._pill_on(b)
		elif k == "asks" and asks > 0:
			b.add_theme_color_override("font_color", PINK)
		tabs.add_child(b)
	var foot_h := 34 if tab == "chat" else 0
	var head_h := 42 if tab == "chat" else 0
	_head = null
	if tab == "chat":
		var hp := PanelContainer.new()
		hp.add_theme_stylebox_override("panel", _card_style(true))
		hp.position = Vector2(PAD - 2, PAD + 47)
		hp.size = Vector2(w - PAD * 2 + 4, 38)
		panel.add_child(hp)
		_head = HBoxContainer.new()
		_head.add_theme_constant_override("separation", 6)
		hp.add_child(_head)
	_scroll = ScrollContainer.new()
	TouchScroll.attach(_scroll)
	_scroll.position = Vector2(PAD - 2, PAD + 47 + head_h)
	_scroll.size = Vector2(w - PAD * 2 + 6, h - PAD * 2 - 47 - head_h - foot_h + 4)
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	panel.add_child(_scroll)
	_list = VBoxContainer.new()
	_list.custom_minimum_size.x = _scroll.size.x - 10
	_list.add_theme_constant_override("separation", 3)
	_scroll.add_child(_list)
	_foot = null
	_edit = null
	if tab == "chat":
		_foot = HBoxContainer.new()
		_foot.position = Vector2(PAD - 2, h - PAD - foot_h + 6)
		_foot.size = Vector2(w - PAD * 2 + 4, 28)
		_foot.add_theme_constant_override("separation", 4)
		panel.add_child(_foot)
		_build_input()
	_render_now()

func _switch(t: String) -> void:
	if t == tab:
		return
	if chat_with != "" and WebInput.is_open():
		WebInput.close()
	chat_with = ""
	tab = t
	_build()
	if t == "fashion":
		_load_fashion()
	elif t in ["friends", "asks"]:
		Net.social_fetch()

## drawn again one step later: usually asked from a button in the list, and freeing a button while it is
## still handling its own touch makes the engine complain (iPhone)
func _render() -> void:
	if _render_pending:
		return
	_render_pending = true
	_render_now.call_deferred()

func _render_now() -> void:
	_render_pending = false
	if not is_open() or _list == null or not is_instance_valid(_list):
		return
	for c in _list.get_children():
		_list.remove_child(c)
		c.queue_free()
	match tab:
		"friends": _render_friends()
		"asks": _render_asks()
		"town": hud._build_friends(_list)
		"fashion": _render_fashion()
		"chat": _render_chat()

func _on_social_changed() -> void:
	hud.sync_social_badge()
	if is_open() and tab in ["friends", "asks"]:
		var keep := _scroll.scroll_vertical
		_build()                      # the tab labels carry the request count too
		await get_tree().process_frame
		if _scroll and is_instance_valid(_scroll):
			_scroll.scroll_vertical = keep

# ================================================================ small pieces

func _btn(text: String, cb: Callable, hot := false) -> Button:
	var b := Button.new()
	b.text = text
	b.theme_type_variation = "SmallButton"
	b.focus_mode = Control.FOCUS_NONE
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b.custom_minimum_size = Vector2(44, 26)      # a thumb, not a mouse pointer
	if hot:
		hud._pill_on(b)
	b.pressed.connect(cb)
	return b

func _label(text: String, size := 10, color := INK) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", Prefs.fs(size))
	l.add_theme_color_override("font_color", color)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _note(text: String, color := SOFT) -> Label:
	var l := _label(text, 9, color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = _list.custom_minimum_size.x - 4
	_list.add_child(l)
	return l

func _section(text: String) -> void:
	var l := _label(text, 10, PINK)
	_list.add_child(l)

## one row card: the generated pink name-tag frame stretched to the row (mint for the highlighted ones)
func _card(mint := false) -> HBoxContainer:
	var pc := PanelContainer.new()
	pc.add_theme_stylebox_override("panel", _card_style(mint))
	pc.custom_minimum_size.x = _list.custom_minimum_size.x
	_list.add_child(pc)
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 6)
	pc.add_child(hb)
	return hb

func _card_style(mint: bool) -> StyleBoxTexture:
	var sb: StyleBoxTexture = hud._style("ui_button_mint2_normal" if mint else "ui_nametag_pink_normal")
	sb.texture_margin_left = 12
	sb.texture_margin_right = 12
	sb.texture_margin_top = 9
	sb.texture_margin_bottom = 9
	sb.content_margin_left = 8
	sb.content_margin_right = 6
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	return sb

## a head-and-shoulders picture of a player, drawn from their look (generated character layers)
func _face(parent: Control, look, size := Vector2(26, 26)) -> void:
	var box := Control.new()
	box.custom_minimum_size = size
	box.clip_contents = true
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	parent.add_child(box)
	if typeof(look) != TYPE_DICTIONARY or look.is_empty():
		var t := TextureRect.new()
		t.texture = Catalog.ui("ui_glyph_friends_normal")
		t.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		t.size = size
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		box.add_child(t)
		return
	var a := _avatar(look)
	a.position = Vector2(size.x / 2, 48)
	box.add_child(a)

func _avatar(lk) -> Avatar:
	var look: Dictionary = lk if typeof(lk) == TYPE_DICTIONARY else {}
	var a := Avatar.new()
	var sx := "female" if str(look.get("sex", "male")) == "female" else "male"
	var o = look.get("outfit", {})
	var outfit: Dictionary = o if typeof(o) == TYPE_DICTIONARY and not o.is_empty() else Catalog.default_outfit(sx)
	a.setup(sx, outfit, "", Catalog.HAIR_TINTS[clampi(int(look.get("tint", 0)), 0, Catalog.HAIR_TINTS.size() - 1)],
		Catalog.TOP_TINTS[clampi(int(look.get("top_tint", 0)), 0, Catalog.TOP_TINTS.size() - 1)])
	return a

## a little round light: green online, grey offline (a UI dot)
func _dot(on: bool) -> Panel:
	var p := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#46d39a") if on else Color("#b9aeb8")
	sb.border_color = INK
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.anti_aliasing = false
	p.add_theme_stylebox_override("panel", sb)
	p.custom_minimum_size = Vector2(8, 8)
	p.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return p

func _heart(n: int, size := 10) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var t := TextureRect.new()
	t.texture = hud._x2(Catalog.tex(Catalog.SPRITES + "fx/particles/particle_heart.png"))
	t.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	t.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	h.add_child(t)
	h.add_child(_label(Game.comma(n), size, PINK))
	return h

func _zone_name(z: String) -> String:
	return main.ZONES[z].name if main.ZONES.has(z) else ""

## the browser's own text box on the web (Thai typing works), a line edit elsewhere
func _ask_text(hint: String, ok_text: String, max_len: int, keep: bool, cb: Callable) -> void:
	if WebInput.available():
		WebInput.ask("", max_len, ok_text, hint, keep, cb)
		return
	# desktop: a line at the top of the list
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 4)
	var e := LineEdit.new()
	e.placeholder_text = hint
	e.max_length = max_len
	e.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	e.custom_minimum_size.y = 26
	row.add_child(e)
	var go := func():
		var t := e.text.strip_edges()
		if t != "":
			cb.call(t)
		row.queue_free()
	e.text_submitted.connect(func(_t): go.call())
	row.add_child(_btn(ok_text, go, true))
	_list.add_child(row)
	_list.move_child(row, 0)
	_edit = e
	e.grab_focus.call_deferred()

# ================================================================ friends

func _render_friends() -> void:
	var fr: Array = Net.social.get("friends", [])
	var on := fr.filter(func(f): return bool(f.get("online", false))).size()
	var head := HBoxContainer.new()
	head.add_child(_label("เพื่อน %d/%d   ออนไลน์ %d" % [fr.size(), int(Net.social.get("max", 100)), on], 10, INK))
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(sp)
	head.add_child(_btn("เพิ่มด้วยชื่อ", _add_by_name))
	_list.add_child(head)
	if not Net.online():
		_note("ต้องเล่นออนไลน์ถึงจะมีเพื่อนเป็นผู้เล่นได้")
		return
	if fr.is_empty():
		var empty := _card()
		var t := TextureRect.new()
		t.texture = Catalog.ui("ui_icon_friends_normal")
		t.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		empty.add_child(t)
		var l := _label("ยังไม่มีเพื่อนเลย\nแตะตัวผู้เล่นคนอื่นในเมือง แล้วกด ขอเป็นเพื่อน\nเพื่อนจะเห็นกันว่าออนไลน์อยู่ที่ไหน แชทส่วนตัว และไปหากันได้", 9, INK)
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		empty.add_child(l)
		return
	for f in fr:
		_friend_card(f)

func _friend_card(f: Dictionary) -> void:
	var nm := str(f.get("name", ""))
	var online := bool(f.get("online", false))
	var z := str(f.get("zone", ""))
	var unread := int(f.get("unread", 0))
	var row := _card(unread > 0)
	_face(row, f.get("look", {}))
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", -2)
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(col)
	col.add_child(_label(nm, 11, INK))
	var st := HBoxContainer.new()
	st.add_theme_constant_override("separation", 4)
	st.mouse_filter = Control.MOUSE_FILTER_IGNORE
	st.add_child(_dot(online))
	var where := "ออฟไลน์"
	if online:
		where = "ออนไลน์" + ((" · " + _zone_name(z)) if z != "" else "")
		if z != "" and z == main.zone:
			where += " (ที่เดียวกัน)"
	st.add_child(_label(where, 9, GREEN if online else SOFT))
	col.add_child(st)
	row.add_child(_btn("แชท" + (" %d" % unread if unread > 0 else ""), func(): open("chat", nm), unread > 0))
	if online and z != "" and z != main.zone and z != "jail":
		row.add_child(_btn("ไปหา %d" % Game.taxi_fare(z), func(): _go_to(nm, z)))

func _go_to(nm: String, z: String) -> void:
	var why: String = main.travel_block(z)
	if why == "vip":
		close()
		main.travel(z)                 # the VIP gate opens
		return
	if why != "":
		hud.show_toast(why if why != "-" else "อยู่ที่เดียวกันแล้ว")
		return
	if not Game.pay("coins", Game.taxi_fare(z)):
		hud.show_toast("ค่าแท็กซี่ %d เหรียญ เหรียญไม่พอ" % Game.taxi_fare(z))
		return
	Net.act("taxi", {"to": z})
	close()
	hud.show_toast("นั่งแท็กซี่ไปหา %s จ่าย %d เหรียญ" % [nm, Game.taxi_fare(z)])
	main.travel(z)

func _add_by_name() -> void:
	_ask_text("ชื่อผู้เล่นที่อยากเป็นเพื่อน", "ขอเป็นเพื่อน", 16, false, func(t: String) -> void: ask_friend(t))

## used by the person menu too
func ask_friend(nm: String) -> void:
	var r: Dictionary = await Net.social_do("ask", nm)
	hud.show_toast(str(r.get("msg", "")))
	if r.get("ok", false):
		Sfx.play("friend")
		Net.social_fetch()

# ================================================================ requests

func _render_asks() -> void:
	var asks: Array = Net.social.get("asks", [])
	var sent: Array = Net.social.get("sent", [])
	_section("คำขอเป็นเพื่อนถึงคุณ (%d)" % asks.size())
	if asks.is_empty():
		_note("ยังไม่มีคำขอใหม่")
	for q in asks:
		var nm := str(q.get("name", ""))
		var row := _card(true)
		_face(row, q.get("look", {}))
		var col := VBoxContainer.new()
		col.add_theme_constant_override("separation", -2)
		col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		col.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(col)
		col.add_child(_label(nm, 11, INK))
		col.add_child(_label("อยากเป็นเพื่อนกับคุณ · " + _ago(float(q.get("at", 0))), 9, SOFT))
		row.add_child(_btn("รับ", func(): _answer("yes", nm), true))
		row.add_child(_btn("ไม่รับ", func(): _answer("no", nm)))
	_section("ส่งไปแล้ว รอตอบ (%d)" % sent.size())
	if sent.is_empty():
		_note("แตะตัวผู้เล่นคนอื่น แล้วกด ขอเป็นเพื่อน")
	for nm in sent:
		var n := str(nm)
		var row := _card()
		_face(row, {})
		var l := _label(n, 11, INK)
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(l)
		row.add_child(_btn("ยกเลิก", func(): _answer("cancel", n)))

func _answer(op: String, nm: String) -> void:
	var r: Dictionary = await Net.social_do(op, nm)
	if str(r.get("msg", "")) != "":
		hud.show_toast(str(r.msg))
	if op == "yes" and r.get("ok", false):
		Sfx.play("friend")
	await Net.social_fetch()
	_render()

static func _ago(at_ms: float) -> String:
	var s := int(Net.now() - at_ms / 1000.0)
	if s < 60:
		return "เมื่อกี้"
	if s < 3600:
		return "%d นาทีที่แล้ว" % (s / 60)
	if s < 86400:
		return "%d ชั่วโมงที่แล้ว" % (s / 3600)
	return "%d วันที่แล้ว" % (s / 86400)

# ================================================================ private chat

func _load_thread() -> void:
	var nm := chat_with
	if str(_thread.get("name", "")) != nm:
		_thread = {"loading": true, "name": nm}
		_render()
	var r: Dictionary = await Net.dm_fetch(nm)
	if nm != chat_with:
		return
	_thread = r
	_render()
	# read now: the unread count on the friends list goes away
	for f in Net.social.get("friends", []):
		if str(f.get("name", "")) == nm and int(f.get("unread", 0)) > 0:
			f.unread = 0
			hud.sync_social_badge()

func _render_chat() -> void:
	var nm := chat_with
	var f := {}
	for x in Net.social.get("friends", []):
		if str(x.get("name", "")) == nm:
			f = x
	for c in _head.get_children():
		_head.remove_child(c)
		c.queue_free()
	var head := _head
	head.add_child(_btn("กลับ", func(): _switch("friends")))
	_face(head, f.get("look", {}))
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", -2)
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	head.add_child(col)
	col.add_child(_label(nm, 11, INK))
	var on := bool(f.get("online", false))
	var z := str(f.get("zone", ""))
	col.add_child(_label(("ออนไลน์" + ((" · " + _zone_name(z)) if z != "" else "")) if on else "ออฟไลน์", 9, GREEN if on else SOFT))
	var rm := _btn("เลิกเป็นเพื่อน" if _remove_armed != nm else "แตะอีกครั้งเพื่อยืนยัน", func(): _remove(nm))
	rm.add_theme_color_override("font_color", PINK if _remove_armed == nm else SOFT)
	head.add_child(rm)
	if _thread.get("loading", false):
		_note("กำลังโหลด...")
		return
	if not _thread.get("ok", false):
		_note("โหลดข้อความไม่ได้ ลองใหม่อีกครั้ง")
		return
	var msgs: Array = _thread.get("msgs", [])
	if msgs.is_empty():
		_note("ยังไม่มีข้อความ ทักทาย %s ก่อนเลย ข้อความเก็บไว้ 30 วัน" % nm)
	for m in msgs:
		_bubble(str(m.get("text", "")), bool(m.get("mine", false)), float(m.get("at", 0)))
	_to_bottom()

## one message: mine on the right in mint, theirs on the left in pink (generated frames)
func _bubble(text: String, mine: bool, at_ms: float) -> void:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_END if mine else BoxContainer.ALIGNMENT_BEGIN
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_list.add_child(row)
	var pc := PanelContainer.new()
	var sb: StyleBoxTexture = hud._style("ui_button_mint2_normal" if mine else "ui_nametag_pink_normal")
	sb.texture_margin_left = 12
	sb.texture_margin_right = 12
	sb.texture_margin_top = 9
	sb.texture_margin_bottom = 9
	sb.content_margin_left = 9
	sb.content_margin_right = 9
	sb.content_margin_top = 4
	sb.content_margin_bottom = 5
	pc.add_theme_stylebox_override("panel", sb)
	pc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", -2)
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pc.add_child(col)
	var l := _label(text, 10, INK)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var font: Font = l.get_theme_font("font")
	var want := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, Prefs.fs(10)).x + 2.0
	l.custom_minimum_size.x = minf(want, _list.custom_minimum_size.x * 0.72)
	col.add_child(l)
	var tl := _label(Time.get_datetime_string_from_unix_time(int(at_ms / 1000.0) + hud._tz_offset(), true).substr(11, 5), 8, SOFT)
	tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT if mine else HORIZONTAL_ALIGNMENT_LEFT
	col.add_child(tl)
	row.add_child(pc)

func _to_bottom() -> void:
	await get_tree().process_frame
	await get_tree().process_frame
	if _scroll and is_instance_valid(_scroll):
		_scroll.scroll_vertical = int(_scroll.get_v_scroll_bar().max_value)

func _build_input() -> void:
	var nm := chat_with
	if WebInput.available():
		var b := _btn("พิมพ์ข้อความถึง %s..." % nm, func(): _ask_text("ข้อความถึง " + nm, "ส่ง", 120, true, func(t: String) -> void: _send(nm, t)))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		_foot.add_child(b)
		return
	_edit = LineEdit.new()
	_edit.placeholder_text = "ข้อความถึง %s..." % nm
	_edit.max_length = 120
	_edit.add_theme_color_override("font_placeholder_color", Color("#9a8f98"))
	_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_edit.text_submitted.connect(func(t): _send(nm, t))
	_foot.add_child(_edit)
	_foot.add_child(_btn("ส่ง", func(): _send(nm, _edit.text), true))

func _send(nm: String, text: String) -> void:
	text = text.strip_edges()
	if text == "":
		return
	if _edit and is_instance_valid(_edit):
		_edit.text = ""
	var r: Dictionary = await Net.social_do("dm", nm, text)
	if not r.get("ok", false):
		hud.show_toast(str(r.get("msg", "ส่งไม่ได้")))
		return
	Sfx.play("menu", -6.0)
	if tab == "chat" and chat_with == nm and _thread.get("ok", false):
		_thread.msgs.append({"mine": true, "text": str(r.get("text", text)), "at": float(r.get("at", Net.now() * 1000.0))})
		_render()
	if _edit and is_instance_valid(_edit):
		_edit.grab_focus()

func _remove(nm: String) -> void:
	if _remove_armed != nm:
		_remove_armed = nm
		_render()
		return
	_remove_armed = ""
	var r: Dictionary = await Net.social_do("remove", nm)
	hud.show_toast(str(r.get("msg", "")))
	await Net.social_fetch()
	_switch("friends")

# ================================================================ fashion board

func _load_fashion() -> void:
	if _loading:
		return
	_loading = true
	_fashion = {"loading": true}
	_render()
	var r: Dictionary = await Net.fashion_fetch()
	_loading = false
	_fashion = r
	if tab == "fashion":
		_render()

func _render_fashion() -> void:
	var title := _card(true)
	var tc := VBoxContainer.new()
	tc.add_theme_constant_override("separation", -2)
	tc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title.add_child(tc)
	tc.add_child(_label("ดาวแฟชั่นประจำสัปดาห์", 12, PINK))
	if _fashion.get("loading", false):
		tc.add_child(_label("กำลังโหลด...", 9, SOFT))
		return
	if not _fashion.get("ok", false):
		tc.add_child(_label("ต้องเล่นออนไลน์ถึงจะดูอันดับได้", 9, SOFT))
		return
	var left := int((float(_fashion.get("ends", 0)) / 1000.0) - Net.now())
	tc.add_child(_label("ปิดโหวตอีก %d วัน %d ชม.  ·  นับหัวใจจันทร์ถึงอาทิตย์" % [maxi(0, left) / 86400, (maxi(0, left) % 86400) / 3600], 9, SOFT))
	title.add_child(_btn("รีเฟรช", _load_fashion))
	_podium(_fashion.get("top", []))
	# me
	var me: Dictionary = _fashion.get("me", {})
	var mine := _card()
	var ml := _label("คุณ: %s หัวใจ%s" % [Game.comma(int(me.get("likes", 0))), ("  (อันดับ %d)" % int(me.rank)) if int(me.get("rank", 0)) > 0 else ""], 10, INK)
	ml.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mine.add_child(ml)
	mine.add_child(_label("ให้หัวใจได้อีกวันนี้", 9, SOFT))
	mine.add_child(_heart(int(me.get("left", 0))))
	# 4th to 10th
	var top: Array = _fashion.get("top", [])
	for i in range(3, top.size()):
		var e: Dictionary = top[i]
		var row := _card()
		row.add_child(_label("%d" % (i + 1), 11, SOFT))
		_face(row, e.get("look", {}))
		var nl := _label(str(e.get("name", "")), 10, INK)
		nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(nl)
		row.add_child(_heart(int(e.get("likes", 0))))
	var prizes: Array = _fashion.get("prizes", [2000, 1000, 500])
	_note("รางวัลทุกวันจันทร์: ที่ 1 ได้ %s · ที่ 2 ได้ %s · ที่ 3 ได้ %s เหรียญ และได้ฉายา ดาวแฟชั่น เหนือหัวทั้งสัปดาห์ (ต้องได้อย่างน้อย %d หัวใจ)" % [
		Game.comma(int(prizes[0])), Game.comma(int(prizes[1])), Game.comma(int(prizes[2])), int(_fashion.get("min", 3))], INK)
	_note("วิธีลุ้น: แต่งตัวให้สวย แล้วไปเดินให้คนเห็น คนอื่นแตะตัวคุณแล้วกด ชอบชุดนี้ ได้วันละ %d หัวใจ คนละ 1 ดวงต่อวัน และต้องอยู่ที่เดียวกัน" % int(_fashion.get("per_day", 5)))
	var last: Array = _fashion.get("last", [])
	if not last.is_empty():
		_note("ดาวแฟชั่นสัปดาห์ที่แล้ว: " + "  ·  ".join(last.map(func(e): return "%d. %s (%d หัวใจ)" % [int(e.rank), str(e.name), int(e.likes)])), PINK)

## the top 3 standing on a podium: 2nd, 1st, 3rd (the players' own looks, generated layers)
func _podium(top: Array) -> void:
	var wrap := HBoxContainer.new()
	wrap.alignment = BoxContainer.ALIGNMENT_CENTER
	wrap.add_theme_constant_override("separation", 6)
	wrap.custom_minimum_size = Vector2(_list.custom_minimum_size.x, 122)
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_list.add_child(wrap)
	var colors := [Color("#f6c945"), Color("#cfd8e3"), Color("#e0a06a")]
	var heights := [34, 24, 16]
	for i in [1, 0, 2]:
		var col := VBoxContainer.new()
		col.alignment = BoxContainer.ALIGNMENT_END
		col.add_theme_constant_override("separation", 0)
		col.custom_minimum_size = Vector2(92, 122)
		col.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wrap.add_child(col)
		var e: Dictionary = top[i] if i < top.size() else {}
		var stand := Control.new()            # the character stands on the block
		stand.custom_minimum_size = Vector2(92, 66)
		stand.mouse_filter = Control.MOUSE_FILTER_IGNORE
		col.add_child(stand)
		if not e.is_empty():
			var a := _avatar(e.get("look", {}))
			a.position = Vector2(46, 64)
			stand.add_child(a)
		else:
			var q := _label("ยังว่าง", 9, SOFT)
			q.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			q.position = Vector2(0, 40)
			q.size = Vector2(92, 16)
			stand.add_child(q)
		var block := PanelContainer.new()
		var sb := StyleBoxFlat.new()
		sb.bg_color = colors[i]
		sb.border_color = INK
		sb.set_border_width_all(1)
		sb.border_width_bottom = 2
		sb.corner_radius_top_left = 3
		sb.corner_radius_top_right = 3
		sb.anti_aliasing = false
		block.add_theme_stylebox_override("panel", sb)
		block.custom_minimum_size = Vector2(92, heights[i])
		block.mouse_filter = Control.MOUSE_FILTER_IGNORE
		col.add_child(block)
		var num: Label = hud._outlined(Label.new(), 12, "#ffffff")
		num.text = str(i + 1)
		num.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		num.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		block.add_child(num)
		var nl := _label(str(e.get("name", "-")) if not e.is_empty() else " ", 10, INK)
		nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		nl.clip_text = true
		nl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		nl.custom_minimum_size.x = 92
		col.add_child(nl)
		var hr := _heart(int(e.get("likes", 0)) if not e.is_empty() else 0, 9)
		hr.alignment = BoxContainer.ALIGNMENT_CENTER
		col.add_child(hr)

# ================================================================ pushed to us

func _on_event(m: Dictionary) -> void:
	match str(m.get("t", "")):
		"social":
			var nm := str(m.get("name", ""))
			if str(m.get("k", "")) == "ask":
				hud.show_toast("%s ขอเป็นเพื่อนกับคุณ  ดูได้ที่ปุ่มเพื่อน" % nm)
			else:
				hud.show_toast("%s รับเป็นเพื่อนแล้ว!" % nm)
			Sfx.play("friend")
			Net.social_fetch()
		"dm":
			var nm := str(m.get("name", ""))
			if is_open() and tab == "chat" and chat_with == nm:
				_load_thread()                # also marks it read on the server
				Sfx.play("menu", -6.0)
				return
			hud.show_toast("ข้อความจาก %s: %s" % [nm, str(m.get("text", "")).left(40)])
			Sfx.play("friend")
			for f in Net.social.get("friends", []):
				if str(f.get("name", "")) == nm:
					f.unread = int(f.get("unread", 0)) + 1
			hud.sync_social_badge()
			if is_open() and tab == "friends":
				_render()
		"like":
			hud.show_toast("%s ชอบชุดของคุณ!  สัปดาห์นี้ได้ %d หัวใจ" % [str(m.get("from", "")), int(m.get("total", 0))])
			Sfx.play("friend")
		"liked":
			if bool(m.get("ok", false)):
				hud.show_toast("ส่งหัวใจให้ %s แล้ว  เหลือให้ได้อีก %d ดวงวันนี้" % [str(m.get("name", "")), maxi(0, int(m.get("left", 0)))])
			else:
				hud.show_toast(str(m.get("msg", "")))
			if is_open() and tab == "fashion":
				_load_fashion()
