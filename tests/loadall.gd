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
	# the web export leaves out the source art and the build folder itself (its icons were packed into index.pck once)
	var ex := ""
	for line in FileAccess.get_file_as_string("res://export_presets.cfg").split("\n"):
		if line.begins_with("exclude_filter="):
			ex = line
	for want in ["assets/sprites/_src_pixen/*", "tests/*", "build/*"]:
		if not want in ex:
			print("FAIL export_presets.cfg exclude_filter does not leave out ", want)
			bad += 1
	print("LOADALL ", ("PASS %d scripts" % n) if bad == 0 else ("FAIL %d of %d" % [bad, n]))
	get_tree().quit()
