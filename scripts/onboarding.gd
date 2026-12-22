extends CanvasLayer
## New player at the immigration checkpoint (ด่าน ตม.): dress from the starter pieces, pick a hair colour and a
## top colour (free), type a name, confirm; then take ONE free way to earn money (fishing rod or seeds).
## Everyone starts with 0 coins. Afterwards the arrows show the way out to the other maps.

var main
var _root: Control
var _panel: PanelContainer
var _step := "look"
var _name_edit: LineEdit
var _err: Label
var _busy := false
var _name := ""


func _ready() -> void:
	layer = 25
	get_window().size_changed.connect(_build, CONNECT_DEFERRED)   # after main has set the new base size
	_name = "" if Game.player.get("name", "") == "ผู้เล่น" else str(Game.player.get("name", ""))
	_build()

func _build() -> void:
	if _name_edit and is_instance_valid(_name_edit):
		_name = _name_edit.text
	if _root:
		_root.queue_free()
	_name_edit = null
	var hud = main.hud
	_root = Control.new()
	_root.theme = hud.root.theme
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	var vs := get_viewport().get_visible_rect().size
	_root.size = vs
	if _step == "look":
		_build_look_window(vs)
		return
	var portrait: bool = main.is_portrait()
	_panel = PanelContainer.new()
	_panel.add_theme_stylebox_override("panel", hud._style("ui_panel_window_normal"))
	var st: StyleBoxTexture = _panel.get_theme_stylebox("panel")
	for side in [SIDE_LEFT, SIDE_RIGHT, SIDE_TOP, SIDE_BOTTOM]:
		st.set_texture_margin(side, 14)
		st.set_content_margin(side, 12)
	if portrait:
		_panel.position = Vector2(6, vs.y * 0.42)
		_panel.size = Vector2(vs.x - 12, vs.y * 0.58 - 6)
	else:
		var w := minf(250.0, vs.x * 0.42)
		_panel.position = Vector2(vs.x - w - 6, 40)
		_panel.size = Vector2(w, vs.y - 46)
	_root.add_child(_panel)
	var scroll := ScrollContainer.new()
	TouchScroll.attach(scroll)   # drag the list even when the finger starts on a button
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_panel.add_child(scroll)
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 2)
	scroll.add_child(box)
	_build_starter(box)

func _title(box: Control, text: String, size := 13, color := "#ffffff") -> Label:
	var l: Label = main.hud._outlined(Label.new(), size, color)
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(l)
	return l

func _small(box: Control, text: String, color := "#5a4e5e") -> Label:
	var l := Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_color_override("font_color", Color(color))
	box.add_child(l)
	return l

# ================================================================ step 1: look + name
## Laid out like the dressing room: the model on a round stage on the left (turn it around), tabs and a
## grid of big tiles on the right. Every piece and colour here is free; a tap dresses the model and the
## player at once. Only the model, the tabs and the grid are rebuilt (one step later), never the name box.

var _model: Avatar
var _tabs: GridContainer
var _grid: GridContainer
var _scroll: ScrollContainer
var _sex_row: HBoxContainer
var _tab := "hair"
var _pending := false

const TABS := [["hair", "ทรงผม"], ["tint", "สีผม"], ["top", "เสื้อ"], ["top_tint", "สีเสื้อ"]]

func _build_look_window(vs: Vector2) -> void:
	var hud = main.hud
	var portrait: bool = vs.y > vs.x
	var pad := 14.0 if vs.x < 400.0 else 22.0
	var w := minf(vs.x - 8.0, 400.0)
	var h := minf(vs.y - 8.0, 340.0)
	var p := NinePatchRect.new()
	p.texture = Catalog.ui("ui_panel_window_normal")
	for m in ["patch_margin_left", "patch_margin_right", "patch_margin_top", "patch_margin_bottom"]:
		p.set(m, 14)
	p.size = Vector2(w, h)
	# portrait: low on the screen so the checkpoint shows above; landscape: in the middle
	p.position = Vector2((vs.x - w) / 2.0, vs.y - h - 6.0 if portrait else (vs.y - h) / 2.0)
	p.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.add_child(p)
	var title: Label = hud._outlined(Label.new(), 12, "#ffffff")
	title.text = "ด่าน ตม. · เลือกชุดฟรี 1 ชุด ตั้งชื่อ"
	title.position = Vector2(pad, 15)
	title.size = Vector2(w - pad * 2, 18)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	p.add_child(title)
	var top := pad + 20.0
	# ---- left: the model on its stage
	var stage := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#ffe9f0")
	sb.border_color = Color("#e7a3bb")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(12)
	stage.add_theme_stylebox_override("panel", sb)
	stage.position = Vector2(pad, top)
	stage.size = Vector2(104, 132)
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(stage)
	var holder := Control.new()
	holder.position = Vector2(pad + 52, top + 126)
	holder.scale = Vector2(2, 2)
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(holder)
	_model = Avatar.new()
	holder.add_child(_model)
	var turn: Button = hud._text_button("หมุน", func():
		var order := ["south", "west", "north", "east"]
		_model.set_motion(order[(order.find(_model.dir) + 1) % 4], false))
	turn.theme_type_variation = "SmallButton"
	turn.position = Vector2(pad + 4, top + 4)
	turn.size = Vector2(40, 18)
	p.add_child(turn)
	_sex_row = HBoxContainer.new()
	_sex_row.position = Vector2(pad, top + 136)
	_sex_row.size = Vector2(104, 22)
	_sex_row.add_theme_constant_override("separation", 4)
	p.add_child(_sex_row)
	var nl := Label.new()
	nl.text = "ชื่อในเกม"
	nl.position = Vector2(pad, top + 162)
	nl.add_theme_font_size_override("font_size", Prefs.fs(9))
	nl.add_theme_color_override("font_color", Color("#5a4e5e"))
	p.add_child(nl)
	_name_edit = LineEdit.new()
	_name_edit.max_length = 16
	_name_edit.placeholder_text = "2-16 ตัว"
	_name_edit.text = _name
	_name_edit.position = Vector2(pad, top + 178)
	_name_edit.size = Vector2(104, 24)
	_name_edit.text_submitted.connect(func(_t): _confirm_look())
	WebInput.attach(_name_edit, "onb_name")
	p.add_child(_name_edit)
	var ok: Button = hud._text_button("ยืนยัน", _confirm_look)
	ok.position = Vector2(pad, top + 208)
	ok.size = Vector2(104, 28)
	p.add_child(ok)
	# ---- right: tabs, a note, the grid
	var rx := pad + 104.0 + 10.0
	var rw := w - rx - pad + 6.0
	_tabs = GridContainer.new()
	_tabs.columns = 4 if rw >= 250.0 else 2
	var th := 34.0 if _tabs.columns == 4 else 68.0
	_tabs.position = Vector2(rx, top)
	_tabs.add_theme_constant_override("h_separation", 4)
	_tabs.add_theme_constant_override("v_separation", 4)
	p.add_child(_tabs)
	_err = Label.new()
	_err.position = Vector2(rx, top + th + 4)
	_err.size = Vector2(rw - 6, 14)
	_err.clip_text = true
	_err.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_err.add_theme_font_size_override("font_size", Prefs.fs(8))
	_err.add_theme_color_override("font_color", Color("#8a7f88"))
	_err.text = "เลือกไว้ 1 ชุดฟรี แตะลองได้ทุกแบบ"
	p.add_child(_err)
	_scroll = ScrollContainer.new()
	_scroll.position = Vector2(rx - 2, top + th + 22)
	_scroll.size = Vector2(rw, h - top - th - 22 - pad + 4)
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(_scroll)
	TouchScroll.attach(_scroll)
	_grid = GridContainer.new()
	_grid.columns = maxi(2, int((rw - 8) / 65.0))
	_grid.add_theme_constant_override("h_separation", 3)
	_grid.add_theme_constant_override("v_separation", 3)
	_scroll.add_child(_grid)
	_sync_now()

## rebuild the changing parts one step later: the tapped tile is not freed while it handles its touch
func _sync() -> void:
	if _pending:
		return
	_pending = true
	_sync_now.call_deferred()

func _sync_now() -> void:
	_pending = false
	if _grid == null or not is_instance_valid(_grid):
		return
	var hud = main.hud
	var p: Avatar = main.player
	_model.setup(p.sex, p.outfit, "", p.hair_tint, p.top_tint)
	_model.refresh()
	for c in _sex_row.get_children():
		c.queue_free()
	for sx in ["male", "female"]:
		var s: String = sx
		var b: Button = hud._text_button("ชาย" if s == "male" else "หญิง", func(): _set_sex(s))
		b.theme_type_variation = "SmallButton"
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if s == p.sex:
			hud._pill_on(b)
		_sex_row.add_child(b)
	for c in _tabs.get_children():
		c.queue_free()
	var tw: float = (_scroll.size.x - 4.0 * (_tabs.columns + 1)) / _tabs.columns
	for t in TABS:
		var key: String = t[0]
		var b: Button = hud._text_button(t[1], func(): _tab = key; _scroll.scroll_vertical = 0; Sfx.play("tap"); _sync())
		b.theme_type_variation = "SmallButton"
		b.custom_minimum_size = Vector2(tw, 0)
		if key == _tab:
			hud._pill_on(b)
		_tabs.add_child(b)
	for c in _grid.get_children():
		c.queue_free()
	match _tab:
		"tint":
			for i in Catalog.HAIR_TINTS.size():
				_grid.add_child(_tint_tile(Catalog.HAIR_TINTS[i], p.hair_tint, func(c): p.hair_tint = c))
		"top_tint":
			for i in Catalog.TOP_TINTS.size():
				_grid.add_child(_tint_tile(Catalog.TOP_TINTS[i], p.top_tint, func(c): p.top_tint = c))
		_:
			for id in Catalog.STARTER[p.sex][_tab]:
				var pid: String = id
				var on: bool = p.outfit.get(_tab, "") == pid
				var c: Button = hud._bq_tile_base(hud._x2(hud.clothes_icon_worn(pid, p.sex, p.hair_tint, p.top_tint)), on, func(): _set_piece(_tab, pid))
				c.tooltip_text = Catalog.item_name(pid)
				hud._bq_tag(c, "ใส่อยู่" if on else "ฟรี", "#7be0a8" if on else "#ffe066")
				_grid.add_child(c)

func _tint_tile(col: Color, current: Color, pick: Callable) -> Button:
	var hud = main.hud
	var on := col == current
	var c: Button = hud._bq_tile_base(hud._x2(hud._x2(Catalog.ui("ui_swatch_normal"))), on, func():
		pick.call(col)
		main.player.refresh()
		Sfx.play("tap")
		_sync())
	# the first token is "as drawn": show it in the piece's own brown
	var show := col if col != Color.WHITE else Color("#b08060")
	for k in ["icon_normal_color", "icon_pressed_color", "icon_hover_color", "icon_hover_pressed_color", "icon_focus_color"]:
		c.add_theme_color_override(k, show)
	hud._bq_tag(c, "ใช้อยู่" if on else ("สีเดิม" if col == Color.WHITE else "ฟรี"), "#7be0a8" if on else "#ffe066")
	return c

func _set_sex(sx: String) -> void:
	var p: Avatar = main.player
	if sx == p.sex:
		return
	p.sex = sx
	p.outfit = Catalog.default_outfit(sx)
	p.refresh()
	Sfx.play("tap")
	_sync()

func _set_piece(slot: String, id: String) -> void:
	main.player.outfit[slot] = id
	main.player.refresh()
	Sfx.play("tap")
	_sync()

func _confirm_look() -> void:
	if _busy:
		return
	var n := _name_edit.text.strip_edges()
	var re := RegEx.create_from_string("^[\\x{0E00}-\\x{0E7F}A-Za-z0-9_]{2,16}$")
	if re.search(n) == null:
		_show_err("ชื่อ 2-16 ตัว ใช้ไทย อังกฤษ ตัวเลข _ ได้")
		return
	_name = n
	if Net.enabled and Net.account_name != n:
		_busy = true
		var e: String = await Net.choose_name(n)
		_busy = false
		if e != "":
			_show_err(e)
			return
	main.player.display_name = n
	main.save_player()
	Sfx.play("open")
	_step = "starter"
	_build()

func _show_err(t: String) -> void:
	_err.text = t
	_err.tooltip_text = t
	_err.visible = true
	_err.add_theme_color_override("font_color", Color("#a8304a"))
	Sfx.play("error")

# ================================================================ step 2: one free way to earn money

func _build_starter(box: Control) -> void:
	_title(box, "เลือกของหาเงินฟรี 1 อย่าง")
	_small(box, "ทุกคนเริ่มที่ 0 บาท ใช้ของนี้หาเงินก้อนแรกในเมือง")
	_starter_card(box, "rod", Game.item_icon("rod"), "ไปเขตตกปลา ตกปลาแล้วเอาไปขาย หรือเก็บไว้กินก็ได้")
	_starter_card(box, "seeds", Game.item_icon("seed_spinach"), "ไปฟาร์ม ปลูกผัก รดน้ำ เก็บไปขาย หรือเก็บไว้กินก็ได้")

func _starter_card(box: Control, kind: String, icon: Texture2D, desc: String) -> void:
	var hud = main.hud
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(0, 58)
	for s in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(s, hud._style("ui_button_mint_normal"))
	b.add_theme_stylebox_override("pressed", hud._style("ui_button_mint_pressed"))
	var h := HBoxContainer.new()
	h.set_anchors_preset(Control.PRESET_FULL_RECT)
	h.offset_left = 8
	h.offset_right = -6
	h.add_theme_constant_override("separation", 6)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(h)
	var ic := TextureRect.new()
	ic.texture = icon
	ic.custom_minimum_size = Vector2(32, 32)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(ic)
	var v := VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(v)
	var t: Label = hud._outlined(Label.new(), 11, "#ffffff")
	t.text = Game.STARTERS[kind].name
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(t)
	var d := Label.new()
	d.text = desc
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.add_theme_color_override("font_color", Color("#3a3040"))
	d.add_theme_font_size_override("font_size", Prefs.fs(9))
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(d)
	b.pressed.connect(_take.bind(kind))
	box.add_child(b)

func _take(kind: String) -> void:
	Game.take_starter(kind)
	if Game.citizen.is_empty() or not Game.citizen.has("no"):
		Game.citizen = {"no": "MC-%04d-%04d" % [randi() % 10000, randi() % 10000], "day": Game.day()}
	main.save_player()
	main.guide = "fishing" if kind == "rod" else "farm"
	main.hud.show_toast("ได้%sแล้ว! เดินตามลูกศรไป%s" % [Game.STARTERS[kind].name, "เขตตกปลา" if kind == "rod" else "ฟาร์ม"])
	Sfx.play("purchase")
	main.onboarding_done()
	queue_free()
