extends Node2D
## the face effects (lump, bump, angry, nosebleed) stay on the head in every pose and frame, and waving keeps
## the feet on the ground where the character stood. Draws a grid of frames (a red line = the feet line) and
## checks the numbers: fx sprite at the head of each frame, the body back in place after waving / fainting.
var fails := 0
const CELL := 60.0
const ROW := 66.0       # 10 rows fit the window (about 673 base px tall)

func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1

func _avatar(sex: String, at: Vector2, outfit := {}) -> Avatar:
	var a := Avatar.new()
	add_child(a)
	a.position = at
	a.setup(sex, outfit if not outfit.is_empty() else Catalog.default_outfit(sex), "")
	a.set_process(false)       # frames are set by hand below
	return a

## a character frozen on frame i of a pose
func _pose(a: Avatar, anim: String, dir: String, i: int, fx := "") -> void:
	a.dir = dir
	a.walking = anim == "walk"
	a.action = "" if anim in ["idle", "walk"] else anim
	a._action_hold = anim == "sit"
	a._fx = fx
	a.lump = fx != "bump"        # a lump stays on with the angry / nosebleed faces
	a.refresh()
	var fps: float = Avatar.WALK_FPS if anim == "walk" else Avatar.ACTION_FPS
	a._anim_t = (i + 0.5) / fps
	a._update_frames()

func _line(y: float, w: float) -> void:
	var r := ColorRect.new()
	r.color = Color(1, 0, 0, 0.8)
	r.position = Vector2(4, y)
	r.size = Vector2(w, 1.0)
	add_child(r)

func _ready() -> void:
	get_tree().create_timer(40.0).timeout.connect(func(): print("POSECHECK TIMEOUT"); get_tree().quit(1))
	RenderingServer.set_default_clear_color(Color("#c8dcf0"))
	get_window().size = Vector2i(1180, 1240)
	await get_tree().process_frame
	var rows := [
		["male", "wave", "south", 6, ""], ["male", "sit", "west", 7, ""], ["male", "sit", "east", 7, ""],
		["female", "wave", "south", 6, ""], ["female", "sit", "west", 7, ""],
		["male", "walk", "south", 8, ""], ["female", "walk", "west", 8, ""],
		["male", "wave", "south", 6, "angry"], ["female", "sit", "west", 7, "nosebleed"], ["male", "walk", "west", 8, "bump"],
	]
	var y := 64.0
	for r in rows:
		var sex: String = r[0]
		var idle_dir: String = "south" if r[2] == "south" else r[2]
		var still := _avatar(sex, Vector2(30, y))
		_pose(still, "idle", idle_dir, 0, r[4])
		for i in int(r[3]):
			var a := _avatar(sex, Vector2(30 + CELL * (i + 1), y))
			_pose(a, r[1], r[2], i, r[4])
			# the numbers: the fx sprite sits where the head of this frame is (mirrored when facing east)
			var key := "%s_%s_%s" % [sex, r[1], "west" if r[2] == "east" else r[2]]
			var heads: Array = Avatar.HEAD_AT.get(key, [])
			var want: Vector2 = heads[mini(i, heads.size() - 1)] if not heads.is_empty() else Vector2.ZERO
			if r[2] == "east":
				want.x = -want.x
			for layer in ["fx", "lump"]:
				var fxs: Sprite2D = a._sprites[layer]
				if fxs.position != want:
					ok(false, "%s frame %d: %s at %s, head at %s" % [key, i, layer, fxs.position, want])
			if r[4] in ["angry", "nosebleed"] and (a._sprites["lump"].texture == null or a._sprites["fx"].texture == null):
				ok(false, "%s frame %d: the lump should stay on with the %s face" % [key, i, r[4]])
			if r[4] == "bump" and a._sprites["lump"].texture != null:
				ok(false, "%s frame %d: the bump face has its own lump, no second one" % [key, i])
			if r[1] == "wave":
				var sh: Vector2 = Avatar.POSE_SHIFT[key]
				if a._body.position != sh:
					ok(false, "%s frame %d: body at %s, want %s" % [key, i, a._body.position, sh])
		_line(y, CELL * (int(r[3]) + 1))
		y += ROW
	ok(true, "fx follows the head on every frame drawn (any mismatch is listed above)")
	# back to standing after a wave: the body returns to its place; fainting keeps its own place
	var w := _avatar("male", Vector2(-200, -200))
	w.play_action("wave", 0.3)
	ok(w._body.position == Avatar.POSE_SHIFT["male_wave_south"], "waving: body moved back down onto the feet line")
	await get_tree().create_timer(0.5).timeout
	ok(w.action == "" and w._body.position == Vector2.ZERO and w._sprites["fx"].position == Vector2.ZERO, "wave over: standing at the usual place")
	w.fainted = true
	ok(w._body.position == Avatar.FAINT_AT, "fainted: lying at the faint spot")
	w.fainted = false
	ok(w._body.position == Vector2.ZERO, "up again: standing at the usual place")
	w.play_action("sit")
	w.fainted = true
	ok(w._body.position == Avatar.FAINT_AT and w.action == "", "fainted while sitting: lying at the faint spot")
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://shots"))
	get_viewport().get_texture().get_image().save_png("user://shots/pose_check.png")
	print("POSECHECK ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
