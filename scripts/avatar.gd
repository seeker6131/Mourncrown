class_name Avatar
extends Node2D
## A character drawn as stacked layers: back (cape/wings, behind) → base body → bottom → shoes → top → hair
## → glasses → hat → back (in front, when facing away) → face fx
## The node's origin is the point at the feet (pivot 24,54 of the 48x64 frame)

const LAYERS := ["back_b", "base", "bottom", "shoes", "top", "hair", "glasses", "hat", "back_f", "fx"]
const WALK_FPS := 13.0  # 8 walk frames; keeps the stride cycle about as quick as the old 6-frame one

var sex := "male"
var outfit := {}
var hair_tint := Color.WHITE
var dir := "south"          # south / north / west / east
var walking := false
var display_name := "":
	set(v):
		display_name = v
		if _name_label:
			_name_label.text = v

## red label above the name (e.g. "ผู้ต้องหา" in jail)
var tag := "":
	set(v):
		tag = v
		if _tag_label:
			_tag_label.text = v
			_tag_label.visible = v != ""

var _sprites := {}
var _tag_label: Label
var _anim_t := 0.0
var _fx := ""
var _fx_timer: SceneTreeTimer
var _bubble: Node2D
var _name_label: Label

func _ready() -> void:
	for l in LAYERS:
		var s := Sprite2D.new()
		s.centered = false
		s.offset = Vector2(-24, -54)
		add_child(s)
		_sprites[l] = s
	_name_label = Label.new()
	_name_label.text = display_name
	_name_label.add_theme_color_override("font_color", Color("#ffffff"))
	_name_label.add_theme_color_override("font_outline_color", Color("#3b2d3f"))
	_name_label.add_theme_constant_override("outline_size", 3)
	_name_label.add_theme_font_size_override("font_size", 10)
	_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name_label.size = Vector2(120, 14)
	_name_label.position = Vector2(-60, -60)
	add_child(_name_label)
	_tag_label = Label.new()
	_tag_label.text = tag
	_tag_label.visible = tag != ""
	_tag_label.add_theme_color_override("font_color", Color("#ffffff"))
	_tag_label.add_theme_color_override("font_outline_color", Color("#a8304a"))
	_tag_label.add_theme_constant_override("outline_size", 4)
	_tag_label.add_theme_font_size_override("font_size", 10)
	_tag_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_tag_label.size = Vector2(120, 14)
	_tag_label.position = Vector2(-60, -74)
	add_child(_tag_label)
	refresh()

func setup(p_sex: String, p_outfit: Dictionary, p_name: String, p_tint := Color.WHITE) -> void:
	sex = p_sex
	outfit = p_outfit.duplicate()
	display_name = p_name
	hair_tint = p_tint
	if is_inside_tree():
		refresh()

func refresh() -> void:
	if _sprites.is_empty():
		return
	var anim := "walk" if walking else "idle"
	var fdir := "west" if dir == "east" else dir
	var flip := dir == "east"
	var base_path := "%scharacters/characters_base_%s_%s_%s.png" % [Catalog.SPRITES, sex, anim, fdir]
	_apply(_sprites["base"], Catalog.tex(base_path), flip)
	for slot in ["bottom", "shoes", "top", "hair", "glasses", "hat", "back"]:
		var item: String = outfit.get(slot, "")
		var t: Texture2D = null
		if item != "":
			t = Catalog.tex("%soutfit/%s_%s_%s.png" % [Catalog.SPRITES, item, anim, fdir])
			if t == null:  # this piece has no walk frames yet, so use its standing frame
				t = Catalog.tex("%soutfit/%s_idle_%s.png" % [Catalog.SPRITES, item, fdir])
		if slot == "back":
			# a cape or wings hang behind the body, but cover it when the character walks away
			_apply(_sprites["back_f"], t if dir == "north" else null, flip)
			_apply(_sprites["back_b"], null if dir == "north" else t, flip)
		else:
			_apply(_sprites[slot], t, flip)
	_sprites["hair"].modulate = hair_tint
	var fx_t: Texture2D = null
	if _fx != "" and dir != "north":
		fx_t = Catalog.tex("%sfx/fx_face_%s_%s.png" % [Catalog.SPRITES, _fx, "south" if dir == "south" else "west"])
	_apply(_sprites["fx"], fx_t, flip)
	_update_frames()

func _apply(s: Sprite2D, t: Texture2D, flip: bool) -> void:
	s.texture = t
	s.flip_h = flip
	s.hframes = max(1, t.get_width() / 48) if t else 1
	s.frame = 0

func _update_frames() -> void:
	var f := int(_anim_t * WALK_FPS)
	for l in LAYERS:
		var s: Sprite2D = _sprites[l]
		s.frame = f % s.hframes if s.hframes > 1 else 0

func set_motion(p_dir: String, p_walking: bool) -> void:
	if p_dir == dir and p_walking == walking:
		return
	if p_walking != walking:
		_anim_t = 0.0
	dir = p_dir
	walking = p_walking
	refresh()

func _process(delta: float) -> void:
	if walking:
		_anim_t += delta
		_update_frames()

## Show a face effect (angry / bump / nosebleed) for a few seconds
func show_fx(kind: String, secs := 3.0) -> void:
	_fx = kind
	refresh()
	var my_t := get_tree().create_timer(secs)
	_fx_timer = my_t
	await my_t.timeout
	if _fx_timer == my_t:
		_fx = ""
		refresh()

## Show a chat bubble above the head, in the style the character wears (outfit "bubble"), with its sparkles
func say(text: String, secs := 4.0) -> void:
	var me: bool = get_parent() != null and get_parent().get_parent() != null and get_parent().get_parent().get("player") == self
	if me:
		Sfx.play("send", -4.0)
	elif is_inside_tree() and get_viewport().get_visible_rect().has_point(get_global_transform_with_canvas().origin):
		Sfx.play("bubble", -8.0, 0.12)
	if _bubble and is_instance_valid(_bubble):
		_bubble.queue_free()
	var style: Dictionary = Catalog.bubbles.get(outfit.get("bubble", ""), {})
	var b := Node2D.new()
	var panel := NinePatchRect.new()
	var inside := Rect2i(8, 5, 0, 0)   # where the text goes: left/top inset, right/bottom inset
	if style.is_empty():
		panel.texture = Catalog.ui("ui_chat_bubble_normal")
		panel.patch_margin_left = 12
		panel.patch_margin_right = 12
		panel.patch_margin_top = 10
		panel.patch_margin_bottom = 18
		inside = Rect2i(8, 5, 8, 21)
	else:
		panel.texture = Catalog.tex(Catalog.SPRITES + "ui/bubbles/%s.png" % outfit.bubble)
		var m: Dictionary = style.margins
		panel.patch_margin_left = int(m.left)
		panel.patch_margin_right = int(m.right)
		panel.patch_margin_top = int(m.top)
		panel.patch_margin_bottom = int(m.bottom)
		var ins: Array = style.inside
		var sz: Array = style.size
		inside = Rect2i(int(ins[0]) + 2, int(ins[1]) + 1, int(sz[0]) - int(ins[2]) + 2, int(sz[1]) - int(ins[3]) + 1)
	var lbl := Label.new()
	lbl.text = text
	lbl.add_theme_color_override("font_color", Color("#3b2d3f"))
	lbl.add_theme_font_size_override("font_size", 10)
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.custom_minimum_size.x = min(140, 8 + text.length() * 6)
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.add_child(panel)
	b.add_child(lbl)
	add_child(b)
	await get_tree().process_frame
	var ls := lbl.get_combined_minimum_size()
	var w := int(ls.x) + inside.position.x + inside.size.x
	var h := int(ls.y) + inside.position.y + inside.size.y
	if style.is_empty():
		w = maxi(48, w)
		h = maxi(36, h)
	else:
		w = maxi(w, panel.patch_margin_left + panel.patch_margin_right + 4)
		h = maxi(h, panel.patch_margin_top + panel.patch_margin_bottom + 2)
	panel.size = Vector2(w, h)
	lbl.position = Vector2(inside.position.x, inside.position.y + (h - inside.position.y - inside.size.y - ls.y) / 2)
	lbl.size = Vector2(w - inside.position.x - inside.size.x, ls.y)
	b.position = Vector2(-w / 2, -64 - h)
	if not style.is_empty():
		b.add_child(_sparkles(style.particle, Vector2(w, h)))
	_bubble = b
	await get_tree().create_timer(secs).timeout
	if is_instance_valid(b):
		b.queue_free()

## little particles floating up around a fancy chat bubble
func _sparkles(kind: String, sz: Vector2) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	p.texture = Catalog.tex(Catalog.SPRITES + "fx/particles/particle_%s.png" % kind)
	p.amount = 7
	p.lifetime = 1.4
	p.position = sz / 2
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = sz / 2 + Vector2(4, 0)
	p.direction = Vector2(0, -1)
	p.spread = 25.0
	p.gravity = Vector2(0, -14)
	p.initial_velocity_min = 6.0
	p.initial_velocity_max = 14.0
	p.scale_amount_min = 0.6
	p.scale_amount_max = 1.0
	var fade := Gradient.new()
	fade.set_color(0, Color(1, 1, 1, 0))
	fade.add_point(0.2, Color(1, 1, 1, 1))
	fade.set_color(fade.get_point_count() - 1, Color(1, 1, 1, 0))
	p.color_ramp = fade
	return p
