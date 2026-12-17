extends CanvasLayer
## HUD and every panel: money, chat, emotes, wardrobe, map, brawl

var main  # main.gd
var chat_edit: LineEdit
var coin_lbl: Label
var gold_lbl: Label
var emote_box: HBoxContainer
var wardrobe: Control
var map_panel: Control
var _preview: Avatar
var _ward_labels := {}
var _name_edit: LineEdit

func _ready() -> void:
	var root := Control.new()
	root.theme = _make_theme()   # CanvasLayer breaks theme inheritance from the window, so set it here
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	# --- money (top left) ---
	var money := HBoxContainer.new()
	money.position = Vector2(4, 4)
	money.add_theme_constant_override("separation", 2)
	root.add_child(money)
	coin_lbl = _money(money, "ui_icon_coin_normal")
	gold_lbl = _money(money, "ui_icon_gold_normal")
	refresh_money()

	# --- bottom right buttons ---
	var bar := HBoxContainer.new()
	bar.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	bar.grow_vertical = Control.GROW_DIRECTION_BEGIN
	bar.offset_right = -4
	bar.offset_bottom = -4
	bar.add_theme_constant_override("separation", 2)
	root.add_child(bar)
	var fight := _text_button("ต่อย!", main.start_brawl)
	fight.custom_minimum_size = Vector2(56, 34)
	fight.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	bar.add_child(fight)
	bar.add_child(_icon_button("chat", _open_chat))
	bar.add_child(_icon_button("emote", _toggle_emotes))
	bar.add_child(_icon_button("bag", _open_wardrobe))
	bar.add_child(_icon_button("map", _open_map))

	# --- emote choices ---
	emote_box = HBoxContainer.new()
	emote_box.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	emote_box.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	emote_box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	emote_box.offset_right = -4
	emote_box.offset_bottom = -54
	emote_box.visible = false
	root.add_child(emote_box)
	for e in [["โกรธ", "angry"], ["หัวปูด", "bump"], ["เลือดกำเดา", "nosebleed"]]:
		var k: String = e[1]
		var b := _text_button(e[0], func(): main.player_emote(k); emote_box.visible = false)
		emote_box.add_child(b)

	# --- chat input box ---
	chat_edit = LineEdit.new()
	chat_edit.placeholder_text = "พิมพ์ข้อความแล้วกด Enter"
	chat_edit.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	chat_edit.grow_vertical = Control.GROW_DIRECTION_BEGIN
	chat_edit.offset_left = 4
	chat_edit.offset_bottom = -54
	chat_edit.custom_minimum_size = Vector2(220, 24)
	chat_edit.max_length = 60
	chat_edit.visible = false
	chat_edit.text_submitted.connect(_send_chat)
	root.add_child(chat_edit)

	wardrobe = _build_wardrobe()
	root.add_child(wardrobe)
	map_panel = _build_map()
	root.add_child(map_panel)

func typing() -> bool:
	return chat_edit.has_focus() or (_name_edit != null and _name_edit.has_focus())

func refresh_money() -> void:
	coin_lbl.text = str(main.coins)
	gold_lbl.text = str(main.gold)

# ---------- helpers ----------

func _make_theme() -> Theme:
	var th := Theme.new()
	# Noto Sans Thai (OFL) bundled in assets/fonts: latin subset first, thai subset as fallback
	var f: FontFile = load("res://assets/fonts/noto-sans-thai-latin-400-normal.woff")
	var f_th: FontFile = load("res://assets/fonts/noto-sans-thai-thai-400-normal.woff")
	f.fallbacks = [f_th]
	ThemeDB.fallback_font = f
	ThemeDB.fallback_font_size = 10
	th.default_font = f
	th.default_font_size = 10
	# compact arrow buttons for wardrobe rows
	th.set_type_variation("SmallButton", "Button")
	for st in ["normal", "hover", "pressed", "focus"]:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("#8fe3b8") if st != "pressed" else Color("#5fc796")
		sb.border_color = Color("#3b2d3f")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(3)
		sb.content_margin_left = 5
		sb.content_margin_right = 5
		sb.content_margin_top = 0
		sb.content_margin_bottom = 1
		if st == "focus":
			sb.draw_center = false
			sb.border_color = Color(0, 0, 0, 0)
		th.set_stylebox(st, "SmallButton", sb)
	var n := _style("ui_button_mint_normal")
	var p := _style("ui_button_mint_pressed")
	th.set_stylebox("normal", "Button", n)
	th.set_stylebox("hover", "Button", n)
	th.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	th.set_stylebox("pressed", "Button", p)
	th.set_color("font_color", "Button", Color("#3b2d3f"))
	th.set_color("font_hover_color", "Button", Color("#3b2d3f"))
	th.set_color("font_pressed_color", "Button", Color("#3b2d3f"))
	th.set_color("font_color", "Label", Color("#3b2d3f"))
	var le := StyleBoxFlat.new()
	le.bg_color = Color("#f2ece8")
	le.border_color = Color("#3b2d3f")
	le.set_border_width_all(1)
	le.set_corner_radius_all(4)
	le.content_margin_left = 6
	le.content_margin_right = 6
	th.set_stylebox("normal", "LineEdit", le)
	th.set_stylebox("focus", "LineEdit", le)
	th.set_color("font_color", "LineEdit", Color("#3b2d3f"))
	return th

func _style(tex: String) -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = Catalog.ui(tex)
	s.texture_margin_left = 12
	s.texture_margin_right = 12
	s.texture_margin_top = 10
	s.texture_margin_bottom = 12
	s.content_margin_left = 8
	s.content_margin_right = 8
	s.content_margin_top = 4
	s.content_margin_bottom = 6
	return s

func _money(parent: Control, icon: String) -> Label:
	var t := TextureRect.new()
	t.texture = Catalog.ui(icon)
	t.stretch_mode = TextureRect.STRETCH_KEEP
	parent.add_child(t)
	var l := Label.new()
	l.add_theme_color_override("font_color", Color("#ffffff"))
	l.add_theme_color_override("font_outline_color", Color("#3b2d3f"))
	l.add_theme_constant_override("outline_size", 3)
	l.add_theme_font_size_override("font_size", 12)
	l.custom_minimum_size.x = 40
	l.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	parent.add_child(l)
	return l

func _icon_button(name: String, cb: Callable) -> TextureButton:
	var b := TextureButton.new()
	b.texture_normal = Catalog.ui("ui_icon_%s_normal" % name)
	b.texture_pressed = Catalog.ui("ui_icon_%s_pressed" % name)
	b.button_down.connect(func(): b.modulate = Color(0.85, 0.85, 0.85))
	b.button_up.connect(func(): b.modulate = Color.WHITE)
	b.pressed.connect(cb)
	return b

func _text_button(text: String, cb: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.pressed.connect(cb)
	b.focus_mode = Control.FOCUS_NONE
	return b

func _panel(w: int, h: int) -> NinePatchRect:
	var p := NinePatchRect.new()
	p.texture = Catalog.ui("ui_panel_window_normal")
	p.patch_margin_left = 14
	p.patch_margin_right = 14
	p.patch_margin_top = 14
	p.patch_margin_bottom = 14
	p.custom_minimum_size = Vector2(w, h)
	p.size = Vector2(w, h)
	p.set_anchors_preset(Control.PRESET_CENTER)
	p.offset_left = -w / 2
	p.offset_right = w / 2
	p.offset_top = -h / 2
	p.offset_bottom = h / 2
	p.visible = false
	var close := _icon_button("close", func(): p.visible = false; main.save_player())
	close.position = Vector2(w - 40, -6)
	p.add_child(close)
	return p

# ---------- chat / emote ----------

func _open_chat() -> void:
	chat_edit.visible = not chat_edit.visible
	if chat_edit.visible:
		chat_edit.grab_focus()

func _send_chat(t: String) -> void:
	main.player_say(t)
	chat_edit.text = ""
	chat_edit.release_focus()
	chat_edit.visible = false

func _toggle_emotes() -> void:
	emote_box.visible = not emote_box.visible

# ---------- wardrobe ----------

func _build_wardrobe() -> Control:
	var p := _panel(330, 250)
	var title := Label.new()
	title.text = "ตู้เสื้อผ้า"
	title.add_theme_font_size_override("font_size", 12)
	title.position = Vector2(16, 10)
	p.add_child(title)
	# preview area (character drawn 2x)
	var holder := Control.new()
	holder.position = Vector2(68, 180)
	holder.scale = Vector2(2, 2)
	p.add_child(holder)
	_preview = Avatar.new()
	holder.add_child(_preview)
	var rot := _text_button("หมุน", func():
		var order := ["south", "west", "north", "east"]
		_preview.set_motion(order[(order.find(_preview.dir) + 1) % 4], false))
	rot.position = Vector2(40, 190)
	p.add_child(rot)

	var box := VBoxContainer.new()
	box.position = Vector2(132, 30)
	box.add_theme_constant_override("separation", 0)
	p.add_child(box)
	_name_edit = LineEdit.new()
	_name_edit.custom_minimum_size = Vector2(176, 20)
	_name_edit.max_length = 16
	_name_edit.text_changed.connect(func(t): main.player.display_name = t; _preview.display_name = t)
	box.add_child(_name_edit)
	_row(box, "เพศ", "sex")
	for s in Catalog.SLOTS:
		_row(box, Catalog.SLOT_TH[s], s)
	_row(box, "สีผม", "tint")
	return p

func _row(box: VBoxContainer, title: String, key: String) -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	var t := Label.new()
	t.text = title
	t.custom_minimum_size.x = 40
	h.add_child(t)
	var lb := _text_button("<", func(): _cycle(key, -1))
	lb.theme_type_variation = "SmallButton"
	h.add_child(lb)
	var v := Label.new()
	v.custom_minimum_size.x = 100
	v.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.clip_text = true
	h.add_child(v)
	var rb := _text_button(">", func(): _cycle(key, 1))
	rb.theme_type_variation = "SmallButton"
	h.add_child(rb)
	_ward_labels[key] = v
	box.add_child(h)

func _cycle(key: String, d: int) -> void:
	var pl: Avatar = main.player
	if key == "sex":
		pl.sex = "female" if pl.sex == "male" else "male"
		pl.outfit = Catalog.default_outfit(pl.sex)
	elif key == "tint":
		var i := Catalog.HAIR_TINTS.find(pl.hair_tint)
		pl.hair_tint = Catalog.HAIR_TINTS[(i + d + Catalog.HAIR_TINTS.size()) % Catalog.HAIR_TINTS.size()]
	else:
		var lst: Array = Catalog.items[pl.sex][key]
		if lst.is_empty():
			return
		var cur: String = pl.outfit.get(key, "")
		var i := lst.find(cur)
		pl.outfit[key] = lst[(i + d + lst.size()) % lst.size()]
	pl.refresh()
	_sync_wardrobe()

func _sync_wardrobe() -> void:
	var pl: Avatar = main.player
	_preview.setup(pl.sex, pl.outfit, pl.display_name, pl.hair_tint)
	_preview.refresh()
	_ward_labels["sex"].text = "ชาย" if pl.sex == "male" else "หญิง"
	for s in Catalog.SLOTS:
		_ward_labels[s].text = Catalog.item_name(pl.outfit.get(s, ""))
	_ward_labels["tint"].text = "แบบที่ %d" % (Catalog.HAIR_TINTS.find(pl.hair_tint) + 1)

func _open_wardrobe() -> void:
	map_panel.visible = false
	wardrobe.visible = not wardrobe.visible
	if wardrobe.visible:
		_name_edit.text = main.player.display_name
		_sync_wardrobe()

# ---------- map ----------

var _map_tex: TextureRect
var _map_spots: Control
var _map_info: Label
var _map_mode := "city"
var _zones := {}

func _build_map() -> Control:
	var p := _panel(300, 330)
	var f := FileAccess.open("res://assets/map_zones.json", FileAccess.READ)
	if f:
		_zones = JSON.parse_string(f.get_as_text())
	_map_tex = TextureRect.new()
	_map_tex.position = Vector2(22, 28)
	_map_tex.stretch_mode = TextureRect.STRETCH_KEEP
	p.add_child(_map_tex)
	_map_spots = Control.new()
	_map_spots.position = _map_tex.position
	p.add_child(_map_spots)
	_map_info = Label.new()
	_map_info.position = Vector2(22, 288)
	_map_info.size = Vector2(256, 30)
	_map_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	p.add_child(_map_info)
	var sw := _text_button("ประเทศ / เมือง", func():
		_map_mode = "country" if _map_mode == "city" else "city"
		_show_map())
	sw.position = Vector2(196, 284)
	p.add_child(sw)
	return p

func _show_map() -> void:
	var z: Dictionary = _zones.get(_map_mode, {})
	_map_tex.texture = Catalog.tex("res://" + z.get("image", ""))
	for c in _map_spots.get_children():
		c.queue_free()
	for s in z.get("spots", []):
		var r: Array = s["rect"]
		var b := Button.new()
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.position = Vector2(r[0], r[1])
		b.size = Vector2(r[2], r[3])
		var empty := StyleBoxEmpty.new()
		var hl := StyleBoxFlat.new()
		hl.bg_color = Color(1, 1, 1, 0.18)
		hl.border_color = Color("#ffe066")
		hl.set_border_width_all(2)
		for st in ["normal", "focus"]:
			b.add_theme_stylebox_override(st, empty)
		b.add_theme_stylebox_override("hover", hl)
		b.add_theme_stylebox_override("pressed", hl)
		var spot: Dictionary = s
		b.pressed.connect(func(): _pick_spot(spot))
		_map_spots.add_child(b)
	_map_info.text = "แตะโซนเพื่อเดินทาง" if _map_mode == "city" else "แตะเมืองเพื่อดูข้อมูล"

func _pick_spot(s: Dictionary) -> void:
	var nm: String = s.get("name_th", "")
	if s.get("status", "") == "locked":
		_map_info.text = "%s: ยังไม่เปิด" % nm
	elif s.get("id", "") in ["zone_downtown", "city_metropolis"]:
		_map_info.text = "%s: คุณอยู่ที่นี่" % nm
	else:
		_map_info.text = "%s: เปิดเร็วๆ นี้" % nm

func _open_map() -> void:
	wardrobe.visible = false
	map_panel.visible = not map_panel.visible
	if map_panel.visible:
		_show_map()
