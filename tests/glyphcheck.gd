extends Node
## every character of the game's text is in the game's own font: a web build has no system font to fall back on,
## so a character the font lacks (a check mark, an emoji) shows as an empty box. Reads the text in quotes of every
## script, the item names, and the texts the server sends (server/*.js), and asks both fonts (regular and bold).
var bad := {}

func _has(f: FontFile, c: String) -> bool:
	if f.has_char(c.unicode_at(0)):
		return true
	for fb in f.fallbacks:
		if fb.has_char(c.unicode_at(0)):
			return true
	return false

func _scan(text: String, where: String) -> void:
	for i in text.length():
		var c := text[i]
		var u := c.unicode_at(0)
		if u < 32 or c == "\n" or c == "\t":
			continue
		if not _has(Catalog.font, c) or not _has(Catalog.font_world, c):
			if not bad.has(c):
				bad[c] = []
			bad[c].append(where)

func _ready() -> void:
	var quoted := RegEx.create_from_string("\"((?:[^\"\\\\]|\\\\.)*)\"")
	var single := RegEx.create_from_string("'((?:[^'\\\\]|\\\\.)*)'")
	var files := 0
	for dir in ["res://scripts", "res://server"]:
		for fn in DirAccess.get_files_at(dir):
			if not (fn.ends_with(".gd") or fn.ends_with(".js")):
				continue
			if fn == "qrcode.js":     # the QR library as it came: its text is for a terminal and never reaches the game
				continue
			files += 1
			var lines := FileAccess.get_file_as_string(dir + "/" + fn).split("\n")
			for i in lines.size():
				var line: String = lines[i]
				var t := line.strip_edges()
				if t.begins_with("#") or t.begins_with("//"):
					continue      # notes for people reading the code, never shown
				for m in quoted.search_all(line) + (single.search_all(line) if fn.ends_with(".js") else []):
					_scan(m.get_string(1), "%s:%d" % [fn, i + 1])
	for id in Game.ITEMS:
		_scan(str(Game.ITEMS[id].get("name", "")), "item " + id)
	for c in bad:
		print("FAIL %s (U+%04X) not in the font: %s" % [c, c.unicode_at(0), ", ".join(bad[c].slice(0, 6))])
	print("%d files read" % files)
	print("GLYPHCHECK ", "PASS" if bad.is_empty() else "FAIL %d" % bad.size())
	get_tree().quit()
