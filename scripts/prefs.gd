extends Node
## Display preferences (autoload "Prefs"), saved in user://settings.cfg next to the sound settings.

const CFG := "user://settings.cfg"
const UI_SCALES := [1.0, 1.25, 1.5]
const FONT_SCALES := [1.0, 1.2, 1.4]
const SIZE_TH := ["ปกติ", "ใหญ่", "ใหญ่มาก"]

var orientation := "auto"     # auto | landscape | portrait
var zoom := 0                 # 0 = auto (1x landscape, 2x portrait), else 1..3
var ui_size := 0              # index into UI_SCALES
var font_size := 0            # index into FONT_SCALES
var news_seen := ""           # the newest update this device has been told about (updates.gd)
var walked := false           # has walked on this device: the walking lesson is not shown again (hud.gd)

func _ready() -> void:
	var c := ConfigFile.new()
	if c.load(CFG) == OK:
		orientation = c.get_value("display", "orientation", orientation)
		zoom = c.get_value("display", "zoom", zoom)
		ui_size = c.get_value("display", "ui_size", ui_size)
		font_size = c.get_value("display", "font_size", font_size)
		walked = c.get_value("lesson", "walked", walked)
		news_seen = c.get_value("news", "seen", news_seen)

func save() -> void:
	var c := ConfigFile.new()
	c.load(CFG)
	c.set_value("display", "orientation", orientation)
	c.set_value("display", "zoom", zoom)
	c.set_value("display", "ui_size", ui_size)
	c.set_value("display", "font_size", font_size)
	c.set_value("lesson", "walked", walked)
	c.set_value("news", "seen", news_seen)
	c.save(CFG)

func ui_scale() -> float:
	return UI_SCALES[clampi(ui_size, 0, UI_SCALES.size() - 1)]

## a font size scaled by the player's text size choice
func fs(n: int) -> int:
	return int(round(n * FONT_SCALES[clampi(font_size, 0, FONT_SCALES.size() - 1)]))
