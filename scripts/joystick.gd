class_name Joystick
extends Control
## On-screen walk stick. Drag the knob; `vector` is the direction (length 0..1).
## Works with touch (several fingers: it only follows the finger that grabbed it) and with the mouse.

const RADIUS := 22.0          # how far the knob centre can move from the base centre
const DEAD := 0.2             # ignore tiny pushes

var vector := Vector2.ZERO
var _finger := -2             # -2 = free, -1 = mouse, >= 0 = touch index
var _knob: TextureRect

func _ready() -> void:
	custom_minimum_size = Vector2(56, 56)
	size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_IGNORE   # input is read in _input so a drag can leave the base
	var base := TextureRect.new()
	base.texture = Catalog.ui("ui_joystick_base_normal")
	base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(base)
	_knob = TextureRect.new()
	_knob.texture = Catalog.ui("ui_joystick_knob_normal")
	_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_knob)
	_place_knob(Vector2.ZERO)

func _centre() -> Vector2:
	return get_global_rect().get_center()

func _place_knob(off: Vector2) -> void:
	_knob.position = size / 2 - Vector2(12, 12) + off

func _grab(id: int, p: Vector2) -> bool:
	if _finger != -2 or not is_visible_in_tree():
		return false
	# a little more forgiving than the drawn circle
	if p.distance_to(_centre()) > 34.0:
		return false
	_finger = id
	_knob.texture = Catalog.ui("ui_joystick_knob_pressed")
	_move(p)
	return true

func _move(p: Vector2) -> void:
	var off := (p - _centre()).limit_length(RADIUS)
	_place_knob(off)
	var v := off / RADIUS
	vector = v if v.length() > DEAD else Vector2.ZERO

func held() -> bool:
	return _finger != -2

func release() -> void:
	_finger = -2
	vector = Vector2.ZERO
	_knob.texture = Catalog.ui("ui_joystick_knob_normal")
	_place_knob(Vector2.ZERO)

func _input(e: InputEvent) -> void:
	# mouse events made from touches are skipped: the touch events themselves are used
	if e is InputEventScreenTouch:
		if e.pressed:
			if _grab(e.index, e.position):
				get_viewport().set_input_as_handled()
		elif e.index == _finger:
			release()
			get_viewport().set_input_as_handled()
	elif e is InputEventScreenDrag:
		if e.index == _finger:
			_move(e.position)
			get_viewport().set_input_as_handled()
	elif e is InputEventMouseButton and e.device != InputEvent.DEVICE_ID_EMULATION and e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed:
			if _grab(-1, e.position):
				get_viewport().set_input_as_handled()
		elif _finger == -1:
			release()
			get_viewport().set_input_as_handled()
	elif e is InputEventMouseMotion and e.device != InputEvent.DEVICE_ID_EMULATION and _finger == -1:
		_move(e.position)
		get_viewport().set_input_as_handled()
