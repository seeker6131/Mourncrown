extends Node
## hair and top colours: the salon's model, the player in the street, the wardrobe and the checkpoint's model
## show the colour picked, for every hair colour, on a light and a dark hair style
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 50000
	Game.tints = range(Catalog.HAIR_TINTS.size())
	Game.player = {"sex": "male", "outfit": {"hair": "hair_spiky_blonde", "top": "top_tshirt_white", "bottom": Catalog.default_outfit("male").get("bottom", ""), "shoes": Catalog.default_outfit("male").get("shoes", "")}, "name": "ทดสอบ", "tint": 0, "top_tint": 0}
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
## how far apart, on average, the screen's pixels of a layer and the same pixels recoloured on the CPU are
func _gpu_vs_cpu(a: Avatar, layer: String, img: Image, xf: Transform2D) -> float:
	var s: Sprite2D = a._sprites[layer]
	var m: ShaderMaterial = s.material
	var tint: Color = m.get_shader_parameter("tint")
	var base: float = m.get_shader_parameter("base")
	var t: Texture2D = s.texture
	var src := t.get_image()
	var fw := t.get_width() / s.hframes
	var sum := 0.0
	var n := 0
	for y in 64:
		for x in fw:
			var c := src.get_pixel(s.frame * fw + x, y)
			if c.a < 0.99:
				continue
			var lp := s.position + s.offset + Vector2((fw - x - 0.5) if s.flip_h else (x + 0.5), y + 0.5)
			var sp: Vector2 = xf * (a._body.get_global_transform() * lp)
			if sp.x < 0 or sp.y < 0 or sp.x >= img.get_width() or sp.y >= img.get_height():
				continue
			var o := img.get_pixelv(Vector2i(sp))
			var w := Avatar.recolor_rgb(c, tint, base)
			sum += (absf(o.r - w.r) + absf(o.g - w.g) + absf(o.b - w.b)) / 3.0
			n += 1
	return sum / n if n > 0 else 1.0
func _hair_rgb(a: Avatar, img: Image, xf: Transform2D) -> Color:
	return _layer_rgb(a, "hair", img, xf)
## the average colour of the pixels the screen shows for one of this avatar's layers
func _layer_rgb(a: Avatar, layer: String, img: Image, xf: Transform2D) -> Color:
	var s: Sprite2D = a._sprites[layer]
	var t: Texture2D = s.texture
	var src := t.get_image()
	var fw := t.get_width() / s.hframes
	var sum := Vector3.ZERO
	var n := 0
	for y in 64:
		for x in fw:
			var c := src.get_pixel(s.frame * fw + x, y)
			if c.a < 0.9:
				continue
			var lp := s.position + s.offset + Vector2(x + 0.5, y + 0.5)
			if s.flip_h:
				lp = s.position + s.offset + Vector2(fw - x - 0.5, y + 0.5)
			var sp: Vector2 = xf * (a._body.get_global_transform() * lp)
			if sp.x < 0 or sp.y < 0 or sp.x >= img.get_width() or sp.y >= img.get_height():
				continue
			var o := img.get_pixelv(Vector2i(sp))
			sum += Vector3(o.r, o.g, o.b)
			n += 1
	return Color(sum.x / n, sum.y / n, sum.z / n) if n > 0 else Color.BLACK
func _close(got: Color, want: Color) -> bool:
	# the colour picked, not the drawn one: the hue is the tint's hue (greys: no strong hue either way)
	if want.s < 0.2:
		return got.s < 0.35
	var dh := absf(got.h - want.h)
	dh = minf(dh, 1.0 - dh)
	return dh < 0.08 and got.s > 0.15
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	main.travel("downtown")
	await wait(1.2)
	get_window().size = Vector2i(1280, 720)
	await wait(0.5)
	var h = main.hud
	for hair in ["hair_spiky_blonde", "hair_slick_black"]:
		main.player.outfit["hair"] = hair
		main.player.refresh()
		h.open_boutique("salon")
		h._bq_tab = "tint"
		h._sync_boutique()
		await wait(0.3)
		for i in range(1, Catalog.HAIR_TINTS.size()):
			h._bq_try_tint(i)
			await wait(0.15)
			await RenderingServer.frame_post_draw
			var img := get_viewport().get_texture().get_image()
			var xf: Transform2D = h._bq_model.get_viewport().get_screen_transform() * h._bq_model.get_canvas_transform()
			var got := _hair_rgb(h._bq_model, img, xf)
			ok(_close(got, Catalog.HAIR_TINTS[i]), "%s salon model, colour %d: hair shows %s, picked %s" % [hair, i + 1, got.to_html(false), Catalog.HAIR_TINTS[i].to_html(false)])
		# the icons in the salon are worked out on the CPU: the same colour as the model's hair, pixel for pixel
		h._bq_try_tint(9)
		await wait(0.15)
		await RenderingServer.frame_post_draw
		var img2 := get_viewport().get_texture().get_image()
		var xf2: Transform2D = h._bq_model.get_viewport().get_screen_transform() * h._bq_model.get_canvas_transform()
		img2.save_png("%s/shots/tint_salon_%s.png" % [OS.get_user_data_dir(), hair])
		var d := _gpu_vs_cpu(h._bq_model, "hair", img2, xf2)
		ok(d < 0.05, "%s: the salon icon's colours are the model's colours (off by %.3f)" % [hair, d])
		h._bq_tab = "hair"            # the hairstyles tab: every style's icon in the colour tried on
		h._sync_boutique()
		await wait(0.2)
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/shots/tint_styles_%s.png" % [OS.get_user_data_dir(), hair])
		# the tile tapped stands out: its icon is drawn smaller than the others
		h._bq_tab = "tint"
		h._bq_try_tint(1)
		await wait(0.2)
		var small := 0
		var big := 0
		for c in h._bq_grid.get_children():
			var wdt: int = c.get_theme_constant("icon_max_width")
			if c.button_pressed:
				small += 1 if wdt == h.PICKED_ICON else 0
			else:
				big += 1 if wdt > h.PICKED_ICON else 0
		ok(small == 1 and big == Catalog.HAIR_TINTS.size() - 1, "%s: only the tapped colour has the smaller icon (%d small, %d big)" % [hair, small, big])
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/shots/tint_picked_%s.png" % [OS.get_user_data_dir(), hair])
		h.boutique.visible = false
	# the starter tops in the street: the top colour picked at the checkpoint (the townsfolk and their bubbles go,
	# so only the player's own pixels are measured)
	for n in main.npcs:
		n.visible = false
	var pl: Avatar = main.player
	for top in Catalog.STARTER.male.top:
		pl.outfit["top"] = top
		for i in range(1, Catalog.TOP_TINTS.size()):
			pl.top_tint = Catalog.TOP_TINTS[i]
			pl.refresh()
			await wait(0.1)
			await RenderingServer.frame_post_draw
			var img := get_viewport().get_texture().get_image()
			var xf: Transform2D = pl.get_viewport().get_screen_transform() * pl.get_canvas_transform()
			var got := _layer_rgb(pl, "top", img, xf)
			ok(_close(got, Catalog.TOP_TINTS[i]), "%s top colour %d in the street: shows %s, picked %s" % [top, i + 1, got.to_html(false), Catalog.TOP_TINTS[i].to_html(false)])
	# a shop top keeps its own colours whatever top colour was picked
	var shop_top: String = ""
	for id in Catalog.items.male.top:
		if not id in Catalog.STARTER.male.top:
			shop_top = id
			break
	pl.outfit["top"] = shop_top
	pl.top_tint = Catalog.TOP_TINTS[5]
	pl.refresh()
	var m: ShaderMaterial = pl._sprites["top"].material
	ok(float(m.get_shader_parameter("amount")) == 0.0, "a shop top (%s) is worn in its own colours" % shop_top)
	# the modulate still applies (a fading or darkened character fades or darkens its hair too)
	pl.outfit["top"] = Catalog.STARTER.male.top[0]
	pl.hair_tint = Catalog.HAIR_TINTS[9]
	pl.refresh()
	pl.modulate = Color(0, 0, 0, 1)
	await wait(0.1)
	await RenderingServer.frame_post_draw
	var imgm := get_viewport().get_texture().get_image()
	var xfm: Transform2D = pl.get_viewport().get_screen_transform() * pl.get_canvas_transform()
	var dark := _layer_rgb(pl, "hair", imgm, xfm)
	ok(dark.v < 0.05, "a character darkened by its modulate has dark hair too (%s)" % dark.to_html(false))
	pl.modulate = Color.WHITE
	print("TINTCHECK %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
