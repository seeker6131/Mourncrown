extends Node
## the back office's clothes pictures: each piece's shop icon (cut from its generated sprite, as the game's shops
## show it) at twice its size, into server/admin_icons/<id>.png (deployed as /admin/img/c/<id>.png). Run again
## when clothes are added:  godot --headless --path . res://tests/adminicons.tscn
func _ready() -> void:
	var hud = load("res://scripts/hud.gd").new()
	var out := ProjectSettings.globalize_path("res://server/admin_icons")
	DirAccess.make_dir_recursive_absolute(out)
	var n := 0
	var seen := {}
	for sex in Catalog.items:
		for slot in Catalog.items[sex]:
			for id in Catalog.items[sex][slot]:
				if seen.has(id):
					continue
				seen[id] = true
				var t: Texture2D = hud.clothes_icon(id, sex)
				if t == null:
					print("FAIL no icon for ", id)
					continue
				var img := t.get_image()
				if img.is_compressed():
					img.decompress()
				img.convert(Image.FORMAT_RGBA8)
				# a hairstyle is drawn in a neutral grey and coloured as worn: shown here in a plain brown
				if slot == "hair" and not id in Catalog.OWN_COLOUR_HAIR:
					var base := Avatar.base_light(id)
					for y in img.get_height():
						for x in img.get_width():
							var c := img.get_pixel(x, y)
							if c.a > 0.0:
								img.set_pixel(x, y, Avatar.recolor_rgb(c, Color("#6b4a32"), base))
				img.resize(img.get_width() * 2, img.get_height() * 2, Image.INTERPOLATE_NEAREST)
				img.save_png(out.path_join(id + ".png"))
				n += 1
	hud.free()
	print("ADMINICONS PASS %d" % n)
	get_tree().quit()
