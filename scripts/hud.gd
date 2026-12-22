extends CanvasLayer
## HUD and every panel: money, charm, clock, chat, emotes, wardrobe, map, shops, ATM, bag, friends,
## farm tools, animal pen, fishing, lottery, OX, jail, settings.
## Most panels are one shared "sheet" (title + scrolling rows) rebuilt by a builder function.

const S := "res://assets/sprites/"

var main  # main.gd
var root: Control
var chat_edit: LineEdit
var chat_bar: HBoxContainer
var chat_feed: VBoxContainer
const FEED_LINES := 5
const FEED_LEFT := 48.0
const FEED_W := 230.0
const FEED_MIN_W := 120.0
var _feed_w := FEED_W         # the log's width now: narrower when the screen is (portrait with the biggest UI size)
var coin_lbl: Label
var gold_lbl: Label             # gold, the top-up money (tap it: the top-up window)
var id_card: Control
var chrome: Control            # scaled by the UI size setting
var clock_lbl: Label
var toast_lbl: Label
var emote_win: Control           # the emotes: a window in the middle of the screen (tap outside it to close)
var action_box: VBoxContainer
var _bail_btn: Button
var _service_btn: Button
var _farm_grid: GridContainer
var spot_btn: Button
var bar: HBoxContainer
var wardrobe: Control
var map_panel: Control
var sheet: NinePatchRect
var farm_bar: Control
var farm_info: Label
var fish_box: Control
var jail_box: Control
var _preview: Avatar
var _name_edit: LineEdit
var _sheet_title: Label
var _sheet_rows: VBoxContainer
var _sheet_scroll: ScrollContainer
var _sheet_builder: Callable
var _toast_tw: Tween
var joystick: Joystick
var person_menu: PanelContainer   # pops up over another character's head when tapped
var _menu_npc: Avatar
var _menu_name: Label
var _menu_btns: HBoxContainer
var _menu_btns2: HBoxContainer      # players: a second row (O-X, fight, close) so the row stays thumb-sized
var social_win: Control             # scripts/social.gd: friends between players, private chat, fashion board
var _social_badge: Label

func _ready() -> void:
	Net.link_done.connect(_on_link_done)
	Net.ox_event.connect(on_ox)
	root = Control.new()
	root.theme = _make_theme()   # CanvasLayer breaks theme inheritance from the window, so set it here
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE   # sized in _layout
	add_child(root)
	# always-on controls (money, icon bar, activity buttons, walk stick...) live in `chrome`, which the
	# UI size setting scales; windows stay in `root` at normal size so they always fit the screen
	chrome = Control.new()
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(chrome)

	# --- money + charm (top left) ---
	var money := HBoxContainer.new()
	money.position = Vector2(4, 4)
	money.add_theme_constant_override("separation", 2)
	chrome.add_child(money)
	coin_lbl = _money(money, "ui_icon_coin_normal")
	var gold_box := HBoxContainer.new()
	gold_box.add_theme_constant_override("separation", 2)
	gold_box.mouse_filter = Control.MOUSE_FILTER_STOP
	gold_box.tooltip_text = "แตะเพื่อเติมโกลด์"
	gold_box.gui_input.connect(func(e):
		if (e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and e.pressed) or (e is InputEventScreenTouch and e.pressed):
			open_topup())
	money.add_child(gold_box)
	gold_lbl = _money(gold_box, "ui_icon_gold_normal")
	for c in gold_box.get_children():
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_top_meters(chrome)

	# --- zone + clock (top right) ---
	clock_lbl = _outlined(Label.new(), 10, "#ffffff")
	clock_lbl.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	clock_lbl.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	clock_lbl.offset_right = -6
	clock_lbl.offset_top = 4
	clock_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	chrome.add_child(clock_lbl)
	_build_full_screen()      # fullscreen (top right corner; the zone + clock sit just left of it)

	# --- chat feed (left, above the chat box): every message heard, even when its bubble had no room ---
	chat_feed = VBoxContainer.new()
	chat_feed.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	chat_feed.grow_vertical = Control.GROW_DIRECTION_BEGIN
	chat_feed.offset_left = FEED_LEFT  # clear of the arrow to the next zone at the left end of the street (and see _feed_clear_of_sign)
	chat_feed.offset_bottom = -84
	chat_feed.custom_minimum_size = Vector2(FEED_W, 0)
	chat_feed.add_theme_constant_override("separation", 0)
	chat_feed.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.add_child(chat_feed)
	Avatar.chat_feed = add_feed_line

	# --- toast (top centre) ---
	toast_lbl = _outlined(Label.new(), 11, "#ffe066")
	toast_lbl.set_anchors_preset(Control.PRESET_CENTER_TOP)
	toast_lbl.offset_top = 56
	toast_lbl.offset_left = -170
	toast_lbl.offset_right = 170
	toast_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	toast_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	toast_lbl.modulate.a = 0.0
	toast_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.add_child(toast_lbl)

	# --- icon bar (bottom right) ---
	bar = HBoxContainer.new()
	bar.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	bar.grow_vertical = Control.GROW_DIRECTION_BEGIN
	bar.offset_right = -4
	bar.offset_bottom = -4
	bar.add_theme_constant_override("separation", 2)
	chrome.add_child(bar)
	# one matching tile per button (generated frame + generated icon), small so the street stays in view
	bar.add_child(_tile("chat", _open_chat, "แชท"))
	bar.add_child(_tile("emote", _toggle_emotes, "อีโมต"))
	bar.add_child(_tile("wardrobe", _open_wardrobe, "แต่งตัว"))
	var ft := _tile("friends", open_friends, "เพื่อน")
	bar.add_child(ft)
	_social_badge = _count_badge(ft)
	bar.add_child(_tile("bag", open_bag, "กระเป๋า"))
	bar.add_child(_tile(Catalog.ui("ui_sign_taxi"), call_taxi, "เรียกแท็กซี่"))
	bar.add_child(_tile("settings", open_settings, "ตั้งค่า"))

	# --- floating walk stick: the whole left half of the screen, behind every other control ---
	joystick = Joystick.new()
	joystick.anchor_right = 0.5
	joystick.anchor_bottom = 1.0
	chrome.add_child(joystick)
	chrome.move_child(joystick, 0)
	joystick.tapped.connect(func(p): main.tap_at(p))

	# --- activity buttons: always on the right, stacked above the icon bar, one per thing you can do ---
	# fighting is in the menu that pops up when you tap another character
	action_box = VBoxContainer.new()
	action_box.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	action_box.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	action_box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	action_box.offset_right = -6
	action_box.offset_bottom = -46
	action_box.alignment = BoxContainer.ALIGNMENT_END
	action_box.add_theme_constant_override("separation", 3)
	chrome.add_child(action_box)
	# the big place button: the place's own sign, its name, big enough to hit with a thumb
	spot_btn = _text_button("", use_spot)
	spot_btn.custom_minimum_size = Vector2(0, 44)
	spot_btn.add_theme_font_size_override("font_size", Prefs.fs(14))
	spot_btn.add_theme_constant_override("h_separation", 6)
	spot_btn.add_theme_constant_override("icon_max_width", 32)
	spot_btn.add_theme_color_override("font_color", Color("#a8304a"))
	spot_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
	spot_btn.visible = false
	action_box.add_child(spot_btn)

	# --- chat input: at the top of the screen (a phone keyboard comes up from the bottom) with a send button.
	# In the browser the page's own text box is used instead (WebInput), so Thai typing works properly ---
	chat_bar = HBoxContainer.new()
	chat_bar.set_anchors_preset(Control.PRESET_CENTER_TOP)
	chat_bar.grow_horizontal = Control.GROW_DIRECTION_BOTH
	chat_bar.offset_top = 6
	chat_bar.add_theme_constant_override("separation", 4)
	chat_bar.visible = false
	chrome.add_child(chat_bar)
	chat_edit = LineEdit.new()
	chat_edit.placeholder_text = "พิมพ์ข้อความ..."
	chat_edit.custom_minimum_size = Vector2(240, 28)
	chat_edit.max_length = 60
	chat_edit.text_submitted.connect(_send_chat)
	chat_bar.add_child(chat_edit)
	chat_bar.add_child(_text_button("ส่ง", func(): _send_chat(chat_edit.text)))
	chat_bar.add_child(_text_button("ปิด", func(): chat_bar.visible = false; chat_edit.release_focus()))

	_build_person_menu()
	_build_farm_bar()
	_build_fish_box()
	_build_jail_box()
	_build_faint_box()

	wardrobe = _build_wardrobe()
	root.add_child(wardrobe)
	boutique = _build_boutique()
	root.add_child(boutique)
	id_card = _build_id_card()
	root.add_child(id_card)
	map_panel = _build_map()
	root.add_child(map_panel)
	sheet = _build_sheet()
	root.add_child(sheet)
	social_win = preload("res://scripts/social.gd").new()
	social_win.hud = self
	social_win.main = main
	root.add_child(social_win)
	emote_win = _build_emote_win()       # last: over every other window while it is up
	root.add_child(emote_win)
	_build_guide_pill()
	_build_walk_tip()
	Net.social_changed.connect(_on_social_changed)
	Game.changed.connect(_on_state_changed)

	Game.changed.connect(refresh_money)
	Game.toast.connect(show_toast)
	Game.farm_log.connect(func(t): show_toast(t))
	get_window().size_changed.connect(_layout, CONNECT_DEFERRED)   # after main has set the new base size
	_layout()
	refresh_money()

func _process(delta: float) -> void:
	_ox_process(delta)
	_trail_add(_open_window_name())
	_feed_clear_of_sign()
	_meter_t += delta
	if _meter_t >= 0.5:          # fullness drops slowly: twice a second is plenty
		_meter_t = 0.0
		_sync_top_meters()
		_sync_guide()
		offer_gift()
		offer_news()
	_walk_tip_process(delta)
	if guide_pill.visible and _guide_hot:      # a reward is waiting: the button glows softly
		_guide_t += delta
		var k := (sin(_guide_t * 4.0) + 1.0) * 0.5
		guide_pill.modulate = Color(1, 1, 1).lerp(Color(1.22, 1.22, 1.1), k)
	clock_lbl.text = "%s\n%s" % [main.zone_name(), Game.clock_text()]
	jail_box.visible = Game.is_jailed() and (main.zone == "jail" or main.serving or main.release_at > 0)
	if jail_box.visible:
		var l: Label = jail_box.get_child(0)
		var note: Label = jail_box.get_child(1)
		l.text = "ความก้าวร้าว %d  (ออกได้เมื่อเหลือ %d)" % [int(Game.aggression), int(Game.AGGRO_RELEASE)]
		if main.serving:
			note.text = "บำเพ็ญประโยชน์: เก็บขยะอีก %d ชิ้น\nเดินไปทับขยะเพื่อเก็บ" % main._trash.size()
		elif main.release_at > 0:
			note.text = "เก็บขยะครบแล้ว ได้ออกในอีก %d วินาที" % ceili((main.release_at - Time.get_ticks_msec()) / 1000.0)
		else:
			note.text = "กดปุ่ม \"ไปบำเพ็ญประโยชน์\" ทางขวา\nไปเก็บขยะในสวน %d ชิ้น แล้วได้ออก" % Game.trash_needed()
	if Game.jail_fights > 0 and jail_box.visible and not main.serving and main.release_at == 0:
		jail_box.get_child(1).text += "\nต่อยในกรงมา %d ครั้ง: ขยะลดก้าวร้าวได้น้อยลง" % Game.jail_fights
	_bail_btn.text = "ประกันตัว %s เหรียญ" % Game.comma(Game.bail_cost())
	if main.player.lump != (Game.bumps > 0):
		main.player.lump = Game.bumps > 0
		if Net.ready_to_play:
			Net.look(main._net_look())
	_service_btn.visible = Game.is_jailed() and main.zone == "jail" and not main.serving and main.release_at == 0
	_bail_btn.visible = Game.is_jailed() and main.zone == "jail" and main.release_at == 0
	_fish_process(delta)
	_stock_tick(delta)
	_person_menu_process()
	faint_box.visible = Game.fainted
	_amb_btn.visible = Game.fainted and not main._ambulance
	if Game.fainted:
		var broke := not Game.can_pay("coins", Game.AMBULANCE_PRICE)
		_amb_btn.disabled = broke
		_amb_btn.text = ("รถพยาบาล %d เหรียญ (เหรียญไม่พอ)" if broke else "เรียกรถพยาบาล %d เหรียญ") % Game.AMBULANCE_PRICE
		var left := maxi(0, int(ceil(Game.faint_left)))
		faint_box.get_child(0).text = "เป็นลมเพราะหิว!  ฟื้นเองใน %d:%02d" % [left / 60, left % 60]
	if sheet.visible and _sheet_auto > 0.0:
		_sheet_auto -= delta
		if _sheet_auto <= 0.0:
			_sheet_auto = 1.0
			refresh_sheet()

func _layout() -> void:
	var f := Prefs.ui_scale()
	var vs := get_viewport().get_visible_rect().size
	root.size = vs
	chrome.scale = Vector2(f, f)
	chrome.size = vs / f
	_place_under_meters()
	_fit_bar()
	_full_screen_text()       # going in or out of fullscreen resizes the page: the button's word follows
	_place_full_screen()
	# the farm tools: as many per row as fit the screen width
	if _farm_grid:
		_farm_grid.columns = clampi(int((chrome.size.x - 12) / (TILE + 2)), 5, 10)
		# the line under the tools: never wider than the screen (it held the tools 300 px wide, past the left edge
		# of a phone held upright at the bigger UI sizes)
		farm_info.custom_minimum_size.x = minf(300.0, chrome.size.x - 12.0)
	_place_farm_bar()
	_place_toast()

## the farm tools (in the cave: its status line) at the top right: under the zone name and clock (two lines, their
## height follows the text size), and in portrait under the meters.
## They reach across to the left on a narrow screen: then under the first-steps button too, which lay over the first
## tools of a new player on a phone held upright
func _place_farm_bar() -> void:
	var fh: float = clock_lbl.get_theme_font("font").get_height(clock_lbl.get_theme_font_size("font_size"))
	var y := maxf(fh * 2.0 + 10.0, meters_bottom() + TOP_GAP if main.is_portrait() else 0.0)
	if fs_box.visible:        # and under the fullscreen button (the tools reach across to the right edge)
		y = maxf(y, fs_box.position.y + fs_box.size.y + TOP_GAP)
	if guide_pill.visible and chrome.size.x - 6.0 - farm_bar.get_combined_minimum_size().x < guide_pill.position.x + guide_pill.size.x + 4.0:
		y = maxf(y, guide_pill.position.y + guide_pill.size.y + TOP_GAP)
	farm_bar.offset_top = y
	farm_bar.offset_bottom = y          # the box grows down from there (else it is pushed up over the clock)

## the message line: at the top in the middle, as wide as the screen allows. It never runs over the money and the
## meters, the first-steps button, the jail / fainted note or the farm tools: on a narrow screen (a phone held upright,
## the biggest UI sizes) it first gets narrower, then goes under whatever it would cover
const TOAST_W := 340.0
const TOAST_MIN_W := 220.0
func _place_toast() -> void:
	if _meters_col == null:
		return
	var inv := chrome.get_global_transform_with_canvas().affine_inverse()
	var meters: Rect2 = inv * _meters_col.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, _meters_col.size)
	var cover := [meters]
	for c: Control in [guide_pill, jail_box, faint_box, farm_bar, fs_box]:
		if c and c.is_visible_in_tree():
			cover.append(inv * c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size))
	var cx := chrome.size.x / 2.0
	var w := minf(TOAST_W, chrome.size.x - 12.0)
	if cx - w / 2.0 < meters.end.x + 4.0 and 2.0 * (cx - meters.end.x - 4.0) >= TOAST_MIN_W:
		w = 2.0 * (cx - meters.end.x - 4.0)       # narrower, still in the middle, beside the meters
	var fh: float = toast_lbl.get_theme_font("font").get_height(toast_lbl.get_theme_font_size("font_size"))
	var y := 56.0
	for i in 6:
		var box := Rect2(cx - w / 2.0, y, w, fh * 2.0)
		var moved := false
		for r: Rect2 in cover:
			if r.intersects(box):
				y = r.end.y + TOP_GAP
				box.position.y = y
				moved = true
		if not moved:
			break
	toast_lbl.offset_left = -w / 2.0
	toast_lbl.offset_right = w / 2.0
	toast_lbl.offset_top = y

# ---------------------------------------------------------------- fullscreen (top right)
## the fullscreen button at the top: one tap, no trip to the settings. The tile (generated frame + generated glyph)
## and the small word under it ("เต็มจอ"; "ย่อจอ" while the game has the whole screen) are one button, so a thumb
## on either works. Not on a phone running the installed app: that already has the whole screen
var fs_box: Button
var _fs_tile: Panel
var _fs_glyph: TextureRect
var _fs_lbl: Label
var _fs_up: StyleBoxTexture
var _fs_down: StyleBoxTexture
const FS_GLYPH := 24          # the glyph's size: the same as the icon bar's

func _build_full_screen() -> void:
	fs_box = Button.new()
	fs_box.focus_mode = Control.FOCUS_NONE
	fs_box.tooltip_text = "เต็มจอ"
	for st in ["normal", "hover", "pressed", "hover_pressed", "focus", "disabled"]:
		fs_box.add_theme_stylebox_override(st, StyleBoxEmpty.new())
	_fs_up = _tile_box(Color.WHITE, 0)
	_fs_down = _tile_box(Color(0.86, 0.8, 0.86), 1)
	_fs_tile = Panel.new()
	_fs_tile.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fs_tile.size = Vector2(TILE, TILE)
	_fs_tile.add_theme_stylebox_override("panel", _fs_up)
	fs_box.add_child(_fs_tile)
	_fs_glyph = TextureRect.new()
	_fs_glyph.texture = Catalog.ui("ui_glyph_fullscreen_normal")
	_fs_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fs_glyph.position = Vector2(TILE - FS_GLYPH, TILE - FS_GLYPH) / 2.0
	_fs_tile.add_child(_fs_glyph)
	_fs_lbl = _outlined(Label.new(), 8, "#ffffff")
	_fs_lbl.text = "เต็มจอ"
	_fs_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_fs_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fs_box.add_child(_fs_lbl)
	# held: the tile darkens a little and the glyph sinks a pixel, like the icon bar's tiles
	fs_box.button_down.connect(func():
		_fs_tile.add_theme_stylebox_override("panel", _fs_down)
		_fs_glyph.position.y = (TILE - FS_GLYPH) / 2.0 + 1.0)
	fs_box.button_up.connect(func():
		_fs_tile.add_theme_stylebox_override("panel", _fs_up)
		_fs_glyph.position.y = (TILE - FS_GLYPH) / 2.0)
	fs_box.pressed.connect(full_screen_pressed)
	fs_box.visible = not phone_app()
	chrome.add_child(fs_box)

## the button in the top right corner and the zone + clock just left of it. A narrow screen (a phone held upright
## with the bigger UI or text sizes) where the zone + clock would then run into the money: the button goes under
## them instead, and they keep the corner. Decided on the longest zone name and clock, so it never jumps about as
## the minutes tick or the zone changes. True when the button moved
func _place_full_screen() -> bool:
	if not fs_box.visible:
		clock_lbl.offset_right = -6
		return false
	var was := fs_box.position
	var ls := _fs_lbl.get_combined_minimum_size()
	var w := maxf(TILE, ls.x)
	var h := TILE - 3.0 + ls.y          # the word tucks into the tile's bottom shadow a little
	fs_box.custom_minimum_size = Vector2(w, h)
	fs_box.size = Vector2(w, h)
	_fs_tile.position = Vector2((w - TILE) / 2.0, 0.0)
	_fs_lbl.position = Vector2((w - ls.x) / 2.0, TILE - 3.0)
	_fs_lbl.size = ls
	var font := clock_lbl.get_theme_font("font")
	var fsz := clock_lbl.get_theme_font_size("font_size")
	var cw := font.get_string_size("วันที่ 888  88:88", HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x
	for z in main.ZONES.values():
		cw = maxf(cw, font.get_string_size(str(z.name), HORIZONTAL_ALIGNMENT_LEFT, -1, fsz).x)
	cw += 6.0                           # the text's outline on both sides
	var money: Control = coin_lbl.get_parent()
	var money_end := money.position.x + money.get_combined_minimum_size().x
	var corner := chrome.size.x - 4.0 - w
	if corner - 6.0 - cw >= money_end + 8.0:
		fs_box.position = Vector2(corner, 2.0)
		clock_lbl.offset_right = -(chrome.size.x - corner) - 6.0
	else:
		clock_lbl.offset_right = -6
		fs_box.position = Vector2(corner, clock_lbl.offset_top + font.get_height(fsz) * 2.0 + 4.0)
	return not fs_box.position.is_equal_approx(was)

## the button's word follows whether the game has the whole screen (also after Esc or the phone's back button)
func _full_screen_text() -> void:
	var full := preload("res://scripts/start_screen.gd").is_full_screen()
	_fs_lbl.text = "ย่อจอ" if full else "เต็มจอ"
	fs_box.tooltip_text = "ออกจากเต็มจอ" if full else "เต็มจอ"

## after a tap on the button (the page may not have resized, so _layout may not run by itself)
func _sync_full_screen() -> void:
	if not is_instance_valid(fs_box):
		return
	_full_screen_text()
	if _place_full_screen():
		_layout()

## fullscreen on / off (the button at the top, the one in the settings, the start screen's). A browser with no
## fullscreen for pages (an iPhone; some apps' built-in browsers) shows what works there instead: the game installed
## as an app has the whole screen. `show_help` shows that somewhere else than a window (the start screen)
func full_screen_pressed(show_help := Callable()) -> void:
	var ss := preload("res://scripts/start_screen.gd")
	if not ss.can_full_screen():
		if show_help.is_valid():
			show_help.call()
		else:
			open_sheet("เต็มจอ", build_full_screen_help)
		return
	ss.toggle_full_screen()
	_sync_full_screen.call_deferred()
	get_tree().create_timer(0.7).timeout.connect(_sync_full_screen)    # the browser can take a moment

func build_full_screen_help(box: Control) -> void:
	var st := install_state()
	match st:
		"ios":
			_note(box, "iPhone เปิดเกมบนเว็บแบบเต็มจอไม่ได้\nติดตั้งเกมเป็นแอปแทน เปิดจากไอคอนแล้วเต็มจอเลย")
		"ios_inapp", "android_inapp":
			_note(box, "แอปที่เปิดอยู่ (เช่น LINE หรือ Facebook) เปิดเต็มจอไม่ได้")
		_:
			_note(box, "เบราว์เซอร์นี้เปิดเต็มจอไม่ได้\nลองเปิดเกมใน Chrome, Edge หรือ Safari")
	if st != "none" and st != "app":
		build_install_steps(box, st)

## the icon bar: every button on the screen whatever the UI size. A phone held upright with the biggest UI size is
## narrower than the bar (the chat button at its left end was cut off): then the bar is shrunk just enough to fit,
## from its bottom-right corner, and its buttons stay well over thumb size (36 x 1.5 x 0.88 = 47 px)
func _fit_bar() -> void:
	var bw := bar.get_combined_minimum_size()
	var k := minf(1.0, (chrome.size.x - 8.0) / maxf(1.0, bw.x))
	bar.pivot_offset = bw
	bar.scale = Vector2(k, k)

## the keys are going into a text box (then WASD / arrows / E / Space do nothing in the game). In the browser:
## the page's box has them; a box left open after a click or tap on the game does not count
func typing() -> bool:
	return chat_edit.has_focus() or (_name_edit and _name_edit.has_focus()) or WebInput.has_focus() \
		or (social_win != null and social_win.typing())

func refresh_money() -> void:
	coin_lbl.text = str(Game.coins)
	gold_lbl.text = str(Game.gold)
	_sync_top_meters()
	if fs_box and _place_full_screen():     # more money, a longer row: the fullscreen button may have moved
		_layout()

# ---------------------------------------------------------------- fullness + aggression meters (top of the screen)
const METER_W := 72
const METER_FILL_X := 10     # where the frame's track starts (in the frame's own pixels)

func _meter_track() -> float:
	return METER_W * 2.0 - 20.0
var _top_meters := {}          # "hunger" / "aggro" -> [fill, number label]
var _meter_t := 0.0

## the top-left corner from the top down: the coin and the money, the two meters, then whichever of the first-steps
## button / jail note / fainted note is up. Each starts a few px under the one above, measured from what is drawn,
## so nothing touches whatever the text size, the UI size or the screen.
const COIN_BOTTOM := 48       # the money row is at y 4: the coin art's circle ends 44 px down its 46 px picture
const TOP_GAP := 3            # px between the coin, the meters and what comes under them
var _meters_col: VBoxContainer

## where the first-steps button, the jail note and the fainted note go: just under the meters
func meters_bottom() -> float:
	if _meters_col == null:
		return 80.0
	return _meters_col.position.y + _meters_col.get_combined_minimum_size().y

func _place_under_meters() -> void:
	var y := meters_bottom() + TOP_GAP + 1.0
	for c in [guide_pill, jail_box, faint_box]:
		if c:
			c.position.y = y

func _build_top_meters(parent: Control) -> void:
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", TOP_GAP)   # two meter frames side by side would read as one
	col.position = Vector2(6, COIN_BOTTOM + TOP_GAP - 1)   # under the coin's circle, top left
	col.mouse_filter = Control.MOUSE_FILTER_STOP
	_meters_col = col
	col.tooltip_text = "แตะดูบัตรประชาชน"
	col.gui_input.connect(func(e):   # tap the meters: the ID card shows the details
		if (e is InputEventMouseButton or e is InputEventScreenTouch) and e.pressed:
			open_id_card())
	parent.add_child(col)
	# generated bar art (frame, fill, icon) drawn at half its size: one texel per screen pixel on a 2x screen
	for k in ["hunger", "aggro"]:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 3)
		row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		col.add_child(row)
		var icon := TextureRect.new()
		icon.texture = Catalog.ui("ui_icon_%s_normal" % k)
		icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		icon.custom_minimum_size = Vector2(16, 16)
		icon.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(icon)
		var holder := Control.new()
		holder.custom_minimum_size = Vector2(METER_W, 16)
		holder.size_flags_vertical = Control.SIZE_SHRINK_CENTER   # a taller number keeps the frame in the row's middle
		holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(holder)
		var inner := Control.new()
		inner.scale = Vector2(0.5, 0.5)
		inner.size = Vector2(METER_W * 2, 32)
		inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
		holder.add_child(inner)
		var meter := NinePatchRect.new()
		meter.texture = Catalog.ui("ui_meter_frame_normal")
		meter.patch_margin_left = 14
		meter.patch_margin_right = 14
		meter.size = Vector2(METER_W * 2, 32)
		meter.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(meter)
		# the fill lies on the frame's empty track
		var fill := NinePatchRect.new()
		fill.texture = Catalog.ui("ui_meter_fill_%s_normal" % k)
		fill.patch_margin_left = 10
		fill.patch_margin_right = 10
		fill.position = Vector2(METER_FILL_X, 8)
		fill.size = Vector2(_meter_track(), 16)
		fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(fill)
		var num := _outlined(Label.new(), 8, "#ffffff")
		num.custom_minimum_size.x = 18
		num.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		num.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		num.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(num)
		_top_meters[k] = [fill, num]
	_sync_top_meters()

func _sync_top_meters() -> void:
	if _top_meters.is_empty():
		return
	var w := _meter_track()
	var hunger: float = clampf(Game.hunger, 0.0, 100.0)
	var aggro: float = clampf(Game.aggression, 0.0, 100.0)
	_top_meters.hunger[0].size.x = maxf(20.0, w * hunger / 100.0)
	_top_meters.hunger[0].visible = hunger > 0.5
	_top_meters.hunger[1].text = str(int(hunger))
	# hungry = the number turns red, so it is noticed before fainting
	var low := hunger <= 25.0
	_top_meters.hunger[1].add_theme_color_override("font_color", Color("#ff7b8a") if low else Color.WHITE)
	_top_meters.aggro[0].size.x = maxf(20.0, w * aggro / 100.0)
	_top_meters.aggro[0].visible = aggro > 0.5
	_top_meters.aggro[1].text = str(int(aggro))
	_top_meters.aggro[1].add_theme_color_override("font_color", Color("#ff7b8a") if aggro >= 70.0 else Color.WHITE)

func show_toast(t: String) -> void:
	_toast_log.append([Time.get_ticks_msec(), t])
	if _toast_log.size() > 20:
		_toast_log.pop_front()
	toast_lbl.text = t
	toast_lbl.modulate.a = 1.0
	_place_toast()
	if _toast_tw:
		_toast_tw.kill()
	_toast_tw = create_tween()
	_toast_tw.tween_interval(2.2)
	_toast_tw.tween_property(toast_lbl, "modulate:a", 0.0, 0.6)

## a window of the game is open (bag, settings, shops, map, friends, emotes, ID card, the menu of a person)
func window_open() -> bool:
	return sheet.visible or wardrobe.visible or map_panel.visible or boutique.visible \
		or (social_win != null and social_win.is_open()) or (emote_win != null and emote_win.visible) \
		or (id_card != null and id_card.visible) or (person_menu != null and person_menu.visible)

func close_panels() -> void:
	if id_card:
		id_card.visible = false
	if sheet.visible or wardrobe.visible or map_panel.visible or boutique.visible or (social_win and social_win.is_open()) \
			or (emote_win and emote_win.visible):
		Sfx.play("close", -4.0)
	if social_win:
		social_win.close()
	close_person_menu()
	wardrobe.visible = false
	boutique.visible = false
	map_panel.visible = false
	sheet.visible = false
	close_emotes()

func on_zone_changed() -> void:
	close_panels()
	farm_bar.visible = main.zone in ["farm", "mine_cave"]    # in the cave: its status line, no farm tools
	if _farm_grid:
		_farm_grid.visible = main.zone == "farm"
	fish_box.visible = false
	_fish_state = ""
	_fish_sync()
	_cave_note = ""
	update_cave_info()
	if main.zone == "farm":
		farm_info.add_theme_color_override("font_color", Color.WHITE)   # the cave line may have left it pink
		_update_farm_info()
		# how farming works, on the first visit each time the game is opened: only for someone here to plant (never
		# planted yet, seeds in the bag). A new player on the way to the pier had it opened in their face
		if not _farm_help_seen and _farm_new() and _any_seed() != "":
			open_farm_help()

# ================================================================ a new player's first minute
## how to walk (owner, 22 Dec: nothing in the game said it): the walk stick itself, being pushed the way to go, with the
## words, in the part of the screen where a finger brings it up. It lets every touch through to the real stick, and goes
## for good on this device once they have walked. Not for someone who has done any of the first steps
const WALK_LEARNED := 0.4         # seconds of walking
var walk_tip: Control
var _walk_knob: TextureRect
var _walk_lbl: Label
var _walk_t := 0.0
var _walk_done := 0.0

func _build_walk_tip() -> void:
	walk_tip = Control.new()
	walk_tip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	walk_tip.visible = false
	chrome.add_child(walk_tip)
	var base := TextureRect.new()
	base.texture = Catalog.ui("ui_joystick_base_normal")
	base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	base.position = -(base.texture.get_size() / 2).round()
	walk_tip.add_child(base)
	_walk_knob = TextureRect.new()
	_walk_knob.texture = Catalog.ui("ui_joystick_knob_normal")
	_walk_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	walk_tip.add_child(_walk_knob)
	_walk_lbl = _outlined(Label.new(), 14, "#ffffff")
	_walk_lbl.add_theme_constant_override("outline_size", 6)      # read at a glance on the light pavement
	_walk_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_walk_lbl.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	_walk_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_walk_lbl.text = _walk_words()
	walk_tip.add_child(_walk_lbl)

func _walk_words() -> String:
	if not DisplayServer.is_touchscreen_available():
		return "กดปุ่มลูกศร หรือ A D\nเพื่อเดิน"
	if OS.has_feature("web_windows"):       # a laptop with a touch screen: both work
		return "ลากนิ้วตรงนี้ หรือกด\nปุ่มลูกศร เพื่อเดิน"
	return "ลากนิ้วตรงนี้\nเพื่อเดิน"

func _walk_lesson() -> bool:
	if Prefs.walked or not main.started or not Game.onboarded or main.checkpoint_open() or main.zone == "jail" or main.travelling \
			or main.fishing or main.brawling or Game.fainted or window_open() or typing() or joystick.held():
		return false
	return main.guide != "" or (Net.online() and Game.guide.is_empty())

func _walk_tip_process(delta: float) -> void:
	if walk_tip == null:
		return
	walk_tip.visible = _walk_lesson()
	if not walk_tip.visible:
		return
	var cs := chrome.size
	var x := minf(cs.x * 0.25, 90.0 / Prefs.ui_scale())
	walk_tip.position = Vector2(x, cs.y * 0.8 if main.is_portrait() else cs.y - 46.0 / Prefs.ui_scale()).round()
	walk_tip.scale = Vector2.ONE / Prefs.ui_scale()      # the same size at every UI size: there is room for it beside the character
	x *= Prefs.ui_scale()
	var lh := _walk_lbl.get_combined_minimum_size()
	_walk_lbl.size = lh
	_walk_lbl.position = Vector2(maxf(-lh.x / 2.0, 4.0 - x), -40.0 - lh.y).round()
	# pushed over, held there, let go: the way the arrow points
	_walk_t = fmod(_walk_t + delta, 1.8)
	var k := smoothstep(0.2, 0.7, _walk_t) - smoothstep(1.4, 1.6, _walk_t)
	_walk_knob.position = (Vector2(Joystick.RADIUS * k * main.way_side(), 0) - _walk_knob.texture.get_size() / 2).round()

## the player is walking with the stick or the keys (main.gd, every step)
func walking(delta: float) -> void:
	if Prefs.walked:
		return
	_walk_done += delta
	if _walk_done >= WALK_LEARNED:
		Prefs.walked = true
		Prefs.save()

## the Christmas set, given to everyone who applied for the closed beta: a window says so, once, with the player
## wearing it and a button that puts it on (the server's own line about it came while the start screen was still up)
func offer_gift() -> void:
	if not Game.gift_waiting() or Game.on_island or main.zone in ["jail", "island"] or main.serving or not _free_for_news():
		return
	var set_: Dictionary = Game.gift_outfit(main.player.sex)
	if set_.is_empty():
		return
	Game.gift_seen()
	if set_.keys().all(func(sl): return main.player.outfit.get(sl, "") == set_[sl]):
		return                  # found it on their own and has it on
	open_sheet("ของขวัญคริสต์มาส", _build_gift)

## a window may open by itself now: in the game, past the checkpoint, nothing else going on
func _free_for_news() -> bool:
	return Net.online() and main.started and Game.onboarded and not main.checkpoint_open() and not window_open() and not typing() \
		and not Game.fainted and not main.fishing and not main.brawling and not main.travelling and not joystick.held()

## what changed since this device's last visit (updates.gd), once, when they come in. Nothing for a new player: it is
## all new to them, and their first minutes are full enough
func offer_news() -> void:
	if Prefs.news_seen == Updates.newest() or not Net.online() or not main.started:
		return
	if not Game.onboarded:
		_news_read()
		return
	if Game.gift_waiting() or not _free_for_news():       # the gift's window first
		return
	var news := Updates.since(Prefs.news_seen)
	_news_read()
	if not news.is_empty():
		open_sheet("มีอะไรใหม่", _build_news.bind(news))

func _news_read() -> void:
	Prefs.news_seen = Updates.newest()
	Prefs.save()

func _build_news(box: Control, news: Array) -> void:
	for u in news:
		_header(box, "อัปเดต %s" % u.date)
		for line in u.lines:
			_note(box, "- " + str(line))
	var ok := _text_button("รับทราบ", close_panels)
	ok.name = "NewsOk"
	ok.custom_minimum_size = Vector2(150, 34)
	ok.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(ok)

func _build_gift(box: Control) -> void:
	var pl: Avatar = main.player
	var set_: Dictionary = Game.gift_outfit(pl.sex)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	box.add_child(row)
	var stage := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#ffe9f0")
	sb.border_color = Color("#e7a3bb")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(12)
	stage.add_theme_stylebox_override("panel", sb)
	stage.custom_minimum_size = Vector2(104, 140)
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.clip_contents = true
	row.add_child(stage)
	var holder := Control.new()
	holder.position = Vector2(52, 130)
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(holder)
	var av := Avatar.new()
	holder.add_child(av)
	av.setup(pl.sex, pl.outfit.merged(set_, true), "", pl.hair_tint, pl.top_tint)
	av.refresh()
	holder.scale = Vector2.ONE * av.fit_scale(104.0)
	var col := VBoxContainer.new()
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 6)
	row.add_child(col)
	for t in [["คุณได้ชุด Secret คริสต์มาส ฟรีทั้งชุด!", "#a8304a"],
			["ขอบคุณที่สมัคร CBT ชุดนี้ไม่มีขาย มีเฉพาะผู้เล่นรุ่นแรก", "#5a4e5e"]]:
		var l := Label.new()
		l.text = t[0]
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 150
		l.add_theme_color_override("font_color", Color(t[1]))
		col.add_child(l)
	var on := _text_button("ใส่เลย", _wear_gift)
	on.name = "GiftWear"
	on.custom_minimum_size = Vector2(150, 34)
	_pill_on(on)
	col.add_child(on)
	var later := _text_button("ไว้ทีหลัง", func():
		close_panels()
		show_toast("ชุดคริสต์มาสอยู่ในตู้เสื้อผ้าแล้ว ใส่ได้ทุกเมื่อ"))
	later.name = "GiftLater"
	later.custom_minimum_size = Vector2(150, 32)
	col.add_child(later)

func _wear_gift() -> void:
	var pl: Avatar = main.player
	pl.outfit.merge(Game.gift_outfit(pl.sex), true)
	pl.refresh()
	Sfx.play("wear")
	main.save_player()
	close_panels()
	show_toast("ใส่ชุดคริสต์มาสแล้ว เท่มาก! เปลี่ยนชุดได้ที่ตู้เสื้อผ้า")

# ================================================================ tap another character → menu over their head

func _build_person_menu() -> void:
	person_menu = PanelContainer.new()
	var sb := _style("ui_panel_window_normal")
	sb.texture_margin_left = 14
	sb.texture_margin_right = 14
	sb.texture_margin_top = 14
	sb.texture_margin_bottom = 14
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	sb.content_margin_top = 9          # the name sits inside the frame, not on it
	sb.content_margin_bottom = 8
	person_menu.add_theme_stylebox_override("panel", sb)
	person_menu.visible = false
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	person_menu.add_child(v)
	_menu_name = Label.new()
	_menu_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_menu_name.add_theme_color_override("font_color", Color("#5a4e5e"))
	v.add_child(_menu_name)
	_menu_btns = HBoxContainer.new()
	_menu_btns.add_theme_constant_override("separation", 3)
	_menu_btns.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(_menu_btns)
	_menu_btns2 = HBoxContainer.new()
	_menu_btns2.add_theme_constant_override("separation", 3)
	_menu_btns2.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(_menu_btns2)
	root.add_child(person_menu)

func open_person_menu(n: Avatar) -> void:
	close_panels()
	Sfx.play("menu")
	_menu_npc = n
	_refresh_person_menu()
	person_menu.visible = true
	person_menu.reset_size()
	_person_menu_process()

func close_person_menu() -> void:
	if person_menu:
		person_menu.visible = false
	_menu_npc = null

func _refresh_person_menu() -> void:
	var n := _menu_npc
	var nm: String = n.display_name
	for c in _menu_btns.get_children() + _menu_btns2.get_children():
		c.queue_free()
	_menu_btns2.visible = false
	if n.has_meta("peer") and not n.fainted:
		_refresh_peer_menu(n)
		return
	var friend: bool = Game.friends.has(nm)
	var pts: int = Game.acquaint.get(nm, 0)
	_menu_name.text = nm + ("  (เพื่อน)" if friend else "  คุยแล้ว %d/%d" % [pts, Game.FRIEND_AT])
	if n.fainted:
		_menu_name.text = nm + "  (เป็นลมอยู่)"
		var fb := _menu_button("ให้ของกิน", _menu_feed)
		fb.disabled = not n.has_meta("peer")
		_menu_btns.add_child(fb)
		_menu_btns.add_child(_menu_button("ปิด", close_person_menu))
		return
	_menu_btns.add_child(_menu_button("ทักทาย", _menu_greet))
	if not friend:
		var b := _menu_button("ขอเป็นเพื่อน", _menu_friend)
		b.disabled = pts < Game.FRIEND_AT
		_menu_btns.add_child(b)
	if n.has_meta("peer"):          # another player: challenge them to O-X
		_menu_btns.add_child(_menu_button("ชวนเล่น OX", func():
			var who := _menu_npc
			close_person_menu()
			if who:
				ox_challenge(who)))
	var f := _menu_button("ต่อย!", _menu_fight)
	f.add_theme_color_override("font_color", Color("#a8304a"))
	_menu_btns.add_child(f)
	_menu_btns.add_child(_menu_button("ปิด", close_person_menu))

## another player: say hi, like their outfit, be friends / chat; then O-X, fight, close on a second row
func _refresh_peer_menu(n: Avatar) -> void:
	var nm: String = n.display_name
	var pf: bool = nm in Net.friend_names()
	var asks_me := false
	for q in Net.social.get("asks", []):
		if str(q.get("name", "")) == nm:
			asks_me = true
	_menu_name.text = nm + ("  (เพื่อน)" if pf else "")
	_menu_btns.add_child(_menu_button("ทักทาย", _menu_greet))
	var like := _menu_button("ชอบชุดนี้", _menu_like)
	like.icon = _x2(Catalog.tex(S + "fx/particles/particle_heart.png"))
	_pill_on(like)
	_menu_btns.add_child(like)
	if pf:
		_menu_btns.add_child(_menu_button("แชท", func():
			close_person_menu()
			social_win.open("chat", nm)))
	elif asks_me:
		_menu_btns.add_child(_menu_button("รับเป็นเพื่อน", func(): _menu_social("yes", nm)))
	elif nm in Net.social.get("sent", []):
		var w := _menu_button("รอตอบ", func(): pass)
		w.disabled = true
		_menu_btns.add_child(w)
	else:
		_menu_btns.add_child(_menu_button("ขอเป็นเพื่อน", func(): _menu_social("ask", nm)))
	_menu_btns2.visible = true
	_menu_btns2.add_child(_menu_button("ชวนเล่น OX", func():
		var who := _menu_npc
		close_person_menu()
		if who:
			ox_challenge(who)))
	var f := _menu_button("ต่อย!", _menu_fight)
	f.add_theme_color_override("font_color", Color("#a8304a"))
	_menu_btns2.add_child(f)
	_menu_btns2.add_child(_menu_button("ปิด", close_person_menu))

func _menu_like() -> void:
	var n := _menu_npc
	close_person_menu()
	if n == null or not n.has_meta("peer"):
		return
	if not Net.in_zone():
		show_toast("ยังไม่ได้เชื่อมต่อ ลองใหม่อีกครั้ง")
		return
	Net.like(str(n.get_meta("peer")))

func _menu_social(op: String, nm: String) -> void:
	close_person_menu()
	if op == "ask":
		social_win.ask_friend(nm)
		return
	var r: Dictionary = await Net.social_do(op, nm)
	show_toast(str(r.get("msg", "")))
	if r.get("ok", false):
		Sfx.play("friend")
	Net.social_fetch()

func _menu_button(text: String, cb: Callable) -> Button:
	var b := _text_button(text, cb)
	b.theme_type_variation = "SmallButton"
	b.custom_minimum_size.y = 28       # a thumb, not a mouse pointer
	return b

func _menu_feed() -> void:
	var n := _menu_npc
	close_person_menu()
	if n:
		open_sheet("ให้ของกินกับ " + n.display_name, _build_feed.bind(n))

func _build_feed(box: Control, n: Avatar) -> void:
	var any := false
	for id in Game.storage:
		if Game.is_food(id) and Game.storage[id] > 0:
			any = true
			var it: String = id
			_row(box, Game.item_icon(id), "%s (มี %d)\nอิ่ม +%d" % [Game.item_name(id), Game.storage[id], Game.ITEMS[id].food],
				[["ให้", func(): main.feed_peer(n, it); close_panels()]])
	if not any:
		_note(box, "ในกระเป๋าไม่มีของกิน ซื้อได้ที่ร้านอาหารในลานกลางเมือง")

func _menu_greet() -> void:
	if _menu_npc:
		_greet(_menu_npc)
		_refresh_person_menu()

func _menu_friend() -> void:
	if _menu_npc:
		_ask_friend(_menu_npc)
		_refresh_person_menu()

func _menu_fight() -> void:
	var n := _menu_npc
	close_person_menu()
	if n:
		main.brawl_with(n)

## keep the menu over the character's head; close it if they are gone
func _person_menu_process() -> void:
	if not person_menu.visible:
		return
	var n := _menu_npc
	if n == null or not is_instance_valid(n) or not n.visible or main.brawling:
		close_person_menu()
		return
	if Net.now() > float(n.get_meta("hold", 0.0)) - 0.5:
		main.npc_hold(n, 2.0)   # stand still while the menu is open
	var head: Vector2 = main.get_viewport().get_canvas_transform() * (n.global_position + Vector2(0, -62))
	var sz := person_menu.get_combined_minimum_size()
	var vp := root.size
	person_menu.size = sz
	person_menu.position = Vector2(clampf(head.x - sz.x / 2, 2, vp.x - sz.x - 2), clampf(head.y - sz.y, 2, vp.y - sz.y - 2))

# ================================================================ places (spots)

var _spot_tick := 0
func on_spot_changed(sp: Array) -> void:
	# the fishing pier (and the island's fishing place) has its own big buttons (cast / pull / sell)
	spot_btn.visible = not sp.is_empty() and sp[1] != "fish" and sp[1] != "sea_fish"
	# out on the waves the button would cover the rider gliding by (and there is nothing to buy): none; walking or the
	# end of the board's time brings them back to the sand
	if main.player.surfing:
		spot_btn.visible = false
	_fish_sync()
	if not sp.is_empty():
		# on a phone there is no E key: the hint only makes sense with a keyboard
		var price: int = {"surf": Game.SURF_PRICE}.get(sp[1], 0)
		var paid := int(Game.beach_left(sp[1])) if price > 0 else 0     # rented already: back on it is free
		var cost := (" ฟรีอีก %d วิ" % paid if paid > 0 else " %d เหรียญ" % price) if price > 0 else ""
		if sp[1] == "sunbed":
			cost = " (ฟรี)"     # the loungers are free
		var label: String = sp[2]
		if sp[1] == "sunbed" and main.player.lying:
			label = "ลุกจากเตียง"     # on it: the button gets up (walking does too)
			cost = ""
		spot_btn.text = label + cost + ("" if DisplayServer.is_touchscreen_available() else " (E)")
		_spot_tick += 1
		var tick := _spot_tick
		if paid > 0:     # the seconds count down while standing here (one countdown at a time)
			get_tree().create_timer(1.0).timeout.connect(func():
				if tick == _spot_tick and main.spot == sp:
					on_spot_changed(sp))
		spot_btn.icon = Catalog.ui("ui_sign_" + main.SIGNS[sp[1]]) if main.SIGNS.has(sp[1]) else null

func use_spot() -> void:
	var sp: Array = main.spot
	if sp.is_empty() or not Game.is_open(sp[1]):
		return
	if sp[1] in ["shop_clothes", "salon", "vip_shop", "bait_shop", "farm_shop", "cakeshop", "bakery", "icecream", "restaurant", "mine_shop",
			"swim_shop", "beach_bar"]:
		Sfx.play("shop", -6.0)
	match sp[1]:
		"shop_clothes": open_boutique("shop")
		"salon": open_boutique("salon")
		"vip_shop": open_boutique("vip")
		"atm": open_bank()
		"bus": _take_bus()
		"lotto": open_sheet("ร้านหวย (ใช้เหรียญในเกมเท่านั้น)", _build_lotto, true)
		"ox":
			open_ox()
		"bench": _bench()
		"bait_shop": open_sheet("ร้านเหยื่อ", _build_shop_items.bind(["bait", "rod"]))
		"fish": _fish_cast()
		"farm_shop": open_sheet("ร้านเมล็ดพันธุ์และอาหารสัตว์", _build_shop_items.bind(["seed_spinach", "seed_tomato", "seed_carrot", "seed_corn", "fertilizer", "pesticide", "cleaner", "feed_chicken", "feed_pig", "feed_cow", "feed_dog", "medicine"]))
		"pen": open_sheet("คอกสัตว์", _build_pen, true)
		"bakery": open_sheet("ร้านขนมและของหวาน", _build_shop_items.bind(["food_candy", "food_bread", "food_banana_fried", "food_bubble_tea", "food_icecream", "food_croissant", "food_cake"]))
		"restaurant": open_sheet("ร้านอาหาร", _build_shop_items.bind(["food_meatball", "food_sticky_pork", "food_chicken_rice", "food_pad_thai", "food_pizza", "food_steak"]))
		"house": open_sheet("บ้านของฉัน", _build_house)
		"doctor": open_sheet("โรงพยาบาล", _build_doctor)
		"mine_dig": main.enter_cave()
		"cave_rock": main.cave_swing(int(sp[4]))
		"mine_shop": open_sheet("ร้านอุปกรณ์เหมือง", _build_mine_shop)
		"swim_shop": open_boutique("swim")
		"ferry": open_sheet("เรือข้ามฟากไปเกาะ", _build_ferry)
		"ferry_back": open_sheet("เรือกลับท่าเรือ", _build_ferry_back)
		"beach_bar": open_sheet(str(sp[2]), _build_beach_bar)
		"sunbed": main._get_up() if main.player.lying else main.sunbathe()
		"surf": main.go_surf()
		"sea_fish": _fish_cast()

# ================================================================ the port and the island
## the ferry's ticket window at the port: the fare, and swimwear on or the way to the swim shop
func _build_ferry(box: Control) -> void:
	_note(box, "ค่าเรือไปเกาะ %d เหรียญ ขากลับฟรี" % Game.FERRY_FARE)
	_note(box, "บนเกาะมีบาร์ชายหาด เตียงอาบแดด โต้คลื่น และตกปลาทะเล")
	var why := Game.swim_block(main.player.outfit)
	if why != "":
		_note(box, why, "#a8304a")
		_row(box, Catalog.ui("ui_sign_swim"), "ร้านชุดว่ายน้ำอยู่ข้างๆ ลองก่อนซื้อได้", [["ดูชุดว่ายน้ำ", func(): open_boutique("swim")]])
		return
	_row(box, Catalog.ui("ui_sign_ferry"), "ขึ้นเรือไปเกาะ\n%d เหรียญ" % Game.FERRY_FARE, [["ขึ้นเรือ", _take_ferry.bind("island")]])

func _build_ferry_back(box: Control) -> void:
	_note(box, "เรือกลับท่าเรือ ไม่เสียค่าเรือ")
	_row(box, Catalog.ui("ui_sign_ferry"), "กลับท่าเรือ", [["ขึ้นเรือ", _take_ferry.bind("port")]])

func _take_ferry(to: String) -> void:
	if Game.fainted or Game.is_jailed() or main.brawling or main.travelling:
		return
	if not await Game.ferry(to):
		return
	close_panels()
	show_toast("ขึ้นเรือไป%s" % main.ZONES[to].name)
	main.travel(to)

## the beach bar: drinks, drunk at the counter at once (never in the bag), and a stool to sit and talk on
func _build_beach_bar(box: Control) -> void:
	_note(box, "ความอิ่ม %d / 100" % int(Game.hunger), "#a8304a" if Game.hunger <= 25.0 else "#5a4e5e")
	for id in Game.DRINKS:
		var it: String = id
		var d: Dictionary = Game.DRINKS[id]
		_row(box, Catalog.tex(main.S + "items/item_%s.png" % id), "%s\n%d เหรียญ  อิ่ม +%d" % [d.name, d.price, d.food],
			[["ดื่ม", func():
				close_panels()
				main.drink(it)]])
	_row(box, null, "นั่งเก้าอี้บาร์ คุยกับคนอื่น", [["นั่ง", func():
		close_panels()
		_bench()]])

## the bus runs one line, free: the suburb's stop into town (downtown) and downtown's stop out to the suburb.
## It never offers a list of places: going anywhere at once is the taxi's job.
const BUS_LINE := {"suburb": "downtown", "downtown": "suburb"}
func _take_bus() -> void:
	var to: String = BUS_LINE.get(main.zone, "")
	if to == "":
		return
	var why: String = main.travel_block(to)
	if why != "":
		show_toast(why)
		return
	show_toast("ขึ้นรถเมล์ไป%s" % main.ZONES[to].name)
	main.travel(to)

func _bench() -> void:
	# sit and chat: people nearby come over to talk
	main.sit_down()
	Net.emote("sit")
	main.player.say("มานั่งคุยกันมั้ย")
	for n in main.npcs:
		main.npc_go(n, main.player.position + Vector2(randf_range(-50, 50), randf_range(-8, 8)), 15.0)

# ================================================================ generic sheet panel

var _sheet_auto := 0.0

func _build_sheet() -> NinePatchRect:
	var p := _panel(344, 294)
	_sheet_title = _win_title(p, 344)
	_sheet_scroll = ScrollContainer.new()
	TouchScroll.attach(_sheet_scroll)   # drag the list even when the finger starts on a button
	_sheet_scroll.position = Vector2(PAD, PAD + 20)
	_sheet_scroll.size = Vector2(344 - PAD * 2, 294 - PAD * 2 - 22)
	_sheet_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(_sheet_scroll)
	_sheet_rows = VBoxContainer.new()
	_sheet_rows.custom_minimum_size.x = 290
	_sheet_rows.add_theme_constant_override("separation", 2)
	_sheet_scroll.add_child(_sheet_rows)
	return p

## open the shared panel; builder(vbox) fills it. live = rebuild every second (timers, growing values)
func open_sheet(title: String, builder: Callable, live := false) -> void:
	close_emotes()
	if social_win:
		social_win.close()
	wardrobe.visible = false
	map_panel.visible = false
	boutique.visible = false
	_sheet_title.text = title
	_sheet_builder = builder
	WebInput.state("%s / %s" % [main.zone, title])
	_sheet_auto = 1.0 if live else 0.0
	if not sheet.visible:
		Sfx.play("open", -4.0)
	sheet.visible = true
	_sheet_scroll.scroll_vertical = 0
	refresh_sheet()

## rebuilt one step later: this is usually called from a button in the sheet, and freeing
## that button while it is still handling its own touch makes the engine complain (iPhone)
func refresh_sheet() -> void:
	if _sheet_pending:
		return
	_sheet_pending = true
	_refresh_sheet_now.call_deferred()

var _sheet_pending := false

func _refresh_sheet_now() -> void:
	_sheet_pending = false
	if not sheet.visible or not _sheet_builder.is_valid():
		return
	var keep := _sheet_scroll.scroll_vertical
	for c in _sheet_rows.get_children():
		_sheet_rows.remove_child(c)
		c.queue_free()
	_sheet_builder.call(_sheet_rows)
	await get_tree().process_frame
	_sheet_scroll.scroll_vertical = keep
	if _sheet_show != "":
		var n := _sheet_rows.find_child(_sheet_show, true, false) as Control
		var top := _sheet_show_top
		_sheet_show = ""
		if n:
			var y := 0.0               # where it sits in the list (its own boxes' positions, not the screen's)
			var c: Control = n
			while c and c != _sheet_rows:
				y += c.position.y
				c = c.get_parent() as Control
			var view := _sheet_scroll.size.y
			if top:
				_sheet_scroll.scroll_vertical = int(y) - 2
			elif y + n.size.y > keep + view or y < keep:
				_sheet_scroll.scroll_vertical = int(y + n.size.y - view + 6)

## after the next rebuild of the sheet, scroll so the node of this name is in view (top: at the top of the window)
var _sheet_show := ""
var _sheet_show_top := true
func sheet_show(node_name: String, top := true) -> void:
	_sheet_show = node_name
	_sheet_show_top = top

## one row: icon, text, then buttons [[text, callable, enabled], ...]
func _row(box: Control, icon: Texture2D, text: String, buttons := []) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	var t := TextureRect.new()
	# food icons are 32 tall: the row grows a little so they stay pixel-sharp
	var tall: bool = icon != null and icon.get_width() <= 32 and icon.get_height() <= 32 and icon.get_height() > 24
	t.custom_minimum_size = Vector2(32, 32 if tall else 24)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	# small icons stay pixel-sharp, big ones (wings, chat bubbles) shrink to fit
	t.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED if icon and icon.get_width() <= 32 and icon.get_height() <= 32 else TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.texture = icon
	h.add_child(t)
	var l := Label.new()
	l.text = text
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(l)
	for b in buttons:
		var btn := Button.new()
		btn.text = b[0]
		btn.theme_type_variation = "SmallButton"
		btn.focus_mode = Control.FOCUS_NONE
		btn.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		btn.disabled = b.size() > 2 and not b[2]
		var cb: Callable = b[1]
		btn.pressed.connect(func(): cb.call(); refresh_sheet())
		h.add_child(btn)
	box.add_child(h)
	return h

func _note(box: Control, text: String, color := "#5a4e5e") -> void:
	var l := Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_color_override("font_color", Color(color))
	l.custom_minimum_size.x = 290
	box.add_child(l)

func _header(box: Control, text: String) -> void:
	var l := Label.new()
	l.text = text
	l.add_theme_color_override("font_color", Color("#a8304a"))
	box.add_child(l)

# ================================================================ shops

## a generated icon shown at exactly twice its size (sharp pixels), for big cards
var _x2_cache := {}
func _x2(t: Texture2D) -> Texture2D:
	if t == null:
		return null
	var key := t.get_rid().get_id() if not t is AtlasTexture else hash([t.atlas.resource_path, t.region])
	if not _x2_cache.has(key):
		var img := t.get_image()
		img.resize(img.get_width() * 2, img.get_height() * 2, Image.INTERPOLATE_NEAREST)
		_x2_cache[key] = ImageTexture.create_from_image(img)
	return _x2_cache[key]

func clothes_icon(id: String, sex := "") -> Texture2D:
	if Catalog.bubbles.has(id):
		return Catalog.tex(S + "ui/bubbles/%s.png" % id)
	if sex == "":
		sex = "female" if id in Catalog.items.female.get(Catalog.slot_of(id), []) else "male"
	var t := Catalog.tex("%soutfit/%s_idle_south.png" % [S, id])
	if t == null:
		return null
	var at := AtlasTexture.new()
	at.atlas = t
	var slot := Catalog.slot_of(id)
	var y: int = {"hair": 2, "top": 22, "bottom": 34, "shoes": 42, "hat": 0, "glasses": 8, "back": 16}.get(slot, 0)
	# a bigger frame (tall hair) has the body's 48x64 at the bottom middle of it
	var fs: Vector2i = Catalog.frame.get(id, Vector2i(48, 64))
	var at_body := Vector2((fs.x - 48) / 2, fs.y - 64)
	at.region = Rect2(t.get_image().get_used_rect()) if slot in Catalog.OPTIONAL else Rect2(at_body + Vector2(8, y), Vector2(32, 24))
	return at

## the piece's icon in the colour it will be worn in: a hairstyle in the hair colour (on the salon's model: the
## colour tried on), a starter top in the top colour. Other pieces keep the colours they were drawn in.
var _worn_cache := {}
func clothes_icon_worn(id: String, sex: String, hair_tint: Color, top_tint: Color) -> Texture2D:
	var icon := clothes_icon(id, sex)
	var slot := Catalog.slot_of(id)
	var tint := Color.WHITE
	if slot == "hair":
		tint = hair_tint
	elif slot == "top" and id in Catalog.STARTER.get(sex, {}).get("top", []):
		tint = top_tint
	if icon == null or tint == Color.WHITE:
		return icon
	var key := "%s|%s" % [id, tint.to_html()]
	if not _worn_cache.has(key):
		var img := icon.get_image()
		if img.is_compressed():
			img.decompress()
		img.convert(Image.FORMAT_RGBA8)
		var base := Avatar.base_light(id)
		for y in img.get_height():
			for x in img.get_width():
				var c := img.get_pixel(x, y)
				if c.a > 0.0:
					img.set_pixel(x, y, Avatar.recolor_rgb(c, tint, base))
		_worn_cache[key] = ImageTexture.create_from_image(img)
	return _worn_cache[key]

func _price_text(id: String) -> String:
	var p := Game.item_price(id)
	return "%s %s" % [Game.comma(p.amount), "โกลด์" if p.cur == "gold" else "เหรียญ"]

func _wear(id: String) -> void:
	var pl: Avatar = main.player
	pl.outfit[Catalog.slot_of(id)] = id
	pl.refresh()
	Sfx.play("wear")
	main.save_player()
	refresh_money()

func _take_off(slot: String) -> void:
	main.player.outfit.erase(slot)
	main.player.refresh()
	Sfx.play("wear")
	main.save_player()
	refresh_money()

func _build_shop_items(box: Control, ids: Array) -> void:
	_note(box, "ความอิ่ม %d / 100" % int(Game.hunger), "#a8304a" if Game.hunger <= 25.0 else "#5a4e5e")
	_note(box, "โกดัง %d / %d ชิ้น" % [Game.storage_total(), Game.STORAGE_MAX])
	for id in ids:
		var it: String = id
		var price: int = Game.ITEMS[id].buy
		var full := "  อิ่ม +%d" % Game.ITEMS[id].food if Game.is_food(id) else ""
		if it.begins_with("seed_") and Game.CROPS.has(it.substr(5)):     # seeds: how long it grows and what it sells for
			var cr: Dictionary = Game.CROPS[it.substr(5)]
			full = "  โต %d นาที · ได้ %d กก. ขาย กก.ละ %d" % [int(cr.hours), cr.yield, Game.ITEMS["crop_" + it.substr(5)].sell]
		_row(box, Game.item_icon(id), "%s\n%d เหรียญ%s  (มี %d)" % [Game.item_name(id), price, full, Game.count(id)],
			[["x1", func(): Game.buy_item(it, 1)], ["x10", func(): Game.buy_item(it, 10)]])

# ================================================================ dressing room (clothes shop, VIP boutique, hair salon)
## like the wardrobe: a try-on model on the left (turn it around), tabs and an MMO-style grid of pieces on
## the right. Tap a piece and the model wears it at once; the big button buys it, or puts it on if you own it.
var boutique: NinePatchRect
var _bq_mode := "shop"        # shop / vip / salon
var _bq_tab := "D"
var _bq_pick := ""             # the piece tried on, or "tint:N" for a hair colour
var _bq_try := {}              # the outfit on the model
var _bq_tint := Color.WHITE
var _bq_title: Label
var _bq_model: Avatar
var _bq_tabs: GridContainer
var _bq_grid: GridContainer
var _bq_scroll: ScrollContainer
var _bq_name: Label
var _bq_price: Label
var _bq_note: Label
var _bq_buy: Button
var _bq_pending := false

const BQ_SLOTS := ["top", "bottom", "shoes", "hat", "glasses", "back", "bubble"]
const BQ_STAGE_W := 104.0     # the model's stage in the boutique
const WARD_ROOM_W := 112.0    # the wardrobe's left column, round the model (the tabs start at x 132)

func _build_boutique() -> NinePatchRect:
	var p := _panel(356, 318)
	_bq_title = _win_title(p, 356)
	# the model stands on a soft round stage
	var stage := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#ffe9f0")
	sb.border_color = Color("#e7a3bb")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(12)
	stage.add_theme_stylebox_override("panel", sb)
	stage.position = Vector2(PAD, PAD + 20)
	stage.size = Vector2(BQ_STAGE_W, 140)
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(stage)
	var holder := Control.new()
	holder.position = Vector2(PAD + 52, PAD + 150)
	holder.scale = Vector2(2, 2)
	p.add_child(holder)
	_bq_model = Avatar.new()
	holder.add_child(_bq_model)
	_bq_name = Label.new()
	_bq_name.position = Vector2(PAD, PAD + 164)
	_bq_name.size = Vector2(104, 16)
	_bq_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_bq_name.clip_text = true
	_bq_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_bq_name.add_theme_color_override("font_color", Color("#a8304a"))
	p.add_child(_bq_name)
	_bq_price = Label.new()
	_bq_price.position = Vector2(PAD, PAD + 180)
	_bq_price.size = Vector2(104, 16)
	_bq_price.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_bq_price.add_theme_font_size_override("font_size", Prefs.fs(9))
	_bq_price.add_theme_color_override("font_color", Color("#5a4e5e"))
	p.add_child(_bq_price)
	var row := HBoxContainer.new()
	row.position = Vector2(PAD, PAD + 200)
	row.custom_minimum_size.x = 104
	row.add_theme_constant_override("separation", 4)
	p.add_child(row)
	var turn := _text_button("หมุน", func():
		var order := ["south", "west", "north", "east"]
		_bq_model.set_motion(order[(order.find(_bq_model.dir) + 1) % 4], false))
	var back := _text_button("ชุดเดิม", func(): _bq_reset(); _sync_boutique())
	for b in [turn, back]:
		b.theme_type_variation = "SmallButton"
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(b)
	_bq_buy = _text_button("", _bq_act)
	_bq_buy.theme_type_variation = "SmallButton"
	_bq_buy.position = Vector2(PAD, PAD + 232)
	_bq_buy.size = Vector2(104, 28)
	_bq_buy.add_theme_color_override("font_color", Color("#3b2d3f"))
	p.add_child(_bq_buy)

	_bq_tabs = GridContainer.new()
	_bq_tabs.columns = 3
	_bq_tabs.position = Vector2(136, PAD + 20)
	_bq_tabs.add_theme_constant_override("h_separation", 4)
	_bq_tabs.add_theme_constant_override("v_separation", 4)
	p.add_child(_bq_tabs)
	_bq_note = Label.new()
	_bq_note.position = Vector2(136, PAD + 76)
	_bq_note.size = Vector2(198, 14)
	_bq_note.clip_text = true
	_bq_note.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_bq_note.add_theme_font_size_override("font_size", Prefs.fs(8))
	_bq_note.add_theme_color_override("font_color", Color("#8a7f88"))
	p.add_child(_bq_note)
	_bq_scroll = ScrollContainer.new()
	_bq_scroll.position = Vector2(134, PAD + 94)
	_bq_scroll.size = Vector2(356 - 134 - PAD + 6, 318 - PAD * 2 - 94 - 4)
	_bq_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(_bq_scroll)
	TouchScroll.attach(_bq_scroll)
	_bq_grid = GridContainer.new()
	_bq_grid.columns = 3
	_bq_grid.add_theme_constant_override("h_separation", 3)
	_bq_grid.add_theme_constant_override("v_separation", 3)
	_bq_scroll.add_child(_bq_grid)
	return p

## mode: "shop" (every style, no hair), "vip" (the gold styles, hair too) or "salon" (hair styles and colours)
func open_boutique(mode: String) -> void:
	close_emotes()
	wardrobe.visible = false
	map_panel.visible = false
	sheet.visible = false
	_bq_mode = mode
	_bq_title.text = {"shop": "ร้านเสื้อผ้า · ลองก่อนซื้อ", "vip": "บูติก VIP", "salon": "ร้านทำผม · ลองก่อนทำ",
		"swim": "ร้านชุดว่ายน้ำ · ลองก่อนซื้อ"}[mode]
	var tabs := _bq_tab_list()
	_bq_tab = tabs[0][0] if not tabs.is_empty() else ""
	WebInput.state("%s / %s" % [main.zone, _bq_title.text])
	_bq_reset()
	if not boutique.visible:
		Sfx.play("open", -4.0)
	boutique.visible = true
	_bq_scroll.scroll_vertical = 0
	_bq_model.set_motion("south", false)
	_sync_boutique()

func _bq_reset() -> void:
	_bq_try = main.player.outfit.duplicate()
	_bq_tint = main.player.hair_tint
	_bq_pick = ""

func _bq_tab_list() -> Array:
	match _bq_mode:
		"salon": return [["hair", "ทรงผม"], ["tint", "สีผม"]]
		"swim": return [["swim", "ชุดว่ายน้ำ"]]
		"vip": return Game.shop_tiers("gold", ["hair"] + BQ_SLOTS).map(func(t): return [t, Game.STYLE_TH[t]])
	return Game.shop_tiers("coins", BQ_SLOTS).map(func(t): return [t, Game.STYLE_TH[t]])

## what this shop sells: the clothes shop and the salon for coins, the VIP boutique for gold (as the team set it)
func _bq_cur() -> String:
	return "gold" if _bq_mode == "vip" else "coins"

## the pieces in the open tab, cheapest first
func _bq_items() -> Array:
	var sex: String = main.player.sex
	var out: Array = []
	if _bq_tab == "hair":
		# the salon: hairstyles sold for coins, and any the player already has (to wear again)
		out = Catalog.items[sex]["hair"].filter(func(id): return Game.owns(id) or Game.item_price(id).cur == "coins")
	elif _bq_tab == "swim":
		out = Game.SWIM_SHOP[sex].duplicate()     # the port's swim shop: swimwear, sold nowhere else
	elif _bq_tab != "":
		var slots: Array = (["hair"] + BQ_SLOTS) if _bq_mode == "vip" else BQ_SLOTS
		for sl in slots:
			for id in Catalog.items[sex][sl]:
				if Game.style_of(id) == _bq_tab and Game.item_price(id).cur == _bq_cur() and not id in Game.SWIM_SHOP[sex]:
					out.append(id)
	out.sort_custom(func(a, b):
		var pa := Game.item_price(a)
		var pb := Game.item_price(b)
		var va: int = pa.amount
		var vb: int = pb.amount
		return va < vb if va != vb else a < b)
	return out

func _sync_boutique() -> void:
	if _bq_pending:
		return
	_bq_pending = true
	_sync_boutique_now.call_deferred()   # rebuilt one step later: the tapped tile is not freed while it handles its touch

func _sync_boutique_now() -> void:
	_bq_pending = false
	if not boutique.visible:
		return
	var pl: Avatar = main.player
	_bq_model.setup(pl.sex, _bq_try, "", _bq_tint, pl.top_tint)
	_bq_model.refresh()
	(_bq_model.get_parent() as Control).scale = Vector2.ONE * _bq_model.fit_scale(BQ_STAGE_W)   # spread wings stay on the stage
	for c in _bq_tabs.get_children():
		_bq_tabs.remove_child(c)       # out of the grid now, so it is measured with the new tabs only
		c.queue_free()
	for t in _bq_tab_list():
		var key: String = t[0]
		var b := _text_button(t[1], func(): _bq_tab = key; _bq_scroll.scroll_vertical = 0; _sync_boutique())
		b.theme_type_variation = "SmallButton"
		b.custom_minimum_size = Vector2(62, 0)
		if key == _bq_tab:
			_pill_on(b)
		_bq_tabs.add_child(b)
	if _bq_unbought() > 0:
		_bq_note.text = "ชิ้นที่ยังไม่ได้ซื้อบนหุ่น จะยังไม่ถูกใส่ (%d ชิ้น)" % _bq_unbought()
	elif _bq_mode == "salon":
		_bq_note.text = "แตะเพื่อลองบนตัวละคร · สีผม %d เหรียญ" % Game.TINT_PRICE
	elif _bq_mode == "vip":
		_bq_note.text = "ชุดพรีเมียม ราคาเป็นโกลด์ · มี %s โกลด์" % Game.comma(Game.gold)
	elif _bq_mode == "swim":
		_bq_note.text = "ใส่เสื้อและท่อนล่างชุดว่ายน้ำ ถึงขึ้นเรือไปเกาะได้"
	else:
		_bq_note.text = "แตะเพื่อลองบนตัวละคร · ราคาเป็นเหรียญ"
	_bq_place()
	for c in _bq_grid.get_children():
		c.queue_free()
	if _bq_tab == "tint":
		for i in Catalog.HAIR_TINTS.size():
			_bq_grid.add_child(_bq_tint_tile(i))
	else:
		var lst := _bq_items()
		if lst.is_empty():
			var l := Label.new()
			l.text = "ยังไม่มีชุดวางขายในร้านนี้" if _bq_tab == "" else "ยังไม่มีแบบนี้สำหรับตัวละคร%s" % ("ชาย" if pl.sex == "male" else "หญิง")
			l.add_theme_color_override("font_color", Color("#8a7f88"))
			_bq_grid.add_child(l)
		for id in lst:
			_bq_grid.add_child(_bq_item_tile(id))
	_bq_sync_action()

## the note and the pieces go under the tabs, however many rows of tabs there are: the clothes shop has seven
## (three rows), the salon and the VIP boutique one row. Bigger text takes a column less rather than running past
## the window's right side.
func _bq_place() -> void:
	var tabs: Array = _bq_tabs.get_children()
	if tabs.is_empty():
		return
	var room := _bq_scroll.position.x + _bq_scroll.size.x - _bq_tabs.position.x   # as wide as the pieces under it
	var sep := float(_bq_tabs.get_theme_constant("h_separation"))
	var cols := mini(3, tabs.size())
	while cols > 1:
		var need := (cols - 1) * sep
		for c in cols:
			var w := 0.0
			for i in range(c, tabs.size(), cols):
				w = maxf(w, tabs[i].get_combined_minimum_size().x)
			need += w
		if need <= room:
			break
		cols -= 1
	_bq_tabs.columns = cols
	var h := 0.0
	for b in tabs:
		h = maxf(h, b.get_combined_minimum_size().y)
	var rows := ceili(tabs.size() / float(cols))
	var bottom := _bq_tabs.position.y + rows * h + (rows - 1) * float(_bq_tabs.get_theme_constant("v_separation"))
	_bq_tabs.size = Vector2.ZERO       # shrinks back to its rows (it stayed as big as the biggest set of tabs)
	var nh := maxf(14.0, _bq_note.get_combined_minimum_size().y)
	_bq_note.size = Vector2(_bq_note.size.x, nh)   # one line: an earlier text can have left it taller
	_bq_note.position.y = bottom + 3
	_bq_scroll.position.y = bottom + 3 + nh + 3
	_bq_scroll.size.y = boutique.size.y - PAD - 4 - _bq_scroll.position.y

const PICKED_ICON := 28         # px wide: the icon of the picked tile in a shop / salon / checkpoint grid (others 38)
func _bq_tile_base(icon: Texture2D, picked: bool, cb: Callable) -> Button:
	var c := _tile(icon, cb, "", true)
	c.custom_minimum_size = Vector2(62, 66)
	# the picked one's icon is drawn smaller (and its tile darker): it stands out from the rest at a glance
	c.add_theme_constant_override("icon_max_width", PICKED_ICON if picked else 38)
	c.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	c.vertical_icon_alignment = VERTICAL_ALIGNMENT_CENTER
	# the icon sits in the top part, clear of the tile's frame; the price goes underneath
	var box := _tile_box(Color.WHITE, 0)
	box.content_margin_top = 4
	box.content_margin_bottom = 18
	var dn := _tile_box(Color(0.86, 0.8, 0.86), 1)
	dn.content_margin_top = 5
	dn.content_margin_bottom = 17
	for st in ["normal", "hover", "focus", "disabled"]:
		c.add_theme_stylebox_override(st, box)
	c.add_theme_stylebox_override("pressed", dn)
	c.add_theme_stylebox_override("hover_pressed", dn)
	c.add_theme_constant_override("h_separation", 0)
	c.set_pressed_no_signal(picked)
	return c

func _bq_tag(c: Button, text: String, color: String) -> void:
	var l := _outlined(Label.new(), 8, color)
	l.text = text
	l.position = Vector2(4, 47)
	l.size = Vector2(54, 14)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(l)

func _bq_item_tile(id: String) -> Button:
	var sex: String = main.player.sex
	var c := _bq_tile_base(_x2(clothes_icon_worn(id, sex, _bq_tint, main.player.top_tint)), id == _bq_pick, func(): _bq_try_on(id))
	c.tooltip_text = Catalog.item_name(id)
	if Game.owns(id):
		var on: bool = main.player.outfit.get(Catalog.slot_of(id), "") == id
		_bq_tag(c, "ใส่อยู่" if on else "มีแล้ว", "#7be0a8")
	elif Game.is_premium(id):
		_bq_tag(c, "%s โกลด์" % Game.comma(Game.item_price(id).amount), "#ffc94a")
	else:
		_bq_tag(c, Game.comma(Game.item_price(id).amount), "#ffe066")      # coins: the number alone fits the tile
	return c

func _bq_tint_tile(i: int) -> Button:
	var key := "tint:%d" % i
	var c := _bq_tile_base(_x2(_x2(Catalog.ui("ui_swatch_normal"))), key == _bq_pick, func(): _bq_try_tint(i))
	c.add_theme_color_override("icon_normal_color", Catalog.HAIR_TINTS[i] if i > 0 else Color("#b08060"))
	c.add_theme_color_override("icon_pressed_color", Catalog.HAIR_TINTS[i] if i > 0 else Color("#b08060"))
	c.add_theme_color_override("icon_hover_color", Catalog.HAIR_TINTS[i] if i > 0 else Color("#b08060"))
	c.add_theme_color_override("icon_hover_pressed_color", Catalog.HAIR_TINTS[i] if i > 0 else Color("#b08060"))
	if i in Game.tints:
		_bq_tag(c, "ใช้อยู่" if Catalog.HAIR_TINTS.find(main.player.hair_tint) == i else "มีแล้ว", "#7be0a8")
	else:
		_bq_tag(c, Game.comma(Game.TINT_PRICE), "#ffe066")
	return c

## a round pill shown as the chosen one: pink, with dark pink text
func _pill_on(b: Button) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#ffb3c6")
	sb.border_color = Color("#a8304a")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(11)
	sb.anti_aliasing = false
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 3
	sb.content_margin_bottom = 4
	for st in ["normal", "hover", "pressed", "hover_pressed"]:
		b.add_theme_stylebox_override(st, sb)
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_hover_pressed_color"]:
		b.add_theme_color_override(k, Color("#a8304a"))

func _price_short(id: String) -> String:
	return _price_text(id)

func _bq_try_on(id: String) -> void:
	var slot := Catalog.slot_of(id)
	if _bq_pick == id and slot in Catalog.OPTIONAL and _bq_try.get(slot, "") == id:
		_bq_try.erase(slot)            # tap it again: take it off the model
		_bq_pick = ""
	else:
		_bq_try[slot] = id
		_bq_pick = id
	Sfx.play("wear", -6.0)
	_sync_boutique()

func _bq_try_tint(i: int) -> void:
	_bq_tint = Catalog.HAIR_TINTS[i]
	_bq_pick = "tint:%d" % i
	Sfx.play("wear", -6.0)
	_sync_boutique()

## name, price and the big button for the piece on the model
func _bq_sync_action() -> void:
	var pl: Avatar = main.player
	_bq_buy.disabled = false
	if _bq_pick == "":
		_bq_name.text = "แตะชิ้นที่อยากลอง"
		_bq_price.text = "เสน่ห์ตอนนี้ %d" % Game.charm()
		_bq_buy.text = "เลือกก่อนนะ"
		_bq_buy.disabled = true
		return
	if _bq_pick.begins_with("tint:"):
		var i := int(_bq_pick.trim_prefix("tint:"))
		_bq_name.text = "สีผมแบบที่ %d" % (i + 1)
		if i in Game.tints:
			var on: bool = Catalog.HAIR_TINTS.find(pl.hair_tint) == i
			_bq_price.text = "มีแล้ว"
			_bq_buy.text = "ใส่ตามที่ลอง" if _bq_differs() else ("ใช้อยู่" if on else "ใช้สีนี้")
			_bq_buy.disabled = on and not _bq_differs()
		else:
			_bq_price.text = "%d เหรียญ" % Game.TINT_PRICE
			_bq_buy.text = "ซื้อและใช้"
			_bq_buy.disabled = not Game.can_pay("coins", Game.TINT_PRICE)
		return
	var id := _bq_pick
	var slot := Catalog.slot_of(id)
	_bq_name.text = Catalog.item_name(id)
	var tier: String = Game.STYLE_TH[Game.style_of(id)]
	if Game.owns(id):
		var on: bool = pl.outfit.get(slot, "") == id
		_bq_price.text = "%s · เสน่ห์ +%d" % [tier, Game.item_fashion(id)]
		if on and _bq_differs():
			_bq_buy.text = "ใส่ตามที่ลอง"
		elif on and slot in Catalog.OPTIONAL:
			_bq_buy.text = "ถอดออก"
		else:
			_bq_buy.text = "ใส่อยู่" if on else "ใส่ชุดนี้"
			_bq_buy.disabled = on
	else:
		var p := Game.item_price(id)
		_bq_price.text = "%s · เสน่ห์ +%d" % [_price_short(id), Game.item_fashion(id)]
		if p.cur == "gold" and not Game.can_pay("gold", p.amount):
			_bq_buy.text = "เติมโกลด์"          # not enough gold: the button opens the top-up window
		else:
			_bq_buy.text = "ซื้อและใส่"
			_bq_buy.disabled = p.cur == "none" or not Game.can_pay(p.cur, p.amount)

func _bq_act() -> void:
	var pl: Avatar = main.player
	if _bq_pick == "":
		return
	if _bq_pick.begins_with("tint:"):
		var i := int(_bq_pick.trim_prefix("tint:"))
		if not i in Game.tints:
			Game.buy_tint(i)
		if not i in Game.tints:
			return
	else:
		var id := _bq_pick
		var slot := Catalog.slot_of(id)
		if not Game.owns(id) and Game.is_premium(id) and not Game.can_pay("gold", Game.item_price(id).amount):
			open_topup()
			return
		if Game.owns(id) and pl.outfit.get(slot, "") == id and slot in Catalog.OPTIONAL and not _bq_differs():
			pl.outfit.erase(slot)          # worn and nothing else changed: the button takes it off
			_bq_try.erase(slot)
			_bq_after_wear()
			return
		if not Game.owns(id) and not Game.buy_clothes(id):
			return
	_bq_wear_tried()
	_bq_after_wear()

## everything on the model that the player owns goes on together (hair, top, hat... and the hair colour);
## pieces not bought yet stay on the model only
func _bq_wear_tried() -> void:
	var pl: Avatar = main.player
	for slot in Catalog.SLOTS:
		var id: String = _bq_try.get(slot, "")
		if id == "":
			if slot in Catalog.OPTIONAL:
				pl.outfit.erase(slot)
		elif Game.owns(id):
			pl.outfit[slot] = id
	var ti := Catalog.HAIR_TINTS.find(_bq_tint)
	if ti in Game.tints:
		pl.hair_tint = _bq_tint

## the model wears something the player owns but does not have on yet
func _bq_differs() -> bool:
	var pl: Avatar = main.player
	for slot in Catalog.SLOTS:
		var id: String = _bq_try.get(slot, "")
		if id != pl.outfit.get(slot, "") and (id == "" or Game.owns(id)) and not (id == "" and not slot in Catalog.OPTIONAL):
			return true
	var ti := Catalog.HAIR_TINTS.find(_bq_tint)
	return ti in Game.tints and _bq_tint != pl.hair_tint

## pieces on the model that are not bought yet (they will not go on)
func _bq_unbought() -> int:
	var n := 0
	for slot in _bq_try:
		var id: String = _bq_try[slot]
		if id != "" and id != _bq_pick and not Game.owns(id):
			n += 1
	return n

func _bq_after_wear() -> void:
	main.player.refresh()
	Sfx.play("wear")
	main.save_player()
	refresh_money()
	_sync_boutique()

# ================================================================ bank
## The bank: balance card on top (in the bank / in the wallet), then tabs: deposit, withdraw, packs, history
var _bank_tab := "dep"
var _bank_cur := "coins"
var _bank_amt := 0
var _bank_busy := false
var _bank_hist: Array = []
var _bank_amt_lbl: Label
var _bank_go: Button
var _bank_fee_lbl: Label

func open_bank() -> void:
	_bank_amt = 0
	_bank_hist = Game.bank_history
	open_sheet("ธนาคาร", _build_bank)
	if _bank_tab == "stock":
		_stock_load()
	_bank_hist = await Net.bank_fetch()
	refresh_sheet()

func _bank_card(box: Control) -> void:
	var card := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#ffe9f0")
	sb.border_color = Color("#e7a3bb")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 6
	sb.content_margin_bottom = 6
	card.add_theme_stylebox_override("panel", sb)
	card.custom_minimum_size.x = 290
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	card.add_child(v)
	var t := Label.new()
	t.text = "ยอดเงินฝากรวมในธนาคาร"
	t.add_theme_color_override("font_color", Color("#a8304a"))
	v.add_child(t)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	v.add_child(h)
	for pair in [["ui_icon_coin_normal", Game.bank_coins]]:
		var ic := TextureRect.new()
		ic.texture = Catalog.ui(pair[0])
		ic.custom_minimum_size = Vector2(24, 24)
		ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		h.add_child(ic)
		var n := Label.new()
		n.text = Game.comma(pair[1])
		n.add_theme_font_size_override("font_size", 18)
		n.add_theme_color_override("font_color", Color("#3a3040"))
		n.custom_minimum_size.x = 110
		h.add_child(n)
	var w := Label.new()
	w.text = "ในกระเป๋า:  %s เหรียญ" % Game.comma(Game.coins)
	w.add_theme_color_override("font_color", Color("#6b5a6e"))
	v.add_child(w)
	if not Game.bank_outbox.is_empty():
		var s2 := Label.new()
		s2.text = "กำลังบันทึกยอดฝากกับธนาคาร..."
		s2.add_theme_color_override("font_color", Color("#2f8a6e"))
		v.add_child(s2)
	box.add_child(card)

func _bank_tabs(box: Control) -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 4)
	var tabs := [["dep", "ฝาก"], ["wd", "ถอน"], ["pack", "บัตร"], ["log", "ประวัติ"]]
	if Game.is_open("stocks"):
		tabs.append(["stock", "หุ้น"])
	for tb in tabs:
		var k: String = tb[0]
		var b := Button.new()
		b.text = tb[1]
		b.toggle_mode = true
		b.button_pressed = _bank_tab == k
		b.focus_mode = Control.FOCUS_NONE
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.custom_minimum_size.y = 34
		b.pressed.connect(func():
			_bank_tab = k; _bank_amt = 0; Sfx.play("menu", -6.0); refresh_sheet()
			if k == "stock":
				_stock_load())
		_bank_mark(b, _bank_tab == k)
		h.add_child(b)
	box.add_child(h)

## the chosen tab / money stands out: dark rose text on a pink tint, the others plain
func _bank_mark(b: Button, on: bool) -> void:
	if on:
		b.self_modulate = Color(1.0, 0.82, 0.9)
		for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
			b.add_theme_color_override(k, Color("#a8304a"))
	else:
		b.self_modulate = Color(0.92, 0.92, 0.92)

func _bank_max() -> int:
	if _bank_tab == "dep":
		return Game.coins
	return Game.bank_coins

## the amount line, the fee and the big button change without rebuilding the panel (typing keeps going)
func _bank_update() -> void:
	_bank_amt = clampi(_bank_amt, 0, _bank_max())
	var unit := "เหรียญ"
	if _bank_amt_lbl:
		_bank_amt_lbl.text = "%s %s" % [Game.comma(_bank_amt), unit]
	if _bank_fee_lbl:
		var f := Game.bank_fee(_bank_amt, 0).x
		_bank_fee_lbl.text = "ค่าธรรมเนียมถอน 1%%: %s %s  ·  ได้รับ %s %s" % [Game.comma(f), unit, Game.comma(maxi(0, _bank_amt - f)), unit]
	if _bank_go:
		_bank_go.disabled = _bank_amt <= 0 or _bank_busy
		_bank_go.text = ("ฝากเข้าธนาคาร" if _bank_tab == "dep" else "ถอนเงิน") + ("" if _bank_amt <= 0 else "  %s %s" % [Game.comma(_bank_amt), unit])

func _bank_move(box: Control) -> void:
	_note(box, ("มีในกระเป๋า %s" if _bank_tab == "dep" else "มีในธนาคาร %s") % Game.comma(_bank_max()))
	# how much: the amount, quick chips, or type it
	var amt := Label.new()
	amt.add_theme_font_size_override("font_size", 20)
	amt.add_theme_color_override("font_color", Color("#3a3040"))
	amt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(amt)
	_bank_amt_lbl = amt
	var chips := HFlowContainer.new()
	chips.add_theme_constant_override("h_separation", 4)
	chips.add_theme_constant_override("v_separation", 4)
	var steps := [100, 1000, 10000, 100000]
	for st in steps:
		var n: int = st
		var b := Button.new()
		b.text = "+" + Game.comma(n)
		b.theme_type_variation = "SmallButton"
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): _bank_amt += n; _bank_update())
		chips.add_child(b)
	for extra in [["ทั้งหมด", -1], ["ล้าง", 0]]:
		var v: int = extra[1]
		var b := Button.new()
		b.text = extra[0]
		b.theme_type_variation = "SmallButton"
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): _bank_amt = _bank_max() if v < 0 else 0; _bank_update())
		chips.add_child(b)
	box.add_child(chips)
	var le := LineEdit.new()
	le.placeholder_text = "หรือพิมพ์จำนวน"
	le.max_length = 10
	le.virtual_keyboard_type = LineEdit.KEYBOARD_TYPE_NUMBER
	le.text_changed.connect(func(t: String):
		var digits := ""
		for ch in t:
			if ch >= "0" and ch <= "9":
				digits += ch
		_bank_amt = int(digits) if digits != "" else 0
		_bank_update())
	WebInput.attach(le, "bank_amt")
	box.add_child(le)
	if _bank_tab == "wd":
		var fee := Label.new()
		fee.add_theme_color_override("font_color", Color("#8a6a3a"))
		fee.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		fee.custom_minimum_size.x = 290
		box.add_child(fee)
		_bank_fee_lbl = fee
	var go := Button.new()
	go.custom_minimum_size = Vector2(0, 42)
	go.focus_mode = Control.FOCUS_NONE
	go.pressed.connect(_bank_do)
	box.add_child(go)
	_bank_go = go
	_bank_update()
	if _bank_tab == "dep":
		_note(box, "ฝากฟรี ไม่มีค่าธรรมเนียม เงินในธนาคารไม่หายแม้เป็นลม ติดคุก หรือเปลี่ยนเครื่อง", "#2f8a6e")

func _bank_do() -> void:
	if _bank_busy or _bank_amt <= 0:
		return
	var c := _bank_amt
	var g := 0
	_bank_busy = true
	_bank_update()
	var ok: bool
	if _bank_tab == "dep":
		ok = await Game.bank_deposit(c, g)
	else:
		ok = await Game.bank_withdraw(c, g)
	_bank_busy = false
	if ok:
		_bank_amt = 0
		_bank_hist = await Net.bank_fetch()
	refresh_sheet()

func _bank_packs(box: Control) -> void:
	_header(box, "บัตร")
	_vip_card_row(box)

func _bank_log(box: Control) -> void:
	if _bank_hist.is_empty():
		_note(box, "ยังไม่มีรายการฝากถอน")
		return
	for e in _bank_hist:
		var into: bool = str(e.get("kind", "")) == "in"
		var c := int(e.get("coins", 0))
		var g := int(e.get("gold", 0))
		var fc := int(e.get("fee_coins", 0))
		var fg := int(e.get("fee_gold", 0))
		var parts := []
		if c > 0 or fc > 0:
			parts.append("%s%s เหรียญ" % ["+" if into else "-", Game.comma(c + fc)])
		if g > 0 or fg > 0:
			parts.append("%s%s โกลด์" % ["+" if into else "-", Game.comma(g + fg)])
		var when := Time.get_datetime_string_from_unix_time(int(float(e.get("at", 0)) / 1000.0) + _tz_offset(), true).substr(5, 11).replace("T", " ")
		var fee_t := ""
		if fc > 0 or fg > 0:
			fee_t = "  (ค่าธรรมเนียม %s)" % (("%s เหรียญ" % Game.comma(fc)) if fc > 0 else ("%s โกลด์" % Game.comma(fg)))
		var l := Label.new()
		l.text = "%s  %s  %s%s" % [when, "ฝาก" if into else "ถอน", "  ".join(parts), fee_t]
		l.add_theme_color_override("font_color", Color("#2f8a6e") if into else Color("#a8304a"))
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 290
		box.add_child(l)

func _tz_offset() -> int:
	return int(Time.get_time_zone_from_system().get("bias", 0)) * 60

func _build_bank(box: Control) -> void:
	_bank_amt_lbl = null
	_bank_go = null
	_bank_fee_lbl = null
	_bank_card(box)
	_bank_tabs(box)
	match _bank_tab:
		"dep", "wd":
			_bank_move(box)
		"pack":
			_bank_packs(box)
		"log":
			_bank_log(box)
		"stock":
			_build_stocks(box)

# ---------------------------------------------------------------- the stock market (a tab of the bank)
## One market for the whole city, run by the server: every 5 minutes each company's price takes a step, news moves
## one now and then. Buying and selling happen at the price on screen (the server refuses a price it no longer has:
## the window then loads the new one), 1% fee each way, at most STOCK_MAX shares of a company.
var _stock := {}                # the market as last read (Net.stocks_fetch)
var _stock_pick := ""           # the company whose buy / sell row is open
var _stock_n := 1
var _stock_busy := false
var _stock_loading := false
var _stock_clock: Label

var _stock_try_at := 0.0
func _stock_load() -> void:
	if _stock_loading or not Net.online():
		return
	_stock_loading = true
	_stock_try_at = Net.now()
	var d := await Net.stocks_fetch()
	_stock_loading = false
	if not d.is_empty():
		_stock = d
		_stock["got_at"] = Net.now()
	if sheet.visible and _bank_tab == "stock":
		refresh_sheet()

## seconds to the next price move (by the server's clock)
func _stock_left() -> int:
	if _stock.is_empty():
		return 0
	var srv_now := float(_stock.get("now", 0)) / 1000.0 + (Net.now() - float(_stock.get("got_at", Net.now())))
	return maxi(0, int(ceil(float(_stock.get("next", 0)) / 1000.0 - srv_now)))

func _stock_tick(_delta: float) -> void:
	if not (sheet.visible and _bank_tab == "stock" and _sheet_title.text == "ธนาคาร") or _stock.is_empty():
		return
	var left := _stock_left()
	if is_instance_valid(_stock_clock):
		_stock_clock.text = "ราคาขยับทุก 5 นาที  รอบถัดไปอีก %d:%02d" % [left / 60, left % 60]
	# the next move is due: read the market again (not more than every 3 s, should the server not answer)
	if left <= 0 and not _stock_loading and not _stock_busy and Net.now() - _stock_try_at > 3.0:
		_stock_load()

func _build_stocks(box: Control) -> void:
	_stock_clock = null
	if not Net.online():
		_note(box, "ตลาดหุ้นต้องเชื่อมต่อเซิร์ฟเวอร์ (เข้าสู่ระบบก่อนนะ)", "#a8304a")
		return
	if _stock.is_empty():
		_note(box, "กำลังโหลดราคาหุ้น...")
		_stock_load()
		return
	if not bool(_stock.get("open", false)):
		_note(box, "ตลาดหุ้นเปิด 1 ม.ค. 2027")
		return
	_stock_clock = Label.new()
	_stock_clock.add_theme_color_override("font_color", Color("#2f8a6e"))
	box.add_child(_stock_clock)
	_stock_tick(0.0)
	var px: Dictionary = _stock.get("px", {})
	# what I hold, all together
	var worth := 0
	var cost := 0
	for c in Game.STOCKS:
		var n := Game.stock_held(c.sym)
		if n > 0 and px.has(c.sym):
			worth += Game.stock_sell_gets(int(px[c.sym]), n)
			cost += int(Game.stocks[c.sym].get("cost", 0))
	if cost > 0:
		var pl := worth - cost
		_note(box, "หุ้นที่ถือ ขายตอนนี้ได้ %s เหรียญ (ลงทุน %s  %s%s)" % [Game.comma(worth), Game.comma(cost), "กำไร +" if pl >= 0 else "ขาดทุน -", Game.comma(absi(pl))],
			"#2f8a6e" if pl >= 0 else "#a8304a")
	else:
		_note(box, "ซื้อตอนราคาต่ำ ขายตอนราคาสูง ราคาขึ้นลงตามโชคและข่าว ค่าธรรมเนียม %d%% ทั้งซื้อและขาย (อย่างน้อย 1 เหรียญ)" % Game.STOCK_FEE_PCT)
	for c in Game.STOCKS:
		if px.has(c.sym):
			_stock_card(box, c, int(px[c.sym]))
	var news: Array = _stock.get("news", [])
	if not news.is_empty():
		_header(box, "ข่าวตลาด")
		for nw in news:
			var t := Time.get_datetime_dict_from_unix_time(int(float(nw.get("at", 0)) / 1000.0) + 7 * 3600)
			_note(box, "%02d:%02d  %s" % [t.hour, t.minute, str(nw.get("text", ""))], "#2f8a6e" if nw.get("up", false) else "#a8304a")

func _stock_card(box: Control, c: Dictionary, p: int) -> void:
	var sym: String = c.sym
	var hist: Array = _stock.get("h", {}).get(sym, [])
	var first := int(hist[0]) if not hist.is_empty() else p
	var ch := (p - first) * 100.0 / maxf(1.0, first)
	var card := PanelContainer.new()
	card.name = "stock_" + sym
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#fff7fa")
	sb.border_color = Color("#e7a3bb") if sym == _stock_pick else Color("#efd3dd")
	sb.set_border_width_all(2 if sym == _stock_pick else 1)
	sb.set_corner_radius_all(8)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	card.add_theme_stylebox_override("panel", sb)
	card.custom_minimum_size.x = 290
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	card.add_child(v)
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 6)
	v.add_child(top)
	var ic := TextureRect.new()
	ic.texture = Catalog.ui(c.icon)
	ic.custom_minimum_size = Vector2(32, 32)
	ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	top.add_child(ic)
	var name := Label.new()
	name.text = "%s\n%s เหรียญ  %s%.1f%% (8 ชม.)" % [c.name, Game.satang_text(p), "+" if ch >= 0 else "", ch]
	name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name.add_theme_color_override("font_color", Color("#3a3040"))
	top.add_child(name)
	top.add_child(_stock_chart(hist, ch >= 0))
	var held := Game.stock_held(sym)
	var line := HBoxContainer.new()
	line.add_theme_constant_override("separation", 4)
	v.add_child(line)
	var hl := Label.new()
	hl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if held > 0:
		var gets := Game.stock_sell_gets(p, held)
		var hc := int(Game.stocks[sym].get("cost", 0))
		hl.text = "ถือ %s หุ้น  ทุน %s  ขายได้ %s" % [Game.comma(held), Game.comma(hc), Game.comma(gets)]
		hl.add_theme_color_override("font_color", Color("#2f8a6e") if gets >= hc else Color("#a8304a"))
	else:
		hl.text = "ยังไม่มีหุ้นตัวนี้"
		hl.add_theme_color_override("font_color", Color("#8a7a8e"))
	line.add_child(hl)
	var tb := Button.new()
	tb.text = "ปิด" if sym == _stock_pick else "ซื้อ / ขาย"
	tb.theme_type_variation = "SmallButton"
	tb.focus_mode = Control.FOCUS_NONE
	tb.custom_minimum_size.y = 32
	tb.pressed.connect(func():
		_stock_pick = "" if _stock_pick == sym else sym
		_stock_n = 1
		Sfx.play("menu", -6.0)
		sheet_show("stock_" + sym, false)
		refresh_sheet())
	line.add_child(tb)
	if sym == _stock_pick:
		_stock_trade(v, sym, p, held)
	box.add_child(card)

## the price line of the last hours (the market's own numbers, drawn as a plain line)
func _stock_chart(hist: Array, up: bool) -> Control:
	var w := 76.0
	var h := 30.0
	var c := Control.new()
	c.custom_minimum_size = Vector2(w, h)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if hist.size() < 2:
		return c
	var lo := float(hist.min())
	var hi := float(hist.max())
	var span := maxf(1.0, hi - lo)
	var line := Line2D.new()
	line.width = 1.5
	line.default_color = Color("#2f8a6e") if up else Color("#c0405a")
	line.antialiased = false
	for i in hist.size():
		line.add_point(Vector2(i * w / (hist.size() - 1), 2.0 + (h - 4.0) * (1.0 - (float(hist[i]) - lo) / span)))
	c.add_child(line)
	return c

func _stock_trade(v: Control, sym: String, p: int, held: int) -> void:
	var max_buy := mini(Game.STOCK_MAX - held, Game.coins * 100 / maxi(1, p + p * Game.STOCK_FEE_PCT / 100 + 1))
	var chips := HFlowContainer.new()
	chips.add_theme_constant_override("h_separation", 4)
	chips.add_theme_constant_override("v_separation", 4)
	v.add_child(chips)
	var amt := Label.new()
	amt.text = "จำนวน %s หุ้น" % Game.comma(_stock_n)
	amt.custom_minimum_size.x = 266
	amt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	amt.add_theme_font_size_override("font_size", Prefs.fs(16))
	amt.add_theme_color_override("font_color", Color("#3a3040"))
	chips.add_child(amt)
	for st in [["-100", -100], ["-10", -10], ["-1", -1], ["+1", 1], ["+10", 10], ["+100", 100]]:
		chips.add_child(_stock_chip(st[0], st[1]))
	var go := HBoxContainer.new()
	go.add_theme_constant_override("separation", 4)
	v.add_child(go)
	var cost := Game.stock_buy_cost(p, _stock_n)
	var gets := Game.stock_sell_gets(p, mini(_stock_n, held))
	var bb := Button.new()
	bb.text = "ซื้อ %s เหรียญ" % Game.comma(cost)
	bb.disabled = _stock_busy or _stock_n > Game.STOCK_MAX - held or cost > Game.coins
	bb.custom_minimum_size = Vector2(0, 36)
	bb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bb.focus_mode = Control.FOCUS_NONE
	bb.pressed.connect(_stock_do.bind("stock_buy", sym, p))
	go.add_child(bb)
	var sbn := Button.new()
	sbn.text = "ขาย ได้ %s" % Game.comma(gets) if held >= _stock_n else "มีไม่พอขาย"
	sbn.disabled = _stock_busy or held < _stock_n
	sbn.custom_minimum_size = Vector2(0, 36)
	sbn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sbn.focus_mode = Control.FOCUS_NONE
	sbn.pressed.connect(_stock_do.bind("stock_sell", sym, p))
	go.add_child(sbn)
	var hint := Label.new()
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.custom_minimum_size.x = 270
	hint.add_theme_color_override("font_color", Color("#8a6a3a"))
	hint.text = "ซื้อได้อีก %s หุ้น (ถือได้ไม่เกิน %s)  ค่าธรรมเนียม %d%% อย่างน้อย 1 เหรียญ" % [Game.comma(maxi(0, max_buy)), Game.comma(Game.STOCK_MAX), Game.STOCK_FEE_PCT]
	v.add_child(hint)

func _stock_chip(text: String, step: int) -> Button:
	var b := Button.new()
	b.text = text
	b.theme_type_variation = "SmallButton"
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(36, 32)
	b.pressed.connect(func():
		_stock_n = clampi(_stock_n + step, 1, Game.STOCK_MAX)
		Sfx.play("tap", -10.0)
		refresh_sheet())
	return b

func _stock_do(op: String, sym: String, p: int) -> void:
	if _stock_busy:
		return
	var n := _stock_n
	_stock_busy = true
	refresh_sheet()
	var r: Dictionary = await Net.act_wait(op, {"sym": sym, "n": n, "p": p})
	_stock_busy = false
	if r.get("ok", false):
		# the server's state comes with the answer; until then show the trade (the same sums as the server's)
		var h: Dictionary = Game.stocks.get(sym, {"n": 0, "cost": 0}).duplicate()
		if op == "stock_buy":
			Game.coins -= int(r.get("paid", 0))
			Game.stocks[sym] = {"n": int(h.n) + n, "cost": int(h.cost) + int(r.get("paid", 0))}
			show_toast("ซื้อหุ้น%s %s หุ้น จ่าย %s เหรียญ" % [Game.stock_info(sym).get("name", sym), Game.comma(n), Game.comma(int(r.get("paid", 0)))])
		else:
			Game.coins += int(r.get("got", 0))
			var left := int(h.n) - n
			if left > 0:
				Game.stocks[sym] = {"n": left, "cost": int(round(float(h.cost) * left / float(h.n)))}
			else:
				Game.stocks.erase(sym)
			show_toast("ขายหุ้น%s %s หุ้น ได้ %s เหรียญ" % [Game.stock_info(sym).get("name", sym), Game.comma(n), Game.comma(int(r.get("got", 0)))])
		Sfx.play("coin")
		Game.changed.emit()
		_stock_n = 1
	elif str(r.get("err", "")) == "price":
		_stock_load()          # the price moved: the new one (the server already said so)
	refresh_sheet()

## the VIP card: 99 gold (99 baht), for life; the only way into the VIP area. Not enough gold: top up first
func _buy_vip_pass() -> void:
	if Game.vip_pass:
		return
	if not Game.can_pay("gold", Game.VIP_PASS_GOLD):
		open_topup()
		return
	if Game.pay("gold", Game.VIP_PASS_GOLD):
		Net.act("vip_pass")
		Game.vip_pass = true
		Sfx.play("reward")
		show_toast("ได้บัตรประชาชน VIP แล้ว เข้าย่าน VIP ได้ตลอดชีพ")

func _vip_card_row(box: Control) -> void:
	var btn := "มีแล้ว" if Game.vip_pass else ("ซื้อ" if Game.can_pay("gold", Game.VIP_PASS_GOLD) else "เติมโกลด์")
	_row(box, Game.item_icon("vip_pass"), "บัตรประชาชน VIP (ตลอดชีพ)\n%d โกลด์ · มีอยู่ %s โกลด์" % [Game.VIP_PASS_GOLD, Game.comma(Game.gold)],
		[[btn, _buy_vip_pass, not Game.vip_pass]])

func open_vip_gate() -> void:
	open_sheet("ย่านหรู VIP", _build_vip_gate)

func _build_vip_gate(box: Control) -> void:
	_note(box, "ย่าน VIP เข้าได้เฉพาะคนที่มีบัตรประชาชน VIP")
	_note(box, "บัตรใช้ได้ตลอดชีพ ในย่านมีบูติก VIP ขายชุดพรีเมียม (ซื้อด้วยโกลด์)")
	_vip_card_row(box)
	_row(box, null, "", [["ไปย่าน VIP", main.travel.bind("vip"), Game.vip_pass]])

# ================================================================ top-up (gold)

var _tu_info := {}         # GET /api/topup: open, bank, number, name, promptpay, rate, history
var _tu_busy := false      # a slip is with the server (it asks the slip checker; can take a few seconds)
var _tu_msg := ""
var _tu_ok := false
var _tu_copied := ""       # which line was just copied (its button says so)
var _tu_amt := -1          # the amount picked (baht = gold); 0 = another amount (a QR without one); -1 = not yet
var _tu_qr := {}           # amount -> {busy} / {err} / {payload, rows, tex}: the QR the server made for it

## gold = real money: the player transfers to the game's account and sends the slip's picture. The server checks the
## slip with the bank-slip service and adds the gold itself (1 baht = 1 gold); the game never decides the amount
func open_topup() -> void:
	if not Game.onboarded:      # a new character still at the checkpoint window: that comes first
		return
	_tu_msg = ""
	_tu_copied = ""
	if not _tu_busy:
		_tu_info = {}
		_tu_qr = {}            # made again: the team may have changed the account meanwhile
	open_sheet("เติมโกลด์", _build_topup)
	if Net.online() and not _tu_busy:
		_load_topup()

func _load_topup() -> void:
	var d: Dictionary = await Net.topup_info()
	_tu_info = d if d.get("ok", false) else {"ok": false, "open": false, "net": d.get("net", false)}
	if _tu_info.get("open", false) and not _tu_info.get("guest", false) and _tu_amt >= 0:    # the amount picked before
		_topup_qr_load(_tu_amt)
	if sheet.visible and _sheet_title.text == "เติมโกลด์":
		refresh_sheet()

func _build_topup(box: Control) -> void:
	_topup_card(box)
	if not Net.online():
		_note(box, "เติมโกลด์ได้เฉพาะตอนเล่นออนไลน์", "#a8304a")
		return
	if _tu_info.is_empty():
		_note(box, "กำลังโหลด...", "#8a7f88")
		return
	if not _tu_info.get("ok", false):
		_note(box, "โหลดไม่สำเร็จ เน็ตหลุดหรือเปล่า" if _tu_info.get("net", false) else "โหลดไม่สำเร็จ", "#a8304a")
		var again := _text_button("ลองใหม่", func(): _tu_info = {}; refresh_sheet(); _load_topup())
		again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(again)
		return
	if not _tu_info.get("open", false):
		_note(box, "ตอนนี้ยังเติมโกลด์ไม่ได้ ทีมงานกำลังเตรียมระบบ", "#a8304a")
		_note(box, "ถ้าโอนเงินไปแล้วแต่ยังไม่ได้โกลด์ แจ้งทีมงานพร้อมรูปสลิปได้ที่ ตั้งค่า > แจ้งปัญหา")
		_topup_history(box)
		return
	if _tu_info.get("guest", false):
		_note(box, "ผูกบัญชี Google ก่อนเติมโกลด์ ตัวละครและโกลด์จะได้ไม่หายถ้าล้างเบราว์เซอร์หรือเปลี่ยนเครื่อง", "#a8304a")
		var lg := _text_button("ผูกบัญชี Google", Net.link_google)
		lg.name = "TopupLink"
		lg.custom_minimum_size = Vector2(170, 34)
		lg.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(lg)
		_topup_history(box)
		return
	_header(box, "1. เลือกยอดเติม (1 บาท = 1 โกลด์)")
	var chips := HFlowContainer.new()
	chips.name = "TopupAmounts"
	chips.custom_minimum_size.x = 290
	chips.add_theme_constant_override("h_separation", 4)
	chips.add_theme_constant_override("v_separation", 4)
	var amts: Array = _tu_info.get("amounts", [])
	for a in amts + [0]:
		var n := int(a)
		var b := _text_button("ยอดอื่น" if n == 0 else "%s บาท" % Game.comma(n), _topup_amount.bind(n))
		b.theme_type_variation = "SmallButton"
		b.custom_minimum_size = Vector2(66, 32)       # a finger can hit it
		b.set_meta("baht", n)
		if n == _tu_amt:                              # the picked one in pink, like the other choices of the game
			_pill_on(b)
			b.set_meta("picked", true)
		chips.add_child(b)
	box.add_child(chips)
	_header(box, "2. สแกนจ่ายด้วยแอปธนาคาร")
	box.get_child(box.get_child_count() - 1).name = "TopupStep2"
	_topup_qr_view(box)
	_header(box, "3. จ่ายแล้ว ส่งรูปสลิป")
	box.get_child(box.get_child_count() - 1).name = "TopupStep3"
	_note(box, "แนบรูปสลิปจากแอปธนาคาร (เห็น QR บนสลิปชัดๆ) ภายใน 3 วัน ระบบตรวจกับธนาคารแล้วเพิ่มโกลด์ให้ทันที")
	if WebInput.can_pick_image():
		var b := _text_button("กำลังตรวจสลิป..." if _tu_busy else "แนบรูปสลิป", _topup_pick)
		b.name = "TopupPick"
		b.custom_minimum_size = Vector2(170, 34)
		b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		b.disabled = _tu_busy
		box.add_child(b)
	else:
		_note(box, "แนบสลิปได้เมื่อเล่นผ่านเว็บเบราว์เซอร์", "#a8304a")
	if _tu_msg != "":
		var m := Label.new()
		m.name = "TopupMsg"
		m.text = _tu_msg
		m.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		m.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		m.custom_minimum_size.x = 290
		m.add_theme_color_override("font_color", Color("#2f8a5a") if _tu_ok else Color("#a8304a"))
		box.add_child(m)
	_note(box, "สลิปปลอม สลิปของคนอื่น หรือสลิปที่ใช้ไปแล้ว ระบบไม่รับ และอาจถูกระงับบัญชี", "#8a7f88")
	_note(box, "จ่ายแล้วมีปัญหา แจ้งทีมงานพร้อมรูปสลิปได้ที่ ตั้งค่า > แจ้งปัญหา", "#8a7f88")
	var number := str(_tu_info.get("number", ""))
	if number != "":
		var bank := str(_tu_info.get("bank", ""))
		_header(box, "หรือโอนเข้าบัญชีเอง")
		_topup_copy_row(box, "%s\n%s" % [bank if bank != "" else "เลขบัญชี", number], number, "acc")
		_note(box, "โอนกี่บาทก็ได้ ได้โกลด์เท่ายอดที่โอน (เศษสตางค์ไม่นับ) แล้วส่งรูปสลิปแบบเดียวกัน", "#8a7f88")
	_topup_history(box)

func _topup_amount(n: int) -> void:
	Sfx.play("tap")
	if _tu_amt != n:
		_tu_amt = n
		_topup_qr_load(n)
	sheet_show("TopupStep2")          # the QR right in view (tapped again: back to it)
	refresh_sheet()

## ask the server for the QR of this amount (once; a failed one is asked again)
func _topup_qr_load(n: int) -> void:
	var q: Dictionary = _tu_qr.get(n, {})
	if q.has("busy") or q.has("tex"):
		return
	_tu_qr[n] = {"busy": true}
	var r: Dictionary = await Net.topup_qr(n)
	var rows = r.get("rows")
	if r.get("ok", false) and rows is Array and (rows as Array).size() >= 21:
		var img := qr_image(rows, 1)
		_tu_qr[n] = {"payload": str(r.get("payload", "")), "rows": rows, "tex": ImageTexture.create_from_image(img)}
	else:
		_tu_qr[n] = {"err": str(r.get("msg", "สร้าง QR ไม่สำเร็จ"))}
		var code := str(r.get("code", ""))
		if code == "closed":
			_tu_info["open"] = false
		elif code == "GUEST":
			_tu_info["guest"] = true
	if sheet.visible and _sheet_title.text == "เติมโกลด์":
		refresh_sheet()

## the QR's squares as a picture: black on white with the white edge of 4 squares around that scanners need,
## px pixels a square. The squares are data from the server (a PromptPay payment), not art
static func qr_image(rows: Array, px: int) -> Image:
	var n := rows.size()
	var w := (n + 8) * px
	var img := Image.create_empty(w, w, false, Image.FORMAT_RGB8)
	img.fill(Color.WHITE)
	for y in n:
		var line := str(rows[y])
		for x in mini(n, line.length()):
			if line[x] == "1":
				img.fill_rect(Rect2i((x + 4) * px, (y + 4) * px, px, px), Color.BLACK)
	return img

func _topup_qr_view(box: Control) -> void:
	var n := _tu_amt
	if n < 0:
		_note(box, "เลือกยอดก่อน ระบบจะสร้าง QR พร้อมเพย์ที่มียอดนี้ให้สแกนจ่าย", "#8a7f88")
		return
	var q: Dictionary = _tu_qr.get(n, {})
	if q.has("err"):
		_note(box, str(q.err), "#a8304a")
		var again := _text_button("ลองใหม่", func(): _tu_qr.erase(n); _topup_qr_load(n); refresh_sheet())
		again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(again)
		return
	var cap := Label.new()
	cap.name = "TopupQrCaption"
	cap.text = "สแกนแล้วใส่ยอดเองในแอปธนาคาร ได้โกลด์เท่ายอดที่โอน" if n == 0 else "จ่าย %s บาท ได้ %s โกลด์" % [Game.comma(n), Game.comma(n)]
	cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	cap.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	cap.custom_minimum_size.x = 290
	cap.add_theme_color_override("font_color", Color("#8a5a00"))
	box.add_child(cap)
	# the QR on a white card, big and pixel-sharp: a phone camera reads it off a PC screen as well
	var frame := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color.WHITE
	sb.border_color = Color("#e6b74a")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	sb.set_content_margin_all(2)
	frame.add_theme_stylebox_override("panel", sb)
	frame.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var t := TextureRect.new()
	t.name = "TopupQR"
	t.custom_minimum_size = Vector2(176, 176)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	if q.has("tex"):
		t.texture = q.tex
		t.set_meta("payload", q.payload)
	else:
		var wait := Label.new()
		wait.text = "กำลังสร้าง QR..."
		wait.add_theme_color_override("font_color", Color("#8a7f88"))
		wait.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
		wait.grow_horizontal = Control.GROW_DIRECTION_BOTH
		wait.grow_vertical = Control.GROW_DIRECTION_BOTH
		t.add_child(wait)
	frame.add_child(t)
	box.add_child(frame)
	if str(_tu_info.get("name", "")) != "":
		_note(box, "ชื่อบัญชีที่ต้องขึ้นในแอปธนาคาร: %s" % _tu_info.get("name", ""))
	if not q.has("tex"):
		return
	if WebInput.can_save_image():
		var sv := _text_button("บันทึกรูป QR", _topup_save_qr)
		sv.name = "TopupSaveQR"
		sv.custom_minimum_size = Vector2(170, 34)
		sv.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(sv)
		_note(box, "เล่นบนมือถือ: กดบันทึกรูป QR แล้วเปิดแอปธนาคาร เลือกสแกนจากรูปภาพในเครื่อง\nเล่นบนคอม: ใช้แอปธนาคารในมือถือสแกน QR บนจอได้เลย", "#6b5a3a")
	else:
		_note(box, "ใช้แอปธนาคารในมือถือสแกน QR บนจอได้เลย", "#6b5a3a")

## the QR as a big sharp PNG for the page to show with the browser's ways to keep it (scripts/web_input.gd)
func _topup_save_qr() -> void:
	var q: Dictionary = _tu_qr.get(_tu_amt, {})
	if not q.has("rows"):
		return
	Sfx.play("tap")
	var png := qr_image(q.rows, 10).save_png_to_buffer()
	var cap := "QR พร้อมเพย์ จ่ายให้ %s" % _tu_info.get("name", "")
	cap += "  (ใส่ยอดเองในแอปธนาคาร)" if _tu_amt == 0 else "  %s บาท = %s โกลด์" % [Game.comma(_tu_amt), Game.comma(_tu_amt)]
	WebInput.save_image(png, "lifecity-qr-%s.png" % ("any" if _tu_amt == 0 else str(_tu_amt)), cap)

## the gold the player has, and what it is for
func _topup_card(box: Control) -> void:
	var card := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#fff4d6")
	sb.border_color = Color("#e6b74a")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 6
	sb.content_margin_bottom = 6
	card.add_theme_stylebox_override("panel", sb)
	card.custom_minimum_size.x = 290
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	card.add_child(v)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	v.add_child(h)
	var ic := TextureRect.new()
	ic.texture = Catalog.ui("ui_icon_gold_normal")
	ic.custom_minimum_size = Vector2(24, 24)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	h.add_child(ic)
	var n := Label.new()
	n.name = "TopupGold"
	n.text = "%s โกลด์" % Game.comma(Game.gold)
	n.add_theme_font_size_override("font_size", Prefs.fs(14))
	n.add_theme_color_override("font_color", Color("#8a5a00"))
	h.add_child(n)
	var t := Label.new()
	t.text = "โกลด์ใช้ซื้อบัตรประชาชน VIP (%d โกลด์ ตลอดชีพ) และชุดพรีเมียมในบูติก VIP" % Game.VIP_PASS_GOLD
	t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	t.custom_minimum_size.x = 266
	t.add_theme_color_override("font_color", Color("#6b5a3a"))
	v.add_child(t)
	box.add_child(card)

func _topup_copy_row(box: Control, text: String, value: String, key: String) -> void:
	_row(box, null, text, [["คัดลอกแล้ว" if _tu_copied == key else "คัดลอก", func():
		DisplayServer.clipboard_set(value)
		_tu_copied = key
		Sfx.play("tap")]])

func _topup_pick() -> void:
	if _tu_busy:
		return
	WebInput.pick_image(func(b64: String) -> void:
		if b64 == "":
			_tu_msg = "เปิดรูปนี้ไม่ได้ ลองเลือกรูปสลิปใหม่อีกครั้ง"
			_tu_ok = false
			refresh_sheet()
			return
		_topup_send(b64))

func _topup_send(b64: String) -> void:
	_tu_busy = true
	_tu_msg = ""
	refresh_sheet()
	var r: Dictionary = await Net.topup_send(b64)
	_tu_busy = false
	if r.get("ok", false):
		var add := int(r.get("gold_added", 0))
		Game.gold = int(r.get("gold", Game.gold))
		refresh_money()
		_tu_msg = "เติมสำเร็จ ได้ %s โกลด์" % Game.comma(add)
		_tu_ok = true
		Sfx.play("reward")
		show_toast("เติมโกลด์สำเร็จ +%s โกลด์" % Game.comma(add))
		_load_topup()          # the new line in the history
	else:
		_tu_msg = str(r.get("msg", "ส่งสลิปไม่สำเร็จ ลองใหม่อีกครั้ง"))
		_tu_ok = false
		if str(r.get("code", "")) == "closed":
			_tu_info["open"] = false
		if str(r.get("code", "")) == "GUEST":
			_tu_info["guest"] = true
	sheet_show("TopupMsg", false)     # what came of the slip, in view
	refresh_sheet()

func _topup_history(box: Control) -> void:
	var hist: Array = _tu_info.get("history", [])
	if hist.is_empty():
		return
	_header(box, "ประวัติการเติม")
	for e in hist:
		var when := Time.get_datetime_string_from_unix_time(int(float(e.get("at", 0)) / 1000.0) + _tz_offset(), true).substr(5, 11).replace("T", " ")
		var g := int(e.get("gold", 0))
		var team := int(e.get("team", 0)) == 1
		var l := Label.new()
		l.text = "%s  +%s โกลด์  %s" % [when, Game.comma(g), "(ทีมงานเติมให้)" if team else "(โอน %s บาท)" % Game.comma(int(float(e.get("satang", 0)) / 100.0))]
		l.add_theme_color_override("font_color", Color("#2f8a6e"))
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 290
		box.add_child(l)

## the doctor: the only way to get rid of the lumps from fights
func _build_doctor(box: Control) -> void:
	if Game.bumps <= 0:
		_note(box, "หมอตรวจแล้ว ไม่มีอาการอะไร สุขภาพดี")
		return
	_note(box, "หัวปูดจากการต่อยกัน %d ลูก" % Game.bumps, "#a8304a")
	_note(box, "หัวปูดไม่หายเอง ต้องให้หมอรักษาเท่านั้น")
	_note(box, "ค่ารักษา %s เหรียญ  (มีอยู่ %s)" % [Game.comma(Game.treat_cost()), Game.comma(Game.coins)])
	var b := _text_button("ให้หมอรักษา %s เหรียญ" % Game.comma(Game.treat_cost()), func():
		if Game.treat():
			Sfx.play("reward")
		refresh_sheet())
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	b.disabled = not Game.can_pay("coins", Game.treat_cost())
	box.add_child(b)

func _build_house(box: Control) -> void:
	_note(box, "ระบบบ้านและตกแต่งบ้านจะเปิดในอนาคต")
	_note(box, "ตอนนี้เก็บของได้ที่โกดัง (ปุ่มกระเป๋า) จุได้ %d ชิ้น" % Game.STORAGE_MAX)

# ================================================================ guest -> Google
func _on_link_done(ok: bool, msg: String, used_name: String) -> void:
	if ok:
		show_toast(msg)
		Sfx.play("coin")
		refresh_sheet()
	elif used_name != "" or msg == "Google นี้มีตัวละครอยู่แล้ว":
		open_sheet("Google นี้มีตัวละครแล้ว", _build_link_used.bind(used_name))
	else:
		show_toast(msg)

func _build_link_used(box: Control, used_name: String) -> void:
	_note(box, "บัญชี Google นี้มีตัวละคร \"%s\" อยู่แล้ว ผูกซ้ำกับตัวละครแขกนี้ไม่ได้" % (used_name if used_name != "" else "ไม่มีชื่อ"))
	_note(box, "ถ้าไปเล่นตัวนั้น ตัวละครแขกนี้จะเข้าไม่ได้อีก", "#a8304a")
	var b := _text_button("ไปเล่นตัว \"%s\"" % used_name if used_name != "" else "ไปเล่นตัวละครของ Google นี้", Net.switch_to_google_account)
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(b)
	var k := _text_button("เล่นตัวแขกนี้ต่อ (ผูก Google อื่นทีหลังได้)", close_panels)
	k.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(k)

# ================================================================ bug report (goes to the team's back office)
## kinds of problem: [what the server files it under, what the player reads]
const REPORT_CATS := [["bug", "เกมทำงานผิด"], ["stuck", "ค้าง / หลุด / เข้าไม่ได้"], ["display", "ภาพ / ปุ่ม / ตัวหนังสือ"],
	["money", "เงิน / ของหาย"], ["other", "อื่นๆ / อยากแนะนำ"]]
const REPORT_STATUS_TH := {"new": "ทีมงานได้รับแล้ว", "fixing": "กำลังแก้", "done": "แก้แล้ว", "wontfix": "ปิดเรื่องแล้ว"}
const REPORT_MAX := 1000        # letters the player can type (the server keeps up to 2000)
const REPORT_PICS := 3          # pictures in one report (the server takes up to 3)
const REPORT_SIDE := 1280       # a picture is sent no bigger than this on its long side
const REPORT_JPG := 640000      # bytes: a picture is squeezed under this (the server takes up to 960000 base64 letters)
# the draft outlives the window (closed by mistake, a shot being taken) and the HUD being built again (UI size)
static var _rep_text := ""
static var _rep_cat := ""
static var _rep_imgs: Array[String] = []          # base64 JPEG, as sent
static var _rep_thumbs: Array[Texture2D] = []     # the same pictures, small, for the form
static var _rep_opened := 0                       # msec the form was first opened for this draft
static var _rep_msg := ""                         # the form's own line about the last send (the start screen has no toasts)
static var _rep_msg_ok := false
var _rep_sending := false
var _rep_mine: Array = []                         # the player's own last reports and how far the team got
var _rep_mine_at := -1                            # msec they were loaded (-1 = not yet)
var _rep_refresh := Callable()                    # builds the form again (the settings window, or the start screen)
var _capture_bar: Control                         # "set up the screen, then take the shot"
var _rep_show_pics := false        # the form comes back from a game shot showing its pictures, not its top
static var _toast_log := []                       # [msec, text]: the last messages the player saw
static var _trail := []                           # [msec, what]: the last windows and zones, for the team
static var _trail_last := ""

func open_report() -> void:
	if is_instance_valid(_capture_bar):
		_capture_bar.queue_free()
	_capture_bar = null
	open_sheet("แจ้งปัญหา / เจอบัค", func(b: Control): build_report(b, refresh_sheet))

## the report form: what kind of problem, what happened (several lines), up to 3 pictures (a shot of the game, or one
## from the device on the web), then send. The game's version, the device, the screen, where the player is and what
## they did just before go along by themselves. `refresh` builds the form again; `can_capture` = the game is behind
## the form (not the start screen)
func build_report(box: Control, refresh: Callable, can_capture := true) -> void:
	_rep_refresh = refresh
	if _rep_opened == 0:
		_rep_opened = Time.get_ticks_msec()
	_note(box, "เล่าให้ละเอียด ทีมงานจะแก้ได้ตรงจุด: ทำอะไรอยู่ เกิดอะไรขึ้น และควรเป็นแบบไหน")
	_report_step(box, "1. ปัญหาแบบไหน")
	var cats := HFlowContainer.new()
	cats.custom_minimum_size.x = 290
	cats.add_theme_constant_override("h_separation", 3)
	cats.add_theme_constant_override("v_separation", 3)
	for c in REPORT_CATS:
		var id: String = c[0]
		var b := _text_button(c[1], func(): _rep_cat = id; refresh.call())
		b.theme_type_variation = "SmallButton"
		b.custom_minimum_size.y = 30          # a finger can hit it
		b.set_meta("report_cat", id)
		if _rep_cat == id:                    # the picked one in pink, like the other choices of the game
			_pill_on(b)
			b.set_meta("picked", true)
		cats.add_child(b)
	box.add_child(cats)
	_report_step(box, "2. เกิดอะไรขึ้น")
	var e := TextEdit.new()
	e.name = "ReportText"
	e.custom_minimum_size = Vector2(290, 84)
	e.placeholder_text = "เช่น ซื้อเสื้อแล้วเงินหาย แต่ไม่ได้เสื้อ\nเกิดตอนกดซื้อครั้งที่สอง"
	e.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	e.text = _rep_text
	var count := Label.new()
	count.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	count.custom_minimum_size.x = 290
	count.add_theme_font_size_override("font_size", Prefs.fs(9))
	count.add_theme_color_override("font_color", Color("#8a7f88"))
	count.text = "%d / %d" % [_rep_text.length(), REPORT_MAX]
	e.text_changed.connect(func():
		if e.text.length() > REPORT_MAX:
			e.text = e.text.substr(0, REPORT_MAX)
			e.set_caret_line(e.get_line_count() - 1)
			e.set_caret_column(e.get_line(e.get_line_count() - 1).length())
		_rep_text = e.text
		count.text = "%d / %d" % [e.text.length(), REPORT_MAX])
	WebInput.attach_area(e, REPORT_MAX, "report")
	box.add_child(e)
	box.add_child(count)
	_report_step(box, "3. รูปประกอบ (ไม่ใส่ก็ได้ สูงสุด %d รูป)" % REPORT_PICS)
	if _rep_show_pics:
		_rep_show_pics = false
		_scroll_to_later(box.get_child(box.get_child_count() - 1))
	if not _rep_imgs.is_empty():
		var pics := HBoxContainer.new()
		pics.add_theme_constant_override("separation", 6)
		for i in _rep_imgs.size():
			var cell := VBoxContainer.new()
			cell.add_theme_constant_override("separation", 2)
			var frame := PanelContainer.new()
			var fsb := StyleBoxFlat.new()
			fsb.bg_color = Color("#3b2d3f")
			fsb.set_border_width_all(1)
			fsb.border_color = Color("#ca3969")
			fsb.set_content_margin_all(1)
			frame.add_theme_stylebox_override("panel", fsb)
			var t := TextureRect.new()
			t.texture = _rep_thumbs[i] if i < _rep_thumbs.size() else null
			t.custom_minimum_size = Vector2(80, 60)
			t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR     # a shrunk photo: smooth, not jagged
			frame.add_child(t)
			cell.add_child(frame)
			var k: int = i
			var rm := _text_button("ลบรูปนี้", func(): _rep_imgs.remove_at(k); _rep_thumbs.remove_at(k); refresh.call())
			rm.theme_type_variation = "SmallButton"
			rm.custom_minimum_size.y = 28
			cell.add_child(rm)
			pics.add_child(cell)
		box.add_child(pics)
	var full := _rep_imgs.size() >= REPORT_PICS
	var acts := HFlowContainer.new()
	acts.custom_minimum_size.x = 290
	acts.add_theme_constant_override("h_separation", 4)
	acts.add_theme_constant_override("v_separation", 3)
	if can_capture:
		var cap := _text_button("ถ่ายภาพหน้าจอเกม", start_report_capture)
		cap.name = "ReportCapture"
		cap.custom_minimum_size = Vector2(140, 32)
		cap.disabled = full
		acts.add_child(cap)
	if WebInput.can_pick_image():
		var pk := _text_button("เลือกรูปจากเครื่อง", _pick_report_image)
		pk.name = "ReportPick"
		pk.custom_minimum_size = Vector2(140, 32)
		pk.disabled = full
		acts.add_child(pk)
	if acts.get_child_count() > 0:
		box.add_child(acts)
	if full:
		_note(box, "ครบ %d รูปแล้ว ลบรูปเดิมก่อนถ้าจะใส่รูปใหม่" % REPORT_PICS, "#8a7f88")
	_note(box, "ส่งไปให้ทีมงานเองด้วย: เวอร์ชันเกม อุปกรณ์ ขนาดจอ ตำแหน่งในเกม และสิ่งที่ทำก่อนหน้านี้", "#8a7f88")
	var send := _text_button("กำลังส่ง..." if _rep_sending else "ส่งให้ทีมงาน", _send_report)
	send.name = "ReportSend"
	send.custom_minimum_size = Vector2(150, 32)
	send.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	send.disabled = _rep_sending
	box.add_child(send)
	if _rep_msg != "":
		var m := Label.new()
		m.name = "ReportMsg"
		m.text = _rep_msg
		m.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		m.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		m.custom_minimum_size.x = 290
		m.add_theme_color_override("font_color", Color("#2f8a5a") if _rep_msg_ok else Color("#a8304a"))
		box.add_child(m)
	_build_my_reports(box)

func _report_step(box: Control, text: String) -> void:
	var l := Label.new()
	l.text = text
	l.add_theme_color_override("font_color", Color("#a8304a"))
	box.add_child(l)

## what the player sent before and how far the team got (loaded once a minute at most)
func _build_my_reports(box: Control) -> void:
	if not Net.online():
		return
	var now := Time.get_ticks_msec()
	if _rep_mine_at < 0 or now - _rep_mine_at > 60000:
		_rep_mine_at = now
		_load_my_reports()
	if _rep_mine.is_empty():
		return
	_report_step(box, "ที่เคยแจ้งไว้")
	for r in _rep_mine:
		var st: String = str(r.get("status", "new"))
		var l := Label.new()
		l.text = "#%d  %s\n%s" % [int(r.get("id", 0)), REPORT_STATUS_TH.get(st, st), str(r.get("msg", "")).replace("\n", " ")]
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 290
		l.add_theme_font_size_override("font_size", Prefs.fs(10))
		l.add_theme_color_override("font_color", Color("#2f8a5a") if st == "done" else Color("#5a4e5e"))
		box.add_child(l)

func _load_my_reports() -> void:
	var list: Array = await Net.my_reports()
	if not is_instance_valid(self):
		return
	_rep_mine = list
	if not list.is_empty() and _rep_refresh.is_valid():
		_rep_refresh.call()

func _send_report() -> void:
	if _rep_sending:
		return
	var t := _rep_text.strip_edges()
	if _rep_cat == "":
		_report_said("เลือกก่อนว่าเป็นปัญหาแบบไหน (ข้อ 1)", false)
		return
	if t.length() < 8:
		_report_said("เล่าอีกนิดนะ ว่าเกิดอะไรขึ้น (ข้อ 2)", false)
		return
	_rep_sending = true
	_rep_msg = ""
	_rep_refresh.call()
	var r: Dictionary = await Net.send_report(_rep_cat, t, report_context(), _rep_imgs)
	_rep_sending = false
	if r.has("id"):
		_rep_text = ""
		_rep_cat = ""
		_rep_imgs.clear()
		_rep_thumbs.clear()
		_rep_opened = 0
		_rep_mine_at = -1
		_report_said("ส่งแล้ว เลขแจ้ง #%d ขอบคุณที่ช่วยนะ" % int(r.id), true)
	else:
		_report_said({"busy": "แจ้งถี่เกินไป รอสักพักแล้วส่งใหม่นะ", "big": "รูปใหญ่เกินไป ลองลบรูปแล้วแนบใหม่",
			"img_big": "รูปใหญ่เกินไป ลองลบรูปแล้วแนบใหม่", "img": "เปิดรูปที่แนบไม่ได้ ลองรูปอื่นนะ",
			"msg": "เล่าอีกนิดนะ ว่าเกิดอะไรขึ้น"}.get(str(r.get("error", "")), "ส่งไม่ได้ ลองใหม่อีกครั้ง"), false)

## a word about the report: in the form (also on the start screen, which has no toasts) and as a toast in the game
func _report_said(text: String, ok: bool) -> void:
	_rep_msg = text
	_rep_msg_ok = ok
	if main.started:
		show_toast(text)
	if _rep_refresh.is_valid():
		_rep_refresh.call()

## the form steps aside so the player can set up the screen (walk to the spot, open the window that is wrong), then
## a bar at the top takes the shot (without itself in it) and brings the form back with the picture
func start_report_capture() -> void:
	if _rep_imgs.size() >= REPORT_PICS:
		return
	close_panels()
	if is_instance_valid(_capture_bar):
		_capture_bar.queue_free()
	var bar := PanelContainer.new()
	bar.name = "CaptureBar"
	bar.add_theme_stylebox_override("panel", _capture_style())
	bar.set_anchors_preset(Control.PRESET_CENTER_TOP)
	bar.grow_horizontal = Control.GROW_DIRECTION_BOTH
	bar.offset_top = 4
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 4)
	bar.add_child(col)
	var l := Label.new()
	l.text = "จัดหน้าจอให้เห็นปัญหา แล้วกดถ่าย\n(เดินไปที่จุดนั้น หรือเปิดหน้าต่างที่ผิดได้)"
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	col.add_child(l)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 8)
	var shot := _text_button("ถ่ายภาพนี้", _take_report_shot)
	shot.name = "CaptureShot"
	shot.custom_minimum_size = Vector2(96, 32)
	row.add_child(shot)
	var no := _text_button("ยกเลิก", func(): _end_report_capture())
	no.name = "CaptureCancel"
	no.custom_minimum_size = Vector2(72, 32)
	row.add_child(no)
	col.add_child(row)
	root.add_child(bar)
	_capture_bar = bar

func _capture_style() -> StyleBoxTexture:
	var sb := _style("ui_panel_window_normal")
	sb.texture_margin_left = 14
	sb.texture_margin_right = 14
	sb.texture_margin_top = 14
	sb.texture_margin_bottom = 14
	sb.content_margin_left = 18       # the frame itself is 15 px: the words stay inside it
	sb.content_margin_right = 18
	sb.content_margin_top = 16
	sb.content_margin_bottom = 14
	return sb

func capturing_report() -> bool:
	return is_instance_valid(_capture_bar)

func _take_report_shot() -> void:
	if not is_instance_valid(_capture_bar):
		return
	_capture_bar.visible = false
	await RenderingServer.frame_post_draw      # one whole frame drawn without the bar
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	if img == null or img.is_empty() or not _add_report_image(img):
		_rep_msg = "ถ่ายภาพไม่ได้ ลองใหม่ หรือเลือกรูปจากเครื่องแทน"
		_rep_msg_ok = false
		show_toast(_rep_msg)
	else:
		_rep_msg = ""
		Sfx.play("tap")
	_end_report_capture()

func _end_report_capture() -> void:
	if is_instance_valid(_capture_bar):
		_capture_bar.queue_free()
	_capture_bar = null
	_rep_show_pics = true
	open_report()

## scrolls the list the control is in so the control is at its top: two frames later, once the sheet has set its own
## scroll and the new rows have their sizes
func _scroll_to_later(node: Control) -> void:
	await get_tree().process_frame
	await get_tree().process_frame
	if not is_instance_valid(node):
		return
	var y := 0.0
	var n: Node = node
	while n.get_parent() != null and not (n.get_parent() is ScrollContainer):
		if n is Control:
			y += (n as Control).position.y
		n = n.get_parent()
	var sc := n.get_parent() as ScrollContainer
	if sc != null:
		sc.scroll_vertical = maxi(0, int(y) - 4)

## a picture into the draft: shrunk to REPORT_SIDE, JPEG, squeezed under REPORT_JPG
func _add_report_image(src: Image) -> bool:
	if _rep_imgs.size() >= REPORT_PICS:
		return false
	var img := src.duplicate() as Image
	if img.is_compressed():
		img.decompress()
	img.convert(Image.FORMAT_RGB8)            # JPEG has no see-through parts
	var side := maxi(img.get_width(), img.get_height())
	if side > REPORT_SIDE:
		var k := float(REPORT_SIDE) / side
		img.resize(maxi(1, roundi(img.get_width() * k)), maxi(1, roundi(img.get_height() * k)), Image.INTERPOLATE_BILINEAR)
	var q := 0.8
	var buf := img.save_jpg_to_buffer(q)
	while buf.size() > REPORT_JPG and q > 0.3:
		q -= 0.15
		buf = img.save_jpg_to_buffer(q)
	if buf.is_empty() or buf.size() > REPORT_JPG:
		return false
	_rep_imgs.append(Marshalls.raw_to_base64(buf))
	_rep_thumbs.append(_report_thumb(img))
	return true

func _report_thumb(img: Image) -> Texture2D:
	var t := img.duplicate() as Image
	var k := minf(160.0 / t.get_width(), 120.0 / t.get_height())
	if k < 1.0:
		t.resize(maxi(1, roundi(t.get_width() * k)), maxi(1, roundi(t.get_height() * k)), Image.INTERPOLATE_BILINEAR)
	return ImageTexture.create_from_image(t)

## a picture from the device (the web page's file picker; the page has already shrunk it to a JPEG)
func _pick_report_image() -> void:
	WebInput.pick_image(func(b64: String) -> void:
		var img := Image.new()
		if b64 == "" or img.load_jpg_from_buffer(Marshalls.base64_to_raw(b64)) != OK or b64.length() > 960000:
			_report_said("เปิดรูปนี้ไม่ได้ ลองรูปอื่นนะ", false)
			return
		if _rep_imgs.size() >= REPORT_PICS:
			return
		_rep_imgs.append(b64)
		_rep_thumbs.append(_report_thumb(img))
		_rep_msg = ""
		if _rep_refresh.is_valid():
			_rep_refresh.call())

## what the team needs to find the problem: the game's version and the device, the screen and the settings, where the
## player is and what they did just before (windows, zones, messages), and the page's last errors
func report_context() -> Dictionary:
	var page := WebInput.page_info()
	var now := Time.get_ticks_msec()
	var win := DisplayServer.window_get_size()
	var vis := get_viewport().get_visible_rect().size
	var ss := preload("res://scripts/start_screen.gd")
	var ago := func(list: Array) -> Array:
		var out := []
		for x in list:
			out.append([roundi((now - int(x[0])) / 1000.0), x[1]])
		return out
	var c := {
		"ver": str(page.get("ver", "")) if str(page.get("ver", "")) != "" else "dev",
		"engine": Engine.get_version_info().string,
		"os": OS.get_name(),
		"screen": {"window": [win.x, win.y], "base": [roundi(vis.x), roundi(vis.y)], "portrait": main.is_portrait(),
			"full": ss.is_full_screen(), "install": install_state(), "touch": DisplayServer.is_touchscreen_available(),
			"ui": Prefs.ui_size, "font": Prefs.font_size, "zoom": Prefs.zoom, "orient": Prefs.orientation},
		"game": {"started": main.started, "zone": main.zone, "name": str(Game.player.get("name", "")),
			"pos": [roundi(main.player.position.x), roundi(main.player.position.y)] if main.player else [],
			"coins": Game.coins, "gold": Game.gold, "bank": [Game.bank_coins, Game.bank_gold],
			"hunger": roundi(Game.hunger), "aggro": roundi(Game.aggression), "jailed": Game.jailed, "fainted": Game.fainted,
			"serving": main.serving, "fishing": main.fishing, "fight": main.brawling, "onboarded": Game.onboarded,
			"day": Game.day(), "clock": Game.clock_text(), "peers": main.peers.size(),
			"fps": roundi(Engine.get_frames_per_second())},
		"net": {"online": Net.online(), "guest": Net.is_guest},
		"trail": ago.call(_trail.slice(-12)),
		"toasts": ago.call(_toast_log.slice(-8)),
		"form_s": roundi((now - _rep_opened) / 1000.0) if _rep_opened > 0 else 0,
	}
	if not page.is_empty():
		page.erase("ver")
		c["page"] = page
	return c

## the windows and zones the player went through, newest last (sent with a report)
func _trail_add(what: String) -> void:
	if what == "" or what == _trail_last:
		return
	_trail_last = what
	_trail.append([Time.get_ticks_msec(), what])
	if _trail.size() > 20:
		_trail.pop_front()

## which window is open now (for the trail): checked every frame, a change is written down. The report form and
## its shot bar are left out: the team wants what came before them ("" = not written down)
func _open_window_name() -> String:
	if not main.started:            # the world loads behind the start screen: the player has not gone anywhere yet
		return "หน้าแรก (ยังไม่เข้าเกม)"
	if sheet.visible:
		return "" if _sheet_title.text == "แจ้งปัญหา / เจอบัค" else "หน้าต่าง: " + _sheet_title.text
	if wardrobe.visible:
		return "หน้าต่าง: แต่งตัว"
	if boutique.visible:
		return "หน้าต่าง: ร้านเสื้อผ้า"
	if map_panel.visible:
		return "หน้าต่าง: แผนที่"
	if social_win != null and social_win.is_open():
		return "หน้าต่าง: เพื่อน"
	if emote_win != null and emote_win.visible:
		return "หน้าต่าง: อีโมต"
	if id_card != null and id_card.visible:
		return "หน้าต่าง: บัตรประชาชน"
	if person_menu != null and person_menu.visible:
		return "เมนูผู้เล่นอื่น"
	if is_instance_valid(_capture_bar):
		return ""
	return "โซน: " + str(main.zone)

# ================================================================ bag (storage)

func open_bag() -> void:
	open_sheet("กระเป๋า / โกดัง", _build_bag)

func _build_bag(box: Control) -> void:
	_note(box, "โกดัง %d / %d ชิ้น   ราคาขาย = ราคาต่อชิ้น x จำนวน" % [Game.storage_total(), Game.STORAGE_MAX])
	if Game.storage.is_empty():
		_note(box, "ยังไม่มีของ ไปปลูกผัก ตกปลา หรือเลี้ยงสัตว์ดูสิ")
	var ids := Game.storage.keys()
	ids.sort()
	for id in ids:
		var it: String = id
		var d: Dictionary = Game.ITEMS.get(id, {})
		var n := Game.count(id)
		if d.has("sell"):
			var btns := [["ขาย 1", func(): Game.sell_item(it, 1)], ["ขายหมด", func(): Game.sell_item(it, Game.count(it))]]
			if d.has("food"):
				btns.push_front(["กิน", func(): Game.eat(it); Sfx.play("harvest")])
			_row(box, Game.item_icon(id), "%s x%d\nชิ้นละ %d เหรียญ%s" % [Game.item_name(id), n, d.sell, "  อิ่ม +%d" % d.food if d.has("food") else ""], btns)
		else:
			_row(box, Game.item_icon(id), "%s x%d" % [Game.item_name(id), n])

# ================================================================ friends

func open_friends() -> void:
	close_emotes()
	if social_win.is_open():
		social_win.close()
		Sfx.play("close", -4.0)
		return
	if not Net.online():
		social_win.open("town")       # playing offline: only the townsfolk
		return
	social_win.open("asks" if not Net.social.get("asks", []).is_empty() else "friends")

## the red number on the friends button: requests waiting + private messages not read
func sync_social_badge() -> void:
	var n := Net.social_badge()
	_social_badge.text = str(n) if n < 100 else "99+"
	_social_badge.visible = n > 0

func _count_badge(parent: Control) -> Label:
	var l := Label.new()
	var sb := StyleBoxFlat.new()            # a UI pill, like the other small buttons
	sb.bg_color = Color("#e8415a")
	sb.border_color = Color("#3b2d3f")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(7)
	sb.anti_aliasing = false
	sb.content_margin_left = 3
	sb.content_margin_right = 3
	l.add_theme_stylebox_override("normal", sb)
	l.add_theme_font_size_override("font_size", Prefs.fs(8))
	l.add_theme_color_override("font_color", Color.WHITE)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.custom_minimum_size = Vector2(14, 14)
	l.position = Vector2(TILE - 13, -5)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.visible = false
	parent.add_child(l)
	return l

func _on_social_changed() -> void:
	sync_social_badge()
	if map_panel.visible:
		_zone_counts_update()

func _build_friends(box: Control) -> void:
	_header(box, "คนที่อยู่ใกล้ๆ")
	var near: Array = main.near_npcs(160.0)
	if near.is_empty():
		_note(box, "ไม่มีใครอยู่ใกล้ เดินไปหาคนอื่นก่อนนะ")
	for n in near:
		var nm: String = n.display_name
		var npc: Avatar = n
		if Game.friends.has(nm):
			_row(box, null, "%s (เพื่อนแล้ว)" % nm, [["ทักทาย", func(): _greet(npc)]])
		else:
			var pts: int = Game.acquaint.get(nm, 0)
			_row(box, null, "%s  คุยกันแล้ว %d/%d ครั้ง" % [nm, pts, Game.FRIEND_AT],
				[["ทักทาย", func(): _greet(npc)], ["ขอเป็นเพื่อน", func(): _ask_friend(npc), pts >= Game.FRIEND_AT]])
	_header(box, "รายชื่อเพื่อน (%d)" % Game.friends.size())
	if Game.friends.is_empty():
		_note(box, "คุยกับใครครบ %d ครั้งแล้วขอเป็นเพื่อนได้ เพื่อนเพิ่มเสน่ห์ และแอบเก็บผักไร่เพื่อนได้" % Game.FRIEND_AT)
	for nm in Game.friends:
		var f: String = nm
		_row(box, null, "%s  ความสนิท %d%s" % [nm, Game.friends[nm], "  (มีหมาเฝ้าไร่)" if Game.npc_has_dog(nm) else ""],
			[["แอบเก็บผัก", func(): Game.steal_from(f)]])

func _greet(n: Avatar) -> void:
	main.player.play_action("wave", 1.4)
	Net.emote("wave")
	main.player.say("หวัดดี %s!" % n.display_name)
	Game.talk_to(n.display_name)
	main.npc_say(n, ["หวัดดีจ้า", "ว่าไง", "ดีใจที่เจอนะ"].pick_random())

func _ask_friend(n: Avatar) -> void:
	if Game.add_friend(n.display_name):
		Sfx.play("friend")
		main.npc_say(n, "ได้เลย เป็นเพื่อนกันนะ!")
		show_toast("%s เป็นเพื่อนแล้ว" % n.display_name)

# ================================================================ first steps (the server marks each step and pays it)

const GUIDE_ICONS := {"plaza": "ui/ui_glyph_map_normal", "talk": "ui/ui_glyph_chat_normal", "fish": "ui/ui_sign_bait",
	"plant": "ui/ui_glyph_harvest_normal", "sell": "ui/ui_glyph_bag_normal", "eat": "ui/ui_sign_bakery",
	"clothes": "ui/ui_sign_clothes", "like": "fx/particles/particle_heart", "friend": "ui/ui_glyph_friends_normal"}
const GUIDE_W := 160            # the progress meter in the window
var guide_pill: Button
var _guide_hot := false
var _guide_t := 0.0
var _guide_prev := {}
var _guide_seen := false
var _guide_busy := false
var _star_seen := -1

## a small button under the meters: "ภารกิจมือใหม่ 3/9", glowing "รับรางวัล" when a reward waits
func _build_guide_pill() -> void:
	guide_pill = Button.new()
	guide_pill.focus_mode = Control.FOCUS_NONE
	guide_pill.position = Vector2(6, meters_bottom() + TOP_GAP + 1.0)   # under the fullness / aggression meters
	guide_pill.custom_minimum_size = Vector2(0, 30)
	guide_pill.add_theme_font_size_override("font_size", Prefs.fs(10))
	guide_pill.add_theme_constant_override("h_separation", 3)
	guide_pill.icon = _x2(Catalog.tex(S + "fx/particles/particle_star.png"))
	guide_pill.visible = false
	guide_pill.pressed.connect(_on_guide_pill)
	chrome.add_child(guide_pill)
	_guide_style(false)

func _guide_style(hot: bool) -> void:
	var sb := _style("ui_button_mint2_normal" if hot else "ui_nametag_pink_normal")
	sb.texture_margin_left = 12
	sb.texture_margin_right = 12
	sb.texture_margin_top = 9
	sb.texture_margin_bottom = 9
	sb.content_margin_left = 7
	sb.content_margin_right = 11
	sb.content_margin_top = 3
	sb.content_margin_bottom = 4
	for st in ["normal", "hover", "pressed", "hover_pressed", "focus"]:
		guide_pill.add_theme_stylebox_override(st, sb)
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_hover_pressed_color"]:
		guide_pill.add_theme_color_override(k, Color("#2f6e5c") if hot else Color("#a8304a"))

## a new player just done at the checkpoint: the button says where to go until they walk out of it
func _way_shown() -> bool:
	return Game.onboarded and main.zone == "immigration" and main.guide != ""

func _on_guide_pill() -> void:
	if _way_shown():
		main.follow_guide()
	else:
		open_guide()

func _sync_guide() -> void:
	if guide_pill == null:
		return
	var way := _way_shown()
	var show: bool = (way or (Net.online() and Game.onboarded and int(Game.guide.get("all", 0)) < 2 and main.zone != "immigration")) \
		and not jail_box.visible and not faint_box.visible and not fish_box.visible
	var was := guide_pill.visible
	guide_pill.visible = show
	if farm_bar.visible:
		_place_farm_bar()       # the farm tools make room for the button, and take it back when it is gone
	if show and not was and toast_lbl.modulate.a > 0.0:
		_place_toast()          # a message is up: it moves out of the button's way
	if not show:
		return
	var total := Game.GUIDE.size()
	var done := 0
	for g in Game.GUIDE:
		if int(Game.guide.get(g.id, 0)) >= 1:
			done += 1
	var ready := Game.guide_ready()
	var bonus := Game.guide_left() == 0
	var hot := way or ready > 0 or bonus
	var t := ("เดินตามลูกศรไป%s" % main.ZONES[main.guide].name) if way else ("รับรางวัล %d อย่าง!" % ready) if ready > 0 else ("รับโบนัส %d!" % Game.GUIDE_BONUS if bonus else "ภารกิจมือใหม่ %d/%d" % [done, total])
	if guide_pill.text != t or hot != _guide_hot:
		guide_pill.text = t
		_guide_hot = hot
		_guide_style(hot)
		guide_pill.reset_size()
		if not hot:
			guide_pill.modulate = Color.WHITE

## the server's state came in: a step just done gets a word, last week's fashion title goes over our head
func _on_state_changed() -> void:
	update_cave_info(_cave_note)
	if _guide_seen:
		for g in Game.GUIDE:
			if int(Game.guide.get(g.id, 0)) >= 1 and int(_guide_prev.get(g.id, 0)) == 0:
				show_toast("ภารกิจสำเร็จ: %s  กดรับรางวัลที่ปุ่มภารกิจมุมซ้าย" % g.text)
				Sfx.play("reward")
				break
	_guide_prev = Game.guide.duplicate()
	_guide_seen = Net.online() and Game.onboarded
	var sr := Game.star_rank()
	if sr != _star_seen and is_instance_valid(main.player):
		_star_seen = sr
		main.refresh_my_tag()
	_sync_guide()

func open_guide() -> void:
	open_sheet("ภารกิจมือใหม่", _build_guide)

func _build_guide(box: Control) -> void:
	var total := Game.GUIDE.size()
	var done := 0
	var sum := 0
	for g in Game.GUIDE:
		sum += int(g.reward)
		if int(Game.guide.get(g.id, 0)) >= 1:
			done += 1
	# the progress: the generated meter frame with the generated gold fill
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 8)
	box.add_child(top)
	var holder := Control.new()
	holder.custom_minimum_size = Vector2(GUIDE_W, 32)
	holder.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	top.add_child(holder)
	var meter := NinePatchRect.new()
	meter.texture = Catalog.ui("ui_meter_frame_normal")
	meter.patch_margin_left = 14
	meter.patch_margin_right = 14
	meter.size = Vector2(GUIDE_W, 32)
	holder.add_child(meter)
	if done > 0:
		var fill := NinePatchRect.new()
		fill.texture = Catalog.ui("ui_meter_fill_hunger_normal")
		fill.patch_margin_left = 10
		fill.patch_margin_right = 10
		fill.position = Vector2(METER_FILL_X, 8)
		fill.size = Vector2(maxf(20.0, (GUIDE_W - 20.0) * done / total), 16)
		holder.add_child(fill)
	var num := _outlined(Label.new(), 10, "#ffffff")
	num.text = "%d/%d" % [done, total]
	num.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	num.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	num.size = Vector2(GUIDE_W, 32)
	holder.add_child(num)
	var info := VBoxContainer.new()
	info.add_theme_constant_override("separation", -2)
	info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	top.add_child(info)
	var ready := Game.guide_ready()
	var l1 := Label.new()
	l1.text = ("รับรางวัลได้ %d ข้อ" % ready) if ready > 0 else "ได้เหรียญทุกข้อ"
	l1.add_theme_color_override("font_color", Color("#a8304a") if ready > 0 else Color("#3b2d3f"))
	info.add_child(l1)
	var l2 := Label.new()
	l2.text = "ครบ %d ข้อ โบนัส +%d" % [total, Game.GUIDE_BONUS]
	l2.add_theme_font_size_override("font_size", Prefs.fs(9))
	l2.add_theme_color_override("font_color", Color("#7a6a7e"))
	info.add_child(l2)
	for g in Game.GUIDE:
		var st := int(Game.guide.get(g.id, 0))
		var k: String = g.id
		var z: String = g.zone
		var btn := []
		if st == 1:
			btn = ["รับ +%d" % g.reward, func(): _guide_claim(k), true, true]
		elif st == 0 and z != "" and z != main.zone:      # not done yet: take me there
			btn = ["ไปเลย", func(): close_panels(); main.travel(z), true]
		_guide_row(box, Catalog.tex(S + GUIDE_ICONS.get(k, "ui/ui_glyph_all_normal") + ".png"), g.text, g.hint, st, g.reward, btn)
	# all of them: the bonus
	var all := int(Game.guide.get("all", 0))
	var left := Game.guide_left()
	var bb := []
	if all != 2 and left == 0:
		bb = ["รับ +%d" % Game.GUIDE_BONUS, func(): _guide_claim("all"), true, true]
	_guide_row(box, Catalog.ui("ui_glyph_all_normal"), "ทำครบทุกข้อ", "รับรางวัลครบ %d ข้อ แล้วรับโบนัสก้อนใหญ่ (รวมทั้งหมด %d เหรียญ)" % [total, sum + Game.GUIDE_BONUS],
		2 if all == 2 else (1 if left == 0 else 0), Game.GUIDE_BONUS, bb)

## one step: its icon, what to do and how (grey), the reward, and a button: รับ / ไปเลย / รับแล้ว
func _guide_row(box: Control, icon: Texture2D, title: String, hint: String, st: int, reward: int, btn: Array) -> void:
	var pc := PanelContainer.new()
	var sb := _style("ui_button_mint2_normal" if st == 1 else "ui_nametag_pink_normal")
	sb.texture_margin_left = 12
	sb.texture_margin_right = 12
	sb.texture_margin_top = 9
	sb.texture_margin_bottom = 9
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	pc.add_theme_stylebox_override("panel", sb)
	pc.custom_minimum_size.x = 290
	if st == 2:
		pc.modulate = Color(1, 1, 1, 0.6)          # done and paid: faded
	box.add_child(pc)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	pc.add_child(h)
	var t := TextureRect.new()
	t.texture = _x2(icon) if icon and icon.get_width() <= 12 else icon
	t.custom_minimum_size = Vector2(32, 32)
	t.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	t.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	h.add_child(t)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", -2)
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(col)
	var l := Label.new()
	l.text = title
	l.add_theme_color_override("font_color", Color("#3b2d3f"))
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	col.add_child(l)
	var hl := Label.new()            # how to do it / done, take the reward / paid
	hl.text = [hint, "ทำสำเร็จแล้ว กดรับรางวัลได้เลย", "รับรางวัลแล้ว"][clampi(st, 0, 2)]
	hl.add_theme_font_size_override("font_size", Prefs.fs(8))
	hl.add_theme_color_override("font_color", Color("#2f6e5c") if st == 1 else Color("#7a6a7e"))
	hl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	col.add_child(hl)
	var right := VBoxContainer.new()
	right.alignment = BoxContainer.ALIGNMENT_CENTER
	right.add_theme_constant_override("separation", 0)
	h.add_child(right)
	if st == 0:
		var rw := HBoxContainer.new()
		rw.alignment = BoxContainer.ALIGNMENT_END
		rw.add_theme_constant_override("separation", 1)
		var ci := TextureRect.new()
		ci.texture = Catalog.ui("ui_icon_coin_normal")
		ci.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ci.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ci.custom_minimum_size = Vector2(14, 14)
		rw.add_child(ci)
		var rl := Label.new()
		rl.text = "+%d" % reward
		rl.add_theme_color_override("font_color", Color("#b07a12"))
		rw.add_child(rl)
		right.add_child(rw)
	if not btn.is_empty():
		var b := Button.new()
		b.text = btn[0]
		b.theme_type_variation = "SmallButton"
		b.focus_mode = Control.FOCUS_NONE
		b.custom_minimum_size = Vector2(54, 26)
		b.disabled = not btn[2]
		if btn.size() > 3:
			_pill_on(b)
		var cb: Callable = btn[1]
		if cb.is_valid():
			b.pressed.connect(func(): cb.call(); refresh_sheet())
		right.add_child(b)

func _guide_claim(k: String) -> void:
	if _guide_busy:
		return
	_guide_busy = true
	var r: Dictionary = await Net.act_wait("guide_claim", {"k": k})
	_guide_busy = false
	if r.get("ok", false):
		Sfx.play("reward")
		show_toast("ได้รับ %s เหรียญ" % Game.comma(int(r.get("got", 0))))
	refresh_sheet()

# ================================================================ settings

func open_settings() -> void:
	open_sheet("ตั้งค่า", _build_settings)

func _build_settings(box: Control) -> void:
	# a problem in the game: the way to tell the team, first thing in the settings (easy to find)
	if Net.enabled:
		var rp := _text_button("แจ้งปัญหา / เจอบัค (แนบรูปได้)", func(): _rep_msg = ""; open_report())
		rp.name = "ReportOpen"
		rp.custom_minimum_size = Vector2(220, 32)
		rp.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(rp)
		var tu := _text_button("เติมโกลด์ (มี %s โกลด์)" % Game.comma(Game.gold), open_topup)
		tu.name = "TopupOpen"
		tu.custom_minimum_size = Vector2(220, 32)
		tu.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(tu)
	var nw := _text_button("มีอะไรใหม่ในเกม", func(): open_sheet("มีอะไรใหม่", _build_news.bind(Updates.LIST)))
	nw.name = "NewsOpen"
	nw.custom_minimum_size = Vector2(220, 32)
	nw.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(nw)
	# a guest sees this first: the character lives only in this browser until it is linked
	if Net.enabled and Net.is_guest:
		_note(box, "ตอนนี้เล่นแบบแขก ถ้าล้างเบราว์เซอร์หรือเปลี่ยนเครื่อง ตัวละครจะหาย ผูก Google ไว้ก่อนนะ", "#a8304a")
		var lg := _text_button("ผูกบัญชี Google (เก็บตัวละครนี้ไว้)", Net.link_google)
		lg.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(lg)
	if Net.online() and not Net.is_dev:     # online the server keeps time (only the team may speed it up)
		build_display_settings(box, refresh_sheet, true)
		return
	_note(box, "ความเร็วเวลาในเกม (ตอนนี้ 1 ชั่วโมงในเกม = %s)" % ("1 นาทีจริง" if Game.time_scale == 1.0 else "%.0f วินาทีจริง" % (60.0 / Game.time_scale)))
	var sp := HBoxContainer.new()
	for v in [1.0, 10.0, 60.0]:
		var val: float = v
		var b := _text_button("x%d" % int(v), func(): Game.time_scale = val; Net.act("scale", {"v": val}); refresh_sheet())
		b.disabled = Game.time_scale == v
		sp.add_child(b)
	box.add_child(sp)
	build_display_settings(box, refresh_sheet, true)
	_row(box, null, "บันทึกเกม", [["บันทึก", func(): main.save_player(); show_toast("บันทึกแล้ว")]])
	_row(box, null, "เริ่มเกมใหม่ (ลบเซฟ)", [["ลบเซฟ", _confirm_reset]])
	_note(box, "เฟส 0: เล่นออฟไลน์คนเดียว ตัวละครอื่นเป็น NPC  ภาพฟาร์ม สัตว์ ปลา และฉากใหม่เป็นภาพชั่วคราว")

## a row of choices: the current one is shown pressed (disabled), tapping another calls pick(i)
func _choice_row(box: Control, title: String, names: Array, current: int, pick: Callable) -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	var l := Label.new()
	l.text = title
	l.custom_minimum_size.x = 64
	h.add_child(l)
	for i in names.size():
		var idx: int = i
		var b := _text_button(names[i], func(): pick.call(idx))
		b.theme_type_variation = "SmallButton"
		b.disabled = i == current
		h.add_child(b)
	box.add_child(h)

## screen, zoom, sound, UI and text size. Shared by the settings window and the start screen.
## `with_screen` adds the orientation and zoom rows. `show_steps(state)` shows how to install the game as an app
## where the browser has no install box of its own (default: a sheet here); `show_report` opens the bug report form
## in the start screen's own panel (the HUD is hidden there; in the game the settings window has its own button)
func build_display_settings(box: Control, refresh: Callable, with_screen: bool, show_steps := Callable(), show_report := Callable()) -> void:
	if with_screen:
		var ori := ["auto", "landscape", "portrait"]
		_choice_row(box, "หน้าจอ", ["อัตโนมัติ", "แนวนอน", "แนวตั้ง"], ori.find(Prefs.orientation), func(i):
			Prefs.orientation = ori[i]; Prefs.save(); main.apply_display(); refresh.call())
		_choice_row(box, "ซูม", ["อัตโนมัติ", "1x", "2x", "3x"], Prefs.zoom, func(i):
			Prefs.zoom = i; main.pinch_zoom = 0.0; Prefs.save(); main.apply_display(); refresh.call())
	_choice_row(box, "เสียง", ["เปิด", "ปิด"], 0 if Sfx.enabled else 1, func(i):
		Sfx.enabled = i == 0; Sfx.save_settings(); Sfx.play("tap"); refresh.call())
	var vols := [0.3, 0.6, 1.0]
	var cur := -1
	for i in vols.size():
		if is_equal_approx(Sfx.volume, vols[i]):
			cur = i
	_choice_row(box, "ความดัง", ["30%", "60%", "100%"], cur, func(i):
		Sfx.volume = vols[i]; Sfx.save_settings(); Sfx.play("tap"); refresh.call())
	_choice_row(box, "ขนาด UI", Prefs.SIZE_TH, Prefs.ui_size, func(i):
		Prefs.ui_size = i; Prefs.save(); main.rebuild_hud())
	_choice_row(box, "ตัวอักษร", Prefs.SIZE_TH, Prefs.font_size, func(i):
		Prefs.font_size = i; Prefs.save(); main.rebuild_hud())
	var fs := _text_button("เต็มจอ (ซ่อนแถบเว็บ)", func(): full_screen_pressed())
	fs.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	fs.visible = not phone_app()      # the installed app on a phone already has the whole screen
	box.add_child(fs)
	if not show_steps.is_valid():
		show_steps = func(st: String): open_sheet("ติดตั้งเป็นแอป", func(b: Control): build_install_steps(b, st))
	var inst := install_button(show_steps)
	if inst:
		box.add_child(inst)
	if Net.enabled and show_report.is_valid():       # the start screen (in the game it is the settings' first button)
		var rp := _text_button("แจ้งปัญหา / เจอบัค", func(): _rep_msg = ""; show_report.call())
		rp.name = "ReportOpen"
		rp.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(rp)

# ================================================================ install as an app

## what this browser can do to install the game (window.clInstall in server/web_head.html): "prompt" (its own
## install box is ready), "ios", "ios_inapp", "android", "android_inapp" (LINE, Facebook... cannot install),
## "app" (already running as the app) or "none" (nothing to offer)
static func install_state() -> String:
	if not OS.has_feature("web"):
		return "none"
	var s = JavaScriptBridge.eval("window.clInstall ? clInstall.state() : 'none'", true)
	return str(s) if s != null else "none"

## a phone running the installed app (opened from its icon): the screen is the game's alone
static func phone_app() -> bool:
	if not OS.has_feature("web"):
		return false
	return str(JavaScriptBridge.eval("window.clInstall && clInstall.app() && /Android|iPhone|iPad/.test(navigator.userAgent) ? 'y' : ''", true)) == "y"

## the "ติดตั้งเป็นแอป" button, or null when this browser has nothing to offer. A browser with its own install box
## opens it (only right after a tap, which is when this runs); otherwise `show_steps(state)` shows the steps
func install_button(show_steps: Callable) -> Button:
	var st := install_state()
	if st == "app" or st == "none":
		return null
	var b := _text_button("ติดตั้งเป็นแอป", func():
		var now := install_state()
		if now == "prompt" and str(JavaScriptBridge.eval("clInstall.go() ? 'y' : ''", true)) == "y":
			return
		show_steps.call(now))
	b.custom_minimum_size.y = 28
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	return b

## how to install, for each kind of browser (shared by the settings sheet and the start screen)
func build_install_steps(box: Control, st: String) -> void:
	match st:
		"ios":
			_note(box, "1. กดปุ่มแชร์ของ Safari (สี่เหลี่ยมมีลูกศรชี้ขึ้น)\n2. เลือก \"เพิ่มไปยังหน้าจอโฮม\" แล้วกด \"เพิ่ม\"\n3. เปิดเกมจากไอคอน Life City")
			_note(box, "ในแอปต้องเข้าสู่ระบบ Google อีกครั้ง ตัวละครเดิมอยู่ครบ")
			if Net.enabled and Net.is_guest:
				_note(box, "ตอนนี้เล่นแบบแขก ผูก Google ก่อนติดตั้ง ไม่งั้นตัวละครนี้จะไม่ตามไปในแอป", "#a8304a")
		"android":
			_note(box, "กดเมนูของ Chrome (จุดสามจุดมุมขวาบน)\nแล้วเลือก \"ติดตั้งแอป\" หรือ \"เพิ่มลงในหน้าจอหลัก\"")
		"ios_inapp", "android_inapp":
			_note(box, "ตอนนี้เปิดอยู่ในแอปอื่น (เช่น LINE หรือ Facebook) ซึ่งติดตั้งไม่ได้")
			_note(box, "กดเมนูของแอปนั้น แล้วเลือกเปิดใน %s ก่อน\nหรือคัดลอกลิงก์ไปเปิดเอง" % ("Safari" if st == "ios_inapp" else "Chrome"))
			var cp := _text_button("คัดลอกลิงก์", func(): pass)
			cp.pressed.connect(func(): DisplayServer.clipboard_set("https://lifecityth.com/"); cp.text = "คัดลอกแล้ว")
			cp.custom_minimum_size = Vector2(120, 30)
			cp.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
			box.add_child(cp)
		"prompt":
			_note(box, "กดปุ่มติดตั้งอีกครั้ง แล้วกด \"ติดตั้ง\" ในกล่องที่ขึ้นมา")
		_:
			_note(box, "เปิดเกมใน Chrome หรือ Edge แล้วกดปุ่มติดตั้งที่ช่องที่อยู่เว็บ")

## this account came into the game from another device or tab, so this one went offline (one of you in town)
func show_replaced() -> void:
	open_sheet("เล่นอยู่อีกเครื่อง", _build_replaced)

func _build_replaced(box: Control) -> void:
	_note(box, "บัญชีนี้เพิ่งเข้าเกมจากอีกเครื่องหรืออีกแท็บ\nเครื่องนี้เลยหยุดออนไลน์ไว้ก่อน จะได้ไม่มีตัวเราซ้ำสองตัว")
	# the one thing to do here: a big button, easy for a thumb
	var b := _text_button("เล่นที่เครื่องนี้", func(): close_panels(); Net.rejoin())
	b.custom_minimum_size = Vector2(200, 36)
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(b)

func _confirm_reset() -> void:
	open_sheet("ลบเซฟจริงไหม", _build_reset)

func _build_reset(box: Control) -> void:
	_note(box, "เงิน ชุด ฟาร์ม สัตว์ เพื่อน จะหายหมด")
	_row(box, null, "", [["ลบเลย", _do_reset], ["ยกเลิก", open_settings]])

func _do_reset() -> void:
	Game.reset_game()
	var pd: Dictionary = Game.player
	main.player.setup(pd.sex, pd.outfit, pd.name, Catalog.HAIR_TINTS[0])
	main.player.refresh()
	close_panels()
	main.travel("downtown")
	refresh_money()

# ================================================================ lottery

var _lotto_pick := 7

func _build_lotto(box: Control) -> void:
	var left := int(Game.lotto_next - Game.minutes)
	_note(box, "ออกรางวัลทุก %d ชั่วโมงในเกม  งวดหน้าอีก %d นาทีในเกม" % [int(Game.LOTTO_EVERY / 60.0), maxi(0, left)])
	_note(box, "ถูก 2 ตัว: %d เหรียญ   ถูกเลขท้าย: %d เหรียญ   ใบละ %d เหรียญ" % [Game.LOTTO_PRIZE_2, Game.LOTTO_PRIZE_1, Game.LOTTO_PRICE])
	if Game.lotto_last >= 0:
		_note(box, "งวดที่แล้วออก %02d" % Game.lotto_last, "#a8304a")
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 4)
	h.add_child(_text_button("-", func(): _lotto_pick = (_lotto_pick + 99) % 100; refresh_sheet()))
	var l := Label.new()
	l.text = "%02d" % _lotto_pick
	l.add_theme_font_size_override("font_size", Prefs.fs(16))
	h.add_child(l)
	h.add_child(_text_button("+", func(): _lotto_pick = (_lotto_pick + 1) % 100; refresh_sheet()))
	h.add_child(_text_button("สุ่ม", func(): _lotto_pick = randi() % 100; refresh_sheet()))
	h.add_child(_text_button("ซื้อ", func(): Game.buy_ticket(_lotto_pick); refresh_sheet()))
	box.add_child(h)
	var mine := ", ".join(Game.lotto_tickets.map(func(t): return "%02d" % t))
	_row(box, Game.item_icon("lottery"), "สลากของฉันงวดนี้: %s" % (mine if mine != "" else "-"))
	_note(box, "ใช้เหรียญในเกมเท่านั้น ไม่ใช้เงินจริง")

# ================================================================ OX (tic-tac-toe between two players)
## no house: you ask someone near you to play, both bets are held by the server, the winner takes the pot
## less 10%, a draw gives both back. Everything (the board, the turns, the clock, the money) is the server's.

const OX_BETS := [0, 20, 50, 100, 500]
const OX_FEE := 0.1
var _ox_bet := 20
var _oxg := {}                 # the game from the server: {b, turn, x, o, bet, you, over, win, got, left}
var _ox_left := 0.0            # seconds left for the player whose turn it is
var _ox_claimed := false
var _ox_invite := {}           # {from, name, bet, t}

func _ox_prize(bet: int) -> int:
	return bet * 2 - int(bet * 2 * OX_FEE)

## the table / a player's menu: who is near enough to ask
func open_ox() -> void:
	if not _oxg.is_empty() and str(_oxg.get("over", "")) == "":
		open_sheet("เกม OX", _build_ox_game, true)
		return
	open_sheet("เกม OX", _build_ox_lobby, true)

func _ox_near() -> Array:
	var out := []
	for id in main.peers:
		var a: Avatar = main.peers[id]
		if is_instance_valid(a) and absf(a.position.x - main.player.position.x) <= 150:
			out.append(a)
	out.sort_custom(func(p, q): return absf(p.position.x - main.player.position.x) < absf(q.position.x - main.player.position.x))
	return out

func _ox_bet_row(box: Control) -> void:
	var bets := HBoxContainer.new()
	bets.add_theme_constant_override("separation", 4)
	for v in OX_BETS:
		var val: int = v
		var b := _text_button(("%d" % v) if v > 0 else "ไม่เดิมพัน", func(): _ox_bet = val; refresh_sheet())
		b.theme_type_variation = "SmallButton"
		b.disabled = _ox_bet == v or Game.coins < v
		bets.add_child(b)
	box.add_child(bets)
	if _ox_bet > 0:
		_note(box, "เดิมพันคนละ %d เหรียญ ผู้ชนะได้ %d (หัก 10%%) เสมอได้คืนเต็ม" % [_ox_bet, _ox_prize(_ox_bet)])
	else:
		_note(box, "เล่นสนุกๆ ไม่เสียเหรียญ ผู้ชนะได้เสน่ห์ +2")

func _build_ox_lobby(box: Control) -> void:
	if not Net.online() or not Net.in_zone():
		_note(box, "เกม OX เล่นกับผู้เล่นคนอื่นเท่านั้น ต้องออนไลน์อยู่")
		return
	_note(box, "ชวนคนที่อยู่แถวนี้มาแข่ง OX (ไม่มีบอท) ใครเดินไม่ทันใน 30 วินาทีแพ้")
	_ox_bet_row(box)
	var near := _ox_near()
	if near.is_empty():
		_note(box, "ยังไม่มีใครอยู่ใกล้ๆ เดินไปหาผู้เล่นคนอื่น แล้วกดชวนได้เลย", "#a8304a")
		return
	for a in near:
		var who: Avatar = a
		_row(box, null, who.display_name, [["ชวนเล่น", func(): _ox_ask(who), Game.coins >= _ox_bet]])

func _ox_ask(a: Avatar) -> void:
	if not a.has_meta("peer"):
		return
	Net.send({"t": "ox_ask", "to": str(a.get_meta("peer")), "bet": _ox_bet})
	Sfx.play("menu")

## from the person menu: pick a bet, then ask
func ox_challenge(a: Avatar) -> void:
	open_sheet("ชวน %s เล่น OX" % a.display_name, func(box):
		_ox_bet_row(box)
		var go := _text_button("ส่งคำชวน", func(): _ox_ask(a); close_panels())
		go.disabled = Game.coins < _ox_bet
		box.add_child(go))

## messages from the zone server
func on_ox(m: Dictionary) -> void:
	match str(m.get("t", "")):
		"ox_msg":
			show_toast(str(m.get("text", "")))
		"ox_ask":
			_ox_invite = {"from": str(m.get("from", "")), "name": str(m.get("name", "")), "bet": int(m.get("bet", 0)), "t": 25.0}
			Sfx.play("bite")
			open_sheet("มีคนชวนเล่น OX", _build_ox_invite, true)
		"ox":
			var first := _oxg.is_empty() or str(_oxg.get("over", "")) != ""
			_oxg = m.get("g", {})
			_ox_left = float(_oxg.get("left", 30000)) / 1000.0
			_ox_claimed = false
			if str(_oxg.get("over", "")) != "":
				var w := str(_oxg.get("win", ""))
				if w == str(_oxg.get("you", "")):
					Sfx.play("reward")
				elif w != "=":
					Sfx.play("miss")
				Net.refresh()
			elif first:
				Net.refresh()          # the bet left the wallet on the server
				Sfx.play("open", -4.0)
			if first or sheet.visible:
				open_sheet("เกม OX", _build_ox_game, true)

func _build_ox_invite(box: Control) -> void:
	var inv := _ox_invite
	if inv.is_empty():
		close_panels()
		return
	var bet: int = inv.bet
	_note(box, "%s ชวนคุณเล่น OX" % inv.name)
	_note(box, ("เดิมพันคนละ %d เหรียญ ผู้ชนะได้ %d" % [bet, _ox_prize(bet)]) if bet > 0 else "ไม่เดิมพัน เล่นสนุกๆ", "#a8304a")
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var yes := _text_button("รับคำท้า", func():
		Net.send({"t": "ox_yes", "from": inv.from})
		_ox_invite = {}
		close_panels())
	yes.disabled = Game.coins < bet
	h.add_child(yes)
	h.add_child(_text_button("ไม่รับ", func():
		Net.send({"t": "ox_no", "from": inv.from})
		_ox_invite = {}
		close_panels()))
	box.add_child(h)
	if Game.coins < bet:
		_note(box, "เหรียญไม่พอเดิมพัน")
	_note(box, "ตอบภายใน %d วินาที" % int(ceilf(inv.t)))

func _ox_process(delta: float) -> void:
	if not _ox_invite.is_empty():
		_ox_invite.t -= delta
		if _ox_invite.t <= 0.0:
			_ox_invite = {}
			if sheet.visible and _sheet_title.text == "มีคนชวนเล่น OX":
				close_panels()
	if _oxg.is_empty() or str(_oxg.get("over", "")) != "":
		return
	_ox_left -= delta
	# the other player's clock ran out: ask the server to end it (it checks the time itself)
	if _ox_left < -1.0 and not _ox_claimed and str(_oxg.get("turn", "")) != str(_oxg.get("you", "")):
		_ox_claimed = true
		Net.send({"t": "ox_claim"})

func _build_ox_game(box: Control) -> void:
	var g := _oxg
	if g.is_empty():
		_build_ox_lobby(box)
		return
	var you := str(g.get("you", "X"))
	var me_name := "คุณ"
	var them := str(g.get("o", "")) if you == "X" else str(g.get("x", ""))
	_note(box, "%s (%s)  vs  %s (%s)" % [me_name, you, them, "O" if you == "X" else "X"])
	var bet := int(g.get("bet", 0))
	if bet > 0:
		_note(box, "เดิมพันคนละ %d  ผู้ชนะได้ %d" % [bet, _ox_prize(bet)])
	var over := str(g.get("over", ""))
	var my_turn := over == "" and str(g.get("turn", "")) == you
	if over == "":
		_note(box, ("ตาคุณ! เหลือ %d วินาที" if my_turn else "รอ " + them + " เดิน... %d วินาที") % maxi(0, int(ceilf(_ox_left))), "#2f8a6e" if my_turn else "#6b5a6e")
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 2)
	grid.add_theme_constant_override("v_separation", 2)
	var b: Array = g.get("b", [])
	for i in 9:
		var idx := i
		var v := str(b[i]) if i < b.size() else ""
		var c := Button.new()
		c.text = v if v != "" else " "
		c.custom_minimum_size = Vector2(44, 38)
		c.focus_mode = Control.FOCUS_NONE
		c.add_theme_font_size_override("font_size", Prefs.fs(18))
		c.add_theme_color_override("font_disabled_color", Color("#2a4e9a") if v == you else Color("#e84a5f"))
		c.disabled = v != "" or not my_turn
		c.pressed.connect(func(): Net.send({"t": "ox_move", "i": idx}); Sfx.play("menu", -6.0))
		grid.add_child(c)
	var center := CenterContainer.new()
	center.add_child(grid)
	box.add_child(center)
	if over != "":
		var w := str(g.get("win", ""))
		var why := str(g.get("why", ""))
		var got := int(g.get("got", 0))
		var text := ""
		if w == "=":
			text = "เสมอ!" + (" ได้เงินเดิมพันคืน %d" % got if got > 0 else "")
		elif w == you:
			text = "ชนะ! " + ("ได้ %d เหรียญ" % got if got > 0 else "เสน่ห์ +2")
			if why == "time":
				text += " (อีกฝ่ายเดินไม่ทัน)"
			elif why == "left" or why == "quit":
				text += " (อีกฝ่ายออกจากเกม)"
		else:
			text = "แพ้แล้ว ลองใหม่นะ" + (" (หมดเวลา)" if why == "time" else "")
		_note(box, text, "#a8304a")
		box.add_child(_text_button("ปิด", func(): _oxg = {}; close_panels()))
	else:
		var q := _text_button("ยอมแพ้", func(): Net.send({"t": "ox_quit"}))
		q.theme_type_variation = "SmallButton"
		box.add_child(q)

# ================================================================ farm

var farm_tool := "look"
var seed_crop := "spinach"
var _farm_sel := -1
var _tool_btns := {}

## [id, name, item whose icon the tile shows ("" = its own generated icon ui_glyph_<id>)]
const TOOLS := [["look", "แตะอัตโนมัติ", ""], ["plant", "ปลูก", "seed_spinach"], ["water", "รดน้ำ", ""], ["spray", "ฆ่าแมลง", "pesticide"],
	["clean", "ล้างพิษ", "cleaner"], ["fert", "ใส่ปุ๋ย", "fertilizer"], ["harvest", "เก็บ", ""]]

func _build_farm_bar() -> void:
	farm_bar = VBoxContainer.new()
	farm_bar.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	farm_bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	farm_bar.offset_right = -6
	farm_bar.offset_top = 34
	farm_bar.grow_vertical = Control.GROW_DIRECTION_END
	farm_bar.alignment = BoxContainer.ALIGNMENT_BEGIN
	farm_bar.visible = false
	chrome.add_child(farm_bar)
	# one row of tiles: the tools, then "do every plot" and "buy a plot"; the plant tile shows the seed
	# that will be planted (tap it again to switch seed), the line under the row names the tool
	var h := GridContainer.new()          # one row on a wide screen, two rows in portrait (see _layout)
	h.columns = 10
	h.add_theme_constant_override("h_separation", 2)
	h.add_theme_constant_override("v_separation", 2)
	h.size_flags_horizontal = Control.SIZE_SHRINK_END
	farm_bar.add_child(h)
	_farm_grid = h
	for t in TOOLS:
		var id: String = t[0]
		var icon = Game.item_icon(t[2]) if t[2] != "" else id
		var b := _tile(icon, func():
			if id == "plant" and farm_tool == "plant":
				var ks := Game.CROPS.keys()
				seed_crop = ks[(ks.find(seed_crop) + 1) % ks.size()]
			_set_tool(id), t[1], true)
		h.add_child(b)
		_tool_btns[id] = b
	h.add_child(_tile("all", _farm_all, "ทำทุกแปลง"))
	h.add_child(_tile("plot", ask_buy_plot, "ซื้อแปลง"))
	var help := _text_button("?", open_farm_help)       # how farming works, any time
	help.custom_minimum_size = Vector2(TILE, TILE)           # as big as the other tiles (a thumb)
	help.add_theme_font_size_override("font_size", Prefs.fs(15))
	h.add_child(help)
	farm_info = _outlined(Label.new(), 12, "#ffffff")
	farm_info.custom_minimum_size.x = 300
	farm_info.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	farm_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	farm_bar.add_child(farm_info)
	_set_tool("look")

func _set_tool(id: String) -> void:
	farm_tool = id
	for k in _tool_btns:
		_tool_btns[k].set_pressed_no_signal(k == id)
	_tool_btns["plant"].icon = Game.item_icon("seed_" + seed_crop)
	_update_farm_info()

func farm_tap(i: int) -> void:
	_farm_sel = i
	_apply_tool(i)
	main.refresh_farm()
	_update_farm_info()

func _apply_tool(i: int) -> void:
	match farm_tool:
		"look": _auto_tap(i)
		"plant": Game.plant(i, seed_crop); Sfx.play("plant")
		"water": Game.water(i); Sfx.play("water", -4.0)
		"spray": Game.spray(i)
		"clean": Game.clean_plot(i)
		"fert": Game.fertilize(i)
		"harvest":
			var p: Dictionary = Game.plots[i]
			if Game.plot_ready(p):
				var name: String = Game.CROPS[p.crop].name
				var n := Game.harvest(i)
				Sfx.play("harvest")
				show_toast("เก็บ%sได้ %d" % [name, n])
			elif p.crop != "" and Game.plot_stage(p) == 4 and p.quality <= 0.0:
				Game.clear_plot(i)
				show_toast("ถอนผักที่ตายแล้วออก")

## the easy way (the default tool): tap a plot and the game does what that plot needs right now
func _auto_tap(i: int) -> void:
	var p: Dictionary = Game.plots[i]
	if p.crop == "":
		var sd := seed_crop if Game.count("seed_" + seed_crop) > 0 else _any_seed()
		if sd == "" and not _farm_help_seen and _farm_new():      # the first plot ever tapped, no seeds: how it all works
			open_farm_help()
			return
		if sd == "":
			_farm_need(Game.item_icon("seed_spinach"), "ยังไม่มีเมล็ดพันธุ์",
				"เดินไปทางขวา ที่ร้านเมล็ดพันธุ์ (ป้ายถุงเมล็ด) กดปุ่มร้าน แล้วซื้อเมล็ด\nจากนั้นกลับมาแตะแปลงดินว่างเพื่อปลูก")
			return
		seed_crop = sd
		Game.plant(i, sd)
		Sfx.play("plant")
		show_toast("ปลูก%sแล้ว! ผักจะโตเองตามเวลา คอยแตะรดน้ำเมื่อดินแห้ง" % Game.CROPS[sd].name)
	elif Game.plot_ready(p):
		var name: String = Game.CROPS[p.crop].name
		var n := Game.harvest(i)
		Sfx.play("harvest")
		show_toast("เก็บ%sได้ %d (อยู่ในกระเป๋า)" % [name, n])
	elif Game.plot_stage(p) == 4 and p.quality <= 0.0:
		Game.clear_plot(i)
		show_toast("ถอนผักที่ตายแล้วออก ปลูกใหม่ได้เลย")
	elif p.toxin:
		if Game.count("cleaner") > 0:
			Game.clean_plot(i)
			show_toast("ล้างสารพิษแล้ว")
		else:
			_farm_need(Game.item_icon("cleaner"), "แปลงนี้มีสารพิษ (สีม่วง)", "ซื้อน้ำยาล้างพิษที่ร้านเมล็ดพันธุ์ แล้วแตะแปลงนี้อีกครั้ง")
	elif p.pests:
		if Game.count("pesticide") > 0:
			Game.spray(i)
			show_toast("ฉีดยาฆ่าแมลงแล้ว")
		else:
			_farm_need(Game.item_icon("pesticide"), "แปลงนี้มีแมลง", "ซื้อยาฆ่าแมลงที่ร้านเมล็ดพันธุ์ แล้วแตะแปลงนี้อีกครั้ง")
	elif p.water < 70.0:
		Game.water(i)
		Sfx.play("water", -4.0)
		show_toast("รดน้ำแล้ว (ฟรี)")
	else:
		show_toast("%s โต %d%% รออีกหน่อยนะ" % [Game.CROPS[p.crop].name, int(p.growth)])

func _any_seed() -> String:
	for c in Game.CROPS:
		if Game.count("seed_" + c) > 0:
			return c
	return ""

## a clear popup that says what to do next
func _farm_need(icon: Texture2D, title: String, what: String) -> void:
	Sfx.play("error", -6.0)
	open_sheet(title, func(box):
		_row(box, _x2(icon), what)
		var ok := _text_button("เข้าใจแล้ว", close_panels)
		ok.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(ok))

var _farm_help_seen := false
## has not planted anything yet
func _farm_new() -> bool:
	return int(Game.guide.get("plant", 0)) == 0

func open_farm_help() -> void:
	_farm_help_seen = true
	open_sheet("วิธีปลูกผัก", func(box):
		_note(box, "ง่ายที่สุด: แค่แตะแปลงดิน เกมจะทำให้เองว่าต้อง ปลูก / รดน้ำ / เก็บ")
		_row(box, Game.item_icon("seed_spinach"), "1. ซื้อเมล็ดที่ร้านเมล็ดพันธุ์ (เดินไปทางขวา ป้ายถุงเมล็ด)")
		_row(box, Catalog.tex(S + "farm/farm_plot_dry.png"), "2. แตะแปลงดินว่าง = ปลูก")
		_row(box, Catalog.ui("ui_glyph_water_normal"), "3. ดินแห้ง แตะแปลง = รดน้ำ (ฟรี)")
		_row(box, Game.item_icon("pesticide"), "4. มีแมลง / สารพิษสีม่วง แตะแปลง = ใช้ยา (ซื้อที่ร้าน)")
		_row(box, Catalog.ui("ui_glyph_harvest_normal"), "5. ผักโตเต็มที่ แตะ = เก็บ ผักไปอยู่ในกระเป๋า กินหรือขายได้")
		_row(box, Catalog.ui("ui_glyph_all_normal"), "ปุ่มด้านบน: เลือกเครื่องมือเอง แล้วกดดาวเพื่อทำทุกแปลงทีเดียว")
		var ok := _text_button("เข้าใจแล้ว เริ่มปลูก!", close_panels)
		ok.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		box.add_child(ok))

func _farm_all() -> void:
	if farm_tool == "look":
		show_toast("เลือกเครื่องมือด้านบนก่อน (เช่น รดน้ำ) แล้วกดดาวเพื่อทำทุกแปลง")
		return
	var total := 0
	for i in Game.plots.size():
		if farm_tool == "harvest":
			var p: Dictionary = Game.plots[i]
			if Game.plot_ready(p):
				total += Game.harvest(i)
		elif farm_tool == "plant":
			if Game.plots[i].crop == "" and Game.count("seed_" + seed_crop) > 0:
				Game.plant(i, seed_crop)
		else:
			_apply_tool(i)
	if farm_tool == "harvest":
		show_toast("เก็บเกี่ยวได้ทั้งหมด %d" % total)
	main.refresh_farm()
	_set_tool(farm_tool)

func ask_buy_plot() -> void:
	open_sheet("ซื้อแปลงปลูกผัก", _build_buy_plot)

func _build_buy_plot(box: Control) -> void:
	_note(box, "ตอนนี้มี %d แปลง (สูงสุด %d)" % [Game.plots.size(), Game.PLOTS_MAX])
	if Game.plots.size() < Game.PLOTS_MAX:
		_row(box, Catalog.tex(S + "farm/farm_plot_dry.png"), "แปลงที่ %d ราคา %d เหรียญ" % [Game.plots.size() + 1, Game.plot_price()], [["ซื้อ", Game.buy_plot]])

func _update_farm_info() -> void:
	if farm_info == null:
		return
	var tips := {"look": "แตะแปลงได้เลย เกมจะปลูก / รดน้ำ / เก็บให้เอง", "plant": "แตะแปลงว่างเพื่อปลูก", "water": "แตะแปลงเพื่อรดน้ำ (ฟรี)",
		"spray": "แตะแปลงที่มีแมลง (ใช้ยาฆ่าแมลง)", "clean": "แตะแปลงที่มีสารพิษสีม่วง", "fert": "ใส่ปุ๋ยให้โตเร็วขึ้น 1.5 เท่า", "harvest": "แตะผักที่โตเต็มที่"}
	var t: String = tips.get(farm_tool, "")
	if _farm_sel >= 0 and _farm_sel < Game.plots.size():
		var p: Dictionary = Game.plots[_farm_sel]
		if p.crop == "":
			t += "\nแปลง %d: ว่าง" % (_farm_sel + 1)
		else:
			t += "\nแปลง %d: %s โต %d%%  คุณภาพ %d%%  น้ำ %d%%%s%s%s" % [_farm_sel + 1, Game.CROPS[p.crop].name, int(p.growth), int(p.quality), int(p.water),
				"  มีแมลง!" if p.pests else "", "  มีสารพิษ!" if p.toxin else "", ("  เก็บได้ %d" % Game.plot_yield(p)) if Game.plot_ready(p) else ""]
			if p.quality < Game.QUALITY_MIN_FULL:
				t += "  (คุณภาพต่ำกว่า 10% ได้แค่ 1)"
	farm_info.text = t

# ================================================================ animal pen

func _build_pen(box: Control) -> void:
	_note(box, "ใช้ %d/%d ช่อง   ความสกปรก %d%%   สัตว์ไม่ตายจนกว่าจะหมดอายุขัย" % [Game.slots_used(), Game.PEN_SLOTS, int(Game.pen_dirt)])
	_row(box, Game.item_icon("cleaner"), "ทำความสะอาดคอก (ใช้น้ำยา 1, มี %d)\nต้องสะอาดก่อนซื้อสัตว์" % Game.count("cleaner"), [["ทำความสะอาด", Game.clean_pen]])
	_header(box, "ซื้อสัตว์")
	for k in Game.ANIMALS:
		var kind: String = k
		var d: Dictionary = Game.ANIMALS[k]
		var why := Game.can_buy_animal(k)
		_row(box, Game.item_icon("animal_" + k), "%s %d เหรียญ  ใช้ %d ช่อง  อายุ %d วัน%s" % [d.name, d.buy, d.slots, d.days, ("\n" + why) if why != "" else ""],
			[["ซื้อ", Game.buy_animal.bind(kind), why == ""]])
	_header(box, "สัตว์ของฉัน (%d)" % Game.animals.size())
	for a in Game.animals:
		_animal_row(box, a)
	if Game.log_lines.size() > 0:
		_header(box, "เหตุการณ์ในฟาร์ม")
		for l in Game.log_lines:
			_note(box, l)

func _animal_row(box: Control, a: Dictionary) -> void:
	var d: Dictionary = Game.ANIMALS[a.kind]
	var days_left := int((d.days * 1440.0 - a.age) / 1440.0) + 1
	var txt := "%s  สุขภาพ %d%%  อิ่ม %d%%  เหลืออายุ %d วัน%s" % [d.name, int(a.health), int(a.food), days_left, "  ป่วย!" if a.sick else ""]
	if d.product != "":
		txt += "\n%s รอเก็บ %d" % [Game.item_name(d.product), int(a.product)]
	var btns := [["ให้อาหาร", func(): Game.feed(a)]]
	if a.sick:
		btns.append(["รักษา", func(): Game.cure(a)])
	if d.product != "":
		btns.append(["เก็บ", func(): Game.collect(a), a.product >= 1.0])
	btns.append(["ขาย %d" % Game.animal_price(a), Game.sell_animal.bind(a)])
	_row(box, Game.item_icon("animal_" + a.kind), txt, btns)

func open_animal(a: Dictionary) -> void:
	open_sheet(Game.ANIMALS[a.kind].name, _build_animal.bind(a), true)

func _build_animal(box: Control, a: Dictionary) -> void:
	if not a in Game.animals:
		_note(box, "ตัวนี้ไม่อยู่แล้ว")
		return
	_animal_row(box, a)
	var feed: String = Game.ANIMALS[a.kind].feed
	_note(box, "อาหาร: %s (มี %d)   ยารักษา (มี %d)  ซื้อได้ที่ร้านเมล็ดพันธุ์" % [Game.item_name(feed), Game.count(feed), Game.count("medicine")])

# ================================================================ fishing
# plain fishing like a fishing game: big clear buttons on the right — cast, pull when the bobber dips,
# and sell the catch right here at the pier. No minigame.

var _fish_state := ""     # "" / wait / bite
var _fish_t := 0.0
var _fish_label: Label
var _fish_bar: HBoxContainer      # the three big buttons (only in the fishing zone)
var _fish_cast_btn: Control
var _fish_pull_btn: Control
var _fish_sell_btn: Control
var _fish_bait: Label
var _fish_btn: Control            # kept for older callers: the pull button
var _key_hold := false
const BITE_TIME := 1.6            # how long the bobber stays under before the fish gets away
const BITE_FIRST := 20.0          # a new player's first fish waits for them (Game.first_fish, the server's rule)
const REEL_WALK := 0.5            # walking this long with the line out, before a bite, takes it in
var _fish_first := false          # this cast is for the first fish
var _fish_still := false          # nobody pushes to walk since the cast (a stick still held from walking does not count)
var _fish_walk := 0.0
var _fish_teach := ""             # the button a new player is shown: "cast" / "sell"
var _fish_teach_t := 0.0

func _build_fish_box() -> void:
	fish_box = VBoxContainer.new()
	fish_box.set_anchors_preset(Control.PRESET_CENTER_TOP)
	fish_box.offset_top = 70
	fish_box.offset_left = -130
	fish_box.offset_right = 130
	fish_box.visible = false
	chrome.add_child(fish_box)
	_fish_label = _outlined(Label.new(), 14, "#ffffff")
	_fish_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_fish_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	fish_box.add_child(_fish_label)

	_fish_bar = HBoxContainer.new()
	_fish_bar.alignment = BoxContainer.ALIGNMENT_END
	_fish_bar.add_theme_constant_override("separation", 6)
	_fish_bar.visible = false
	action_box.add_child(_fish_bar)       # on the right with the other activity buttons
	_fish_sell_btn = _fish_button("sell", "ขายปลา", _open_fish_sell)
	_fish_pull_btn = _fish_button("pull", "ดึง!", _fish_pull)
	_fish_cast_btn = _fish_button("cast", "โยนเบ็ด", _fish_cast)
	_fish_btn = _fish_pull_btn
	_fish_bait = _outlined(Label.new(), 10, "#ffffff")
	_fish_bait.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_fish_bait.visible = false
	action_box.add_child(_fish_bait)

## a big generated round button with its name under it
func _fish_button(icon: String, text: String, cb: Callable) -> Control:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 0)
	var b := TextureButton.new()
	b.focus_mode = Control.FOCUS_NONE      # a clicked button must not catch Space / Enter afterwards (PC)
	b.texture_normal = Catalog.ui("ui_fish_%s_normal" % icon)
	b.ignore_texture_size = true
	b.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	b.custom_minimum_size = Vector2(47, 47)
	b.button_down.connect(func(): b.modulate = Color(0.8, 0.8, 0.8))
	b.button_up.connect(func(): b.modulate = Color.WHITE)
	b.pressed.connect(cb)
	b.name = "btn"
	v.add_child(b)
	var l := _outlined(Label.new(), 11, "#ffffff")
	l.text = text
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(l)
	_fish_bar.add_child(v)
	return v

func _fish_enable(btn: Control, on: bool) -> void:
	var b: TextureButton = btn.get_node("btn")
	b.disabled = not on
	btn.modulate = Color.WHITE if on else Color(1, 1, 1, 0.45)

## the fishing buttons show on the fishing pier, and on the island at its fishing place (or while the line is out)
func _fish_here() -> bool:
	return main.zone == "fishing" or (main.zone == "island" and (main.can_fish() or _fish_state != ""))

func _fish_sync() -> void:
	if _fish_bar == null:
		return
	var here: bool = _fish_here()
	_fish_bar.visible = here
	_fish_bait.visible = here
	_fish_bait.text = "เหยื่อ %d   เบ็ด %s" % [Game.count("bait"), "มี" if Game.count("rod") > 0 else "ไม่มี"]
	_fish_enable(_fish_cast_btn, _fish_state == "")
	# lit only while a fish is on; dim before that, but it still answers a tap (with "not yet")
	_fish_enable(_fish_pull_btn, _fish_state == "bite")
	if _fish_state == "wait":
		(_fish_pull_btn.get_node("btn") as TextureButton).disabled = false
	_fish_enable(_fish_sell_btn, _fish_state == "")
	_fish_pull_btn.scale = Vector2.ONE

func _fish_cast() -> void:
	if _fish_state != "":
		return
	if Game.count("bait") <= 0:
		show_toast("เหยื่อหมด ซื้อได้ที่ร้านเหยื่อ")
		return
	if not main.start_fishing():
		return
	_fish_teach_show("")
	_fish_state = "wait"
	Sfx.play("cast")
	_fish_first = main.zone == "fishing" and Game.first_fish()
	_fish_still = false
	_fish_walk = 0.0
	# the server refuses a pull sooner than 6 s after the cast (1 s for the first fish)
	_fish_t = randf_range(3.0, 4.5) if _fish_first else randf_range(8.0, 18.0)
	fish_box.visible = true
	_fish_label.text = "รอแป๊บเดียว พอปลากินเบ็ด\nปุ่ม ดึง! จะสว่าง" if _fish_first else "รอปลากินเบ็ด..."
	_fish_sync()

func _fish_pull() -> void:
	match _fish_state:
		"wait":            # too soon: nothing is lost (the line used to come in, the bait gone)
			_fish_label.text = "ปลายังไม่กินเบ็ด\nรอให้ปุ่ม ดึง! สว่างก่อน"
		"bite":
			var f := ""
			if Net.online():          # the server says whether it bit and which fish it is
				_fish_state = "reel"
				var r: Dictionary = await Net.act_wait("fish_pull")
				if not r.get("ok", false):
					_fish_end("ปลาหลุดไปแล้ว")
					return
				f = str(r.get("fish", ""))
				if f == "":
					f = "_" + str(r.get("miss", "escape"))
			else:
				f = Game.roll_sea_fish() if main.zone == "island" else Game.roll_fish()
			var lines: Array = Game.FISH_LINES.get(f, [])
			if f.begins_with("_"):          # the line broke / the fish got away: nothing in the bag
				var m: String = lines.pick_random() if not lines.is_empty() else "ปลาหลุดไปแล้ว"
				main.player.say(m)
				_fish_end(m)
				return
			Game.add_item(f, 1)
			if f.begins_with("fish_junk"):
				Sfx.play("miss")
				var m2: String = lines.pick_random() if not lines.is_empty() else "ได้%s" % Game.item_name(f)
				main.player.say(m2)
				_fish_end("%s (ขายได้ %d เหรียญ)" % [m2, Game.ITEMS[f].sell])
				return
			Sfx.play("catch")
			main.player.say("ได้%sแล้ว!" % Game.item_name(f))
			_fish_end("ได้%s! (ขายได้ %d เหรียญ)" % [Game.item_name(f), Game.ITEMS[f].sell])

## kept so older callers still work: pressing down pulls
func _fish_hold(on: bool) -> void:
	if on:
		_fish_pull()

func _fish_process(delta: float) -> void:
	if not _fish_here():
		return
	var key := Input.is_physical_key_pressed(KEY_SPACE) and not typing()   # space: cast, then pull
	if key and not _key_hold:
		if _fish_state == "":
			_fish_cast()
		else:
			_fish_pull()
	_key_hold = key
	_fish_teach_process(delta)
	if _fish_state == "":
		return
	_fish_t -= delta
	match _fish_state:
		"wait":
			if _fish_t <= 0.0:
				_fish_state = "bite"
				_fish_t = BITE_FIRST if _fish_first else BITE_TIME
				_fish_label.text = "ปลากินเบ็ดแล้ว!\nกด ดึง! ได้เลย" if _fish_first else "ปลากินเบ็ด! กด ดึง! เร็ว!"
				Sfx.play("bite")
				main.bobber_bite(true)
				_fish_sync()
				return
			# off to somewhere else: a new push on the stick (or the keys) takes the line in and lets them walk
			var push: bool = main.walk_input() != Vector2.ZERO
			if not push:
				_fish_still = true
				_fish_walk = 0.0
			elif _fish_still:
				_fish_walk += delta
				if _fish_walk >= REEL_WALK:
					_fish_end("เก็บเบ็ดแล้ว", "")
		"bite":
			# the pull button throbs while the fish is on
			var k := 1.0 + 0.12 * absf(sin(_fish_t * 12.0))
			_fish_pull_btn.pivot_offset = _fish_pull_btn.size / 2
			_fish_pull_btn.scale = Vector2(k, k)
			if _fish_t <= 0.0:
				_fish_end("ปลาหลุดไปแล้ว ช้าไปนิด")

## a new player at the pier: the button to press next throbs, the cast (until their first fish) and then the sale
## (until their first), with a line that says so for the cast
func _fish_teach_process(delta: float) -> void:
	var t := ""
	if _fish_state == "" and main.zone == "fishing" and Net.online() and not window_open():
		if Game.first_fish():
			t = "cast" if Game.count("rod") > 0 and Game.count("bait") > 0 else ""
		elif int(Game.guide.get("sell", 0)) == 0 and Game.storage.keys().any(func(id): return Game.ITEMS.get(id, {}).get("kind", "") == "fish"):
			t = "sell"
	if t != _fish_teach:
		_fish_teach_show(t)
	if t == "":
		return
	# the words, unless a message is up there or the button with a reward (it hides behind them)
	fish_box.visible = t == "cast" and Game.guide_ready() == 0 and toast_lbl.modulate.a <= 0.01
	_fish_teach_t += delta
	var b := _fish_cast_btn if t == "cast" else _fish_sell_btn
	var k := 1.0 + 0.1 * absf(sin(_fish_teach_t * 4.0))
	b.pivot_offset = b.size / 2
	b.scale = Vector2(k, k)

func _fish_teach_show(t: String) -> void:
	_fish_teach = t
	for b in [_fish_cast_btn, _fish_sell_btn]:
		b.scale = Vector2.ONE
	if _fish_state == "":
		fish_box.visible = false
		_fish_label.text = "ถึงท่าน้ำแล้ว!\nกดปุ่ม โยนเบ็ด ได้เลย"

func _fish_end(msg: String, sound := "miss") -> void:
	if not msg.begins_with("ได้") and sound != "":
		Sfx.play(sound)
	_fish_state = ""
	_key_hold = Input.is_physical_key_pressed(KEY_SPACE)
	show_toast(msg)
	fish_box.visible = false
	main.stop_fishing()
	_fish_sync()

## sell the catch at the pier: every fish in the bag, one by one or all at once
func _open_fish_sell() -> void:
	open_sheet("ขายปลา", _build_fish_sell)

func _build_fish_sell(box: Control) -> void:
	var ids: Array = Game.storage.keys().filter(func(id): return Game.ITEMS.get(id, {}).get("kind", "") == "fish")
	ids.sort_custom(func(x, y): return Game.ITEMS[x].sell > Game.ITEMS[y].sell)
	if ids.is_empty():
		_note(box, "ยังไม่มีปลา กดโยนเบ็ดก่อนนะ")
		return
	var total := 0
	for id in ids:
		total += Game.ITEMS[id].sell * Game.count(id)
	_row(box, Catalog.ui("ui_fish_sell_normal"), "ขายปลาทั้งหมด ได้ %d เหรียญ" % total, [["ขายหมดเลย", func():
		for id in ids:
			Game.sell_item(id, Game.count(id))]])
	for id in ids:
		var it: String = id
		_row(box, Game.item_icon(id), "%s x%d\nตัวละ %d เหรียญ" % [Game.item_name(id), Game.count(id), Game.ITEMS[id].sell],
			[["ขาย 1", func(): Game.sell_item(it, 1)], ["ขายหมด", func(): Game.sell_item(it, Game.count(it))]])

# ================================================================ the mine
## The cave (main.gd, in through the mine's tunnels): six rocks on its floor. Walk to a rock (or tap it) and swing the
## pickaxe at it (a swing a second); each kind takes a few swings, a broken rock drops its ore into the bag and a new
## rock takes its place (the server rolls them, what a rock holds is never the game's word). Every swing costs a little
## fullness and wears the pickaxe. Ore sells at the tools shop outside. In the cave the line under the clock (where the
## farm tools are on the farm) says how the pickaxe, fullness and storage stand.
const ROCK_NAMES := {"stone": "หินธรรมดา", "coal": "หินถ่าน", "copper": "หินแร่ทองแดง", "iron": "หินแร่เหล็ก",
	"silver": "หินแร่เงิน", "gold": "หินแร่ทองคำ", "gem": "หินประกายเพชร"}
var _cave_note := ""        # a word after a swing (too fast, why not), until the next change

## the cave's status line; note: a word to show under it ("" = the reason a swing cannot be made, if any)
func update_cave_info(note := "") -> void:
	if main == null or main.zone != "mine_cave" or farm_info == null:
		return
	_cave_note = note
	var why := Game.mine_block()
	var picks := Game.count("pickaxe")
	var line := "อีเต้อ %d อัน%s   อิ่ม %d   โกดัง %d/%d" % [picks,
		" (สึก %d%%)" % (int(Game.mine.get("wear", 0)) * 100 / Game.PICK_HITS) if picks > 0 else "",
		int(Game.hunger), Game.storage_total(), Game.STORAGE_MAX]
	var extra := note if note != "" else why
	if extra == "" and main.rock_near() < 0:
		extra = "เดินไปที่ก้อนหิน หรือแตะก้อนหิน เพื่อทุบ"
	farm_info.text = line + ("\n" + extra if extra != "" else "")
	farm_info.add_theme_color_override("font_color", Color("#ffb3c0") if why != "" or note != "" else Color.WHITE)

## the tools shop: pickaxes, and the ore bought back at its price
func _build_mine_shop(box: Control) -> void:
	_build_shop_items(box, ["pickaxe"])
	_note(box, "อีเต้อ 1 อันทุบได้ %d ครั้ง" % Game.PICK_HITS)
	var ores: Array = Game.storage.keys().filter(func(id): return Game.ITEMS.get(id, {}).get("kind", "") == "ore")
	ores.sort_custom(func(x, y): return Game.ITEMS[x].sell > Game.ITEMS[y].sell)
	_header(box, "รับซื้อแร่")
	if ores.is_empty():
		_note(box, "ยังไม่มีแร่ เข้าถ้ำไปขุดก่อนนะ")
		return
	var total := 0
	for id in ores:
		total += int(Game.ITEMS[id].sell) * Game.count(id)
	_row(box, Game.item_icon("ore_gold"), "ขายแร่ทั้งหมด ได้ %d เหรียญ" % total, [["ขายหมดเลย", func():
		for id in ores:
			Game.sell_item(id, Game.count(id))]])
	for id in ores:
		var it: String = id
		_row(box, Game.item_icon(id), "%s x%d\nก้อนละ %d เหรียญ" % [Game.item_name(id), Game.count(id), int(Game.ITEMS[id].sell)],
			[["ขาย 1", func(): Game.sell_item(it, 1)], ["ขายหมด", func(): Game.sell_item(it, Game.count(it))]])

# ================================================================ jail

func _build_jail_box() -> void:
	jail_box = VBoxContainer.new()       # short status under the money; the bail button is on the right
	jail_box.position = Vector2(6, meters_bottom() + TOP_GAP + 1.0)      # under the fullness / aggression meters
	jail_box.custom_minimum_size.x = 250
	jail_box.visible = false
	chrome.add_child(jail_box)
	var l := _outlined(Label.new(), 12, "#ff7b8a")
	jail_box.add_child(l)
	var note := _outlined(Label.new(), 11, "#ffffff")
	jail_box.add_child(note)
	# the way out: a big button to the park to pick up trash (back in the cage after, free 10 s later)
	_service_btn = _text_button("ไปบำเพ็ญประโยชน์ (เก็บขยะ)", func(): main.start_service())
	_service_btn.custom_minimum_size = Vector2(0, 44)
	_service_btn.add_theme_font_size_override("font_size", Prefs.fs(14))
	_service_btn.add_theme_color_override("font_color", Color("#a8304a"))
	_service_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
	_service_btn.visible = false
	action_box.add_child(_service_btn)
	_bail_btn = _text_button("ประกันตัว %s เหรียญ" % Game.comma(Game.BAIL_COINS), Game.pay_bail)
	_bail_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
	_bail_btn.visible = false
	action_box.add_child(_bail_btn)       # on the right with the other activity buttons

var faint_box: VBoxContainer
var _amb_btn: Button

func _build_faint_box() -> void:
	faint_box = VBoxContainer.new()
	faint_box.position = Vector2(6, meters_bottom() + TOP_GAP + 1.0)
	faint_box.custom_minimum_size.x = 260
	faint_box.visible = false
	chrome.add_child(faint_box)
	faint_box.add_child(_outlined(Label.new(), 12, "#ff7b8a"))
	var note := _outlined(Label.new(), 10, "#ffffff")
	note.text = "รอเพื่อนเอาของกินมาให้ เรียกรถพยาบาล\nหรือรอจนฟื้นเอง (ฟื้นเองจะยังหิวอยู่)"
	faint_box.add_child(note)
	_amb_btn = _text_button("เรียกรถพยาบาล %d เหรียญ" % Game.AMBULANCE_PRICE, func(): main.call_ambulance())
	_amb_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
	_amb_btn.visible = false
	action_box.add_child(_amb_btn)

# ================================================================ helpers

func _make_theme() -> Theme:
	var th := Theme.new()
	# Noto Sans Thai (OFL) bundled in assets/fonts: latin subset first, thai subset as fallback
	th.default_font = Catalog.font
	th.default_font_size = Prefs.fs(10)
	# small buttons in rows (ซื้อ, x1, x10, ใช้ ...): a clean round pill with room around the text,
	# 28 px tall (was 23: about 25 points on a phone, too small for a thumb in a list)
	th.set_type_variation("SmallButton", "Button")
	var pill := {"normal": "#8fe3cf", "hover": "#a6ecdb", "pressed": "#5fc7b0", "hover_pressed": "#5fc7b0", "disabled": "#d9d2d6"}
	for st in ["normal", "hover", "pressed", "focus", "disabled", "hover_pressed"]:
		if st == "focus":
			th.set_stylebox(st, "SmallButton", StyleBoxEmpty.new())
			continue
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(pill[st])
		sb.border_color = Color("#3b2d3f") if st != "disabled" else Color("#9a8f98")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(11)
		sb.anti_aliasing = false   # crisp pixel edge like the rest of the art
		sb.content_margin_left = 12
		sb.content_margin_right = 12
		sb.content_margin_top = 6
		sb.content_margin_bottom = 6
		if st in ["pressed", "hover_pressed"]:
			sb.content_margin_top = 7      # the label sinks 1px when pressed
			sb.content_margin_bottom = 5
		th.set_stylebox(st, "SmallButton", sb)
	th.set_constant("h_separation", "SmallButton", 4)
	th.set_color("font_disabled_color", "SmallButton", Color("#8a7f88"))
	var n := _style("ui_button_mint_normal")
	var p := _style("ui_button_mint_pressed")
	th.set_stylebox("normal", "Button", n)
	th.set_stylebox("hover", "Button", n)
	th.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	th.set_stylebox("pressed", "Button", p)
	var dis := _style("ui_button_mint_normal")
	dis.modulate_color = Color(0.75, 0.75, 0.75)
	th.set_stylebox("disabled", "Button", dis)
	th.set_color("font_color", "Button", Color("#3b2d3f"))
	th.set_color("font_hover_color", "Button", Color("#3b2d3f"))
	th.set_color("font_pressed_color", "Button", Color("#3b2d3f"))
	th.set_color("font_hover_pressed_color", "Button", Color("#3b2d3f"))
	th.set_color("font_disabled_color", "Button", Color("#5a4e5e"))
	th.set_color("font_color", "Label", Color("#3b2d3f"))
	var le := _style("ui_nametag_pink_normal")
	le.texture_margin_left = 10
	le.texture_margin_right = 10
	le.texture_margin_top = 8
	le.texture_margin_bottom = 8
	le.content_margin_left = 8
	le.content_margin_right = 8
	th.set_stylebox("normal", "LineEdit", le)
	th.set_stylebox("focus", "LineEdit", le)
	th.set_color("font_color", "LineEdit", Color("#3b2d3f"))
	# several lines (the bug report): the same pink frame as a one-line box
	var ta := _style("ui_nametag_pink_normal")
	ta.texture_margin_left = 10
	ta.texture_margin_right = 10
	ta.texture_margin_top = 8
	ta.texture_margin_bottom = 8
	ta.content_margin_left = 9
	ta.content_margin_right = 9
	ta.content_margin_top = 6
	ta.content_margin_bottom = 6
	for st in ["normal", "focus", "read_only"]:
		th.set_stylebox(st, "TextEdit", ta)
	th.set_color("font_color", "TextEdit", Color("#3b2d3f"))
	th.set_color("font_readonly_color", "TextEdit", Color("#3b2d3f"))
	th.set_color("font_placeholder_color", "TextEdit", Color("#9a8f98"))
	th.set_color("caret_color", "TextEdit", Color("#3b2d3f"))
	th.set_color("selection_color", "TextEdit", Color("#ffb3c6"))
	th.set_color("background_color", "TextEdit", Color(0, 0, 0, 0))
	# scrollbar
	var grab := _style("ui_bar_green_normal")
	grab.texture_margin_left = 4
	grab.texture_margin_right = 4
	grab.texture_margin_top = 6
	grab.texture_margin_bottom = 6
	grab.content_margin_left = 3
	grab.content_margin_right = 3
	var track := StyleBoxEmpty.new()
	track.content_margin_left = 3
	track.content_margin_right = 3
	for st in ["grabber", "grabber_highlight", "grabber_pressed"]:
		th.set_stylebox(st, "VScrollBar", grab)
	th.set_stylebox("scroll", "VScrollBar", track)
	return th

func _style(tex: String) -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = Catalog.ui(tex)
	s.texture_margin_left = 10
	s.texture_margin_right = 10
	s.texture_margin_top = 10
	s.texture_margin_bottom = 12
	s.content_margin_left = 8
	s.content_margin_right = 8
	s.content_margin_top = 4
	s.content_margin_bottom = 6
	return s

func _outlined(l: Label, size: int, color: String) -> Label:
	l.add_theme_color_override("font_color", Color(color))
	l.add_theme_color_override("font_outline_color", Color("#3b2d3f"))
	l.add_theme_constant_override("outline_size", 3)
	l.add_theme_font_size_override("font_size", Prefs.fs(size))
	return l

func _money(parent: Control, icon: String) -> Label:
	var t := TextureRect.new()
	t.texture = Catalog.ui(icon)
	t.stretch_mode = TextureRect.STRETCH_KEEP
	parent.add_child(t)
	var l := _outlined(Label.new(), 12, "#ffffff")
	l.custom_minimum_size.x = 40
	l.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	parent.add_child(l)
	return l

## a HUD tile: the generated button frame (9-sliced to TILE px) with a generated icon on it
## (ui_glyph_<name>_normal, or any texture); a pressed / selected tile is the same frame a little darker
const TILE := 36

func _tile(glyph, cb: Callable, tip := "", toggle := false) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(TILE, TILE)
	b.icon = glyph if glyph is Texture2D else Catalog.ui("ui_glyph_%s_normal" % glyph)
	b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.toggle_mode = toggle
	b.tooltip_text = tip
	b.focus_mode = Control.FOCUS_NONE
	var up := _tile_box(Color.WHITE, 0)
	var down := _tile_box(Color(0.86, 0.8, 0.86), 1)
	for st in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(st, up)
	b.add_theme_stylebox_override("pressed", down)
	b.add_theme_stylebox_override("hover_pressed", down)
	b.pressed.connect(cb)
	return b

func _tile_box(tint: Color, sink: int) -> StyleBoxTexture:
	var sb := StyleBoxTexture.new()
	sb.texture = Catalog.ui("ui_tile_normal")
	sb.modulate_color = tint
	for side in [SIDE_LEFT, SIDE_RIGHT, SIDE_TOP, SIDE_BOTTOM]:
		sb.set_texture_margin(side, 9)
		sb.set_content_margin(side, 2)
	sb.set_content_margin(SIDE_TOP, 2 + sink)        # the icon sinks a pixel while held
	sb.set_content_margin(SIDE_BOTTOM, 2 - sink)
	return sb

func _icon_button(name: String, cb: Callable) -> TextureButton:
	var b := TextureButton.new()
	b.focus_mode = Control.FOCUS_NONE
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

## the pink window frame is 15px thick: everything inside starts PAD in, so text never touches it
const PAD := 22

## the window's heading, inside the frame and cut short (…) if it is ever too long
func _win_title(p: Control, w: int) -> Label:
	var t := Label.new()
	t.add_theme_font_size_override("font_size", Prefs.fs(12))
	t.add_theme_color_override("font_color", Color("#a8304a"))
	t.position = Vector2(PAD + 2, PAD - 4)
	t.size = Vector2(w - PAD * 2 - 4, 20)
	t.clip_text = true
	t.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	p.add_child(t)
	return t

## a window in the middle of the screen: the generated pink frame, 9-sliced, with its X (on_close, or just hide it)
func _panel(w: int, h: int, on_close := Callable()) -> NinePatchRect:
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
	p.mouse_filter = Control.MOUSE_FILTER_STOP   # a finger on the window never reaches the walk stick or the street under it
	var close := _icon_button("close", on_close if on_close.is_valid() else func(): p.visible = false; main.save_player())
	close.position = Vector2(w - 40, -6)
	p.add_child(close)
	# the X sits on the top-right corner, a little outside the frame. A window about as wide as a phone held upright
	# reaches the screen's edge: the X then comes in just enough to stay whole on the screen
	var keep := func() -> void:
		if not is_instance_valid(p) or not p.is_inside_tree():
			return
		var right := p.get_viewport().get_visible_rect().end.x - 2.0
		close.position.x = minf(w - 40.0, right - X_ART_RIGHT - p.get_global_transform_with_canvas().origin.x)
	p.item_rect_changed.connect(keep, CONNECT_DEFERRED)
	p.visibility_changed.connect(keep, CONNECT_DEFERRED)
	return p

const X_ART_RIGHT := 44.0     # the close button's circle ends 44 px into its 46 px picture

# ================================================================ chat / emote

func _open_chat() -> void:
	if WebInput.available():
		if WebInput.is_open():
			WebInput.close()
		else:
			WebInput.ask("", 60, "ส่ง", "พิมพ์ข้อความ...", true, func(t: String) -> void: main.player_say(t), true)
		return
	chat_bar.visible = not chat_bar.visible
	if chat_bar.visible:
		chat_edit.grab_focus()

func _send_chat(t: String) -> void:
	main.player_say(t)
	chat_edit.text = ""
	chat_edit.grab_focus()            # stay open for the next line, like the chat of any big game

# ---------------------------------------------------------------- emotes: a window in the middle of the screen
## Tapping the emote button opens a window in the middle of the screen (not a small row in the corner, which a
## thumb or the place buttons could hide): one big button per emote, each showing your own character doing it.
## Tap one to do it; tap outside the window, its X or the emote button's spot again to close.

## the emotes anyone can do (the bump and the nosebleed only come from fights)
const EMOTES := [["โบกมือ", "wave"], ["โกรธ", "angry"]]
const EMOTE_CARD := Vector2(112, 136)   # one button: the picture, its name under it
const EMOTE_PIC := Vector2(96, 104)     # your character at 2x (the art is 48x64: 2x keeps the pixels square)
const EMOTE_GAP := 10
var _emote_pics := {}                   # kind -> Avatar doing that emote
var _emote_opened := 0

func _build_emote_win() -> Control:
	var shade := Control.new()            # catches every tap while the window is up: outside the window = close
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_STOP
	shade.visible = false
	shade.process_mode = Node.PROCESS_MODE_DISABLED     # the little characters stand still while it is shut
	shade.gui_input.connect(func(e: InputEvent) -> void:
		# the tap that opened it can come again as a mouse click (phone browsers): not in the first moment
		if (e is InputEventMouseButton or e is InputEventScreenTouch) and e.pressed \
				and Time.get_ticks_msec() - _emote_opened > 300:
			close_emotes(true))
	var n := EMOTES.size()
	var w := PAD * 2 + int(EMOTE_CARD.x) * n + EMOTE_GAP * (n - 1)
	var h := PAD * 2 + 22 + int(EMOTE_CARD.y)
	var p := _panel(w, h, func(): close_emotes(true))
	p.visible = true                      # the shade shows and hides it
	p.name = "EmotePanel"
	_win_title(p, w).text = "อีโมต  แตะเพื่อทำท่า"
	shade.add_child(p)
	var row := HBoxContainer.new()
	row.position = Vector2(PAD, PAD + 22)
	row.add_theme_constant_override("separation", EMOTE_GAP)
	p.add_child(row)
	for e in EMOTES:
		row.add_child(_emote_card(e[0], e[1]))
	return shade

func _emote_card(label: String, kind: String) -> Button:
	var b := Button.new()
	b.custom_minimum_size = EMOTE_CARD
	b.focus_mode = Control.FOCUS_NONE
	b.set_meta("emote", kind)
	b.set_meta("label", label)
	var up := _tile_box(Color.WHITE, 0)               # the HUD's generated tile frame, a little darker while held
	var down := _tile_box(Color(0.86, 0.8, 0.86), 1)
	for st in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(st, up)
	b.add_theme_stylebox_override("pressed", down)
	b.add_theme_stylebox_override("hover_pressed", down)
	b.pressed.connect(func():
		close_emotes()
		main.player_emote(kind))
	var pic := Control.new()
	pic.position = Vector2((EMOTE_CARD.x - EMOTE_PIC.x) / 2.0, 6)
	pic.size = EMOTE_PIC
	pic.clip_contents = true
	pic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(pic)
	var a := Avatar.new()
	a.position = Vector2(EMOTE_PIC.x / 2.0 - 3.0, EMOTE_PIC.y - 6.0)   # the feet; the art leans a little right
	a.scale = Vector2(2, 2)
	pic.add_child(a)
	_emote_pics[kind] = a
	var l := Label.new()
	l.text = label
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", Prefs.fs(13))
	l.add_theme_color_override("font_color", Color("#a8304a"))
	l.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	l.grow_vertical = Control.GROW_DIRECTION_BEGIN      # a bigger text size grows it upwards, inside the button
	l.offset_left = 4
	l.offset_right = -4
	l.offset_top = -6
	l.offset_bottom = -6
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(l)
	return b

func _toggle_emotes() -> void:
	if emote_win.visible:
		close_emotes(true)
	else:
		open_emotes()

func open_emotes() -> void:
	close_panels()
	_emote_opened = Time.get_ticks_msec()
	emote_win.process_mode = Node.PROCESS_MODE_INHERIT
	emote_win.visible = true
	var pl: Avatar = main.player
	for k in _emote_pics:
		var a: Avatar = _emote_pics[k]
		a.setup(pl.sex, pl.outfit, "", pl.hair_tint, pl.top_tint)
		a.hold_fx("")
		a.action = ""
		a.lump = pl.lump
		a.set_motion("south", false)
		a.refresh()
		a.scale = Vector2.ONE * a.fit_scale(EMOTE_PIC.x)    # spread wings fit the picture instead of being cut
	var wave: Avatar = _emote_pics["wave"]
	if wave.has_pose("wave"):          # an outfit without waving frames greets in words: it stands here
		wave.play_action("wave")        # no time limit: waves for as long as the window is up
	(_emote_pics["angry"] as Avatar).hold_fx("angry")
	Sfx.play("open", -4.0)

func close_emotes(sound := false) -> void:
	if emote_win == null or not emote_win.visible:
		return
	emote_win.visible = false
	emote_win.process_mode = Node.PROCESS_MODE_DISABLED
	if sound:
		Sfx.play("close", -4.0)

## Enter on a PC keyboard opens the chat box; if the box is already up but a click on the game took the keys
## away from it, Enter goes back to it (with what was typed so far). Not before the game has started or
## while the first dress-up is on.
func _unhandled_key_input(e: InputEvent) -> void:
	var k := e as InputEventKey
	if k == null or not k.pressed or k.echo:
		return
	if k.physical_keycode == KEY_ESCAPE:      # Esc shuts the open window, as on any PC program
		if window_open():
			close_panels()
			get_viewport().set_input_as_handled()
		elif capturing_report():              # no shot after all: back to the report form
			_end_report_capture()
			get_viewport().set_input_as_handled()
		return
	if not (k.physical_keycode in [KEY_ENTER, KEY_KP_ENTER]):
		return
	if main == null or not main.started or not Game.onboarded:
		return
	if WebInput.is_open():
		WebInput.focus()
	elif chat_bar.visible:
		chat_edit.grab_focus()
	else:
		_open_chat()
	get_viewport().set_input_as_handled()

# ================================================================ wardrobe (only clothes you own)

var _ward_slot := "top"            # the category shown in the wardrobe grid
var _ward_tabs := {}
var _ward_grid: GridContainer
var _ward_info: Label
var _ward_sex: Button
var _ward_tint: Button

func _build_wardrobe() -> Control:
	# like the bag / a shop: the character on the left, category tabs (each shows what you wear there)
	# and a grid of the real clothes you own on the right; tap a piece to put it on
	var p := _panel(356, 318)
	_win_title(p, 356).text = "ตู้เสื้อผ้า"
	_name_edit = LineEdit.new()
	_name_edit.position = Vector2(PAD, PAD + 20)
	_name_edit.size = Vector2(100, 20)
	_name_edit.max_length = 16
	_name_edit.placeholder_text = "ชื่อ"
	_name_edit.text_changed.connect(func(t): main.player.display_name = t; _preview.display_name = t)
	WebInput.attach(_name_edit, "ward_name")
	p.add_child(_name_edit)
	var holder := Control.new()
	holder.position = Vector2(72, 184)
	holder.scale = Vector2(2, 2)
	p.add_child(holder)
	_preview = Avatar.new()
	holder.add_child(_preview)
	var col := VBoxContainer.new()
	col.position = Vector2(PAD, 194)
	col.custom_minimum_size.x = 100
	col.add_theme_constant_override("separation", 4)
	p.add_child(col)
	col.add_child(_text_button("หมุนตัว", func():
		var order := ["south", "west", "north", "east"]
		_preview.set_motion(order[(order.find(_preview.dir) + 1) % 4], false)))
	_ward_sex = _text_button("", func(): _cycle("sex", 1))
	col.add_child(_ward_sex)
	_ward_tint = _text_button("", func(): _cycle("tint", 1))
	col.add_child(_ward_tint)
	for cb in col.get_children():
		(cb as Button).theme_type_variation = "SmallButton"   # the round pills: three fit under the character

	var tabs := GridContainer.new()
	tabs.columns = 4
	tabs.position = Vector2(132, PAD + 20)
	tabs.add_theme_constant_override("h_separation", 3)
	tabs.add_theme_constant_override("v_separation", 3)
	p.add_child(tabs)
	for sl in Catalog.SLOTS:
		var slot: String = sl
		var t := _tile("bag", func(): _ward_slot = slot; _sync_wardrobe(), Catalog.SLOT_TH[slot], true)
		t.custom_minimum_size = Vector2(48, 36)
		t.add_theme_constant_override("icon_max_width", 30)
		tabs.add_child(t)
		_ward_tabs[slot] = t
	_ward_info = _outlined(Label.new(), 11, "#ffffff")
	_ward_info.position = Vector2(134, 122)
	_ward_info.size = Vector2(200, 18)
	_ward_info.clip_text = true
	p.add_child(_ward_info)
	var scroll := ScrollContainer.new()
	scroll.position = Vector2(132, 142)
	scroll.size = Vector2(356 - 132 - PAD + 6, 318 - 142 - PAD - 4)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(scroll)
	TouchScroll.attach(scroll)   # drag the grid even when the finger starts on a piece of clothing
	_ward_grid = GridContainer.new()
	_ward_grid.columns = 3
	_ward_grid.add_theme_constant_override("h_separation", 3)
	_ward_grid.add_theme_constant_override("v_separation", 3)
	scroll.add_child(_ward_grid)
	return p

var _sex_outfit := {}     # sex -> the outfit last worn as that sex (the sex button brings it back)
func _cycle(key: String, d: int) -> void:
	var pl: Avatar = main.player
	if key == "sex":
		var to := "female" if pl.sex == "male" else "male"
		# back to the other sex: the clothes worn as that sex before (this visit), else its usual ones
		var o: Dictionary = _sex_outfit.get(to, Game.starter_outfit(to)).duplicate()
		var swim_now: bool = str(pl.outfit.get("top", "")) in Game.SWIM_WEAR and str(pl.outfit.get("bottom", "")) in Game.SWIM_WEAR
		var swim_then: bool = str(o.get("top", "")) in Game.SWIM_WEAR and str(o.get("bottom", "")) in Game.SWIM_WEAR
		if (Game.on_island or swim_now) and not swim_then:
			# in swimwear (on the island it must stay on; at the port it is for the ferry): that sex's swimwear the player has
			var sw := Game.swim_outfit(to)
			if sw.is_empty() and Game.on_island:
				show_toast("ยังไม่มีชุดว่ายน้ำ%s (เสื้อและท่อนล่าง) ซื้อได้ที่ร้านชุดว่ายน้ำ ท่าเรือ" % ("ผู้หญิง" if to == "female" else "ผู้ชาย"))
				return
			o.merge(sw, true)
		_sex_outfit[pl.sex] = pl.outfit.duplicate()
		Game.give_set(to)        # the first time: the plain set of that sex, as the server gives it
		pl.sex = to
		pl.outfit = o
	elif key == "tint":
		var i: int = Game.tints.find(Catalog.HAIR_TINTS.find(pl.hair_tint))
		pl.hair_tint = Catalog.HAIR_TINTS[Game.tints[(i + d + Game.tints.size()) % Game.tints.size()]]
	else:
		var lst: Array = Catalog.items[pl.sex][key].filter(func(x): return Game.owns(x) and _ward_allowed(key, x))
		if key in Catalog.OPTIONAL:
			lst.push_front("")   # "" = not wearing anything there
		if lst.is_empty():
			return
		var cur: String = pl.outfit.get(key, "")
		var i := lst.find(cur)
		var pick: String = lst[(i + d + lst.size()) % lst.size()]
		if pick == "":
			pl.outfit.erase(key)
		else:
			pl.outfit[key] = pick
	pl.refresh()
	_sync_wardrobe()

func _sync_wardrobe() -> void:
	if _ward_pending:
		return
	_ward_pending = true
	_sync_wardrobe_now.call_deferred()

var _ward_pending := false

func _sync_wardrobe_now() -> void:
	_ward_pending = false
	var pl: Avatar = main.player
	_preview.setup(pl.sex, pl.outfit, pl.display_name, pl.hair_tint, pl.top_tint)
	_preview.refresh()
	(_preview.get_parent() as Control).scale = Vector2.ONE * _preview.fit_scale(WARD_ROOM_W)   # spread wings stay in the left column
	_ward_sex.text = "เพศ: " + ("ชาย" if pl.sex == "male" else "หญิง")
	_ward_tint.text = "สีผม: แบบ %d" % (Catalog.HAIR_TINTS.find(pl.hair_tint) + 1)
	# each tab shows the piece worn there (or the first one you own)
	for sl in Catalog.SLOTS:
		var it: String = pl.outfit.get(sl, "")
		if it == "":
			var own: Array = Catalog.items[pl.sex][sl].filter(func(x): return Game.owns(x))
			it = own[0] if not own.is_empty() else ""
		var t: Button = _ward_tabs[sl]
		t.icon = clothes_icon_worn(it, pl.sex, pl.hair_tint, pl.top_tint) if it != "" else Catalog.ui("ui_glyph_wardrobe_normal")
		t.modulate.a = 1.0 if pl.outfit.has(sl) else 0.6
		t.set_pressed_no_signal(sl == _ward_slot)
	var cur: String = pl.outfit.get(_ward_slot, "")
	_ward_info.text = "%s: %s" % [Catalog.SLOT_TH[_ward_slot], Catalog.item_name(cur) if cur != "" else "ไม่ใส่"]
	for c in _ward_grid.get_children():
		c.queue_free()
	var lst: Array = Catalog.items[pl.sex][_ward_slot].filter(func(x): return Game.owns(x) and _ward_allowed(_ward_slot, x))
	if main.zone == "port" and _ward_slot in ["top", "bottom"]:
		# at the port the swimwear comes first (the ferry takes only people in it)
		var sw: Array = lst.filter(func(x): return x in Game.SWIM_WEAR)
		lst = sw + lst.filter(func(x): return not x in Game.SWIM_WEAR)
	if Game.on_island and _ward_slot in ["top", "bottom"]:
		_ward_info.text = "บนเกาะใส่ได้แค่ชุดว่ายน้ำ"
	elif lst.size() <= 1:
		_ward_info.text += "  (ซื้อเพิ่มที่ร้าน)"
	if _ward_slot in Catalog.OPTIONAL:
		lst.push_front("")   # "" = take it off
	for id in lst:
		var item: String = id
		var icon: Texture2D = _x2(clothes_icon_worn(item, pl.sex, pl.hair_tint, pl.top_tint)) if item != "" else Catalog.ui("ui_icon_close_normal")
		var c := _tile(icon, func():
			if item == "":
				pl.outfit.erase(_ward_slot)
			else:
				pl.outfit[_ward_slot] = item
			pl.refresh()
			Sfx.play("wear")
			_sync_wardrobe(), Catalog.item_name(item) if item != "" else "ไม่ใส่", true)
		c.custom_minimum_size = Vector2(66, 56)
		c.add_theme_constant_override("icon_max_width", 46 if item == cur else 64)   # the one worn: smaller, easy to spot
		c.set_pressed_no_signal(item == cur)
		_ward_grid.add_child(c)
	main.save_player()
	refresh_money()

## on the island the swimwear stays on: only swim tops and bottoms are offered there (the server refuses the rest)
func _ward_allowed(slot: String, item: String) -> bool:
	return not (Game.on_island and slot in ["top", "bottom"] and not item in Game.SWIM_WEAR)

func _open_wardrobe() -> void:
	close_emotes()
	map_panel.visible = false
	boutique.visible = false
	sheet.visible = false
	wardrobe.visible = not wardrobe.visible
	if wardrobe.visible:
		_name_edit.text = main.player.display_name
		_sync_wardrobe()

# ================================================================ ID card (tap yourself)

const CARD_UP := 36                   # lift the card so the meters under it clear the bottom buttons
const CARD_SCALE := 2                 # the generated card is 114x78, shown at 2x so pixels stay sharp
var _card_photo: Avatar
var _card_lines: Label
var _card_opened := 0
var _card_bars := {}           # "hunger" / "aggro" -> [fill NinePatchRect, label]

func _build_id_card() -> Control:
	var shade := Control.new()        # tap anywhere to close
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_STOP
	shade.visible = false
	shade.gui_input.connect(func(e):
		# the tap that opened the card also arrives here as a mouse click: ignore the first moment
		if (e is InputEventMouseButton or e is InputEventScreenTouch) and e.pressed and Time.get_ticks_msec() - _card_opened > 300:
			Sfx.play("close", -4.0)
			shade.visible = false)
	var t := Catalog.ui("ui_id_card_normal")
	var sz := t.get_size() * CARD_SCALE
	var card := TextureRect.new()
	card.texture = t
	card.stretch_mode = TextureRect.STRETCH_SCALE
	card.set_anchors_preset(Control.PRESET_CENTER)
	card.offset_left = -sz.x / 2
	card.offset_top = -sz.y / 2 - CARD_UP
	card.offset_right = sz.x / 2
	card.offset_bottom = sz.y / 2 - CARD_UP
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	shade.add_child(card)
	var title := _outlined(Label.new(), 10, "#ffffff")
	title.text = "บัตรประชาชน เมือง Life City"
	title.position = Vector2(10, 17)
	title.size = Vector2(sz.x - 20, 20)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	card.add_child(title)
	# photo: the live character, head and shoulders inside the frame (inner frame 13..32, 26..44 in the source)
	var photo := Control.new()
	photo.position = Vector2(13, 26) * CARD_SCALE
	photo.size = Vector2(20, 19) * CARD_SCALE
	photo.clip_contents = true
	card.add_child(photo)
	_card_photo = Avatar.new()
	_card_photo.position = Vector2(photo.size.x / 2, 60)
	_card_photo.scale = Vector2(1.2, 1.2)
	photo.add_child(_card_photo)
	_card_lines = Label.new()
	_card_lines.position = Vector2(46, 27) * CARD_SCALE
	_card_lines.size = Vector2(58, 41) * CARD_SCALE
	_card_lines.add_theme_font_size_override("font_size", Prefs.fs(9))
	_card_lines.add_theme_color_override("font_color", Color("#4a3e4e"))
	_card_lines.add_theme_constant_override("line_spacing", -2)
	_card_lines.clip_text = true
	card.add_child(_card_lines)
	# meters under the card: fullness and aggression (generated meter frame + zone fill)
	var stats := VBoxContainer.new()
	stats.set_anchors_preset(Control.PRESET_CENTER)
	stats.offset_left = -sz.x / 2
	stats.offset_right = sz.x / 2
	stats.offset_top = sz.y / 2 - CARD_UP + 2
	stats.offset_bottom = sz.y / 2 - CARD_UP + 68
	stats.add_theme_constant_override("separation", 0)
	stats.mouse_filter = Control.MOUSE_FILTER_IGNORE
	shade.add_child(stats)
	for k in ["hunger", "aggro"]:
		var l := _outlined(Label.new(), 10, "#ffffff")
		stats.add_child(l)
		var meter := NinePatchRect.new()
		meter.texture = Catalog.ui("ui_fish_meter_normal")
		meter.patch_margin_left = 10
		meter.patch_margin_right = 10
		meter.patch_margin_top = 8
		meter.patch_margin_bottom = 8
		meter.custom_minimum_size = Vector2(sz.x, 22)
		stats.add_child(meter)
		var fill := NinePatchRect.new()
		fill.texture = Catalog.ui("ui_fish_zone_normal")
		fill.patch_margin_left = 4
		fill.patch_margin_right = 4
		fill.patch_margin_top = 3
		fill.patch_margin_bottom = 3
		fill.position = Vector2(6, 5)
		fill.size = Vector2(sz.x - 12, 12)
		if k == "aggro":                   # generated red bar for aggression
			fill.texture = Catalog.ui("ui_bar_red_normal")
			fill.patch_margin_left = 7
			fill.patch_margin_right = 7
			fill.patch_margin_top = 6
			fill.patch_margin_bottom = 6
		meter.add_child(fill)
		_card_bars[k] = [fill, l]
	return shade

func open_id_card() -> void:
	close_panels()
	var pl: Avatar = main.player
	_card_photo.setup(pl.sex, pl.outfit.duplicate(), "", pl.hair_tint, pl.top_tint)
	_card_photo.tag = ""
	_card_photo.set_motion("south", false)
	if Game.citizen.is_empty():
		Game.citizen = {"no": "MC-%04d-%04d" % [randi() % 10000, randi() % 10000], "day": Game.day()}
	_card_lines.text = "ชื่อ  %s\nเพศ  %s\nเลขที่  %s\nที่อยู่  ชานเมือง\nออกบัตร  วันที่ %d\nสถานะ  %s" % [
		pl.display_name, "ชาย" if pl.sex == "male" else "หญิง", Game.citizen.no,
		int(Game.citizen.day), "พลเมือง VIP" if Game.vip_pass else "พลเมือง"]
	var w := Catalog.ui("ui_id_card_normal").get_width() * CARD_SCALE - 12.0
	_card_bars.hunger[0].size.x = maxf(8.0, w * Game.hunger / 100.0)
	_card_bars.hunger[1].text = "ความอิ่ม %d/100%s" % [int(Game.hunger), "  (หิวแล้ว!)" if Game.hunger <= 25.0 else ""]
	_card_bars.aggro[0].size.x = maxf(8.0, w * Game.aggression / 100.0)
	_card_bars.aggro[0].visible = Game.aggression > 0.5
	_card_bars.aggro[1].text = "ความก้าวร้าว %d/100  (ถึง 100 ติดกรง)" % int(Game.aggression)
	Sfx.play("open", -4.0)
	_card_opened = Time.get_ticks_msec()
	id_card.visible = true

# ================================================================ travel (map button, bus stop, walking into a screen edge)

const ZONE_ORDER := ["plaza", "downtown", "park", "fishing", "farm", "suburb", "vip", "hospital", "immigration", "mine", "port"]
## places inside another one (not on the map: you walk in from there)
const INSIDE_OF := {"mine_cave": "mine", "island": "port"}
## the places the taxi goes to now (the mine only from its opening day)
func zone_order() -> Array:
	return ZONE_ORDER.filter(func(z): return Game.zone_open(z))
const THUMB := Vector2(160, 90)     # zone_thumb_*.png, made by tools/build_thumbs.py from the scene layers
const THUMB_SMALL := Vector2(144, 81)   # zone_thumb_*_small.png, so two columns fit a portrait screen

func _build_map() -> Control:
	var c := Control.new()          # replaced by _open_map with a window laid out for the current orientation
	c.visible = false
	return c

## the taxi: go anywhere at once, for a fare (the only way to pick a place from a list). Walking off the end of the
## street to the zone next door and the bus line stay free.
func call_taxi() -> void:
	_open_map()

func _open_map() -> void:
	close_emotes()
	wardrobe.visible = false
	boutique.visible = false
	sheet.visible = false
	if social_win:
		social_win.close()
	if map_panel.visible:
		map_panel.visible = false
		return
	if Game.is_jailed():
		show_toast("ติดกรงอยู่ กดไปบำเพ็ญประโยชน์ หรือประกันตัวก่อน")
		return
	var portrait: bool = main.is_portrait()
	var cols := 2 if portrait else 3
	var places := zone_order()
	var rows := ceili(places.size() / float(cols))
	var thumb := THUMB_SMALL if portrait else THUMB
	var card := Vector2(thumb.x + 8, thumb.y + 30)
	var w := int(cols * (card.x + 6) - 6 + PAD * 2 + 8)   # + room for the scroll bar
	# never taller than the screen: rows that do not fit scroll inside the window
	var vis_h: float = get_viewport().get_visible_rect().size.y
	var fit := maxi(1, int((vis_h - 90.0) / (card.y + 6)))
	var h := int(mini(rows, mini(3, fit)) * (card.y + 6) - 6 + PAD * 2 + 22)
	var old := map_panel           # swap in a fresh window (replace_by would carry the old cards over)
	map_panel = _panel(w, h)
	old.add_sibling(map_panel)
	old.queue_free()
	var fares: Array = places.map(func(z): return Game.taxi_fare(z))
	_win_title(map_panel, w).text = "เรียกแท็กซี่ · ค่ารถ %d-%d เหรียญ  (มีอยู่ %s)" % [fares.min(), fares.max(), Game.comma(Game.coins)]
	var scroll := ScrollContainer.new()
	TouchScroll.attach(scroll)   # drag the list even when the finger starts on a button
	scroll.position = Vector2(PAD, PAD + 20)
	scroll.size = Vector2(w - PAD * 2 + 4, h - PAD * 2 - 18)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	map_panel.add_child(scroll)
	var grid := GridContainer.new()
	grid.columns = cols
	grid.add_theme_constant_override("h_separation", 6)
	grid.add_theme_constant_override("v_separation", 6)
	scroll.add_child(grid)
	_zone_count_lbls.clear()
	for z in places:
		grid.add_child(_zone_card(z, thumb, "_small" if portrait else ""))
	map_panel.visible = true
	_zone_counts_update()
	if Net.online() and Time.get_ticks_msec() / 1000.0 - Net.social_at > 10.0:
		Net.social_fetch()          # fresh head counts: the cards update when they come

var _zone_count_lbls := {}     # zone -> [people label, friends label]

## how many players are in each place right now, and how many of them are friends (from /api/social)
func _zone_counts_update() -> void:
	var counts: Dictionary = Net.social.get("counts", {}).duplicate()
	for inner in INSIDE_OF:       # people in the cave are counted at the mine (the cave is not on the map)
		if counts.has(inner):
			counts[INSIDE_OF[inner]] = int(counts.get(INSIDE_OF[inner], 0)) + int(counts[inner])
			counts.erase(inner)
	var fr := {}
	for f in Net.social.get("friends", []):
		var fz: String = INSIDE_OF.get(str(f.get("zone", "")), str(f.get("zone", "")))
		if fz != "":
			fr[fz] = int(fr.get(fz, 0)) + 1
	var most := 0
	for z in counts:
		most = maxi(most, int(counts[z]))
	for z in _zone_count_lbls:
		var ls: Array = _zone_count_lbls[z]
		if not is_instance_valid(ls[0]):
			continue
		var n := int(counts.get(z, -1))
		ls[0].visible = n >= 0 and Net.online()
		ls[0].text = "%d คน" % maxi(n, 0)
		ls[0].add_theme_color_override("font_color", Color("#ffe066") if n > 0 and n == most else (Color.WHITE if n > 0 else Color("#d9d2d6")))
		var f := int(fr.get(z, 0))
		ls[1].visible = f > 0
		ls[1].text = "เพื่อน %d" % f

func _zone_card(z: String, tsize: Vector2, suffix: String) -> Button:
	var d: Dictionary = main.ZONES[z]
	var here: bool = z == main.zone
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(tsize.x + 8, tsize.y + 30)
	for st in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(st, _style("ui_button_mint_normal"))
	b.add_theme_stylebox_override("pressed", _style("ui_button_mint_pressed"))
	var thumb := TextureRect.new()
	thumb.texture = Catalog.ui("zone_thumbs/zone_thumb_" + z + suffix)
	thumb.position = Vector2(4, 4)
	thumb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(thumb)
	var name := _outlined(Label.new(), 11, "#ffffff")
	name.text = d.name
	name.position = Vector2(4, tsize.y + 5)
	name.size = Vector2(tsize.x, 18)
	name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(name)
	var badge := ""
	if here:
		badge = "คุณอยู่ที่นี่"
	elif z == "vip" and not Game.vip_pass:
		badge = "ต้องมีบัตร VIP"
	if badge != "":
		var t := _outlined(Label.new(), 10, "#ffe066" if here else "#ff7b8a")
		t.text = badge
		t.position = Vector2(8, 6)
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(t)
	else:
		var fare := _outlined(Label.new(), 10, "#ffe066")
		fare.text = "%d เหรียญ" % Game.taxi_fare(z)
		fare.position = Vector2(8, 6)
		fare.size = Vector2(tsize.x - 8, 16)
		fare.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		fare.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(fare)
	if z != "farm":          # everyone's farm is their own: no head count there
		var ppl := _outlined(Label.new(), 9, "#ffffff")
		ppl.position = Vector2(4, tsize.y - 14)
		ppl.size = Vector2(tsize.x - 4, 14)
		ppl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		ppl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ppl.visible = false
		b.add_child(ppl)
		var fl := _outlined(Label.new(), 9, "#9ff5d6")
		fl.position = Vector2(8, tsize.y - 14)
		fl.size = Vector2(tsize.x / 2, 14)
		fl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		fl.visible = false
		b.add_child(fl)
		_zone_count_lbls[z] = [ppl, fl]
	b.disabled = here
	b.pressed.connect(_go_zone.bind(z))
	return b

func _go_zone(z: String) -> void:
	var why: String = main.travel_block(z)
	if why == "vip":
		map_panel.visible = false
		main.travel(z)              # opens the VIP gate, no fare
		return
	if why != "":
		show_toast(why)
		return
	if not Game.pay("coins", Game.taxi_fare(z)):
		show_toast("ค่าแท็กซี่ %d เหรียญ เหรียญไม่พอ เดินไปทีละแมพได้ฟรีนะ" % Game.taxi_fare(z))
		return
	Net.act("taxi", {"to": z})
	map_panel.visible = false
	show_toast("ขึ้นแท็กซี่ จ่าย %d เหรียญ" % Game.taxi_fare(z))
	main.travel(z)


## the chat log sits at the left over the street: while the sign at the left end of the street would be under its
## lines it moves right of the sign, so both can be read, and back when the lines are gone or the sign is away.
## It stays on the screen: narrower when there is little room (portrait with the biggest UI size), and if even
## that does not fit right of the sign, the screen wins
func _feed_clear_of_sign() -> void:
	if not is_instance_valid(chat_feed):
		return
	var room := chrome.size.x - 6.0
	var want := FEED_LEFT
	if chat_feed.get_child_count() > 0 and main:
		var sr: Rect2 = main.left_sign_rect()
		if sr.has_area():
			var fx := chat_feed.get_global_transform_with_canvas()
			var k := fx.get_scale().x
			var fr := fx * Rect2(Vector2.ZERO, chat_feed.size)
			var base_left := fr.position.x - (chat_feed.offset_left - FEED_LEFT) * k
			if k > 0.0 and sr.end.y > fr.position.y and sr.position.y < fr.end.y and sr.end.x > base_left:
				want = FEED_LEFT + (sr.end.x - base_left) / k + 4.0
		var wr: Rect2 = main.right_way_rect()      # a new player's sign waiting at the right: narrower, left of it
		if wr.has_area():
			var gx := chat_feed.get_global_transform_with_canvas()
			var gr := gx * Rect2(Vector2.ZERO, chat_feed.size)
			var gk := gx.get_scale().x
			if gk > 0.0 and wr.end.y > gr.position.y and wr.position.y < gr.end.y:
				room = minf(room, chat_feed.offset_left + (wr.position.x - gr.position.x) / gk - 4.0)
	var w := clampf(room - want, FEED_MIN_W, FEED_W)
	want = maxf(FEED_LEFT, minf(want, room - w))
	if absf(w - _feed_w) > 0.5:
		_feed_w = w
		for l in chat_feed.get_children():
			(l as Control).custom_minimum_size.x = w
		chat_feed.custom_minimum_size.x = w
	if absf(chat_feed.offset_left - want) > 0.5 or absf(chat_feed.offset_right - (want + w)) > 0.5:
		chat_feed.offset_left = want
		chat_feed.offset_right = want + w

## one line in the chat feed: "name: text", fades out after a while
func add_feed_line(who: String, text: String) -> void:
	if not is_instance_valid(chat_feed):
		return
	var l := _outlined(Label.new(), 9, "#ffffff")
	l.text = "%s: %s" % [who, text]
	l.custom_minimum_size.x = _feed_w
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.max_lines_visible = 2
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if main and main.player and who == main.player.display_name:
		l.add_theme_color_override("font_color", Color("#ffe066"))
	chat_feed.add_child(l)
	while chat_feed.get_child_count() > FEED_LINES:
		var old := chat_feed.get_child(0)
		if old.has_meta("tw"):
			(old.get_meta("tw") as Tween).kill()   # its fade must not run on a line already taken out
		chat_feed.remove_child(old)
		old.queue_free()
	var tw := l.create_tween()
	l.set_meta("tw", tw)
	tw.tween_interval(9.0)
	tw.tween_property(l, "modulate:a", 0.0, 1.0)
	tw.tween_callback(l.queue_free)
