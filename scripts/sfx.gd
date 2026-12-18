extends Node
## Sound effects (autoload "Sfx"). Files: res://assets/audio/sfx/sfx_<name>.ogg (CC0 packs, see sources.json).
## Every button press plays "tap" by itself; other sounds are played by name from the game code.

const DIR := "res://assets/audio/sfx/"
const VOICES := 8
const CFG := "user://settings.cfg"

var enabled := true
var volume := 0.8          # 0..1
var _streams := {}
var _players: Array[AudioStreamPlayer] = []
var _next := 0
var played := {}           # name -> times played (tests read this)
var _last := {}            # name -> msec, so one event fired twice in a frame plays once

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	var c := ConfigFile.new()
	if c.load(CFG) == OK:
		enabled = c.get_value("sound", "enabled", true)
		volume = c.get_value("sound", "volume", 0.8)
	get_tree().node_added.connect(_on_node_added)

func save_settings() -> void:
	var c := ConfigFile.new()
	c.load(CFG)
	c.set_value("sound", "enabled", enabled)
	c.set_value("sound", "volume", volume)
	c.save(CFG)

func _on_node_added(n: Node) -> void:
	if n is BaseButton and not n.has_meta("silent"):
		n.pressed.connect(func(): play("tap", -6.0))

## a name can have variants (sfx_punch.ogg, sfx_punch2.ogg, sfx_punch3.ogg ...): one is picked at random each time
func _stream(name: String) -> AudioStream:
	if not _streams.has(name):
		var list := []
		for i in range(1, 10):
			var path := DIR + ("sfx_%s.ogg" % name if i == 1 else "sfx_%s%d.ogg" % [name, i])
			if not ResourceLoader.exists(path):
				break
			list.append(load(path))
		_streams[name] = list
	var l: Array = _streams[name]
	return l.pick_random() if not l.is_empty() else null

## play a sound by name; db is added to the master volume, pitch gets a small random wobble
func play(name: String, db := 0.0, wobble := 0.04) -> void:
	if not enabled or volume <= 0.0 or _players.is_empty():   # (the game can fire sounds before this autoload is ready)
		return
	var now := Time.get_ticks_msec()
	if now - int(_last.get(name, -1000)) < 40:
		return
	_last[name] = now
	var s := _stream(name)
	if s == null:
		return
	played[name] = played.get(name, 0) + 1
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = s
	p.volume_db = linear_to_db(volume) + db
	p.pitch_scale = 1.0 + randf_range(-wobble, wobble)
	p.play()

## play a sound at a place in the world (left/right of the screen centre pans it), e.g. hits in a fight;
## the player is freed when the sound ends
func play_at(name: String, parent: Node, pos: Vector2, db := 0.0, wobble := 0.04) -> void:
	if not enabled or volume <= 0.0 or not is_instance_valid(parent):
		return
	var s := _stream(name)
	if s == null:
		return
	played[name] = played.get(name, 0) + 1
	var p := AudioStreamPlayer2D.new()
	p.stream = s
	p.position = pos
	p.max_distance = 1400.0
	p.panning_strength = 1.6
	p.volume_db = linear_to_db(volume) + db
	p.pitch_scale = 1.0 + randf_range(-wobble, wobble)
	p.finished.connect(p.queue_free)
	parent.add_child(p)
	p.play()
