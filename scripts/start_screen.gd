extends CanvasLayer
## Start screen, shown over the live town before play: choose landscape/portrait and zoom, a gear for
## sound, UI size and text size, then enter the game. Uses the HUD's theme and window pieces.

var main
var _root: Control
var _gear_view := false

var _status := ""
var _busy := false
var _install_view := ""   # showing how to install the game as an app (the browser kind), "" = not
var _fs_help := false     # showing why this browser has no fullscreen and what works instead (an iPhone)
var _report_view := false # the bug report form (from the settings: the HUD and its windows are hidden here)
var _rep_scroll: ScrollContainer
var _rep_scroll_y := 0

## a desktop browser may say a little later that it can install the game: look again for a while
var _install_tries := 0

func _ready() -> void:
	layer = 30
	get_window().size_changed.connect(build, CONNECT_DEFERRED)   # after main has set the new base size
	if Net.enabled:
		Net.status.connect(func(t): _status = t; build())
		Net.login_failed.connect(func(t): _status = t; _busy = false; build())
		Net.logged_in.connect(_on_logged_in)
		Net.cbt_changed.connect(func(): _busy = false; build())
		Net.fetch_config()
		if Net.token != "":
			_busy = true
			Net.start_login()
	build()
	if OS.has_feature("web") and hud_install_state() == "none":
		var t := Timer.new()
		t.wait_time = 2.0
		t.timeout.connect(func():
			_install_tries += 1
			if hud_install_state() != "none":
				t.queue_free()
				build()
			elif _install_tries >= 30:
				t.queue_free())
		add_child(t)
		t.start()

func hud_install_state() -> String:
	return preload("res://scripts/hud.gd").install_state()

func _on_logged_in() -> void:
	_busy = false
	_status = "เข้าสู่ระบบแล้ว: " + (Net.account_name if Net.account_name != "" else "ผู้เล่นใหม่")
	main.reload_from_game()
	build()

## (re)build everything: called again when the UI or text size changes (the HUD theme is remade)
func build() -> void:
	if _root:
		_root.queue_free()
	var hud = main.hud
	_root = Control.new()
	_root.theme = hud.root.theme
	_root.mouse_filter = Control.MOUSE_FILTER_STOP      # nothing behind reacts while this is up
	add_child(_root)
	_root.size = get_viewport().get_visible_rect().size
	# the plaza picture behind the sign-in (generated art, a portrait crop for tall screens)
	var bgp := TextureRect.new()
	bgp.texture = load("res://assets/sprites/ui/title/login_%s.png" % ("port" if main.is_portrait() else "land"))
	bgp.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bgp.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bgp.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR    # a big painting shown smaller: smooth, not jagged
	bgp.set_anchors_preset(Control.PRESET_FULL_RECT)
	bgp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(bgp)

	var col := VBoxContainer.new()
	col.set_anchors_preset(Control.PRESET_CENTER)
	col.grow_horizontal = Control.GROW_DIRECTION_BOTH
	col.grow_vertical = Control.GROW_DIRECTION_BOTH
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 4)
	_root.add_child(col)
	# the game's logo (generated art, the same as on the web page's loading picture), a little bigger with the
	# player's bigger text choice, never wider than the screen
	var title := TextureRect.new()
	title.texture = load("res://assets/sprites/ui/title/logo.png")
	title.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	title.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	title.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR    # a big picture shown smaller: smooth, not jagged
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var tw := minf(220.0 * clampf(Prefs.fs(30) / 30.0, 0.85, 1.25), _root.size.x - 24.0)
	title.custom_minimum_size = Vector2(tw, tw * title.texture.get_height() / title.texture.get_width())
	title.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	title.visible = not _report_view       # the form needs the height
	col.add_child(title)

	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", _window_style())
	col.add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 4)
	panel.add_child(box)
	if _report_view:
		var h: Label = hud._outlined(Label.new(), 12, "#ffffff")
		h.text = "แจ้งปัญหา / เจอบัค"
		box.add_child(h)
		var sc := ScrollContainer.new()
		TouchScroll.attach(sc)
		sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		sc.custom_minimum_size = Vector2(302, clampf(_root.size.y - 110.0, 140.0, 420.0))
		var form := VBoxContainer.new()
		form.add_theme_constant_override("separation", 3)
		sc.add_child(form)
		box.add_child(sc)
		hud.build_report(form, build, false)
		_rep_scroll = sc
		# the form is built again on each choice (and when sign-in news comes): it keeps its place. Followed as it
		# moves, so a second build before the first one is laid out does not lose it
		sc.get_v_scroll_bar().value_changed.connect(func(v: float): _rep_scroll_y = int(v))
		var keep := _rep_scroll_y
		var sid := sc.get_instance_id()      # by id: the screen can be built again (turned) before the next frame
		get_tree().process_frame.connect(func():
			var s2 := instance_from_id(sid) as ScrollContainer
			if s2 and not s2.is_queued_for_deletion():
				s2.scroll_vertical = keep, CONNECT_ONE_SHOT)   # once laid out
		var back: Button = hud._text_button("กลับ", func(): _report_view = false; _rep_scroll_y = 0; build())
		back.custom_minimum_size = Vector2(96, 30)      # easy for a thumb
		back.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(back)
	elif _fs_help:
		var h: Label = hud._outlined(Label.new(), 12, "#ffffff")
		h.text = "เต็มจอ"
		box.add_child(h)
		hud.build_full_screen_help(box)
		var back: Button = hud._text_button("กลับ", func(): _fs_help = false; build())
		back.custom_minimum_size = Vector2(96, 30)      # easy for a thumb
		back.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(back)
	elif _install_view != "":
		var h: Label = hud._outlined(Label.new(), 12, "#ffffff")
		h.text = "ติดตั้งเป็นแอป"
		box.add_child(h)
		hud.build_install_steps(box, _install_view)
		var back: Button = hud._text_button("กลับ", func(): _install_view = ""; build())
		back.custom_minimum_size = Vector2(96, 30)      # easy for a thumb
		back.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(back)
	elif _gear_view:
		var h: Label = hud._outlined(Label.new(), 12, "#ffffff")
		h.text = "ตั้งค่า"
		box.add_child(h)
		hud.build_display_settings(box, build, false, func(st: String): _install_view = st; build(),
			func(): _report_view = true; _rep_scroll_y = 0; build())
		var back: Button = hud._text_button("กลับ", func(): _gear_view = false; build())
		back.custom_minimum_size = Vector2(96, 30)
		back.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(back)
	else:
		var h: Label = hud._outlined(Label.new(), 12, "#ffffff")
		h.text = "เลือกการแสดงผล"
		box.add_child(h)
		var ori := ["auto", "landscape", "portrait"]
		hud._choice_row(box, "หน้าจอ", ["อัตโนมัติ", "แนวนอน", "แนวตั้ง"], ori.find(Prefs.orientation), func(i):
			Prefs.orientation = ori[i]; Prefs.save(); main.apply_display(); build())
		hud._choice_row(box, "ซูม", ["อัตโนมัติ", "1x", "2x", "3x"], Prefs.zoom, func(i):
			Prefs.zoom = i; main.pinch_zoom = 0.0; Prefs.save(); main.apply_display(); build())
		if Net.enabled and not Net.ready_to_play and Net.cbt_blocked:
			_build_apply(box, hud)
		elif Net.enabled and not Net.ready_to_play:
			# online: sign in first (Google, or a guest account when there is no whitelist)
			var g: Button = hud._text_button("เข้าสู่ระบบด้วย Google", func(): _busy = true; Net.google_login())
			g.custom_minimum_size = Vector2(180, 30)
			g.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
			g.disabled = _busy
			box.add_child(g)
			var gu: Button = hud._text_button("เล่นแบบทดลอง (ไม่ใช้ Google)", func(): _busy = true; build(); Net.guest_login())
			gu.theme_type_variation = "SmallButton"
			gu.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
			gu.disabled = _busy
			gu.visible = not Net.cbt_gate      # closed beta: Google only, it is how players apply
			box.add_child(gu)
			if Net.cbt_gate:
				_note(box, "ช่วง CBT: เข้าสู่ระบบด้วย Google แล้วกดสมัครได้เลย")
		else:
			var go: Button = hud._text_button("เข้าเกม", enter)
			go.add_theme_font_size_override("font_size", Prefs.fs(16))
			go.custom_minimum_size = Vector2(140, 34)
			go.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
			box.add_child(go)
		# install the game as an app (phones: an icon on the home screen that opens straight into the game)
		var inst: Button = hud.install_button(func(st: String): _install_view = st; build())
		if inst:
			inst.theme_type_variation = "SmallButton"
			box.add_child(inst)
		if _status != "":
			var st := Label.new()
			st.text = _status
			st.add_theme_font_size_override("font_size", Prefs.fs(10))
			st.add_theme_color_override("font_color", Color("#a8304a"))
			st.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			st.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			st.custom_minimum_size.x = 250       # long notes wrap inside the window instead of widening it
			box.add_child(st)

	# gear (top right): sound, UI size, text size
	var gear: TextureButton = hud._icon_button("settings", func(): _gear_view = not _gear_view; build())
	gear.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	gear.offset_left = -50
	gear.offset_top = 4
	gear.offset_right = -4
	gear.offset_bottom = 50
	_root.add_child(gear)
	# fullscreen (top left): hides the browser's address bar and tabs on phones and PCs
	var fs: TextureButton = full_screen_button(hud, func(): _fs_help = true; build())
	fs.set_anchors_preset(Control.PRESET_TOP_LEFT)
	fs.offset_left = 4
	fs.offset_top = 4
	fs.visible = not preload("res://scripts/hud.gd").phone_app()      # the installed app on a phone already has the whole screen
	_root.add_child(fs)

## a round generated button that turns fullscreen on/off. A browser that has no fullscreen for pages (an iPhone)
## gets the way that works there instead (the game's own button at the top does the same: hud.full_screen_pressed)
static func full_screen_button(hud, show_help: Callable) -> TextureButton:
	var b: TextureButton = hud._icon_button("fullscreen", func(): hud.full_screen_pressed(show_help))
	b.tooltip_text = "เต็มจอ"
	return b

## this browser can show the page fullscreen. Not an iPhone (Safari there has no fullscreen for pages), nor a
## built-in browser that turned it off (some in-app browsers); the downloaded game always can
static func can_full_screen() -> bool:
	if not OS.has_feature("web"):
		return true
	return str(JavaScriptBridge.eval("""(function(){var d=document,e=d.documentElement;
		return (d.fullscreenEnabled||d.webkitFullscreenEnabled)&&(e.requestFullscreen||e.webkitRequestFullscreen)?'y':''})()""", true)) == "y"

static func is_full_screen() -> bool:
	if OS.has_feature("web"):
		return str(JavaScriptBridge.eval("(document.fullscreenElement||document.webkitFullscreenElement)?'y':''", true)) == "y"
	return DisplayServer.window_get_mode() in [DisplayServer.WINDOW_MODE_FULLSCREEN, DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN]

static func toggle_full_screen() -> void:
	if OS.has_feature("web"):
		# the browser only allows this right after a tap, which is when a button press runs
		JavaScriptBridge.eval("""(function(){var d=document,e=d.documentElement;
			if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}
			else{var r=e.requestFullscreen||e.webkitRequestFullscreen; if(r){var p=r.call(e,{navigationUI:'hide'}); if(p&&p.catch)p.catch(function(){});}
			try{screen.orientation.lock&&screen.orientation.lock('any').catch(function(){});}catch(x){}}})()""", true)
	else:
		var full := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if full else DisplayServer.WINDOW_MODE_FULLSCREEN)

## closed beta: signed in but not on the whitelist yet. One tap applies with this Google account
func _build_apply(box: Control, hud) -> void:
	var h := Label.new()
	h.text = "CBT 25 – 30 ธ.ค. 2026"
	h.add_theme_font_size_override("font_size", Prefs.fs(14))
	h.add_theme_color_override("font_color", Color("#a8304a"))
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(h)
	_note(box, "ช่วงทดสอบเปิดให้เฉพาะผู้ได้รับสิทธิ์ 100 คน")
	if Net.cbt_approved:
		_note(box, "ได้รับสิทธิ์ทดสอบแล้ว!", "#2f8a6a")
		_note(box, "เข้าเล่นได้ตั้งแต่ %s\nใช้บัญชี Google นี้เข้าเกมได้เลยในวันเปิด" % _open_text())
		var again: Button = hud._text_button("เช็กอีกครั้ง", func(): _busy = true; build(); Net.start_login())
		again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		again.disabled = _busy
		box.add_child(again)
	elif Net.cbt_applied:
		_note(box, "สมัครเรียบร้อยแล้ว รอทีมงานอนุมัติ\nได้รับสิทธิ์แล้วกลับมาเข้าเกมได้ทันที", "#2f8a6a")
		var again: Button = hud._text_button("เช็กสถานะอีกครั้ง", func(): _busy = true; build(); Net.start_login())
		again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		again.disabled = _busy
		box.add_child(again)
	elif not Net.cbt_google:
		_note(box, "สมัครได้ด้วยบัญชี Google")
		var g: Button = hud._text_button("เข้าสู่ระบบด้วย Google", func(): _busy = true; Net.sign_out(); Net.google_login())
		g.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		g.disabled = _busy
		box.add_child(g)
	elif Net.cbt_apply_open:
		var ap: Button = hud._text_button("สมัคร CBT", func(): _busy = true; build(); Net.apply_cbt())
		ap.add_theme_font_size_override("font_size", Prefs.fs(16))
		ap.custom_minimum_size = Vector2(160, 34)
		ap.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		ap.disabled = _busy
		box.add_child(ap)
		_note(box, "ใช้อีเมล Google ที่เข้าสู่ระบบอยู่ กดครั้งเดียวจบ")
	else:
		_note(box, "ปิดรับสมัครแล้ว ขอบคุณที่สนใจนะ เจอกันวันเปิด OBT 1 ม.ค. 2027")
	var out: Button = hud._text_button("เปลี่ยนบัญชี Google", func(): Net.sign_out())
	out.theme_type_variation = "SmallButton"
	out.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(out)

## the opening time in Thai time (UTC+7), e.g. "25 ธ.ค. 2026 เวลา 00:00 น."
func _open_text() -> String:
	if Net.cbt_open_at <= 0:
		return "วันเปิด 25 ธ.ค. 2026"
	var d := Time.get_datetime_dict_from_unix_time(int(Net.cbt_open_at / 1000) + 7 * 3600)
	var months := ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
	return "%d %s %d เวลา %02d:%02d น." % [d.day, months[d.month - 1], d.year, d.hour, d.minute]

func _note(box: Control, text: String, color := "#5a4e5e") -> void:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", Prefs.fs(10))
	l.add_theme_color_override("font_color", Color(color))
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = 250
	box.add_child(l)

func _window_style() -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = Catalog.ui("ui_panel_window_normal")
	for side in [SIDE_LEFT, SIDE_RIGHT, SIDE_TOP, SIDE_BOTTOM]:
		s.set_texture_margin(side, 14)
		s.set_content_margin(side, 22)   # the frame itself is 15px: text and buttons stay clear of it
	return s

func enter() -> void:
	main.start_game()
	queue_free()
