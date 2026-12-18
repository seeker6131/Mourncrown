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

const SWATCH := 15

func _ready() -> void:
	layer = 25
	get_window().size_changed.connect(_build)
	_name = "" if Game.player.get("name", "") == "ผู้เล่น" else str(Game.player.get("name", ""))
	_build()

func _build() -> void:
	if _name_edit:
		_name = _name_edit.text
	if _root:
		_root.queue_free()
	var hud = main.hud
	_root = Control.new()
	_root.theme = hud.root.theme
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	var vs := get_viewport().get_visible_rect().size
	_root.size = vs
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
	if _step == "look":
		_build_look(box)
	else:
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

func _build_look(box: Control) -> void:
	var hud = main.hud
	var p: Avatar = main.player
	_title(box, "ยินดีต้อนรับสู่เมือง!")
	_small(box, "ด่าน ตม.: แต่งตัว ตั้งชื่อ รับของฟรี")
	hud._choice_row(box, "เพศ", ["ชาย", "หญิง"], 0 if p.sex == "male" else 1, func(i):
		var sx: String = ["male", "female"][i]
		if sx != p.sex:
			p.sex = sx
			p.outfit = Catalog.default_outfit(sx)
			p.refresh()
		_build())
	_cycle_row(box, "ทรงผม", "hair")
	_swatches(box, "สีผม", Catalog.HAIR_TINTS, p.hair_tint, func(c): p.hair_tint = c; p.refresh())
	_cycle_row(box, "เสื้อ", "top")
	_swatches(box, "สีเสื้อ", Catalog.TOP_TINTS, p.top_tint, func(c): p.top_tint = c; p.refresh())
	var nl := Label.new()
	nl.text = "ชื่อในเกม"
	box.add_child(nl)
	_name_edit = LineEdit.new()
	_name_edit.max_length = 16
	_name_edit.placeholder_text = "2-16 ตัว ไทย/อังกฤษ/ตัวเลข"
	_name_edit.text = _name
	_name_edit.custom_minimum_size = Vector2(0, 24)
	_name_edit.text_submitted.connect(func(_t): _confirm_look())
	WebInput.attach(_name_edit)
	box.add_child(_name_edit)
	_err = _small(box, "", "#a8304a")
	_err.visible = false
	var ok: Button = hud._text_button("ยืนยัน", _confirm_look)
	ok.custom_minimum_size = Vector2(120, 30)
	ok.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(ok)

## "◀ name ▶" through the starter pieces of one slot
func _cycle_row(box: Control, title: String, slot: String) -> void:
	var hud = main.hud
	var p: Avatar = main.player
	var lst: Array = Catalog.STARTER[p.sex][slot]
	var cur: int = maxi(0, lst.find(p.outfit.get(slot, "")))
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	var l := Label.new()
	l.text = title
	l.custom_minimum_size.x = 52
	h.add_child(l)
	var prev: Button = hud._text_button("<", func(): _set_piece(slot, lst[(cur + lst.size() - 1) % lst.size()]))
	prev.theme_type_variation = "SmallButton"
	h.add_child(prev)
	var n := Label.new()
	n.text = Catalog.item_name(lst[cur])
	n.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	n.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	n.clip_text = true
	h.add_child(n)
	var next: Button = hud._text_button(">", func(): _set_piece(slot, lst[(cur + 1) % lst.size()]))
	next.theme_type_variation = "SmallButton"
	h.add_child(next)
	box.add_child(h)

func _set_piece(slot: String, id: String) -> void:
	main.player.outfit[slot] = id
	main.player.refresh()
	Sfx.play("tap")
	_build()

## a row of colour tokens (generated round button, tinted to each colour)
func _swatches(box: Control, title: String, colors: Array, current: Color, pick: Callable) -> void:
	var l := Label.new()
	l.text = title
	box.add_child(l)
	var g := HFlowContainer.new()
	g.add_theme_constant_override("h_separation", 2)
	g.add_theme_constant_override("v_separation", 2)
	box.add_child(g)
	var tex := Catalog.ui("ui_swatch_normal")
	for c in colors:
		var col: Color = c
		var b := TextureButton.new()
		b.texture_normal = tex
		b.ignore_texture_size = true
		b.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
		b.custom_minimum_size = Vector2(SWATCH, SWATCH) * (1.3 if col == current else 1.0)
		# the first token is "as drawn": show it in the piece's own brown/white
		b.self_modulate = col if col != Color.WHITE else Color("#b08060")
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): pick.call(col); Sfx.play("tap"); _build())
		g.add_child(b)

func _confirm_look() -> void:
	if _busy:
		return
	var n := _name_edit.text.strip_edges()
	var re := RegEx.create_from_string("^[\\x{0E00}-\\x{0E7F}A-Za-z0-9_]{2,16}$")
	if re.search(n) == null:
		_show_err("ชื่อต้องยาว 2-16 ตัว ใช้ได้แค่ตัวอักษรไทย/อังกฤษ ตัวเลข และ _")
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
	_err.visible = true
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
