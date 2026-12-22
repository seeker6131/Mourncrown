extends Node
## turning the phone keeps the text sharp: the letters are drawn at the screen's own size (the text server's
## oversampling = how many screen pixels one game pixel takes), also after the base size changes with the
## orientation. It stayed at the size worked out halfway through the turn: letters drawn at half size and blown up
var main
var bad := 0

func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

## how dark the darkest letters are: ink of a thin letter blown up from half its size washes out
func _ink(l: Label) -> float:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var r := Rect2i(get_viewport().get_final_transform() * l.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, l.size))
	r = r.intersection(Rect2i(Vector2i.ZERO, img.get_size()))
	var lum := []
	for y in range(r.position.y, r.end.y):
		for x in range(r.position.x, r.end.x):
			lum.append(img.get_pixel(x, y).get_luminance())
	lum.sort()
	return lum[int(lum.size() * 0.03)] if lum.size() > 0 else 1.0

func _check(tag: String) -> float:
	await wait(0.4)
	var w := get_window()
	var want := minf(float(w.size.x) / w.content_scale_size.x, float(w.size.y) / w.content_scale_size.y)
	var got := TextServerManager.get_primary_interface().font_get_global_oversampling()
	ok(absf(got - want) < 0.01, "%s %dx%d: the letters are drawn at the screen's size (%.3f, wanted %.3f)" % [tag, w.size.x, w.size.y, got, want])
	return got

func _run() -> void:
	var w := get_window()
	w.size = Vector2i(412, 860)
	await wait(0.4)
	await _check("start screen")
	main.start_screen.enter()
	# a sheet of plain text over everything, to look at the letters themselves
	var cl := CanvasLayer.new()
	cl.layer = 90
	add_child(cl)
	var bg := ColorRect.new()
	bg.color = Color.WHITE
	bg.size = Vector2(300, 60)
	bg.position = Vector2(20, 100)
	cl.add_child(bg)
	var l := Label.new()
	l.text = "เดินตามลูกศรไปเขตตกปลา 0123456789"
	l.add_theme_color_override("font_color", Color.BLACK)
	l.add_theme_font_size_override("font_size", 10)
	l.position = Vector2(10, 20)
	bg.add_child(l)
	await _check("before turning")
	var ink0 := await _ink(l)
	for turn in [Vector2i(860, 412), Vector2i(412, 860), Vector2i(915, 330), Vector2i(360, 640), Vector2i(1280, 720), Vector2i(720, 1280), Vector2i(1236, 1100), Vector2i(860, 412), Vector2i(412, 860)]:
		w.size = turn
		await _check("turned")
	var ink1 := await _ink(l)
	ok(ink0 < 0.5 and absf(ink1 - ink0) < 0.02, "back where it started the letters are as dark as before (%.2f, %.2f)" % [ink0, ink1])
	for o in ["landscape", "portrait", "auto"]:      # the setting, with the window left as it is
		Prefs.orientation = o
		main.apply_display()
		await _check("setting " + o)
	w.size = Vector2i(900, 500)                     # an ordinary resize on a PC
	await _check("resized")
	w.size = Vector2i(1280, 720)
	await _check("resized")
	print("TURNCHECK PASS" if bad == 0 else "TURNCHECK FAIL %d" % bad)
	get_tree().quit(1 if bad else 0)
