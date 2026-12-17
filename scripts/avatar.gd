class_name Avatar
extends Node2D
## A character drawn as stacked layers: base body → bottom → shoes → top → hair → face fx
## The node's origin is the point at the feet (pivot 24,54 of the 48x64 frame)

const LAYERS := ["base", "bottom", "shoes", "top", "hair", "fx"]
const WALK_FPS := 10.0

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
	for slot in ["bottom", "shoes", "top", "hair"]:
		var item: String = outfit.get(slot, "")
		var t: Texture2D = null
		if item != "":
			t = Catalog.tex("%soutfit/%s_%s_%s.png" % [Catalog.SPRITES, item, anim, fdir])
			if t == null:  # this piece has no walk frames yet, so use its standing frame
				t = Catalog.tex("%soutfit/%s_idle_%s.png" % [Catalog.SPRITES, item, fdir])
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

## Show a chat bubble above the head
func say(text: String, secs := 4.0) -> void:
	if _bubble and is_instance_valid(_bubble):
		_bubble.queue_free()
	var b := Node2D.new()
	var panel := NinePatchRect.new()
	panel.texture = Catalog.ui("ui_chat_bubble_normal")
	panel.patch_margin_left = 12
	panel.patch_margin_right = 12
	panel.patch_margin_top = 10
	panel.patch_margin_bottom = 18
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
	var w := int(max(48, ls.x + 16))
	var h := int(max(36, ls.y + 26))
	panel.size = Vector2(w, h)
	lbl.position = Vector2(8, 5)
	lbl.size = Vector2(w - 16, ls.y)
	b.position = Vector2(-w / 2, -64 - h)
	_bubble = b
	await get_tree().create_timer(secs).timeout
	if is_instance_valid(b):
		b.queue_free()
