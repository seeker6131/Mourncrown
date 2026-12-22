class_name Avatar
extends Node2D
## A character drawn as stacked layers: back (cape/wings, behind) → base body → bottom → shoes → top → hair
## → glasses → hat → back (in front, when facing away) → face fx
## The node's origin is the point at the feet (pivot 24,54 of the 48x64 frame)

const LAYERS := ["back_b", "base", "bottom", "shoes", "top", "hair", "glasses", "hat", "back_f", "fx", "lump"]
const WALK_FPS := 13.0  # 8 walk frames; keeps the stride cycle about as quick as the old 6-frame one

var sex := "male"
var outfit := {}
var hair_tint := Color.WHITE     # WHITE = the colour it was drawn in
var top_tint := Color.WHITE
## lying on the ground (fainted from hunger)
var fainted := false:
	set(v):
		fainted = v
		_apply_faint()
## lying on a sun lounger on the island: reclined on it in the generated "recline" pose, facing right (the loungers'
## backrests are up on the left), tilted RECLINE_TILT so the legs lie along the seat (the loungers are drawn sloping
## down toward the foot end); a piece without those frames: on the back like fainted, without the "zzz"
var lying := false:
	set(v):
		if lying != v:
			lying = v
			_apply_faint()
## on the island everyone is barefoot: the shoes worn stay in the outfit but are not drawn there
var barefoot := false:
	set(v):
		if barefoot != v:
			barefoot = v
			refresh()
## riding a surfboard on the waves of the island: the board under the feet, the crouched sway (action "surf")
var surfing := false:
	set(v):
		if surfing != v:
			surfing = v
			_apply_surf()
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
## the tag's outline colour: red for jail / the team, gold for last week's fashion stars
var tag_outline := "#a8304a":
	set(v):
		tag_outline = v
		if _tag_label:
			_tag_label.add_theme_color_override("font_outline_color", Color(v))
## a friend's name is drawn in mint, so friends stand out in a crowd
var friend := false:
	set(v):
		friend = v
		if _name_label:
			_name_label.add_theme_color_override("font_color", Color("#9ff5d6") if v else Color.WHITE)

var _sprites := {}
var _body: Node2D              # all the layers; turned on its side when fainted
var _zzz: Sprite2D
const RECOLOR := preload("res://assets/shaders/recolor.gdshader")
var _tag_label: Label
var _anim_t := 0.0
var action := ""            # "wave" (plays once), "sit" (holds its last frame), "mine" (a pickaxe swing), "surf" (the sway on
                            # the board, looped), "drink" (a sip, once) or "recline" (on a sun lounger, a slow breath, looped)
var _action_hold := false
const ACTION_FPS := 8.0
const ACTION_FPS_OF := {"mine": 10.0, "surf": 5.0, "drink": 6.0, "recline": 1.2}   # the pickaxe swing: 7 frames in 0.7 s, one swing a second at most
var _fx := ""
## a lump on the head from a fight: stays until the doctor treats it, also while another face is shown
## (angry, nosebleed), which has a layer of its own; the bump face has its own lump drawn in
var lump := false:
	set(v):
		if lump != v:
			lump = v
			refresh()
var _fx_timer: SceneTreeTimer
var _bubble: Node2D
var _name_label: Label

## The face effects (lump, bump, angry, nosebleed) are drawn once, over the standing frame. These say where the
## head is in each frame of a pose, measured from the art by tools/head_offsets.py, so the effect stays on the
## head while waving, sitting down or walking instead of floating where the standing head was.
const HEAD_AT := {
	"male_wave_south": [Vector2(-8, -8), Vector2(-8, -9), Vector2(-8, -10), Vector2(-8, -10), Vector2(-8, -10), Vector2(-8, -10)],
	"male_sit_west": [Vector2(-5, -6), Vector2(-6, -6), Vector2(-7, -6), Vector2(-8, -3), Vector2(-9, -2), Vector2(-7, -4), Vector2(-5, -6)],
	"male_walk_south": [Vector2(0, -1), Vector2(0, 0), Vector2(0, 0), Vector2(0, -1), Vector2(0, -1), Vector2(0, -1), Vector2(0, 0), Vector2(0, -1)],
	"male_walk_west": [Vector2(0, 0), Vector2(0, 0), Vector2(0, 1), Vector2(0, 0), Vector2(0, 0), Vector2(0, 0), Vector2(0, 1), Vector2(0, 0)],
	"female_wave_south": [Vector2(-6, -6), Vector2(-6, -7), Vector2(-6, -9), Vector2(-6, -9), Vector2(-6, -9), Vector2(-6, -9)],
	"female_sit_west": [Vector2(-5, -6), Vector2(-6, -7), Vector2(-6, -6), Vector2(-6, -5), Vector2(-7, -4), Vector2(-6, -5), Vector2(-5, -6)],
	"female_walk_west": [Vector2(0, 0), Vector2(0, 0), Vector2(0, 1), Vector2(0, 0), Vector2(0, 0), Vector2(0, 0), Vector2(0, 1), Vector2(0, 0)],
	# the pickaxe swing (tools/mine_pose.py prints these: the head pieces follow the same offsets)
	"male_mine_west": [Vector2(2, 2), Vector2(2, 2), Vector2(2, 2), Vector2(1, 4), Vector2(1, 4), Vector2(1, 4), Vector2(2, 2)],
	"female_mine_west": [Vector2(3, 1), Vector2(2, 2), Vector2(2, 3), Vector2(2, 3), Vector2(2, 2), Vector2(2, 2), Vector2(3, 1)],
	# the island's poses (tools/island_pose.py prints these)
	"male_surf_west": [Vector2(-3, 3), Vector2(-4, 5), Vector2(-3, 4), Vector2(-2, 2), Vector2(-3, 4), Vector2(-4, 5)],
	"female_surf_west": [Vector2(-4, 3), Vector2(-5, 4), Vector2(-4, 3), Vector2(-1, 1), Vector2(-4, 3), Vector2(-5, 4)],
	"male_drink_south": [Vector2(0, 0), Vector2(0, 1), Vector2(0, -1), Vector2(0, -2), Vector2(0, -3), Vector2(0, -2), Vector2(0, -1)],
	"female_drink_south": [Vector2(0, 0), Vector2(0, 0), Vector2(0, -1), Vector2(0, -3), Vector2(0, -3), Vector2(0, -1), Vector2(0, -2)],
	"male_recline_west": [Vector2(11, 11), Vector2(11, 12), Vector2(11, 12)],
	"female_recline_west": [Vector2(10, 11), Vector2(11, 12), Vector2(12, 13)],
}
## the waving frames were drawn higher and further left than the standing one: the whole body is moved back by
## this much while waving, so the feet stay where they stood instead of the character hopping up and aside.
## (Sitting keeps its own place: the seats in main.SEATS were fitted to the sitting frames as they are.)
const POSE_SHIFT := {"male_wave_south": Vector2(8, 8), "female_wave_south": Vector2(6, 6)}
## poses whose frames are bigger than the piece's own frame: this much wider (the feet still in the middle) and taller
## at the bottom (the top where it was). Reclined on a lounger the body reaches further across and lower, and the
## pieces moved with the head (wings, a cape's hem) stay whole (tools/island_pose.py GROW=24,16)
const POSE_GROW := {"recline": Vector2i(24, 16)}
## reclined on a lounger: the body turned this much clockwise about the feet of the frame (main.LOUNGERS are those
## points), so the back rests on the backrest and the legs along the seat that slopes down to the foot end (owner,
## 22 Dec: "ท่านอนยังไม่ดีไม่ตรงเก้าอี้")
const RECLINE_TILT := deg_to_rad(12.0)
var _pose_key := ""
var _flip := false

## Crowd rules for chat bubbles, shared by every character on screen
const MAX_BUBBLES := 8          # more than this on screen and nobody can read them
const MAX_SPARKLE := 3          # fancy-bubble particles only on the nearest few
const HEAD_Y := -58             # where a bubble tail points: just above the head (and the name)
static var _live: Array = []    # bubbles on screen now
static var focus: Node2D        # the local player: bubbles near them win
static var chat_feed: Callable  # (name, text) -> void, the HUD's chat feed (every message, shown or not)

var _shadow: Sprite2D           # the ground shadow under the feet (hidden while lying fainted)
const SHADOW_ALPHA := 0.42
var _aura: Sprite2D             # premium pieces: generated sparkles / embers behind the body, looping
var _aura_t := 0.0
const AURA_FPS := 7.0
## the aura's glow along the outline: a copy of every layer worn, drawn behind the body with aura_rim.gdshader
const RIM := preload("res://assets/shaders/aura_rim.gdshader")
const RIM_LAYERS := ["back_b", "base", "bottom", "shoes", "top", "hair", "glasses", "hat", "back_f"]
var _rim: Node2D
var _rim_sprites := {}
static var _rim_mats := {}      # one material per aura colour, shared by everyone wearing it
var _light := Color.WHITE       # the light of the street on the body (night: darker and bluer, see DayNight.PEOPLE)

func _ready() -> void:
	# a soft oval on the ground under the feet (generated art, drawn see-through): added first, under everything
	_shadow = Sprite2D.new()
	_shadow.texture = Catalog.tex(Catalog.SPRITES + "fx/fx_shadow.png")
	_shadow.centered = false
	if _shadow.texture:
		_shadow.offset = Vector2(-_shadow.texture.get_width() / 2, -_shadow.texture.get_height() / 2 - 1)
	_shadow.modulate = Color(1, 1, 1, SHADOW_ALPHA)
	_shadow.visible = not fainted
	add_child(_shadow)
	_aura = Sprite2D.new()
	_aura.centered = false
	_aura.offset = Vector2(-24, -54)
	_aura.hframes = 8
	_aura.visible = false
	add_child(_aura)               # added first: drawn behind the body
	_rim = Node2D.new()
	_rim.visible = false
	add_child(_rim)                # behind the body too: only its glowing edge shows around it
	for l in RIM_LAYERS:
		var r := Sprite2D.new()
		r.centered = false
		_rim.add_child(r)
		_rim_sprites[l] = r
	_body = Node2D.new()
	_body.modulate = _light
	add_child(_body)
	for l in LAYERS:
		var s := Sprite2D.new()
		s.centered = false
		s.offset = Vector2(-24, -54)
		if l in ["hair", "top"]:
			var m := ShaderMaterial.new()
			m.shader = RECOLOR
			s.material = m
		_body.add_child(s)
		_sprites[l] = s
	_name_label = Label.new()
	_name_label.text = display_name
	Catalog.world_label(_name_label, 8, "#ffffff", "#2a1f2e", 3)
	_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name_label.size = Vector2(140, 12)
	_name_label.position = Vector2(-70, -57)
	_name_label.z_index = 40
	add_child(_name_label)
	if friend:
		_name_label.add_theme_color_override("font_color", Color("#9ff5d6"))
	_tag_label = Label.new()
	_tag_label.text = tag
	_tag_label.visible = tag != ""
	Catalog.world_label(_tag_label, 8, "#ffffff", tag_outline, 3)
	_tag_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_tag_label.size = Vector2(140, 12)
	_tag_label.position = Vector2(-70, -68)
	_tag_label.z_index = 40
	add_child(_tag_label)
	refresh()
	_apply_faint()

func setup(p_sex: String, p_outfit: Dictionary, p_name: String, p_tint := Color.WHITE, p_top_tint := Color.WHITE) -> void:
	sex = p_sex
	outfit = p_outfit.duplicate()
	display_name = p_name
	hair_tint = p_tint
	top_tint = p_top_tint
	if is_inside_tree():
		refresh()

func refresh() -> void:
	if _sprites.is_empty():
		return
	var anim := "walk" if walking else ("idle" if action == "" else action)
	var fdir := "west" if dir == "east" else dir
	var flip := dir == "east"
	var base_path := "%scharacters/characters_base_%s_%s_%s.png" % [Catalog.SPRITES, sex, anim, fdir]
	var bt := Catalog.tex(base_path)
	if action != "" and not walking and not has_pose(action, fdir):
		bt = null
	if bt == null and action != "":     # no such pose for this direction (or for a piece worn): stand
		action = ""
		anim = "idle"
		bt = Catalog.tex("%scharacters/characters_base_%s_idle_%s.png" % [Catalog.SPRITES, sex, fdir])
	_pose_key = "%s_%s_%s" % [sex, anim, fdir]
	_flip = flip
	_place_body()
	var grow: Vector2i = POSE_GROW.get(anim, Vector2i.ZERO)
	_apply(_sprites["base"], bt, flip, BODY_FRAME, grow)
	for slot in ["bottom", "shoes", "top", "hair", "glasses", "hat", "back"]:
		var item: String = outfit.get(slot, "")
		var t: Texture2D = null
		if slot == "shoes" and barefoot:
			item = ""
		if item != "":
			t = Catalog.tex("%soutfit/%s_%s_%s.png" % [Catalog.SPRITES, item, anim, fdir])
			if t == null:  # this piece has no walk frames yet, so use its standing frame
				t = Catalog.tex("%soutfit/%s_idle_%s.png" % [Catalog.SPRITES, item, fdir])
		if slot == "back":
			# a cape or wings hang behind the body, but cover it when the character walks away
			var fs: Vector2i = Catalog.frame.get(item, BODY_FRAME)
			_apply(_sprites["back_f"], t if dir == "north" else null, flip, fs, grow)
			_apply(_sprites["back_b"], null if dir == "north" else t, flip, fs, grow)
		else:
			_apply(_sprites[slot], t, flip, Catalog.frame.get(item, BODY_FRAME), grow)
	# the top colour belongs to the starter tops (chosen at the checkpoint); shop tops keep their own colours
	var tt := top_tint if outfit.get("top", "") in Catalog.STARTER.get(sex, {}).get("top", []) else Color.WHITE
	var ht := Color.WHITE if outfit.get("hair", "") in Catalog.OWN_COLOUR_HAIR else hair_tint
	for pair in [["hair", ht], ["top", tt]]:
		var m: ShaderMaterial = _sprites[pair[0]].material
		var piece: String = outfit.get(pair[0], "")
		var on: bool = pair[1] != Color.WHITE and piece != ""
		m.set_shader_parameter("amount", 1.0 if on else 0.0)
		m.set_shader_parameter("tint", pair[1])
		m.set_shader_parameter("base", base_light(piece) if on else 0.5)
	var fx_t: Texture2D = null
	var lump_t: Texture2D = null
	if dir != "north":        # the faces are drawn from the front and the side only
		var side := "south" if dir == "south" else "west"
		if _fx != "":
			fx_t = Catalog.tex("%sfx/fx_face_%s_%s.png" % [Catalog.SPRITES, _fx, side])
		if lump and _fx != "bump":
			lump_t = Catalog.tex("%sfx/fx_face_lump_%s.png" % [Catalog.SPRITES, side])
	_apply(_sprites["fx"], fx_t, flip)
	_apply(_sprites["lump"], lump_t, flip)
	var aura := ""
	for slot in ["top", "hair", "back", "hat"]:
		aura = Catalog.AURA.get(outfit.get(slot, ""), "")
		if aura != "":
			break
	_aura.texture = Catalog.tex("%sfx/fx_aura_%s.png" % [Catalog.SPRITES, aura]) if aura != "" and not fainted and not lying else null
	_aura.visible = _aura.texture != null
	if _aura.texture:     # 8 frames of any size, the feet 10 px above the bottom and in the middle (48x64 for the first ones)
		_aura.offset = Vector2(-_aura.texture.get_width() / 16, -(_aura.texture.get_height() - 10))
	_rim.visible = aura != "" and not fainted and Catalog.AURA_RIM.has(aura)
	if _rim.visible:
		var m := rim_material(aura)
		for l in RIM_LAYERS:
			var r: Sprite2D = _rim_sprites[l]
			var src: Sprite2D = _sprites[l]
			r.material = m
			r.texture = src.texture
			r.hframes = src.hframes
			r.flip_h = src.flip_h
			r.offset = src.offset
	_update_frames()

## the outline glow's material for an aura colour (Catalog.AURA_RIM: the colour on the outline, the one a pixel out)
static func rim_material(kind: String) -> ShaderMaterial:
	if not _rim_mats.has(kind):
		var m := ShaderMaterial.new()
		m.shader = RIM
		var c: Array = Catalog.AURA_RIM[kind]
		m.set_shader_parameter("inner", c[0])
		m.set_shader_parameter("outer", c[1])
		m.set_shader_parameter("speed", c[2] if c.size() > 2 else 2.2)
		_rim_mats[kind] = m
	return _rim_mats[kind]

## How wide the outfit is drawn, in pixels of the art: the body, or wings spread wider than it (the luxury wings
## are 68 px across). A picture of the character in a panel uses fit_scale, so spread wings are never cut or spill out.
const BODY_SPAN := 34
static var _spans := {}
func span() -> int:
	var back: String = outfit.get("back", "")
	if back == "":
		return BODY_SPAN
	if not _spans.has(back):
		var w := BODY_SPAN
		var t := Catalog.tex("%soutfit/%s_idle_south.png" % [Catalog.SPRITES, back])
		var img: Image = t.get_image() if t else null
		if img:
			if img.is_compressed():
				img.decompress()
			w = maxi(w, img.get_used_rect().size.x)
		_spans[back] = w
	return _spans[back]

## the scale to draw this outfit at in a box `room` px wide: `want` (2 keeps the pixels square) when it fits,
## else a quarter step smaller at a time (never under 1)
func fit_scale(room: float, want := 2.0) -> float:
	var s := want
	while s > 1.0 and span() * s > room:
		s -= 0.25
	return s

## How light a piece is drawn: the middle brightness of its pixels in the standing frame (0..1). The recolour turns
## that brightness into the colour picked, so a blonde and a black hairstyle both come out in the swatch's colour,
## shaded the way they were drawn (assets/shaders/recolor.gdshader)
static var _base_l := {}
static func base_light(item: String) -> float:
	if item == "":
		return 0.5
	if _base_l.has(item):
		return _base_l[item]
	var v := 0.5
	var t := Catalog.tex("%soutfit/%s_idle_south.png" % [Catalog.SPRITES, item])
	var img: Image = t.get_image() if t else null
	if img:
		if img.is_compressed():
			img.decompress()
		var ls: Array[float] = []
		for y in img.get_height():          # the standing frame is one frame, whatever its size
			for x in img.get_width():
				var c := img.get_pixel(x, y)
				if c.a > 0.5:
					ls.append(c.r * 0.299 + c.g * 0.587 + c.b * 0.114)
		if not ls.is_empty():
			ls.sort()
			v = ls[ls.size() / 2]
	_base_l[item] = clampf(v, 0.05, 0.95)
	return _base_l[item]

## the recolour of one pixel, the same steps as the shader: icons in the shops show the colour the body will wear
static func recolor_rgb(c: Color, tint: Color, base: float) -> Color:
	var l := c.r * 0.299 + c.g * 0.587 + c.b * 0.114
	var b := clampf(base, 0.05, 0.95)
	var t := Color(tint.r, tint.g, tint.b)
	var r: Color
	if l < b:
		r = Color(t.r * 0.25, t.g * 0.25, t.b * 0.25).lerp(t, clampf(l / b, 0.0, 1.0))
	else:
		r = t.lerp(Color.WHITE, clampf((l - b) / (1.0 - b), 0.0, 1.0) * 0.5)
	return Color(r.r, r.g, r.b, c.a)

## fs: the piece's frame size (48x64 like the body; bigger for wings spread wide, horns, a halo). The feet are in the
## middle across and 10 px above the bottom of every frame. grow: the pose's frames are this much bigger (POSE_GROW)
const BODY_FRAME := Vector2i(48, 64)
func _apply(s: Sprite2D, t: Texture2D, flip: bool, fs := BODY_FRAME, grow := Vector2i.ZERO) -> void:
	var w := fs.x + grow.x
	s.texture = t
	s.flip_h = flip
	s.hframes = max(1, t.get_width() / w) if t else 1
	s.offset = Vector2(-w / 2, -(fs.y - 10))
	s.frame = 0

func _update_frames() -> void:
	var f := int(_anim_t * (WALK_FPS if walking else ACTION_FPS_OF.get(action, ACTION_FPS)))
	for l in LAYERS:
		var s: Sprite2D = _sprites[l]
		if s.hframes <= 1:
			s.frame = 0
		elif action != "" and not walking:
			s.frame = mini(f, s.hframes - 1) if _action_hold else f % s.hframes
		else:
			s.frame = f % s.hframes
	if _rim and _rim.visible:
		for l in RIM_LAYERS:
			_rim_sprites[l].frame = mini(_sprites[l].frame, _rim_sprites[l].hframes - 1)
	# the face effects follow the head of the frame on screen
	var at: Array = HEAD_AT.get(_pose_key, [])
	var head := Vector2.ZERO
	if not at.is_empty():
		var o: Vector2 = at[clampi(_sprites["base"].frame, 0, at.size() - 1)]
		head = Vector2(-o.x if _flip else o.x, o.y)
	_sprites["fx"].position = head
	_sprites["lump"].position = head

## the body's place for the pose on screen (see POSE_SHIFT); lying fainted has its own place
func _place_body() -> void:
	if _body == null or fainted:
		return
	var s: Vector2 = POSE_SHIFT.get(_pose_key, Vector2.ZERO)
	_body.position = Vector2(-s.x if _flip else s.x, s.y)
	if _rim:
		_rim.position = _body.position

## wave hello (once, about a second) or sit down (stays seated until the character walks)
## every layer worn has frames for this pose: a piece without them would sit where the standing
## frame is and come apart from the posed body (hair off the head, top off the chest)
func has_pose(a: String, fdir := "south") -> bool:
	if Catalog.tex("%scharacters/characters_base_%s_%s_%s.png" % [Catalog.SPRITES, sex, a, fdir]) == null:
		return false
	for slot in ["bottom", "shoes", "top", "hair", "glasses", "hat", "back"]:
		var item: String = outfit.get(slot, "")
		if slot == "shoes" and barefoot:
			continue
		if item != "" and Catalog.tex("%soutfit/%s_%s_%s.png" % [Catalog.SPRITES, item, a, fdir]) == null:
			return false
	return true

func play_action(a: String, secs := 0.0) -> void:
	if fainted or lying or walking:
		return
	if a == "wave" and not has_pose(a):
		say("หวัดดี~", 2.0)   # this outfit has no waving frames yet: greet with words, keep standing whole
		return
	if a == "mine" and not has_pose(a, "west"):
		_lean()              # this outfit has no swing frames yet: stand whole and lean into the blow
		return
	_action_seq += 1
	var seq := _action_seq
	action = a
	_action_hold = a == "sit"
	_anim_t = 0.0
	# waving and drinking face the camera; sitting down, the pickaxe swing and surfing are drawn side-on (they read
	# only from the side): keep facing right if already facing right, otherwise face left
	if a == "sit" or a == "mine" or a == "surf":
		dir = "east" if dir == "east" else "west"
	else:
		dir = "south"
	refresh()
	if secs > 0.0:
		await get_tree().create_timer(secs).timeout
		if action == a and _action_seq == seq:     # not a newer swing started meanwhile
			action = ""
			refresh()

var _action_seq := 0
## a quick lean toward where the character faces and back (a swing for an outfit without swing frames)
func _lean() -> void:
	if _body == null:
		return
	var home := _body.position
	var dx := 2.0 if dir == "east" else -2.0
	var tw := _body.create_tween()
	tw.tween_property(_body, "position", home + Vector2(dx, 1), 0.12)
	tw.tween_property(_body, "position", home, 0.18)

## fainted: lying on the ground, a "zzz" bobbing over the head
const FAINT_AT := Vector2(-22, -6)   # where the turned body sits so it rests on the ground, centred on the spot
const ZZZ_AT := Vector2(30, -26)
func _apply_faint() -> void:
	if _body == null:
		return
	var down := fainted or lying
	if _shadow:
		_shadow.visible = not down and not surfing
	if lying and not fainted and has_pose("recline", "west"):
		# on a sun lounger: reclined, facing right (the west frames mirrored), breathing slowly, along the seat
		_body.rotation = RECLINE_TILT
		_body.position = Vector2.ZERO
		_body.scale = Vector2.ONE
		walking = false
		dir = "east"
		action = "recline"
		_action_hold = false
		_anim_t = 0.0
		refresh()
		if _zzz:
			_zzz.queue_free()
			_zzz = null
		if _name_label:
			_name_label.position.y = -40
		if _rim:
			_rim.rotation = _body.rotation
		return
	var was_reclined := action == "recline"
	if was_reclined:
		action = ""         # off the lounger: standing again (or fainted, below)
	if down:
		# the side view turned a quarter clockwise: lying on the back, face up, head to the right
		dir = "east"
		walking = false
		action = ""
		refresh()
		_body.rotation = PI / 2
		_body.position = FAINT_AT
		_body.scale = Vector2.ONE
		if lying and not fainted:
			# on a sun lounger: the same, mirrored (head to the left, where the lounger's back is up)
			_body.rotation = -PI / 2
			_body.position = Vector2(-FAINT_AT.x, FAINT_AT.y)
			_body.scale = Vector2(-1, 1)
		if _zzz and not fainted:
			_zzz.queue_free()
			_zzz = null
		if _zzz == null and fainted:
			_zzz = Sprite2D.new()
			_zzz.texture = Catalog.tex(Catalog.SPRITES + "fx/fx_zzz.png")
			_zzz.scale = Vector2(0.6, 0.6)
			_zzz.position = ZZZ_AT
			_zzz.z_index = 30
			add_child(_zzz)
			var tw := _zzz.create_tween().set_loops()
			tw.tween_property(_zzz, "position:y", ZZZ_AT.y - 5.0, 0.8).set_trans(Tween.TRANS_SINE)
			tw.tween_property(_zzz, "position:y", ZZZ_AT.y, 0.8).set_trans(Tween.TRANS_SINE)
		if _name_label:
			_name_label.position.y = -36
	else:
		_body.rotation = 0.0
		_body.position = Vector2.ZERO
		_body.scale = Vector2.ONE
		if _rim:
			_rim.rotation = 0.0
		if was_reclined:
			refresh()
		_place_body()
		if _zzz:
			_zzz.queue_free()
			_zzz = null
		if _name_label:
			_name_label.position.y = -57

## the surfboard under the feet while surfing (generated, island/island_surfboard.png); the crouched sway of the
## pose rides it
var _board: Sprite2D
const BOARD_AT := Vector2(0, 2)
## riding the waves, not standing still on them (owner, 22 Dec: "ท่าโต้คลื่น ต้องขยับ โดดๆลอยๆไปมาตามคลื่น"): gliding
## along the sea and back facing the way it goes, bobbing and rocking on the swell, a hop now and then that lands
## in a splash (PixelLab's effect tool, island/island_surf_splash.png). Only how it looks: where the person is (the
## spot main and everyone else know) stays where they went out; the body, the board, the name and the chat bubble
## ride together, all by one offset (ride_off)
const RIDE_GLIDE := 34.0          # px either side of where they went out
const RIDE_GLIDE_SECS := 5.6      # there and back
const RIDE_BOB := 1.5             # px up and down on the swell
const RIDE_BOB_SECS := 1.3
const RIDE_ROCK := 0.07           # rad, the board rocking with the swell
const RIDE_HOP := 10.0            # px high at the top of a hop
const RIDE_HOP_SECS := 0.6
const RIDE_HOP_EVERY := Vector2(1.8, 3.4)   # secs between hops, at random in this range
const SPLASH_FRAMES := 10
const SPLASH_FPS := 14.0
var ride_off := Vector2.ZERO      # how far the rider is from their spot right now
var hops := 0                     # hops landed since going out (a test counts them)
var _ride_t := 0.0
var _hop_t := -1.0                # into the hop now, < 0 when riding the water
var _next_hop := 1.2

func _ride(delta: float) -> void:
	_ride_t += delta
	var swing := _ride_t * TAU / RIDE_GLIDE_SECS
	var off := Vector2(sin(swing) * RIDE_GLIDE, sin(_ride_t * TAU / RIDE_BOB_SECS) * RIDE_BOB)
	var going := "east" if cos(swing) >= 0.0 else "west"
	var tilt := cos(_ride_t * TAU / RIDE_BOB_SECS) * RIDE_ROCK
	_next_hop -= delta
	if _hop_t < 0.0 and _next_hop <= 0.0:
		_hop_t = 0.0
	if _hop_t >= 0.0:
		_hop_t += delta
		var k := _hop_t / RIDE_HOP_SECS
		if k >= 1.0:
			_hop_t = -1.0
			_next_hop = randf_range(RIDE_HOP_EVERY.x, RIDE_HOP_EVERY.y)
			hops += 1
			_splash(off)
		else:
			off.y -= sin(k * PI) * RIDE_HOP
			# the nose up off the wave, down to land: the front is the way it goes
			tilt += sin(k * TAU) * -0.22 * (1.0 if going == "east" else -1.0)
	if going != dir:
		dir = going
		refresh()
	_set_ride(off.round(), tilt)

## everything that rides moved by off, the body and the board turned by tilt about the feet
func _set_ride(off: Vector2, tilt: float) -> void:
	ride_off = off
	_body.position = off
	_body.rotation = tilt
	if _rim:
		_rim.position = off
		_rim.rotation = tilt
	if _aura:
		_aura.position = off
	if _board:
		_board.position = off + BOARD_AT.rotated(tilt)
		_board.rotation = tilt
	if _name_label:
		_name_label.position = Vector2(-70, -57) + off
	if _tag_label:
		_tag_label.position = Vector2(-70, -68) + off
	if _bubble and is_instance_valid(_bubble) and _bubble.has_meta("at"):
		_bubble.position = _bubble.get_meta("at") + Vector2(off.x, 0)

## a splash where the board comes down (and its sound, for the player's own hops only: many surfers, little noise)
func _splash(off: Vector2) -> void:
	var t := Catalog.tex(Catalog.SPRITES + "island/island_surf_splash.png")
	if t == null:
		return
	var s := Sprite2D.new()
	s.texture = t
	s.hframes = SPLASH_FRAMES
	s.position = off + Vector2(0, BOARD_AT.y - 2)
	s.z_index = 1
	add_child(s)
	var tw := s.create_tween()
	tw.tween_property(s, "frame", SPLASH_FRAMES - 1, SPLASH_FRAMES / SPLASH_FPS).from(0)
	tw.tween_callback(s.queue_free)
	if focus == self:
		Sfx.play("splash", -14.0, 0.1)

## a small picture (the drink just bought) rising over the head and fading, while the sip plays
func pop_item(tex: Texture2D, secs := 1.6) -> void:
	if tex == null:
		return
	var s := Sprite2D.new()
	s.texture = tex
	s.scale = Vector2.ONE * minf(1.0, 20.0 / maxf(1.0, float(tex.get_height())))
	s.position = Vector2(14, -44)
	s.z_index = 41
	add_child(s)
	var tw := s.create_tween()
	tw.tween_property(s, "position:y", -54.0, secs).set_trans(Tween.TRANS_SINE)
	tw.parallel().tween_property(s, "modulate:a", 0.0, secs).set_delay(secs * 0.6)
	tw.tween_callback(s.queue_free)
func _apply_surf() -> void:
	if _shadow:
		_shadow.visible = not (fainted or lying) and not surfing
	if surfing and _board == null:
		_board = Sprite2D.new()
		_board.texture = Catalog.tex(Catalog.SPRITES + "island/island_surfboard.png")
		_board.position = BOARD_AT
		add_child(_board)
		move_child(_board, 0)            # under the body
		_ride_t = 0.0
		_hop_t = -1.0
		_next_hop = 1.2
		hops = 0
	elif not surfing and _board:
		_board.queue_free()
		_board = null
		_set_ride(Vector2.ZERO, 0.0)     # back on the sand: everything where it stands
		_place_body()
		if action == "surf":
			action = ""
			refresh()

func set_motion(p_dir: String, p_walking: bool) -> void:
	if fainted:
		return
	if p_walking and (lying or surfing):     # walking off the lounger / out of the sea
		lying = false
		surfing = false
	if surfing:
		return          # on the waves the ride faces the way it goes (not the way the rider last told everyone)
	if p_dir == dir and p_walking == walking:
		return
	if p_walking != walking:
		_anim_t = 0.0
	if p_walking:
		action = ""
	dir = p_dir
	walking = p_walking
	refresh()

func _process(delta: float) -> void:
	if _aura and _aura.visible:
		_aura_t += delta
		_aura.frame = int(_aura_t * AURA_FPS) % 8
	if walking or action != "":
		_anim_t += delta
		_update_frames()
	if surfing and _board and not fainted:
		_ride(delta)

## the light of the street on this person: only the body takes it; the name, chat bubbles, the aura and its glow
## around the outline stay as they are, so people and their names are always easy to see at night
func set_light(c: Color) -> void:
	_light = c
	if _body:
		_body.modulate = c

## keep a face effect on until told otherwise ("" takes it off): the pictures in the emote window
func hold_fx(kind: String) -> void:
	_fx_timer = null
	if _fx != kind:
		_fx = kind
		refresh()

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
	var me: bool = focus == self
	var on_screen := is_inside_tree() and get_viewport().get_visible_rect().grow(40).has_point(get_global_transform_with_canvas().origin)
	if not me and not on_screen:
		return   # too far away to hear
	if chat_feed.is_valid():
		chat_feed.call(display_name, text)
	if _bubble and is_instance_valid(_bubble):
		_bubble.queue_free()
	_live = _live.filter(func(x): return is_instance_valid(x) and not x.is_queued_for_deletion())
	if not me and _live.size() >= MAX_BUBBLES:
		# full: take the place of the farthest bubble, or stay in the chat feed only
		var worst: Node2D = null
		for x in _live:
			if x.get_meta("me", false):
				continue
			if worst == null or x.get_meta("dist", 0.0) > worst.get_meta("dist", 0.0):
				worst = x
		if worst == null or worst.get_meta("dist", 0.0) <= _focus_dist():
			return
		worst.queue_free()
		_live.erase(worst)
	if me:
		Sfx.play("send", -4.0)
	else:
		Sfx.play("bubble", -8.0, 0.12)
	if _live.size() > 4:
		secs = minf(secs, 2.5)   # crowded: move along faster
	var style: Dictionary = Catalog.bubbles.get(outfit.get("bubble", ""), {})
	var b := Node2D.new()
	var panel := NinePatchRect.new()
	var inside := Rect2i(8, 5, 0, 0)   # where the text goes: left/top inset, right/bottom inset
	var tip_x := 21   # x of the tail's point in the texture; the tail sits in the fixed left margin so it never stretches
	if style.is_empty():
		panel.texture = Catalog.ui("ui_chat_bubble_normal")
		panel.patch_margin_left = 30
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
		tip_x = int(style.get("tip", [12, 0])[0])
		inside = Rect2i(int(ins[0]) + 2, int(ins[1]) + 1, int(sz[0]) - int(ins[2]) + 2, int(sz[1]) - int(ins[3]) + 1)
	var lbl := Label.new()
	lbl.text = text
	Catalog.world_label(lbl, 10, "#2a1f2e", "")
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.custom_minimum_size.x = min(140, 8 + text.length() * 6)
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.add_child(panel)
	b.add_child(lbl)
	b.visible = false   # hidden until it is sized and placed above the head
	add_child(b)
	await get_tree().process_frame
	if not is_instance_valid(b):
		return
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
	# the tail's point sits right on the speaker's head, always: a bubble is never pushed up away from its owner
	b.position = Vector2(-tip_x, HEAD_Y + (17 if action == "recline" else 0) - h)   # reclined: the head is lower
	b.set_meta("at", b.position)
	b.position.x += ride_off.x           # out on the waves: over the rider where they are now
	b.z_index = 50
	# overlapping an older bubble: the nearer speaker keeps the spot, the other one stays in the chat feed only
	var r := Rect2(global_position + b.position, Vector2(w, h))
	for x in _live.duplicate():
		if not is_instance_valid(x) or x == b:
			continue
		var xr: Rect2 = Rect2(x.global_position, x.get_meta("size", Vector2.ZERO))
		if not r.intersects(xr):
			continue
		if me or (not x.get_meta("me", false) and x.get_meta("dist", 0.0) >= _focus_dist()):
			x.queue_free()
			_live.erase(x)
		else:
			b.queue_free()
			return
	b.set_meta("size", Vector2(w, h))
	b.set_meta("me", me)
	b.set_meta("dist", _focus_dist())
	if not style.is_empty() and _sparkle_count() < MAX_SPARKLE:
		var sp := _sparkles(style.particle, Vector2(w, h))
		sp.name = "sparkle"
		b.add_child(sp)
	b.visible = true
	_bubble = b
	_live.append(b)
	await get_tree().create_timer(secs).timeout
	if is_instance_valid(b):
		b.queue_free()

func _focus_dist() -> float:
	return 0.0 if focus == null or focus == self else global_position.distance_to(focus.global_position)

static func _sparkle_count() -> int:
	var c := 0
	for x in _live:
		if is_instance_valid(x) and x.has_node("sparkle"):
			c += 1
	return c

## hearts float up from the head: someone liked this outfit (the generated heart particle)
func hearts() -> void:
	var p := CPUParticles2D.new()
	p.texture = Catalog.tex(Catalog.SPRITES + "fx/particles/particle_heart.png")
	p.position = Vector2(0, -50)
	p.z_index = 41
	p.amount = 10
	p.lifetime = 1.6
	p.one_shot = true
	p.explosiveness = 0.75
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(12, 4)
	p.direction = Vector2(0, -1)
	p.spread = 35.0
	p.gravity = Vector2(0, -18)
	p.initial_velocity_min = 14.0
	p.initial_velocity_max = 30.0
	p.scale_amount_min = 1.0
	p.scale_amount_max = 1.0
	var fade := Gradient.new()
	fade.set_color(0, Color(1, 1, 1, 1))
	fade.add_point(0.7, Color(1, 1, 1, 1))
	fade.set_color(fade.get_point_count() - 1, Color(1, 1, 1, 0))
	p.color_ramp = fade
	add_child(p)
	p.emitting = true
	get_tree().create_timer(2.2).timeout.connect(p.queue_free)

## names only on the people near you, so a crowd stays readable
func show_name(on: bool) -> void:
	if _name_label:
		_name_label.visible = on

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
