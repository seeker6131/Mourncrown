extends Node
## every script of the game (and of its tests) loads: a mistake in any file shows up here, not on a player's phone
func _ready() -> void:
	var bad := 0
	var n := 0
	for dir in ["res://scripts", "res://tests"]:
		for f in DirAccess.get_files_at(dir):
			if not f.ends_with(".gd"):
				continue
			n += 1
			var s: GDScript = load(dir + "/" + f)
			if s == null or not s.can_instantiate():
				print("FAIL %s/%s does not load" % [dir, f])
				bad += 1
	print("LOADALL ", ("PASS %d scripts" % n) if bad == 0 else ("FAIL %d of %d" % [bad, n]))
	get_tree().quit()
