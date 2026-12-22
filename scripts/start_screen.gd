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
## the server is closed: the countdown to its reopening, and when it was last asked again
var _maint_lbl: Label
var _maint_asked := -100.0
## approved for the closed beta before it opens: the countdown, then in by itself (no "check again" needed)
var _open_lbl: Label
var _open_asked := -100.0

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
	var tick := Timer.new()
	tick.wait_time = 1.0
	tick.timeout.connect(_maint_tick)
	tick.timeout.connect(_open_tick)
	add_child(tick)
	tick.start()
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
		if Net.enabled and not Net.ready_to_play and Net.maint:
			_build_maint(box, hud)
		elif Net.enabled and not Net.ready_to_play and Net.cbt_blocked:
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
	h.text = "CBT 22 – 30 ธ.ค. 2026"
	h.add_theme_font_size_override("font_size", Prefs.fs(14))
	h.add_theme_color_override("font_color", Color("#a8304a"))
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(h)
	_note(box, "ช่วงทดสอบเปิดให้เฉพาะผู้ได้รับสิทธิ์ 100 คน")
	if Net.cbt_approved:
		_note(box, "ได้รับสิทธิ์ทดสอบแล้ว!", "#2f8a6a")
		_note(box, "เข้าเล่นได้ตั้งแต่ %s\nถึงเวลาจะเข้าสู่ระบบให้เอง แล้วกด เข้าเกม ได้เลย" % _open_text())
		if Net.cbt_open_at > 0:
			_open_lbl = Label.new()
			_open_lbl.add_theme_font_size_override("font_size", Prefs.fs(16))
			_open_lbl.add_theme_color_override("font_color", Color("#2f8a6a"))
			_open_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			box.add_child(_open_lbl)
			_open_tick()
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

## the server is closed (ปิดเซิร์ฟ): what the team wrote, when it opens again and a countdown. Signed in: check
## again (it also checks by itself when the time comes). Not signed in: the team can still sign in and play
func _build_maint(box: Control, hud) -> void:
	var h := Label.new()
	h.text = Net.maint_msg if Net.maint_msg != "" else "ปิดเซิร์ฟเวอร์ชั่วคราว"
	h.add_theme_font_size_override("font_size", Prefs.fs(14))
	h.add_theme_color_override("font_color", Color("#a8304a"))
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	h.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	h.custom_minimum_size.x = 250
	box.add_child(h)
	if Net.maint_until > 0:
		_note(box, "เปิดอีกครั้ง " + _thai_time(Net.maint_until))
		_maint_lbl = Label.new()
		_maint_lbl.add_theme_font_size_override("font_size", Prefs.fs(16))
		_maint_lbl.add_theme_color_override("font_color", Color("#2f8a6a"))
		_maint_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		box.add_child(_maint_lbl)
		_maint_tick()
	else:
		_note(box, "ทีมงานกำลังปรับปรุงเซิร์ฟเวอร์ เปิดอีกครั้งเร็วๆ นี้")
	if Net.maint_until == int(Game.OPENS.get("lotto", 0)) * 1000:
		_note(box, "เปิด OBT แล้วทุกคนเริ่มใหม่ที่ด่าน ตม. โกลด์ บัตร VIP และชุดที่ซื้อด้วยโกลด์ยังอยู่ครบ", "#2f8a6a")
	if Net.token != "":
		var again: Button = hud._text_button("เช็กอีกครั้ง", func(): _busy = true; build(); Net.start_login())
		again.custom_minimum_size = Vector2(140, 32)
		again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		again.disabled = _busy
		box.add_child(again)
	else:
		# the team can still sign in and play while it is closed
		var g: Button = hud._text_button("เข้าสู่ระบบด้วย Google", func(): _busy = true; Net.google_login())
		g.theme_type_variation = "SmallButton"
		g.custom_minimum_size = Vector2(0, 32)
		g.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		g.disabled = _busy
		box.add_child(g)

## every second: the countdown; once the time has come, ask the server again (at most every 15 s)
func _maint_tick() -> void:
	if not Net.maint or Net.maint_until <= 0:
		return
	var left := int(Net.maint_until / 1000) - int(Time.get_unix_time_from_system())
	if is_instance_valid(_maint_lbl):
		_maint_lbl.text = "อีก " + _left_text(left) if left > 0 else "กำลังเปิด..."
	if left <= 0 and Time.get_ticks_msec() / 1000.0 - _maint_asked > 15.0 and not Net.ready_to_play:
		_maint_asked = Time.get_ticks_msec() / 1000.0
		if Net.token != "":
			Net.start_login()
		else:
			Net.fetch_config()

## approved, before the closed beta opens: every second the countdown; once the time has come, in by itself (asks the
## server again at most every 15 s: a phone's clock a little ahead only means one more try)
func _open_tick() -> void:
	if not Net.cbt_approved or Net.cbt_open_at <= 0 or Net.ready_to_play or Net.token == "":
		return
	var left := int(Net.cbt_open_at / 1000) - int(Time.get_unix_time_from_system())
	if is_instance_valid(_open_lbl):
		_open_lbl.text = "อีก " + _left_text(left) if left > 0 else "กำลังเข้าเกม..."
	if left <= 0 and Time.get_ticks_msec() / 1000.0 - _open_asked > 15.0:
		_open_asked = Time.get_ticks_msec() / 1000.0
		Net.start_login()

## seconds left as "2 วัน 03:04:05" / "03:04:05"
static func _left_text(sec: int) -> String:
	sec = maxi(0, sec)
	var hms := "%02d:%02d:%02d" % [sec / 3600 % 24, sec / 60 % 60, sec % 60]
	return ("%d วัน %s" % [sec / 86400, hms]) if sec >= 86400 else hms

## the opening time in Thai time (UTC+7), e.g. "22 ธ.ค. 2026 เวลา 20:00 น."
func _open_text() -> String:
	if Net.cbt_open_at <= 0:
		return "วันเปิด 22 ธ.ค. 2026 เวลา 20:00 น."
	return _thai_time(Net.cbt_open_at)

static func _thai_time(ms: int) -> String:
	var d := Time.get_datetime_dict_from_unix_time(int(ms / 1000) + 7 * 3600)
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
