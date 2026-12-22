extends Node
## Every piece of clothing in every pose it can be worn in (owner, 2026-12-22: "ทุกท่า ทุกกิจกรรม เสื้อ หมวก แฟชั่นต่างๆ ต้องเป๊ะ"):
## each piece has its own frames for standing, walking, waving, sitting and the pickaxe swing, and the pieces worn on the
## island (swimwear, hair, hats, glasses, wings, capes) for surfing, drinking and reclining on a sun lounger too (the
## reclined frames are bigger than the piece's own, Avatar.POSE_GROW), in as many frames as the body,
## so no pose falls back to standing or leaning for anyone. In the first frames of the swing the arms are over the head:
## the hair, hats and glasses leave those pixels to the arms and the pickaxe (tools/pose_front.py).
var fails := 0
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1

const POSES := ["idle_south", "idle_west", "idle_north", "walk_south", "walk_west", "walk_north", "wave_south", "sit_west", "mine_west"]
const ISLAND_POSES := ["surf_west", "drink_south", "recline_west"]
const ISLAND_SLOTS := ["hair", "hat", "glasses", "back"]

func _grow(pose: String) -> Vector2i:
	return Avatar.POSE_GROW.get(pose.get_slice("_", 0), Vector2i.ZERO)

func _frames(sex: String, pose: String) -> int:
	var t := Catalog.tex("%scharacters/characters_base_%s_%s.png" % [Catalog.SPRITES, sex, pose])
	var g := _grow(pose)
	return t.get_width() / (48 + g.x) if t and t.get_height() == 64 + g.y else 0

## "" when the piece's file has the body's frames for the pose
func _bad(id: String, sex: String, pose: String) -> String:
	var fs: Vector2i = Catalog.frame.get(id, Vector2i(48, 64)) + _grow(pose)
	var t := Catalog.tex("%soutfit/%s_%s.png" % [Catalog.SPRITES, id, pose])
	if t == null:
		return "%s %s: missing" % [id, pose]
	var want := _frames(sex, pose)
	if t.get_height() != fs.y or t.get_width() % fs.x != 0 or t.get_width() / fs.x != want:
		return "%s %s: %dx%d, want %d frames of %dx%d" % [id, pose, t.get_width(), t.get_height(), want, fs.x, fs.y]
	return ""

func _ready() -> void:
	for sex in ["male", "female"]:
		for pose in POSES + ISLAND_POSES:
			ok(_frames(sex, pose) > 0, "%s body: %s" % [sex, pose])
		var missing := []
		var island_missing := []
		var n := 0
		for slot in Catalog.SLOTS:
			if slot == "bubble":
				continue
			for id in Catalog.items[sex].get(slot, []):
				n += 1
				for pose in POSES:
					var b := _bad(id, sex, pose)
					if b != "":
						missing.append(b)
				if slot in ISLAND_SLOTS or id in Game.SWIM_WEAR:
					for pose in ISLAND_POSES:
						var b := _bad(id, sex, pose)
						if b != "":
							island_missing.append(b)
		ok(n > 40 and missing.is_empty(), "%s: all %d pieces stand, walk, wave, sit and swing the pickaxe in their own frames %s" % [sex, n, missing])
		ok(island_missing.is_empty(), "%s: every piece worn on the island surfs, drinks and reclines in its own frames %s" % [sex, island_missing])
		# as the game decides it: a shop outfit swings the pickaxe (not the lean), swimwear surfs and drinks
		var a := Avatar.new()
		add_child(a)
		var o := Catalog.default_outfit(sex)
		var no_swing := []
		for slot in ["top", "bottom", "shoes"]:
			for id in Catalog.items[sex].get(slot, []):
				var oo := o.duplicate()
				oo[slot] = id
				a.setup(sex, oo, "")
				if not a.has_pose("mine", "west"):
					no_swing.append(id)
		ok(no_swing.is_empty(), "%s: every top, bottom and pair of shoes swings the pickaxe %s" % [sex, no_swing])
		var no_beach := []
		for top in Game.SWIM_WEAR:
			if not top.begins_with("top_") or not top in Catalog.items[sex].get("top", []):
				continue
			for bottom in Game.SWIM_SHOP[sex]:
				if not bottom.begins_with("bottom_"):
					continue
				var oo := o.duplicate()
				oo["top"] = top
				oo["bottom"] = bottom
				a.setup(sex, oo, "")
				a.barefoot = true
				if not (a.has_pose("surf", "west") and a.has_pose("drink", "south") and a.has_pose("recline", "west")):
					no_beach.append(top + "+" + bottom)
		ok(no_beach.is_empty(), "%s: every swim top with every swim bottom surfs, drinks and reclines %s" % [sex, no_beach])
		# on a lounger: the reclined pose itself, not the old turned-over standing body, and up again after
		var oo := o.duplicate()
		oo["top"] = Game.SWIM_SHOP[sex][0]
		oo["bottom"] = Game.SWIM_SHOP[sex][2]
		a.setup(sex, oo, "")
		a.barefoot = true
		a.lying = true
		ok(a.action == "recline" and a.dir == "east" and is_equal_approx(a._body.rotation, Avatar.RECLINE_TILT) and a._sprites["base"].hframes == _frames(sex, "recline_west"),
			"%s: lying on a lounger reclines (pose %s, %d frames)" % [sex, a.action, a._sprites["base"].hframes])
		a.lying = false
		ok(a.action == "" and a._sprites["base"].hframes == _frames(sex, "idle_west"),
			"%s: up again: standing" % sex)
		a.queue_free()
		_arms_in_front(sex)
	print("EVERYPOSE ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit(0 if fails == 0 else 1)

## swing frames 0 and 1: where the body's arm or pickaxe is over the head (a pixel that is not the standing head moved
## by HEAD_AT, above the neck), no hair, hat or glasses pixel covers it
func _arms_in_front(sex: String) -> void:
	var body := Catalog.tex("%scharacters/characters_base_%s_mine_west.png" % [Catalog.SPRITES, sex]).get_image()
	var idle := Catalog.tex("%scharacters/characters_base_%s_idle_west.png" % [Catalog.SPRITES, sex]).get_image()
	var neck := 0
	var best := 99
	for y in range(26, 40):
		var w := 0
		for x in 48:
			if idle.get_pixel(x, y).a >= 0.5:
				w += 1
		if w > 0 and w < best:
			best = w
			neck = y
	var heads: Array = Avatar.HEAD_AT["%s_mine_west" % sex]
	var covered := []
	var arm_px := 0
	for f in [0, 1]:
		var d: Vector2 = heads[f]
		var arm := []
		for y in range(neck + int(d.y)):
			for x in 48:
				var p := body.get_pixel(f * 48 + x, y)
				if p.a < 0.5:
					continue
				var ix := x - int(d.x)
				var iy := y - int(d.y)
				var q := idle.get_pixel(ix, iy) if ix >= 0 and ix < 48 and iy >= 0 and iy < 64 else Color(0, 0, 0, 0)
				if q.a < 0.5 or absf(p.r - q.r) + absf(p.g - q.g) + absf(p.b - q.b) >= 40.0 / 255.0:
					arm.append(Vector2i(x, y))
		arm_px += arm.size()
		for slot in ["hair", "hat", "glasses"]:
			for id in Catalog.items[sex].get(slot, []):
				var t := Catalog.tex("%soutfit/%s_mine_west.png" % [Catalog.SPRITES, id])
				if t == null:
					continue
				var fs: Vector2i = Catalog.frame.get(id, Vector2i(48, 64))
				var im := t.get_image()
				var n := 0
				for v in arm:
					var x: int = f * fs.x + v.x + (fs.x - 48) / 2
					var y: int = v.y + fs.y - 64
					if y >= 0 and y < im.get_height() and im.get_pixel(x, y).a > 0.0:
						n += 1
				if n > 0:
					covered.append("%s frame %d: %d px" % [id, f, n])
	ok(arm_px > 100, "%s: the arms and the pickaxe over the head in the first swing frames (%d px)" % [sex, arm_px])
	ok(covered.is_empty(), "%s: no hair, hat or glasses covers them %s" % [sex, covered])
