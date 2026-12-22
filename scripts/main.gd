extends Node2D
## Main scene: one zone of the city at a time (downtown plaza, park, fishing pier, farm, VIP, suburb, jail).
## Rules and numbers live in game.gd (autoload Game); panels live in hud.gd.

const S := "res://assets/sprites/"
const GROUND_TOP := 213          # top of the walkable ground (ground tiles are 147 px tall, bottom of a 360 px screen)
const WALK_MIN_Y := 222
const WALK_MAX_Y := 302         # default; each zone sets its own walk_max (the back of the kerb)
var _trash: Array[Sprite2D] = []   # community service: trash to pick up in the park
var serving := false               # jailed, out on community service in the park
var release_at := 0                # msec: back in the cage after service, free at this time (0 = not waiting)
const RELEASE_WAIT := 10.0         # seconds in the cage after the service before the door opens
var started := false          # false while the start screen is up
var start_screen: CanvasLayer
var _edge_armed := true      # walking into the left/right edge goes on to the next zone once (again after a step back)
var travelling := false      # fading out to another zone: walking on into the edge does not set off a second trip
var walk_max := WALK_MAX_Y
var world_w := 640             # a zone is exactly its backdrop: one 640 px picture, never repeated (the plaza is 1280)
const SPEED := 70.0

const NPC_NAMES := ["มะปราง", "ต้นกล้า", "ข้าวปั้น", "น้ำหวาน", "บอส", "ใบเตย", "ฟ้าใส", "โอ๊ต", "ขนมจีน", "ปลาทู", "แพรวา", "ภูผา"]
const LINES := {
	"downtown": ["สวัสดีจ้า", "ชุดใหม่ซื้อที่ไหน", "ใครไปตกปลาบ้าง", "ร้อนจัง", "รอรถเมล์อยู่", "แอดเพื่อนกันมั้ย", "วันนี้ผักบุ้งราคาดี", "555+", "ไปร้านทำผมกัน"],
	"park": ["อากาศดีจัง", "มาเล่น OX กัน", "ซื้อหวยยัง", "นั่งคุยกันมั้ย", "ดอกไม้บานแล้ว"],
	"fishing": ["วันนี้ปลากินเบ็ดดี", "ได้ปลาทองยักษ์มาแล้ว!", "เหยื่อหมดอีกแล้ว", "ชู่ว เดี๋ยวปลาตกใจ"],
	"farm": ["ผักบุ้งงามมาก", "อย่าลืมรดน้ำนะ", "หมาเฝ้าฟาร์มเก่งจัง", "ไก่ไข่วันละฟอง"],
	"vip": ["ชุดนี้ลิมิเต็ด", "ที่นี่คนรวยทั้งนั้น", "เงินหมดอีกแล้ว", "ถ่ายรูปกันมั้ย"],
	"suburb": ["รถไฟมาแล้ว", "บ้านหลังนั้นขายอยู่นะ", "เดินเล่นแถวบ้าน"],
	"jail": ["อดทนนะ เดี๋ยวก็ได้ออก", "ทะเลาะบ่อยเลยโดนจับ", "สำนึกแล้วครับ"],
	"immigration": ["ยินดีต้อนรับนะ", "มาใหม่เหรอ", "ไปตกปลาก่อนเลย ได้เงินไว", "ฟาร์มก็ดีนะ ปลูกผักขาย"],
	"mine": ["ขุดเจอทองคำแล้ว!", "อีเต้อพังอีกแล้ว", "หิวจัง ขุดมาทั้งวัน", "ใครเคยเจอเพชรบ้าง", "หินก้อนนี้แข็งมาก"],
	"mine_cave": ["ระวังหัวนะ เพดานต่ำ", "ได้แร่เงินมาสองก้อนแล้ว", "หินก้อนนั้นแข็งชะมัด", "ตะเกียงตรงนี้สว่างดี", "ขุดอีกนิดแล้วไปขายกัน"],
	"hospital": ["หัวปูดอีกแล้วเหรอ", "อย่าไปต่อยกับใครอีกนะ", "รอคิวหมออยู่", "หายไวๆ นะ"],
	"plaza": ["มาเจอกันที่น้ำพุนะ", "ใครขึ้นเวทีบ้าง", "ชุดนี้สวยมั้ย", "นัดเพื่อนไว้ตรงนี้", "วันนี้คนเยอะจัง"],
	"port": ["เรือรอบหน้ากี่โมงนะ", "ซื้อชุดว่ายน้ำก่อนสิ", "ไปเกาะกันมั้ย", "ลมทะเลเย็นดีจัง", "ไม่ใส่ชุดว่ายน้ำเขาไม่ให้ขึ้นเรือนะ"],
	"island": ["น้ำใสมาก", "ไปโต้คลื่นกัน", "ขอน้ำมะพร้าวแก้วนึง", "แดดดีจัง นอนอาบแดดดีกว่า", "ใครตกปลาทะเลได้ทูน่าบ้าง", "ถ่ายรูปกันมั้ย"],
}

## each zone: textures, sky colour, NPC count and the spots the player can use: [x, action, name] with x inside
## one 640 screen (the backdrop repeats, so the spot does too), or [x, action, name, "once"] for one place only.
## Each spot sits in front of the building drawn for it; its generated sign hangs there (SIGNS).
const ZONES := {
	"downtown": {"name": "ใจกลางเมือง", "main": "zones/zone_downtown_main.png", "ground": "zones/zone_downtown_ground.png", "sky": "#79a7d8", "far": false, "npcs": 6,
		"walk_max": 312, "fore_y": 322,
		"spots": [[100, "shop_clothes", "ร้านเสื้อผ้า"], [247, "atm", "ธนาคาร"], [422, "salon", "ร้านทำผม"], [548, "bus", "รถเมล์ไปชานเมือง"]]},
	"park": {"name": "สวนสาธารณะ", "main": "zones/zone_park_main.png", "ground": "zones/zone_park_ground.png", "sky": "#7ba3da", "far": false, "npcs": 4,
		"walk_max": 310, "fore_y": 342,
		"spots": [[146, "lotto", "ร้านหวย"], [515, "ox", "โต๊ะ OX"], [590, "bench", "ม้านั่ง"]]},
	"fishing": {"name": "เขตตกปลา", "main": "zones/zone_fishing_main.png", "ground": "zones/zone_fishing_ground.png", "sky": "#7fb6e0", "far": false, "npcs": 2,
		"walk_max": 300, "fore_y": 305,
		"spots": [[134, "bait_shop", "ร้านเหยื่อ"]]},
	"farm": {"name": "ฟาร์ม", "main": "zones/zone_farm_main.png", "ground": "zones/zone_farm_ground.png", "sky": "#7aa4df", "far": false, "npcs": 1,
		"walk_max": 302,
		"spots": [[592, "farm_shop", "ร้านเมล็ดพันธุ์"], [470, "pen", "คอกสัตว์"]]},
	"vip": {"name": "ย่านหรู VIP", "main": "zones/zone_vip_main.png", "ground": "zones/zone_vip_ground.png", "sky": "#7fa2d5", "far": false, "npcs": 2,
		"walk_max": 312, "fore_y": 325,
		"spots": [[138, "vip_shop", "บูติก VIP"]]},
	"suburb": {"name": "ชานเมือง", "main": "zones/zone_suburb_main.png", "ground": "zones/zone_suburb_ground.png", "sky": "#74a3e0", "far": false, "npcs": 2,
		"walk_max": 318, "fore_y": 332,
		"spots": [[548, "house", "บ้านของฉัน"], [76, "bus", "รถเมล์เข้าเมือง"]]},
	"jail": {"name": "ห้องกรง", "main": "zones/zone_jail_main.png", "ground": "zones/zone_jail_ground.png", "sky": "#1a1221", "far": false, "npcs": 1,
		"walk_max": 302, "spots": []},
	# new players arrive here (ด่านตรวจคนเข้าเมือง)
	"immigration": {"name": "ด่าน ตม.", "main": "zones/zone_immigration_main.png", "ground": "zones/zone_immigration_ground.png", "sky": "#77a3e1", "far": false, "npcs": 2,
		"walk_max": 312, "fore_y": 322,
		"spots": []},
	# the hospital: lumps from fights are treated here, and only here
	"hospital": {"name": "โรงพยาบาล", "main": "zones/zone_hospital_main.png", "ground": "zones/zone_hospital_ground.png", "sky": "#79a7d8", "far": false, "npcs": 2,
		"walk_max": 312,
		"spots": [[136, "doctor", "โรงพยาบาล (หาหมอ)"]]},
	# the big meeting place: four screens wide so a crowd of 100 has room
	"plaza": {"name": "ลานกลางเมือง", "main": "zones/zone_plaza_main.png", "ground": "zones/zone_plaza_ground.png", "sky": "#74aae0", "far": false, "npcs": 8,
		"walk_max": 312, "fore_y": 325, "w": 1280,
		"spots": [[70, "bench", "โต๊ะนั่งเล่น"], [238, "bench", "โต๊ะนั่งเล่น"], [455, "bench", "นั่งริมน้ำพุ"], [756, "bench", "ดูเวที"], [890, "bakery", "ร้านขนมและของหวาน"], [1170, "restaurant", "ร้านอาหาร"]]},
	# the mine at the far left of the city (opens with the open beta): two tunnels into the cave, the tools shop
	"mine": {"name": "เหมืองแร่", "main": "zones/zone_mine_main.png", "ground": "zones/zone_mine_ground.png", "sky": "#79a7d8", "far": false, "npcs": 2,
		"walk_max": 304,
		"spots": [[76, "mine_dig", "เข้าถ้ำขุดแร่"], [370, "mine_dig", "เข้าถ้ำขุดแร่"], [470, "mine_shop", "ร้านอุปกรณ์เหมือง"]]},
	# inside the mine: the rocks are dug here (in through either tunnel, out at the left end). Not on the map or the
	# road: only the mine's tunnels lead in. Lit by its lanterns, day and night (DayNight.INDOOR)
	"mine_cave": {"name": "ถ้ำเหมือง", "main": "zones/zone_mine_cave_main.png", "ground": "zones/zone_mine_cave_ground.png", "sky": "#1c1416", "far": false, "npcs": 1,
		"walk_max": 304, "spots": []},
	# the port (opens with the island): swimwear is sold only here, and the ferry leaves for the island from here
	"port": {"name": "ท่าเรือ", "main": "zones/zone_port_main.png", "ground": "zones/zone_port_ground.png", "sky": "#88d9ee", "far": false, "npcs": 3,
		"walk_max": 290,
		"spots": [[282, "ferry", "เรือไปเกาะ"], [440, "swim_shop", "ร้านชุดว่ายน้ำ"]]},
	# the island: only by the ferry and only in swimwear, barefoot. Not on the road or the taxi's map. Its picture
	# stands lower ("main_bottom"): the strip of sea under its beach is hidden under the sand in front
	"island": {"name": "เกาะกลางทะเล", "main": "zones/zone_island_main.png", "ground": "zones/zone_island_ground.png", "sky": "#65b9ed", "far": false, "npcs": 4,
		"walk_max": 292, "main_bottom": GROUND_TOP + 20,
		"spots": [[38, "sunbed", "เตียงอาบแดด"], [133, "beach_bar", "บาร์ชายหาด"], [272, "sunbed", "นอนอาบแดด"], [356, "surf", "โต้คลื่น"],
			[440, "beach_bar", "บาร์ผลไม้"], [540, "sea_fish", "ตกปลาทะเล"], [606, "ferry_back", "เรือกลับท่าเรือ"]]},
}
## the generated sign shown over the place for each action (ui_sign_<id>); benches have none
const SIGNS := {"shop_clothes": "clothes", "atm": "atm", "salon": "salon", "bakery": "bakery",
	"icecream": "icecream", "restaurant": "restaurant", "lotto": "lotto", "ox": "ox", "bait_shop": "bait",
	"farm_shop": "farmshop", "pen": "pen", "vip_shop": "vip", "house": "house", "bus": "bus", "doctor": "hospital",
	"mine_dig": "mine", "mine_shop": "mineshop", "cave_rock": "mine",
	"swim_shop": "swim", "ferry": "ferry", "ferry_back": "ferry", "beach_bar": "beachbar", "sunbed": "sunbed", "surf": "surf",
	"sea_fish": "bait"}
## where each bench spot's seat is in the scene art: [x of the seat, y of the seat's top]. Sitting puts the
## seated pose's thighs on it (they sit 13 px above the feet point), so nobody sits in the air in front of it
const SEATS := {"park:590": [577, 199], "plaza:70": [86, 173], "plaza:238": [248, 173], "plaza:455": [455, 199], "plaza:756": [776, 179],
	"island:133": [135, 189], "island:440": [440, 189]}      # a stool at each beach bar
const SEAT_HIPS := 13
func sit_down() -> void:
	var seat: Array = SEATS.get("%s:%d" % [zone, int(spot[0])], []) if spot.size() > 1 else []
	if not seat.is_empty() and not player.has_meta("stand_at"):
		player.set_meta("stand_at", player.position)
		player.position = Vector2(seat[0], seat[1] + SEAT_HIPS)
		target = null
	player.play_action("sit")
const NO_HANGING_SIGN := ["bus"]   # the bus stops already have their own sign drawn on the shelter
const SIGN_Y := 98            # signs hang at awning height, well above the heads of people in the street
const SIGN_Y_AT := {"lotto": 146, "ox": 168, "pen": 196,   # places out in the open: just over the stall / table / fence
	"mine_dig": 48,                                         # on the rock face above the tunnel's beam
	"sunbed": 118, "surf": 156, "sea_fish": 176, "ferry_back": 120}   # the island: by the umbrellas, the pier, the boat

## The city from left to right. Walking off a zone's left or right edge takes you straight to the zone next to it on
## that side, one at a time, with no list to choose from: picking any place at once is what the taxi is for. The
## checkpoint and the VIP quarter are the two ends; the farm and the fishing pier come right after the checkpoint,
## so a new player sent off with seeds or a rod has a short walk. The mine lies past the checkpoint on the left,
## there only from its opening day (route() leaves out what is not open yet).
const ROUTE := ["mine", "immigration", "farm", "fishing", "port", "downtown", "plaza", "park", "hospital", "suburb", "vip"]
func route() -> Array:
	return ROUTE.filter(func(z): return Game.zone_open(z))
const EDGE := 16              # px from the zone's end: walking into it goes on to the next zone
const ARRIVE := 40            # px from the end you come in at (more than EDGE: turning round takes a step first)

## the zone next door on that side (side -1 = left, 1 = right); "" past either end of the city.
## The cave's left end is the way out, back to the mine (in at its tunnel). The island has no road: the ferry only
func neighbour(z: String, side: int) -> String:
	if z == "mine_cave":
		return "mine" if side < 0 else ""
	if z == "island":
		return ""
	var r := route()
	var i := r.find(z)
	var j := i + side
	return r[j] if i >= 0 and j >= 0 and j < r.size() else ""

# the mine's cave: in through either tunnel of the mine (walk up into its mouth, or the button there), out at the
# cave's left end. Six rocks stand on its floor (Game.mine_rocks(), each player's own, rolled by the server)
const CAVE_DOORS := [78, 372]     # x of the two tunnel mouths in the mine
const DOOR_ARROW_Y := 204         # the arrow over the rails at each mouth
const DOOR_REACH := 24.0          # this close to a mouth (across), walking up at the back of the street: in
const CAVE_ROCKS := [Vector2(150, 248), Vector2(232, 292), Vector2(318, 246), Vector2(404, 292), Vector2(488, 248), Vector2(572, 292)]
const CAVE_STAND_DX := 30.0       # where you stand to swing at a rock: this far to its side, the pick lands on it
const ROCK_BASE := {"stone": 47, "coal": 42, "copper": 42, "iron": 42, "silver": 44, "gold": 44, "gem": 47}   # lowest row of each rock picture
const CAVE_REACH := 40.0          # this close to a rock's standing place: its button shows

const MAP_ZONE := {"zone_downtown": "downtown", "zone_park": "park", "zone_fishing": "fishing", "zone_farm": "farm", "zone_vip": "vip", "zone_suburb": "suburb"}

# farm layout
const PLOT_X0 := 30
const PLOT_Y0 := 234
const PLOT_DX := 48
const PLOT_DY := 20
const PLOT_COLS := 7                      # 7 x 4 plots on the left, the animal pen on the right
const PEN_RECT := Rect2(398, 246, 140, 50)

var zone := "downtown"
var player: Avatar
var npcs: Array[Avatar] = []
## the townsfolk (people run by the game) are off: only real players in the city (owner, 22 Dec: "เอาบอทออกจากเกม
## ทั้งหมด ห้ามมีสักตัว"). Their code stays: the tests that look at them switch it on before the game starts
var npcs_on := false
var world: Node2D           # y-sorted: people, crops, animals
var bg: Node2D              # backgrounds of the current zone
var floor_layer: Node2D     # flat things on the ground (plots, fence, dirt)
var front: Node2D           # in front of everything (jail bars)
var cam: Camera2D
var target = null
var hud: Node
var brawling := false
## goes up with every zone built: a fight, a sound or a timer started in the zone before sees it is over
var zone_gen := 0
var _brawl_clouds: Array[Node2D] = []    # fight dust clouds on screen now (cleared with the zone)
var _pending_foe: Avatar   # walking over to fight this one
var fishing := false
var spot := []              # the spot the player stands next to: [x, action, label] or []
var _cave_rocks: Array[Sprite2D] = []   # the rocks on the cave floor, one per Game.mine_rocks()
var _pending_rock := -1     # walking over to swing at this rock
var _door_armed := false    # walking up into a tunnel mouth takes you in (again once you have stepped away from it)

var _plot_nodes := []       # [{soil, crop, pests, toxin, water}]
var _animal_nodes := {}     # animal id -> Node2D
var _dirt_nodes := []
var _farm_refresh := 0.0
var _compliment_cd := 0.0
var _chat_cd := 0.0
var _names_cd := 0.0
var _fade: ColorRect
var checkpoint: Node         # the new player's windows at the checkpoint (onboarding.gd), while they are open
var guide := ""             # the zone a new player was told to go to: the exit arrows say so until they get there
var peers := {}             # online players in this zone: id -> Avatar
var _peer_target := {}      # id -> Vector2 they are walking to
var _net_cd := 0.0
var _ambulance: Sprite2D
# day and night (DayNight): the zone's night picture fades in over the day one on the player's own clock
var _night := {}                # DayNight.zone(zone): {} in a zone with no night (indoors)
var _day_sprite: Sprite2D       # the zone's main picture
var _night_sprite: Sprite2D     # its night twin, in the same layer, over it
var _night_fx := []             # lamp glows and pools of light: [sprite, phase, alpha at full night]
var _night_n := -1.0            # how dark the street was last coloured for (-1: colour it now)
var _night_w := 0.0             # the sunset warmth then
var _night_t := 0.0

func _ready() -> void:
	bg = Node2D.new()
	add_child(bg)
	floor_layer = Node2D.new()
	add_child(floor_layer)
	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	front = Node2D.new()
	add_child(front)
	# anything put in the street takes the light of the moment as it arrives (people walking in at night);
	# deferred: once whoever added it has set it up (its meta, its own material) and its _ready has run
	for layer: Node in [bg, floor_layer, world, front]:
		layer.child_entered_tree.connect(_light_node, CONNECT_DEFERRED)
	cam = Camera2D.new()
	cam.limit_left = 0
	cam.limit_right = world_w
	add_child(cam)
	cam.make_current()
	get_window().size_changed.connect(_on_window_resized)
	_on_window_resized()

	player = Avatar.new()
	world.add_child(player)
	var pd: Dictionary = Game.player
	player.setup(pd.sex, pd.outfit, pd.name, Catalog.HAIR_TINTS[clampi(pd.get("tint", 0), 0, Catalog.HAIR_TINTS.size() - 1)],
		Catalog.TOP_TINTS[clampi(pd.get("top_tint", 0), 0, Catalog.TOP_TINTS.size() - 1)])
	player.position = Vector2(330, 262)
	Avatar.focus = player
	_edge_armed = true

	hud = preload("res://scripts/hud.gd").new()
	hud.main = self
	add_child(hud)

	var fl := CanvasLayer.new()
	fl.layer = 50
	add_child(fl)
	_fade = ColorRect.new()
	_fade.color = Color("#1a1423")
	_fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade.modulate.a = 0.0
	fl.add_child(_fade)

	Game.jail_changed.connect(_on_jail_changed)
	Game.faint_changed.connect(_on_faint_changed)
	_build_zone(_start_zone())
	player.fainted = Game.fainted
	Net.zone_welcome.connect(_on_peers_welcome)
	Net.peer_join.connect(_on_peer_join)
	Net.peer_move.connect(_on_peer_move)
	Net.peer_say.connect(func(id, t): if peers.has(id): peers[id].say(t))
	Net.npc_event.connect(_on_npc_event)
	Net.peer_emo.connect(_on_peer_emo)
	Net.peer_brawl.connect(_on_peer_brawl)
	Net.replaced.connect(_on_net_replaced)
	Net.peer_look.connect(_on_peer_look)
	Net.peer_leave.connect(_remove_peer)
	Net.social_changed.connect(_on_social_changed)
	Net.fed.connect(func(who, food): if not Net.online(): Game.revive("friend", food, who))   # online: the server woke us

	hud.visible = false
	start_screen = preload("res://scripts/start_screen.gd").new()
	start_screen.main = self
	add_child(start_screen)

func start_game() -> void:
	started = true
	hud.visible = true
	Sfx.play("open")
	if Net.ready_to_play:
		_net_enter(zone)
	if not Game.onboarded:
		if zone != "immigration":
			_build_zone("immigration")
		player.position = Vector2(200, 262)
		var ob := preload("res://scripts/onboarding.gd").new()
		ob.main = self
		checkpoint = ob
		add_child(ob)
		if Game.cbt_wiped:     # a closed-beta player starting over in the open beta
			Game.toast.emit("เริ่มใหม่ช่วง OBT: โกลด์ บัตร VIP และชุดที่ซื้อด้วยโกลด์ยังอยู่ครบ")

## the checkpoint's windows (dressing, the free tools) are still up
func checkpoint_open() -> bool:
	return is_instance_valid(checkpoint) and not checkpoint.is_queued_for_deletion()

## after signing in: the server's save replaced the local one, so dress the player and pick the zone again
func reload_from_game() -> void:
	var pd: Dictionary = Game.player
	player.setup(pd.sex, pd.outfit, pd.name, Catalog.HAIR_TINTS[clampi(pd.get("tint", 0), 0, Catalog.HAIR_TINTS.size() - 1)],
		Catalog.TOP_TINTS[clampi(pd.get("top_tint", 0), 0, Catalog.TOP_TINTS.size() - 1)])
	player.fainted = Game.fainted
	_build_zone(_start_zone())
	hud.refresh_money()

## where the game opens: the cage while jailed, the island if the ferry took you there and you never came back,
## the checkpoint for a new player, otherwise downtown
func _start_zone() -> String:
	if Game.is_jailed():
		return "jail"
	if not Game.onboarded:
		return "immigration"
	if Game.on_island and Game.zone_open("island"):
		return "island"
	return "downtown"

## the checkpoint is done: arrows lead out of the zone
func onboarding_done() -> void:
	_add_exit_arrows()
	hud.refresh_money()

## screen orientation / zoom changed in the settings
func apply_display() -> void:
	_on_window_resized()
	hud._layout()

## UI size or text size changed: make the HUD again with the new sizes
func rebuild_hud() -> void:
	var settings_open: bool = hud.sheet.visible
	var old := hud
	hud = preload("res://scripts/hud.gd").new()
	hud.main = self
	old.add_sibling(hud)
	old.queue_free()
	hud.visible = started
	hud.on_zone_changed()
	spot = []                       # the new HUD learns the current place button on the next frame
	if settings_open:
		hud.open_settings()
	if is_instance_valid(start_screen):
		start_screen.build()

# ================================================================ zones

## why you cannot go there right now ("" = you can); "vip" = the VIP gate should open
func travel_block(to: String) -> String:
	if to == zone or brawling:
		return "-"
	if not Game.onboarded:
		return "ทำเรื่องที่ด่าน ตม. ให้เสร็จก่อนนะ"
	if Game.fainted:
		return "เป็นลมอยู่ ไปไหนไม่ได้"
	if Game.is_jailed() and to != "jail" and not (serving and to == SERVICE_ZONE):
		return "ติดกรงอยู่ กดไปบำเพ็ญประโยชน์ หรือประกันตัวก่อน"
	var isl := island_block(to)
	if isl != "":
		return isl
	if to == "vip" and not Game.vip_pass:
		return "vip"
	if not Game.zone_open(to):
		return "ยังไม่เปิด"
	return ""

## side: 1 = walked off the right edge (you come in at the left end of the new zone), -1 = the left edge,
## 0 = taxi, bus and the rest (you arrive in the middle of the street)
func travel(to: String, side := 0) -> void:
	if to == zone or brawling:
		return
	if not Game.onboarded:
		hud.show_toast("ทำเรื่องที่ด่าน ตม. ให้เสร็จก่อนนะ")
		return
	if Game.fainted:
		hud.show_toast("เป็นลมอยู่ ไปไหนไม่ได้")
		return
	_pending_foe = null
	if player.has_meta("stand_at"):
		player.remove_meta("stand_at")
	if Game.is_jailed() and to != "jail" and not (serving and to == SERVICE_ZONE):
		hud.show_toast("ติดกรงอยู่ กดไปบำเพ็ญประโยชน์ หรือประกันตัวก่อน")
		return
	var isl := island_block(to)
	if isl != "":
		hud.show_toast(isl)
		return
	if to == "jail":
		Game.on_island = false       # taken off the island to the cage (the server does the same)
	if to == "vip" and not Game.vip_pass:
		hud.open_vip_gate()
		return
	if not Game.zone_open(to):
		hud.show_toast("ยังไม่เปิด")
		return
	stop_fishing()
	hud.close_panels()
	Sfx.play("travel", -2.0)
	travelling = true
	var tw := create_tween()
	tw.tween_property(_fade, "modulate:a", 1.0, 0.25)
	await tw.finished
	_build_zone(to, side)
	travelling = false
	tw = create_tween()
	tw.tween_property(_fade, "modulate:a", 0.0, 0.25)
	Game.save_game()

## the island is reached and left by the ferry only (Game.ferry sets on_island first): no taxi, road or bus.
## The cage is the one way off it besides the ferry
func island_block(to: String) -> String:
	if to == "jail":
		return ""
	if zone == "island" and Game.on_island and to != "island":
		return "อยู่บนเกาะ นั่งเรือกลับท่าเรือก่อนนะ"
	if to == "island" and not Game.on_island:
		return "ไปเกาะได้ทางเรือที่ท่าเรือเท่านั้น"
	return ""

## zones everyone shares, except these: each player has their own (your own farm, nobody else in it)
const PRIVATE_ZONES := ["farm"]

func _net_enter(z: String) -> void:
	if z in PRIVATE_ZONES:
		Net.alone()
	else:
		Net.join(z, _net_hi())

func _build_zone(z: String, side := 0) -> void:
	var from := zone
	zone = z
	zone_gen += 1
	for c in _brawl_clouds:      # a fight between others still going in the zone left behind stays there
		if is_instance_valid(c):
			c.queue_free()
	_brawl_clouds.clear()
	if is_instance_valid(_ambulance):   # the ambulance driving off after waking you stays there too
		_ambulance.queue_free()
	_ambulance = null
	WebInput.state(z)
	var d: Dictionary = ZONES[z]
	for n in bg.get_children() + floor_layer.get_children() + front.get_children():
		n.queue_free()
	for n in npcs:
		n.queue_free()
	npcs.clear()
	for id in peers.keys():
		_remove_peer(id)
	for n in _animal_nodes.values():
		n.queue_free()
	_animal_nodes.clear()
	for pn in _plot_nodes:
		pn.crop.queue_free()
	_plot_nodes.clear()
	_dirt_nodes.clear()
	RenderingServer.set_default_clear_color(Color(d.sky))
	player.lying = false
	player.surfing = false
	player.barefoot = z == "island"      # barefoot on the beach (the shoes stay in the outfit)

	walk_max = d.get("walk_max", WALK_MAX_Y)
	world_w = d.get("w", 640)
	cam.limit_right = world_w
	_fit_zoom()
	# depth, back to front: far skyline → mid row (back buildings, tree line, sea) → main row → floor
	# → foreground at the kerb, drawn over the characters
	if d.far:
		_add_layer(Catalog.tex(S + "street/street_far_skyline_tile.png"), Vector2(0.3, 1.0), GROUND_TOP + 4)
	var mid := Catalog.tex(S + "zones/zone_%s_mid.png" % z)
	if mid:
		_add_layer(mid, Vector2(0.6, 1.0), GROUND_TOP + 4)
	_add_layer(Catalog.tex(S + d.main), Vector2(1, 1), d.get("main_bottom", GROUND_TOP + 4))
	var main_layer: Node = bg.get_child(bg.get_child_count() - 1)
	main_layer.set_meta("night_main", true)
	_day_sprite = main_layer.get_child(0)
	_build_night(z)
	if z == "fishing":
		_add_fish_jumper()
		_add_sea_waves()
	_add_signs(d)
	var g := Catalog.tex(S + d.ground)
	_add_layer(g, Vector2(1, 1), GROUND_TOP + g.get_height())
	if z == "fishing":
		# the sea under the boardwalk sways (its own generated pixels, the pilings masked out and still)
		var wt := Catalog.tex(S + "zones/zone_fishing_water.png")
		if wt:
			_add_layer(wt, Vector2(1, 1), GROUND_TOP + g.get_height())
			var ws: Sprite2D = bg.get_child(bg.get_child_count() - 1).get_child(0)
			var m := ShaderMaterial.new()
			m.shader = load("res://assets/shaders/water.gdshader")
			m.set_shader_parameter("px_w", float(wt.get_width()))
			m.set_shader_parameter("px_h", float(wt.get_height()))
			ws.material = m
	var fore := Catalog.tex(S + "zones/zone_%s_fore.png" % z)
	if fore and d.has("fore_y"):
		_add_layer(fore, Vector2(1, 1), d.fore_y, front)
		var fs: Sprite2D = front.get_child(front.get_child_count() - 1).get_child(0)
		var fm := ShaderMaterial.new()
		fm.shader = load("res://assets/shaders/night_street.gdshader")      # its lamps stay lit at night
		fm.set_shader_parameter("px_w", float(fore.get_width()))
		fm.set_shader_parameter("px_h", float(fore.get_height()))
		var fl: Array = DayNight.zone(z).get("fore_lamps", [])
		for i in mini(fl.size(), 2):
			fm.set_shader_parameter(["lamp_a", "lamp_b"][i], Vector2(float(fl[i][0]), float(fl[i][1])))
		fs.material = fm

	if z == "farm":
		_build_farm()
	for r in _cave_rocks:        # the cave's rocks stand among the people (world): they stay in the cave
		if is_instance_valid(r):
			r.queue_free()
	_cave_rocks.clear()
	_pending_rock = -1
	if z == "mine_cave":
		_build_cave()
	_trash.clear()
	if serving and z == SERVICE_ZONE:
		for i in maxi(1, Game.trash_needed()):
			_spawn_trash()
	if z == "jail":
		var bars := Catalog.tex(S + "zones/zone_jail_bars.png")
		var p := Parallax2D.new()
		p.repeat_size = Vector2(bars.get_width() * 3, 0)   # a pair of bars every 144 px, room to see between
		p.repeat_times = 14
		var s := Sprite2D.new()
		s.texture = bars
		s.centered = false
		s.position = Vector2(0, 360 - bars.get_height())
		s.modulate.a = 0.85
		p.add_child(s)
		front.add_child(p)

	# walked in from the next zone: at the end you came in from, still walking the same way, on the same line
	var y := clampf(player.position.y, WALK_MIN_Y, walk_max)
	player.position = Vector2(ARRIVE, y) if side > 0 else (Vector2(world_w - ARRIVE, y) if side < 0 else Vector2(330, 262))
	if z == "mine" and from == "mine_cave":     # out of the cave: at the mouth of the tunnel, stepping out of it
		player.position = Vector2(CAVE_DOORS[0], WALK_MIN_Y + 12)
		player.set_motion("south", false)
	_door_armed = false
	_edge_armed = true
	refresh_my_tag()
	target = null
	_spawn_npcs(z, d.npcs if npcs_on else 0)
	if z == guide:
		guide = ""
	_add_exit_arrows()
	if started and Net.ready_to_play:
		_net_enter(z)
	hud.on_zone_changed()

## A bobbing arrow at each end of the zone with the name of the zone next door that way: walk off the edge there
## to go to it. None past the ends of the city, in the cage, on community service or before the checkpoint is done.
## On the way to the place a new player was sent, the arrow pointing there says so too, and stays in view at the
## side of the screen until they reach it (_keep_way_in_view).
func _add_exit_arrows() -> void:
	_way_sign = null
	for n in front.get_children():
		if n.has_meta("exit_arrow"):
			n.queue_free()
	if zone == "jail" or serving or not Game.onboarded:
		return
	var tex := Catalog.ui("ui_arrow_normal")
	var gi := route().find(guide)
	var here := route().find(zone)
	for side: int in [-1, 1]:
		var to := neighbour(zone, side)
		if to == "":
			continue
		var right: bool = side > 0
		var a := Node2D.new()
		a.set_meta("exit_arrow", true)
		a.set_meta("to", to)
		a.set_meta("side", side)
		a.position = Vector2(world_w - WAY_IN if right else WAY_IN, 244)
		front.add_child(a)
		var s := Sprite2D.new()
		s.texture = tex
		s.flip_h = not right
		s.modulate.a = 0.9
		a.add_child(s)
		var on_way: bool = gi >= 0 and here >= 0 and gi != here and signi(gi - here) == side
		# the next zone's name on the pink name-tag plate (mint: it is where a new player was sent); further on
		# towards that place, a mint plate over it says "ทางไป..."; plates stay inside the street
		var mint: bool = on_way and guide == to
		var name_plate := _sign_plate(ZONES[to].name, "ui_button_mint2_normal" if mint else "ui_nametag_pink_normal",
			"#2f6e5c" if mint else "#a8304a", 9)
		_place_plate(name_plate, a.position.x, -18.0 if right else 18.0, -32.0)
		a.add_child(name_plate)
		if on_way and not mint:
			var g := _sign_plate("ทางไป" + ZONES[guide].name, "ui_button_mint2_normal", "#2f6e5c", 8)
			_place_plate(g, a.position.x, -18.0 if right else 18.0, name_plate.position.y - float(g.get_meta("h")) - 1.0)
			a.add_child(g)
		# the whole sign (bobbing arrow and plates), for the chat log at the left to keep clear of
		var tsz: Vector2 = tex.get_size() if tex else Vector2(24, 20)
		var box := Rect2(-tsz / 2.0 - Vector2(4, 0), tsz + Vector2(8, 0))
		for p in a.get_children():
			if p.has_meta("w"):
				box = box.merge(Rect2(p.position, Vector2(p.get_meta("w"), p.get_meta("h"))))
		a.set_meta("box", box)
		if on_way:
			_way_sign = a
		var dx := 4.0 if right else -4.0
		var tw := s.create_tween().set_loops()
		tw.tween_property(s, "position:x", dx, 0.45).set_trans(Tween.TRANS_SINE)
		tw.tween_property(s, "position:x", 0.0, 0.45).set_trans(Tween.TRANS_SINE)

	_keep_way_in_view()
	if zone == "mine" and Game.zone_open("mine_cave"):
		for x: int in CAVE_DOORS:
			_add_door_arrow(x, ZONES.mine_cave.name)

const WAY_IN := 22.0          # px from the end of the street (or the side of the screen) to a sign's arrow
var _way_sign: Node2D         # the sign towards the place a new player was sent, null when there is none

## on a phone held upright the end of the street is off the screen, so a new player stood at the checkpoint with no
## arrow to follow: the sign on their way waits at the side of the screen until its own place comes into view
func _keep_way_in_view() -> void:
	if not is_instance_valid(_way_sign) or cam == null:
		return
	var half := get_viewport().get_visible_rect().size.x / (2.0 * cam.zoom.x)
	var mid := clampf(cam.position.x, minf(half, world_w * 0.5), maxf(world_w - half, world_w * 0.5))
	_way_sign.position.x = minf(world_w - WAY_IN, mid + half - WAY_IN) if int(_way_sign.get_meta("side")) > 0 \
		else maxf(WAY_IN, mid - half + WAY_IN)

## a tap on "เดินตามลูกศรไป...": walks to that end of the street and on to the next zone
func follow_guide() -> void:
	if not is_instance_valid(_way_sign) or travelling or brawling or fishing or Game.fainted:
		return
	target = Vector2(world_w if int(_way_sign.get_meta("side")) > 0 else 0, player.position.y)

## which way that is: 1 right, -1 left (right when there is no such sign)
func way_side() -> int:
	return int(_way_sign.get_meta("side")) if is_instance_valid(_way_sign) else 1

## the mine's tunnels lead into the cave: an arrow over the rails at each mouth points in (walk up into it),
## with the cave's name on the pink plate above it, inside the dark of the tunnel
func _add_door_arrow(x: float, text: String) -> void:
	var a := Node2D.new()
	a.set_meta("exit_arrow", true)
	a.set_meta("to", "mine_cave")
	a.position = Vector2(x, DOOR_ARROW_Y)
	front.add_child(a)
	var s := Sprite2D.new()
	s.texture = Catalog.ui("ui_arrow_normal")
	s.rotation = -PI / 2.0       # the generated arrow points right: turned to point up, into the tunnel
	s.modulate.a = 0.9
	a.add_child(s)
	var plate := _sign_plate(text, "ui_nametag_pink_normal", "#a8304a", 9)
	_place_plate(plate, x, 0.0, -38.0)
	a.add_child(plate)
	var tw := s.create_tween().set_loops()
	tw.tween_property(s, "position:y", -4.0, 0.45).set_trans(Tween.TRANS_SINE)
	tw.tween_property(s, "position:y", 0.0, 0.45).set_trans(Tween.TRANS_SINE)

## where the sign at the left end of the street is on the screen (canvas pixels), or an empty rect if there is
## none: the chat log at the left keeps clear of it
func left_sign_rect() -> Rect2:
	if not is_instance_valid(front):
		return Rect2()
	for a in front.get_children():
		if a.has_meta("box") and int(a.get_meta("side")) < 0 and not a.is_queued_for_deletion():
			return a.get_global_transform_with_canvas() * (a.get_meta("box") as Rect2)
	return Rect2()

## the same for the sign waiting at the right side of the screen for a new player (_keep_way_in_view)
func right_way_rect() -> Rect2:
	if not is_instance_valid(_way_sign) or int(_way_sign.get_meta("side")) < 0:
		return Rect2()
	return _way_sign.get_global_transform_with_canvas() * (_way_sign.get_meta("box") as Rect2)

## a sign's words on a generated plate (the pink name tag, or the mint button for a new player's way), drawn over
## the names of people walking past the end of the street; its size is in the metas "w" and "h"
func _sign_plate(text: String, art: String, ink: String, size: int) -> Node2D:
	var box := Node2D.new()
	box.z_index = 45
	var f: Font = Catalog.font_world
	var ts := f.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size)
	var pad := Vector2(8, 3)
	var plate := NinePatchRect.new()
	plate.texture = Catalog.ui(art)
	plate.patch_margin_left = 12
	plate.patch_margin_right = 12
	plate.patch_margin_top = 9
	plate.patch_margin_bottom = 9
	plate.size = Vector2(maxf(ts.x + pad.x * 2.0, 26.0), maxf(f.get_height(size) + pad.y * 2.0, 18.0))
	plate.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	plate.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(plate)
	var l := Label.new()
	l.text = text
	Catalog.world_label(l, size, ink, "")
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	# fills the plate once in the tree: a size set before that is measured in the default font and sticks too big
	l.set_anchors_preset(Control.PRESET_FULL_RECT)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	plate.add_child(l)
	box.set_meta("w", plate.size.x)
	box.set_meta("h", plate.size.y)
	return box

## a plate centred dx from its arrow (at world x ax), top at y, kept 2 px inside the street's ends
func _place_plate(p: Node2D, ax: float, dx: float, y: float) -> void:
	var w: float = p.get_meta("w")
	p.position = Vector2(clampf(dx - w / 2.0, 2.0 - ax, world_w - 2.0 - ax - w), y)

## a fish that leaps out of the sea now and then (generated 9-frame jump, played once per leap)
func _add_fish_jumper() -> void:
	var sheet := Catalog.tex(S + "fish/fish_jump.png")
	if not sheet:
		return
	var frames := SpriteFrames.new()
	frames.add_animation("jump")
	frames.set_animation_loop("jump", false)
	frames.set_animation_speed("jump", 10)
	for i in sheet.get_width() / 64:
		var a := AtlasTexture.new()
		a.atlas = sheet
		a.region = Rect2(i * 64, 0, 64, 64)
		frames.add_frame("jump", a)
	var fish := AnimatedSprite2D.new()
	fish.sprite_frames = frames
	fish.centered = false
	fish.visible = false
	fish.z_index = 5
	front.add_child(fish)          # in the water in front of the boardwalk, where the line goes
	fish.animation_finished.connect(func(): fish.visible = false)
	var t := Timer.new()
	t.one_shot = false
	t.wait_time = 2.5
	bg.add_child(t)
	t.timeout.connect(func():
		t.wait_time = randf_range(2.0, 5.0)
		if fish.visible:
			return
		# the strip of sea under the boardwalk (y 336-352), anywhere along the zone but not on the player's line
		var x: float = randf_range(40.0, world_w - 40.0)
		if absf(x - player.position.x) < 50.0:
			x += 120.0 if x < world_w / 2.0 else -120.0
		fish.position = Vector2(x - 32, 352 - 64 + randf_range(-3, 3))
		fish.flip_h = randf() < 0.5
		fish.visible = true
		fish.play("jump")
		var cam_x := get_viewport().get_canvas_transform().affine_inverse().origin.x
		if absf(x - (cam_x + 320.0)) < 360.0:      # only when the leap is on screen: a hop, then the splash
			Sfx.play("jump", -14.0, 0.12)
			var gen := zone_gen                     # (not heard in the next zone if the player just left)
			get_tree().create_timer(0.45).timeout.connect(func():
				if gen == zone_gen:
					Sfx.play("splash", -10.0, 0.1)))
	t.start()

## waves rolling over the sea under the boardwalk (a generated 9-frame wave crest, many copies at
## random spots and times), and the sound of the sea now and then
const WAVES := 22
func _add_sea_waves() -> void:
	var sheet := Catalog.tex(S + "fish/sea_wave.png")
	if sheet:
		var frames := SpriteFrames.new()
		frames.add_animation("roll")
		frames.set_animation_loop("roll", false)
		frames.set_animation_speed("roll", 7)
		for i in sheet.get_width() / 64:
			var a := AtlasTexture.new()
			a.atlas = sheet
			a.region = Rect2(i * 64, 0, 64, 32)
			frames.add_frame("roll", a)
		for i in WAVES:
			var w := AnimatedSprite2D.new()
			w.sprite_frames = frames
			w.centered = false
			w.z_index = 4                      # under the leaping fish, over the painted sea
			w.modulate.a = 0.0
			front.add_child(w)
			var wait := Timer.new()            # owned by the wave, so it goes away with the zone
			wait.one_shot = true
			w.add_child(wait)
			wait.timeout.connect(func():
				# a fresh spot in the water strip each time, then fade in, roll and drift, fade out
				w.position = Vector2(randf_range(-20.0, world_w - 44.0), randf_range(322.0, 334.0)).round()
				w.flip_h = randf() < 0.5
				w.frame = 0
				w.play("roll")
				var secs := 9.0 / 7.0
				w.create_tween().tween_property(w, "position:x", w.position.x + (-14.0 if w.flip_h else 14.0), secs)
				var tw := w.create_tween()
				tw.tween_property(w, "modulate:a", 1.0, 0.3)
				tw.tween_interval(secs - 0.6)
				tw.tween_property(w, "modulate:a", 0.0, 0.3))
			w.animation_finished.connect(func(): wait.start(randf_range(0.5, 3.5)))
			wait.start(randf_range(0.05, 3.0))
	# the sea: a wave sound every few seconds while you are here
	var t := Timer.new()
	t.wait_time = 1.0
	bg.add_child(t)
	t.timeout.connect(func():
		t.wait_time = randf_range(5.0, 9.0)
		Sfx.play("waves" if randf() < 0.6 else "waves2", -10.0, 0.06))
	t.start()

func _add_layer(t: Texture2D, scroll: Vector2, bottom_y: int, parent: Node = null) -> void:
	var p := Parallax2D.new()
	p.scroll_scale = scroll
	p.repeat_size = Vector2(t.get_width(), 0)
	p.repeat_times = int(ceil(1600.0 / t.get_width())) + 2
	var s := Sprite2D.new()
	s.texture = t
	s.centered = false
	s.position = Vector2(0, bottom_y - t.get_height())
	p.add_child(s)
	(parent if parent else bg).add_child(p)

# ================================================================ day and night (DayNight)

## the zone's night picture in the main layer over the day one, a glow over each lamp in it and a pool of light
## on the pavement in front; all hidden by day
func _build_night(z: String) -> void:
	_night = DayNight.zone(z)
	_night_sprite = null
	_night_fx.clear()
	_night_n = -1.0
	if _night.is_empty() or _day_sprite == null:
		return
	var nt := Catalog.tex(S + "zones/zone_%s_night.png" % z)
	_night_sprite = Sprite2D.new()
	_night_sprite.texture = nt
	_night_sprite.centered = false
	_night_sprite.position = _day_sprite.position
	_night_sprite.visible = false
	var m := ShaderMaterial.new()
	m.shader = load("res://assets/shaders/night_lights.gdshader")
	m.set_shader_parameter("px_w", float(nt.get_width()))
	m.set_shader_parameter("px_h", float(nt.get_height()))
	_night_sprite.material = m
	_day_sprite.get_parent().add_child(_night_sprite)
	var add := CanvasItemMaterial.new()
	add.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	var top := _day_sprite.position.y
	for l in _night.lamps:
		var g := Sprite2D.new()
		g.texture = Catalog.tex(S + "fx/fx_glow.png")
		g.modulate = DayNight.LAMP
		g.material = add
		g.position = Vector2(float(l[0]), top + float(l[1]))
		g.visible = false
		g.set_meta("night_fx", true)
		bg.add_child(g)
		_night_fx.append([g, randf() * TAU, DayNight.GLOW_ALPHA])
		if float(l[1]) < 110.0:
			continue          # a light high up a wall lights no pavement
		var p := Sprite2D.new()
		p.texture = Catalog.tex(S + "fx/fx_lightpool.png")
		p.modulate = DayNight.LAMP
		p.material = add
		p.position = Vector2(float(l[0]), GROUND_TOP + 7)
		p.visible = false
		p.set_meta("night_fx", true)
		floor_layer.add_child(p)
		_night_fx.append([p, randf() * TAU, DayNight.POOL_ALPHA])
	# the lamp posts in the foreground row: a glow over the head (in front, over the post) and light at its foot
	var fy: float = float(ZONES[z].get("fore_y", 0)) - 150.0
	for l in _night.get("fore_lamps", []) if ZONES[z].has("fore_y") else []:
		var g := Sprite2D.new()
		g.texture = Catalog.tex(S + "fx/fx_glow.png")
		g.modulate = DayNight.LAMP
		g.material = add
		g.position = Vector2(float(l[0]), fy + float(l[1]))
		g.visible = false
		g.z_index = 1                # over the foreground row (added after this)
		g.set_meta("night_fx", true)
		front.add_child(g)
		_night_fx.append([g, randf() * TAU, DayNight.FORE_GLOW_ALPHA])
		var p := Sprite2D.new()
		p.texture = Catalog.tex(S + "fx/fx_lightpool.png")
		p.modulate = DayNight.LAMP
		p.material = add
		p.position = Vector2(float(l[0]), fy + 146.0)
		p.visible = false
		p.set_meta("night_fx", true)
		floor_layer.add_child(p)
		_night_fx.append([p, randf() * TAU, DayNight.POOL_ALPHA])

## how dark it is in the zone now (0 day .. 1 night; always 0 indoors)
func night_amount() -> float:
	return 0.0 if _night.is_empty() else DayNight.amount(Game.minutes)

## every frame: the glows breathe; the street is coloured again only when the light has changed
func _update_night(delta: float) -> void:
	var n := night_amount()
	var w := 0.0 if _night.is_empty() else DayNight.warmth(Game.minutes)
	_night_t += delta
	for f in _night_fx:
		var s: Sprite2D = f[0]
		s.visible = n > 0.01
		if s.visible:
			s.modulate.a = n * float(f[2]) * (0.8 + 0.2 * sin(_night_t * 1.6 + float(f[1])))
	if _night_n >= 0.0 and absf(n - _night_n) < 0.004 and absf(w - _night_w) < 0.004:
		return
	_night_n = n
	_night_w = w
	var sky := Color(ZONES[zone].sky)
	if not _night.is_empty():
		sky = sky.lerp(DayNight.SUNSET * sky, w * 0.5).lerp(_night.sky, n)
	RenderingServer.set_default_clear_color(sky)
	if is_instance_valid(_day_sprite):
		_day_sprite.modulate = Color.WHITE.lerp(DayNight.SUNSET, w * 0.55)
	if is_instance_valid(_night_sprite):
		_night_sprite.visible = n > 0.0
		_night_sprite.modulate.a = n
	for layer: Node in [bg, floor_layer, world, front]:
		for c in layer.get_children():
			_light_node(c)

## the light of the moment on one thing in the street: people barely darkened (always easy to see), things in the
## street a little more, the street itself (ground, the kerb row in front, the sea) as dark as the night picture
## made its pavement. The main picture, the glows and the exit arrows are left alone.
func _light_node(c: Node) -> void:
	if not is_instance_valid(c) or not c is CanvasItem or c.is_queued_for_deletion():
		return
	if c.has_meta("night_fx") or c.has_meta("night_main") or c.has_meta("exit_arrow"):
		return
	var n := maxf(_night_n, 0.0)
	var w := _night_w
	if c is Avatar:
		(c as Avatar).set_light(Color.WHITE.lerp(DayNight.SUNSET, w * 0.3).lerp(DayNight.PEOPLE, n))
		return
	var col: Color
	if _night.is_empty():
		col = Color.WHITE
	elif c.get_parent() == world or c.get_parent() == floor_layer:     # crops, animals, plots, trash to pick up
		col = Color.WHITE.lerp(DayNight.SUNSET, w * 0.4).lerp(DayNight.THINGS, n)
	elif c.has_meta("spot"):
		col = Color.WHITE.lerp(DayNight.SIGNS, n)
	else:
		col = DayNight.street(n, w, _night.tint)
	var ci := c as CanvasItem
	ci.modulate = Color(col.r, col.g, col.b, ci.modulate.a)

## a small sign over every shop / place, so you can see from afar what each building is for;
## it bobs gently and grows a little while you stand in front of it
var _signs := []

func _add_signs(d: Dictionary) -> void:
	_signs.clear()
	var period: int = world_w
	for sp in d.spots:
		if not SIGNS.has(sp[1]) or sp[1] in NO_HANGING_SIGN or not Game.is_open(sp[1]):
			continue
		var t: Texture2D = Catalog.ui("ui_sign_" + SIGNS[sp[1]])
		if t == null:
			continue
		for k in (1 if sp.size() > 3 else world_w / period):
			var s := Sprite2D.new()
			s.texture = t
			s.position = Vector2(sp[0] + k * period, SIGN_Y_AT.get(sp[1], SIGN_Y))
			s.set_meta("spot", sp)
			bg.add_child(s)
			var tw := s.create_tween().set_loops()
			tw.tween_property(s, "offset:y", -2.0, 0.9).set_trans(Tween.TRANS_SINE)
			tw.tween_property(s, "offset:y", 0.0, 0.9).set_trans(Tween.TRANS_SINE)
			_signs.append(s)

func _light_signs() -> void:
	for s: Sprite2D in _signs:
		if is_instance_valid(s):
			var near: bool = spot == s.get_meta("spot") and absf(player.position.x - s.position.x) < 60.0
			s.scale = Vector2(1.25, 1.25) if near else Vector2.ONE

func zone_name() -> String:
	return ZONES[zone].name

# ================================================================ farm (plots + animals in the world)

func plot_pos(i: int) -> Vector2:
	return Vector2(PLOT_X0 + (i % PLOT_COLS) * PLOT_DX + PLOT_DX / 2, PLOT_Y0 + (i / PLOT_COLS) * PLOT_DY)

func _build_farm() -> void:
	var fence := Catalog.tex(S + "farm/farm_fence.png")
	for x in range(int(PEN_RECT.position.x) - 20, int(PEN_RECT.end.x) + 20, fence.get_width()):
		var f := Sprite2D.new()
		f.texture = fence
		f.centered = false
		f.position = Vector2(x, PEN_RECT.position.y - fence.get_height() + 4)
		floor_layer.add_child(f)
	for i in Game.PLOTS_MAX:
		var soil := Sprite2D.new()
		soil.position = plot_pos(i)
		floor_layer.add_child(soil)
		var crop := Sprite2D.new()
		crop.hframes = 5
		crop.offset = Vector2(0, -15)   # 32x32 frames, plant base on the plot
		crop.position = plot_pos(i) + Vector2(0, 2)
		world.add_child(crop)
		var pests := Sprite2D.new()
		pests.texture = Catalog.tex(S + "farm/farm_fx_pests.png")
		pests.position = Vector2(7, -22)
		crop.add_child(pests)
		var toxin := Sprite2D.new()
		toxin.texture = Catalog.tex(S + "farm/farm_fx_toxin.png")
		toxin.position = Vector2(-7, -6)
		crop.add_child(toxin)
		var drop := Sprite2D.new()
		drop.texture = Catalog.tex(S + "farm/farm_fx_water.png")
		drop.position = Vector2(0, -32)
		crop.add_child(drop)
		_plot_nodes.append({"soil": soil, "crop": crop, "pests": pests, "toxin": toxin, "water": drop})
	refresh_farm()

func refresh_farm() -> void:
	if zone != "farm":
		return
	var owned: int = Game.plots.size()
	for i in _plot_nodes.size():
		var pn: Dictionary = _plot_nodes[i]
		var soil: Sprite2D = pn.soil
		var crop: Sprite2D = pn.crop
		soil.visible = i <= owned
		crop.visible = i < owned
		if i >= owned:
			soil.texture = Catalog.tex(S + "farm/farm_plot_locked.png")
			continue
		var p: Dictionary = Game.plots[i]
		soil.texture = Catalog.tex(S + ("farm/farm_plot_wet.png" if p.crop != "" and p.water > 30.0 else "farm/farm_plot_dry.png"))
		var st := Game.plot_stage(p)
		crop.texture = Catalog.tex(S + "farm/farm_crop_%s.png" % p.crop) if st >= 0 else null
		crop.frame = maxi(st, 0)
		pn.pests.visible = p.pests and st >= 0
		pn.toxin.visible = p.toxin and st >= 0
		pn.water.visible = st >= 0 and st < 3 and p.water < 30.0
	# animals
	var alive := {}
	for a in Game.animals:
		alive[a.id] = true
		if not _animal_nodes.has(a.id):
			var n := Node2D.new()
			var s := Sprite2D.new()
			s.texture = Catalog.tex(S + "animals/animal_%s_walk.png" % a.kind)
			s.hframes = 2
			s.offset = Vector2(0, -s.texture.get_height() / 2.0)
			n.add_child(s)
			var lbl := Label.new()
			lbl.add_theme_font_size_override("font_size", 8)
			lbl.add_theme_color_override("font_outline_color", Color("#1a1423"))
			lbl.add_theme_constant_override("outline_size", 3)
			lbl.add_theme_color_override("font_color", Color("#ffe066"))
			lbl.position = Vector2(-20, -s.texture.get_height() - 14.0)
			lbl.size = Vector2(40, 12)
			lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			n.add_child(lbl)
			n.position = Vector2(randf_range(PEN_RECT.position.x, PEN_RECT.end.x), randf_range(PEN_RECT.position.y, PEN_RECT.end.y))
			n.set_meta("target", n.position)
			world.add_child(n)
			_animal_nodes[a.id] = n
		var node: Node2D = _animal_nodes[a.id]
		node.set_meta("data", a)
		var mark := ""
		if a.sick:
			mark = "ป่วย"
		elif a.food < 20.0:
			mark = "หิว"
		elif a.product >= 1.0:
			mark = "มีของ"
		(node.get_child(1) as Label).text = mark
	for id in _animal_nodes.keys():
		if not alive.has(id):
			_animal_nodes[id].queue_free()
			_animal_nodes.erase(id)
	# dirt in the pen
	var want := int(Game.pen_dirt / 8.0)
	while _dirt_nodes.size() < want:
		var dn := Sprite2D.new()
		dn.texture = Catalog.tex(S + "farm/farm_fx_dirt.png")
		dn.position = Vector2(randf_range(PEN_RECT.position.x, PEN_RECT.end.x), randf_range(PEN_RECT.position.y, PEN_RECT.end.y))
		floor_layer.add_child(dn)
		_dirt_nodes.append(dn)
	while _dirt_nodes.size() > want:
		_dirt_nodes.pop_back().queue_free()

func _update_animals(delta: float) -> void:
	for n: Node2D in _animal_nodes.values():
		var t: Vector2 = n.get_meta("target")
		var d := t - n.position
		var s: Sprite2D = n.get_child(0)
		if d.length() < 2.0:
			if randf() < delta * 0.5:
				n.set_meta("target", Vector2(randf_range(PEN_RECT.position.x, PEN_RECT.end.x), randf_range(PEN_RECT.position.y, PEN_RECT.end.y)))
			s.frame = 0
			continue
		n.position += d.normalized() * 18.0 * delta
		s.flip_h = d.x > 0
		s.frame = int(Time.get_ticks_msec() / 200) % 2

# ================================================================ update

func _physics_process(delta: float) -> void:
	_update_night(delta)
	_update_player(delta)
	_update_npcs(delta)
	if zone == "farm":
		_update_animals(delta)
		_farm_refresh -= delta
		if _farm_refresh <= 0.0:
			_farm_refresh = 0.5
			refresh_farm()
	var vs := get_viewport().get_visible_rect().size
	# keep the ground at the bottom; zoomed in closer than the screen height, follow the player instead
	var half := vs.y / (2.0 * cam.zoom.y)
	var fy := player.position.y - 40.0
	if fishing:                 # zoomed in while fishing: down at the sea, the bobber in view
		fy = 360.0 - half
	# out on the waves the camera rides along (across only, not the bobbing and hops): on a narrow phone the surfer
	# gliding by stays in the middle
	var cx := player.position.x + (player.ride_off.x if player.surfing else 0.0)
	cam.position = Vector2(round(cx), round(minf(360.0 - half, maxf(half, fy)) if half < 180.0 else 360.0 - half))
	_keep_way_in_view()
	if fishing:
		_place_bobber()
	_check_spot()
	_update_peers(delta)
	if serving:
		_check_trash()
	if release_at > 0 and Time.get_ticks_msec() >= release_at:   # wherever we are (fainted on the way back = still free)
		release_at = 0
		Game.try_release()
	_compliment_cd -= delta
	_chat_cd -= delta
	_names_cd -= delta
	if _names_cd <= 0.0:
		_names_cd = 0.3
		_update_names()

const NAMES_SHOWN := 6    # in a crowd only the nearest few show their names
const NAME_BOX := Vector2(56, 11)

func _update_names() -> void:
	var by_d: Array = npcs + peers.values()
	by_d.sort_custom(func(a, b): return a.position.distance_squared_to(player.position) < b.position.distance_squared_to(player.position))
	var taken: Array = [Rect2(player.position + Vector2(-NAME_BOX.x / 2, -57), NAME_BOX)]
	var shown := 0
	for n in by_d:
		var r := Rect2(n.position + Vector2(-NAME_BOX.x / 2, -57), NAME_BOX)
		var free := shown < NAMES_SHOWN
		if free:
			for t in taken:
				if r.intersects(t):
					free = false
					break
		n.show_name(free)
		if free:
			taken.append(r)
			shown += 1

func _check_spot() -> void:
	var best := []
	var bd := 56.0
	var period: int = world_w
	for sp in ZONES[zone].spots:
		if not Game.is_open(sp[1]):
			continue        # a place of a later update (Game.OPENS) is not there yet
		for k in (1 if sp.size() > 3 else world_w / period):
			var x: float = sp[0] + k * period
			var dd: float = abs(player.position.x - x)
			if dd < bd:
				bd = dd
				best = sp
	if zone == "fishing" and best.is_empty():
		best = [0, "fish", "ตกปลา"]
	var ri := rock_near()
	if ri >= 0:           # in the cave, at a rock: its button names it and the swings it still takes
		var rk: Array = Game.mine_rocks()[ri]
		best = [CAVE_ROCKS[ri].x, "cave_rock", "ทุบ%s (อีก %d)" % [hud.ROCK_NAMES.get(str(rk[0]), str(rk[0])), maxi(int(rk[1]), 1)], "once", ri]
	if best != spot:
		spot = best
		hud.on_spot_changed(spot)
		_light_signs()

## where the player pushes to walk: the keys and the stick
func walk_input() -> Vector2:
	var v := Vector2.ZERO
	if not hud.typing():          # keys typed into a text box are not for walking
		v = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		if Input.is_physical_key_pressed(KEY_A): v.x -= 1
		if Input.is_physical_key_pressed(KEY_D): v.x += 1
		if Input.is_physical_key_pressed(KEY_W): v.y -= 1
		if Input.is_physical_key_pressed(KEY_S): v.y += 1
	return v + hud.joystick.vector      # a finger on the walk stick always walks, chat box open or not

func _update_player(delta: float) -> void:
	if brawling or fishing or not started or Game.fainted:
		return
	var v := walk_input()
	if v != Vector2.ZERO:
		hud.walking(delta)
		target = null
		_pending_foe = null
		_pending_rock = -1
	elif target != null:
		var d: Vector2 = target - player.position
		if d.length() < 2.0:
			target = null
			if _pending_rock >= 0:         # walked over to a tapped rock: swing at it
				var ri := _pending_rock
				_pending_rock = -1
				player.set_motion(player.dir, false)
				cave_swing(ri)
				return
			if _pending_foe:
				var f := _pending_foe
				_pending_foe = null
				start_brawl(f)
				return
		else:
			v = d
	if v.length() > 0.0:
		if player.has_meta("stand_at"):     # getting up from a seat: back onto the pavement where they sat down
			player.position = player.get_meta("stand_at")
			player.remove_meta("stand_at")
		v = v.limit_length(1.0) if target == null else v.normalized()   # a half-pushed stick walks slower
		player.position += v * SPEED * (0.6 if Game.hunger <= 0.0 else 1.0) * delta   # starving = slow
		player.position.y = clamp(player.position.y, WALK_MIN_Y, walk_max)
		player.position.x = clamp(player.position.x, EDGE, world_w - EDGE)
		player.set_motion(_dir_of(v), true)
		# walk into the left or right edge of the zone: on to the zone next door on that side
		var side := 0
		if player.position.x <= EDGE and v.x < 0:
			side = -1
		elif player.position.x >= world_w - EDGE and v.x > 0:
			side = 1
		if side != 0 and _edge_armed and not travelling and zone != "jail" and not serving:
			var to := neighbour(zone, side)
			if to != "":
				_edge_armed = false
				target = null
				travel(to, side)
		# walk up into a tunnel mouth of the mine: into the cave
		if zone == "mine" and v.y < 0.0 and _door_armed and not travelling and player.position.y <= WALK_MIN_Y + 1.0 \
				and _door_dx() < DOOR_REACH:
			_door_armed = false
			enter_cave()
	else:
		player.set_motion(player.dir, false)
	# stepped away from the tunnel mouth (down the street or along it): walking up into it goes in again
	if not _door_armed and (player.position.y > WALK_MIN_Y + 20.0 or _door_dx() > DOOR_REACH + 4.0):
		_door_armed = true
	# stepped back from the edge (a trip that could not go, such as the VIP gate): walking into it tries again
	if not _edge_armed and player.position.x > ARRIVE + 8 and player.position.x < world_w - ARRIVE - 8:
		_edge_armed = true

## how far across the player is from the nearest tunnel mouth of the mine (far away anywhere else)
func _door_dx() -> float:
	if zone != "mine":
		return 9999.0
	var best := 9999.0
	for x: int in CAVE_DOORS:
		best = minf(best, absf(player.position.x - x))
	return best

func _dir_of(v: Vector2) -> String:
	if abs(v.x) >= abs(v.y) * 0.8:
		return "east" if v.x > 0 else "west"
	return "south" if v.y > 0 else "north"

# ================================================================ shared NPCs
## The NPCs are the same for everyone in a zone: who they are comes from the zone and the day, where they
## walk and what they say from a clock shared with the server (Net.now). Nothing about them is sent while
## they wander; only their reactions to a player (a reply, coming over to a bench, a fight) go out (Net.npc).
const NPC_LEG := 10.0                 # seconds per stretch: stand a while, then walk to the next point
const NPC_SPEED := SPEED * 0.6

## 0..1, the same on every device for the same text
static func _h(key: String) -> float:
	return float(posmod(key.hash(), 1000003)) / 1000003.0

func _spawn_npcs(z: String, count: int) -> void:
	var day := int(Net.now() / 86400.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = ("npcs|%s|%d" % [z, day]).hash()
	var names: Array = NPC_NAMES.duplicate()
	for i in range(names.size() - 1, 0, -1):          # a shuffle everyone agrees on: no name twice in a zone
		var j := rng.randi_range(0, i)
		var tmp = names[i]
		names[i] = names[j]
		names[j] = tmp
	for i in count:
		var n := Avatar.new()
		world.add_child(n)
		var sx: String = "female" if rng.randf() < 0.5 else "male"
		var outfit := Catalog.seeded_outfit(sx, rng)
		if z == "island":       # swimwear on the island, like everyone else there
			var sw: Array = Game.SWIM_SHOP[sx]
			outfit["top"] = sw[rng.randi_range(0, 1)]
			outfit["bottom"] = sw[rng.randi_range(2, 3)]
		var tint: Color = Catalog.HAIR_TINTS[rng.randi_range(0, Catalog.HAIR_TINTS.size() - 1)] if rng.randf() < 0.3 else Color.WHITE
		n.setup(sx, outfit, names[i % names.size()], tint)
		n.barefoot = z == "island"
		n.set_meta("i", i)
		n.set_meta("phase", rng.randf() * NPC_LEG)
		# where each one hangs about
		var ax := rng.randf_range(80.0, world_w - 80.0)
		var r := 220.0
		if z == "farm":
			ax = 700.0
			r = 60.0
		elif z == "jail":
			ax = 390.0
			r = 12.0
		n.set_meta("ax", ax)
		n.set_meta("r", r)
		var st := _npc_sched(n, Net.now())
		n.position = st[0]
		n.set_meta("leg", st[3])
		npcs.append(n)

func _npc_point(n: Avatar, k: int) -> Vector2:
	var key := "%s|%d|%d" % [zone, n.get_meta("i"), k]
	var ax: float = n.get_meta("ax")
	var r: float = n.get_meta("r")
	return Vector2(clampf(ax + (_h(key + "x") * 2.0 - 1.0) * r, 64.0, world_w - 64.0),   # the ends: the way out, signs
		lerpf(WALK_MIN_Y, walk_max, _h(key + "y")))

## where an NPC should be at time t: [position, walking, facing, stretch number]
func _npc_sched(n: Avatar, t: float) -> Array:
	var tt: float = t + float(n.get_meta("phase"))
	var k := int(floor(tt / NPC_LEG))
	var u := tt - k * NPC_LEG
	var a := _npc_point(n, k)
	var b := _npc_point(n, k + 1)
	var walk := minf(a.distance_to(b) / NPC_SPEED, NPC_LEG - 1.0)
	var stand := NPC_LEG - walk
	if u < stand or walk <= 0.01:
		var face := "south" if _h("%s|%d|%d|f" % [zone, n.get_meta("i"), k]) < 0.6 else ("west" if b.x < a.x else "east")
		return [a, false, face, k]
	return [a.lerp(b, (u - stand) / walk), true, _dir_of(b - a), k]

func _update_npcs(delta: float) -> void:
	var t := Net.now()
	for n in npcs:
		if not n.visible:
			continue
		var st := _npc_sched(n, t)
		var leg: int = st[3]
		if leg != int(n.get_meta("leg", leg)):
			n.set_meta("leg", leg)
			var key := "%s|%d|%d" % [zone, n.get_meta("i"), leg]
			var ls := zone_lines(zone)
			if _h(key + "say") < 0.3 and not ls.is_empty():
				n.say(ls[int(_h(key + "line") * ls.size()) % ls.size()])
			_maybe_compliment(n)
		if t < float(n.get_meta("hold", 0.0)):
			n.set_motion(n.dir, false)
			continue
		var goal: Vector2 = st[0]
		var on_plan := true
		if t < float(n.get_meta("go_until", 0.0)):
			goal = n.get_meta("go")
			on_plan = false
		var d := goal - n.position
		var step := NPC_SPEED * delta
		if d.length() <= step * 1.5:
			n.position = goal
			if on_plan:
				n.set_motion(st[2], st[1])
			else:
				n.set_motion(n.dir if d.length() < 0.5 else _dir_of(d), false)
			continue
		# off the plan (came over to someone, a fight moved them): walk back a little quicker
		var v := d.normalized()
		n.position += v * minf(step * (1.0 if on_plan and st[1] and d.length() < 12.0 else 1.5), d.length())
		n.set_motion(_dir_of(v), true)

## an NPC says something because of what you did: everyone here sees it
func npc_say(n: Avatar, text: String, secs := 4.0) -> void:
	if not is_instance_valid(n):
		return
	n.say(text, secs)
	if n.has_meta("i") and not n.has_meta("peer"):
		Net.npc(int(n.get_meta("i")), "say", {"text": text})

## an NPC stands still for a while (a menu open on them, someone walking up for a fight)
func npc_hold(n: Avatar, secs: float, share := true) -> void:
	if not is_instance_valid(n) or not n.has_meta("i") or n.has_meta("peer"):
		return
	var until := Net.now() + secs
	if until > float(n.get_meta("hold", 0.0)) + 0.3 and share:
		Net.npc(int(n.get_meta("i")), "hold", {"s": secs})
	n.set_meta("hold", maxf(until, float(n.get_meta("hold", 0.0))))

## an NPC walks over to a place and stays there a while (sitting on a bench calls people over)
func npc_go(n: Avatar, to: Vector2, secs: float, share := true) -> void:
	if not is_instance_valid(n) or not n.has_meta("i"):
		return
	to = Vector2(clampf(to.x, 20.0, world_w - 20.0), clampf(to.y, WALK_MIN_Y, walk_max))
	n.set_meta("go", to)
	n.set_meta("go_until", Net.now() + secs)
	n.set_meta("hold", 0.0)
	if share:
		Net.npc(int(n.get_meta("i")), "go", {"x": to.x, "y": to.y, "s": secs})

func _on_npc_event(i: int, kind: String, m: Dictionary) -> void:
	if i < 0 or i >= npcs.size():
		return
	var n: Avatar = npcs[i]
	match kind:
		"say":
			n.say(str(m.get("text", "")))
		"hold":
			n.set_meta("hold", Net.now() + float(m.get("s", 2.0)))
		"go":
			npc_go(n, Vector2(float(m.get("x", n.position.x)), float(m.get("y", n.position.y))), float(m.get("s", 10.0)), false)

## NPCs notice good outfits: the more fashion points you wear, the more often they say so (+charm)
func _maybe_compliment(n: Avatar) -> void:
	if _compliment_cd > 0.0 or n.position.distance_to(player.position) > 110.0:
		return
	if randf() < clampf(Game.fashion() / 60.0, 0.05, 0.6):
		npc_say(n, ["ชุดสวยจัง!", "แต่งตัวเก่งมาก", "ซื้อชุดนี้ที่ไหน", "ว้าว ดูดีอะ"].pick_random())
		Game.add_social(1, "compliment")
		_compliment_cd = 20.0

func _unhandled_input(e: InputEvent) -> void:
	if brawling or not started:
		return
	if e is InputEventKey and e.pressed and not e.echo and e.physical_keycode == KEY_E and not hud.typing():
		hud.use_spot()
		return
	var pressed: bool = (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT) or (e is InputEventScreenTouch and e.pressed)
	if not pressed or hud.joystick.held() or pinching:
		return
	if tap_at(e.position):
		get_viewport().set_input_as_handled()

## a tap on the world at a screen position: yourself (ID card), another character (menu) or the farm.
## A tap on the ground does nothing: walking is only with the stick (or WASD / arrow keys on PC).
## Also called by the walk stick for a quick tap in the left half.
func tap_at(screen_pos: Vector2) -> bool:
	if brawling or fishing or Game.fainted:
		return false
	var p: Vector2 = get_canvas_transform().affine_inverse() * screen_pos
	if player.visible and Rect2(player.position.x - 13, player.position.y - 50, 26, 52).has_point(p):
		hud.open_id_card()
		return true
	var who := _npc_at(p)
	if who:
		hud.open_person_menu(who)
		return true
	hud.close_person_menu()
	if zone == "mine_cave":
		var ri := _rock_at(p)
		if ri >= 0:
			_tap_rock(ri)
			return true
	if zone == "farm":
		for i in Game.plots.size():
			var pp := plot_pos(i)
			if Rect2(pp.x - 22, pp.y - 28, 44, 38).has_point(p):
				hud.farm_tap(i)
				return true
		if Game.plots.size() < Game.PLOTS_MAX:
			var lp := plot_pos(Game.plots.size())
			if Rect2(lp.x - 22, lp.y - 11, 44, 22).has_point(p):
				hud.ask_buy_plot()
				return true
		for n: Node2D in _animal_nodes.values():
			if p.distance_to(n.position + Vector2(0, -10)) < 18.0:
				hud.open_animal(n.get_meta("data"))
				return true
	return false

# ================================================================ the cave

func enter_cave() -> void:
	var why := travel_block("mine_cave")
	if why != "":
		if why != "-":
			hud.show_toast(why)
		return
	travel("mine_cave", 1)          # in at the cave's left end, where the tunnel comes in

func _build_cave() -> void:
	for i in CAVE_ROCKS.size():
		var r := Sprite2D.new()
		r.centered = false
		r.offset = Vector2(-24, -42)       # the rock's base on the floor at its position (y-sorted with people), see _cave_refresh
		r.position = CAVE_ROCKS[i]
		r.set_meta("rock", i)
		world.add_child(r)
		_cave_rocks.append(r)
	_cave_refresh()
	var gen := zone_gen
	await Game.mine_open()              # online: the server's rocks, the first time
	if gen == zone_gen:
		_cave_refresh()

## the rocks as they are in Game.mine (a broken one is already the new rock the server rolled)
func _cave_refresh() -> void:
	var rocks := Game.mine_rocks()
	for i in _cave_rocks.size():
		var r := _cave_rocks[i]
		if not is_instance_valid(r):
			continue
		var kind: String = str(rocks[i][0]) if i < rocks.size() else ""
		r.visible = kind != ""
		if kind != "" and r.get_meta("kind", "") != kind:
			r.set_meta("kind", kind)
			r.texture = Catalog.tex(S + "mine/cave_rock_%s.png" % kind)
			r.offset = Vector2(-24, 2 - int(ROCK_BASE.get(kind, 44)))
	hud.update_cave_info()

## where to stand to swing at rock i: on the side of it nearer to the player, facing it
func rock_stand(i: int) -> Vector2:
	var c: Vector2 = CAVE_ROCKS[i]
	var side := 1.0 if player.position.x >= c.x else -1.0
	return Vector2(c.x + side * CAVE_STAND_DX, clampf(c.y + 2.0, WALK_MIN_Y, walk_max))

## the rock whose standing place the player is at (-1 if none)
func rock_near() -> int:
	if zone != "mine_cave":
		return -1
	var best := -1
	var bd := CAVE_REACH
	for i in mini(_cave_rocks.size(), Game.mine_rocks().size()):
		var d := player.position.distance_to(rock_stand(i))
		if d < bd:
			bd = d
			best = i
	return best

## one swing at rock i: face it, the pickaxe pose (everyone here sees it), the rock shakes; a broken rock gives its ore
## and the server's new rock takes its place. Game.mine_hit decides everything that has a value
var _rock_busy := {}
func cave_swing(i: int) -> void:
	if zone != "mine_cave" or i < 0 or i >= _cave_rocks.size() or _rock_busy.has(i) or Game.fainted:
		return
	var why := Game.mine_block()
	if why != "":
		hud.show_toast(why)
		Sfx.play("error", -8.0)
		hud.update_cave_info(why)
		return
	var rocks := Game.mine_rocks()
	if i >= rocks.size() or int(rocks[i][1]) <= 0:
		return
	var breaking := int(rocks[i][1]) <= 1
	if Game._mine_tokens() >= 1.0:      # the swing will count: show it now (a breaking one waits for the server)
		player.set_motion("east" if CAVE_ROCKS[i].x > player.position.x else "west", false)
		player.play_action("mine", 0.7)
		Net.emote("mine")
	if breaking:
		_rock_busy[i] = true
	var r: Dictionary = await Game.mine_hit(i)
	_rock_busy.erase(i)
	if zone != "mine_cave":
		return
	if not r.get("ok", false):
		hud.update_cave_info("ค่อยๆ ทุบ วินาทีละครั้งนะ" if r.get("msg", "") == "busy" else "")
		return
	_shake_rock(i)
	Sfx.play("punch3", -10.0)
	var got := str(r.get("got", ""))
	if got != "":
		var rare := got == "ore_gem" or got == "ore_gold"
		Sfx.play("reward" if rare else "harvest", -4.0)
		hud.show_toast("ได้%s! (ขายได้ %d เหรียญ)" % [Game.item_name(got), int(Game.ITEMS[got].sell)])
		if rare:
			player.say("ได้%sแล้ว!" % Game.item_name(got))
	_cave_refresh()
	_check_spot()

func _shake_rock(i: int) -> void:
	var r := _cave_rocks[i]
	if not is_instance_valid(r):
		return
	var home: Vector2 = CAVE_ROCKS[i]
	var tw := r.create_tween()
	tw.tween_property(r, "position", home + Vector2(1, 0), 0.04)
	tw.tween_property(r, "position", home + Vector2(-1, 0), 0.06)
	tw.tween_property(r, "position", home, 0.05)

## a tap on a rock: walk over to it, then swing (a tap there again = another swing)
func _rock_at(p: Vector2) -> int:
	for i in _cave_rocks.size():
		var r := _cave_rocks[i]
		if is_instance_valid(r) and r.visible and Rect2(r.position + Vector2(-22, -40), Vector2(44, 42)).has_point(p):
			return i
	return -1

func _tap_rock(i: int) -> void:
	var at := rock_stand(i)
	if player.position.distance_to(at) < 6.0:
		cave_swing(i)
		return
	target = at
	_pending_rock = i
	_pending_foe = null

# ================================================================ actions called from the HUD

func player_say(text: String) -> void:
	text = text.strip_edges()
	if text == "":
		return
	player.say(text)
	Net.say(text)
	var near := _nearest_npc(120.0)
	if near:
		Game.talk_to(near.display_name)
		if _chat_cd <= 0.0:
			Game.add_social(1, "chat")
			_chat_cd = 8.0
		if randf() < 0.75:
			await get_tree().create_timer(1.2).timeout
			if is_instance_valid(near):
				npc_say(near, ["จริงดิ", "555", "เห็นด้วย!", "อะไรนะ?", "ใช่ๆ", "ว้าว", "ยินดีที่ได้รู้จักนะ"].pick_random())

## lines about a place of a later update (Game.OPENS) are not said before it is there
const LINE_NEEDS := {"ซื้อหวยยัง": "lotto", "บ้านหลังนั้นขายอยู่นะ": "house"}
func zone_lines(z: String) -> Array:
	return LINES.get(z, []).filter(func(x): return not LINE_NEEDS.has(x) or Game.is_open(LINE_NEEDS[x]))

## a passer-by's line for this zone, never the same as the last one said here (twice in a row looks broken)
var _last_line := ""
func _npc_line() -> String:
	var lines: Array = zone_lines(zone).filter(func(x): return x != _last_line)
	_last_line = lines.pick_random() if not lines.is_empty() else _last_line
	return _last_line

func player_emote(kind: String) -> void:
	if kind == "wave":
		player.play_action("wave", 1.4)
	else:
		player.show_fx(kind)
	Net.emote(kind)
	Sfx.play("emote")

func near_npcs(max_d: float) -> Array:
	var out := []
	for n in npcs:
		if n.visible and n.position.distance_to(player.position) < max_d:
			out.append(n)
	return out

func _nearest_npc(max_d: float) -> Avatar:
	var best: Avatar = null
	var bd := max_d
	for n in npcs:
		var d := n.position.distance_to(player.position)
		if n.visible and d < bd:
			bd = d
			best = n
	return best

## the character under a tap (front-most first), or null
func _npc_at(p: Vector2) -> Avatar:
	var best: Avatar = null
	for n in npcs + peers.values():
		if n.visible and Rect2(n.position.x - 13, n.position.y - 50, 26, 52).has_point(p):
			if best == null or n.position.y > best.position.y:
				best = n
	return best

## fight a tapped character: walk up to them first if they are not next to you
func brawl_with(foe: Avatar) -> void:
	if brawling or fishing:
		return
	if foe.position.distance_to(player.position) <= 50.0:
		start_brawl(foe)
		return
	var side := -24.0 if player.position.x < foe.position.x else 24.0
	target = Vector2(clamp(foe.position.x + side, 16, world_w - 16), foe.position.y)
	npc_hold(foe, 4.0)
	_pending_foe = foe

func start_brawl(foe: Avatar = null) -> void:
	if brawling or fishing:
		return
	if foe == null or not is_instance_valid(foe) or not foe.visible:
		foe = _nearest_npc(60.0)
	if foe == null:
		player.say("ไม่มีใครอยู่ใกล้ๆ เลย")
		return
	brawling = true
	target = null
	var pvp := foe.has_meta("peer")
	var jailed := Game.record_brawl(not pvp)    # a fight with a player is settled by the server for both
	var win := randf() < 0.5
	if pvp:
		Net.brawl(str(foe.get_meta("peer")), win)     # the other player (and everyone near) sees the same fight
	elif foe.has_meta("i"):
		Net.brawl("npc:%d" % int(foe.get_meta("i")), win)   # a shared NPC: everyone here sees the fight too
	await _brawl_show(player, foe, win)
	brawling = false
	if pvp:
		Net.refresh()
	if jailed:
		await get_tree().create_timer(1.5).timeout
		hud.show_toast("ก้าวร้าวเกินไป ถูกส่งเข้าห้องกรง!")
		travel("jail")
		Sfx.play("jail")

## the fight's sound: the three hit sounds (punch / dam / slap) mixed in an uneven rhythm, some stacked on
## top of each other, each a little higher or lower and louder or softer, coming from the left or the right of
## the dust cloud, so it sounds like a real scuffle and not one sample on repeat
const BRAWL_HITS := [
	[0.10, ["punch"]], [0.34, ["punch3"]], [0.52, ["punch2"]], [0.80, ["punch", "punch3"]],
	[1.06, ["punch2"]], [1.24, ["punch3"]], [1.50, ["punch2", "punch"]], [1.78, ["punch3"]],
	[2.02, ["punch", "punch2"]],
]

func _brawl_sounds(mid: Vector2) -> void:
	var gen := zone_gen
	var side := 1.0 if randf() < 0.5 else -1.0
	for hit in BRAWL_HITS:
		var at: float = hit[0] + randf_range(-0.05, 0.05)
		var names: Array = hit[1]
		side = -side if randf() < 0.7 else side          # mostly trading blows left and right
		for i in names.size():
			var n: String = names[i]
			var pos := mid + Vector2(side * randf_range(18.0, 40.0), -20.0)
			var db := randf_range(-8.0, -3.0) - 3.0 * i    # a stacked hit: the second sound a bit softer
			get_tree().create_timer(at + 0.025 * i).timeout.connect(_brawl_hit.bind(gen, n, pos, db))

## one hit of a fight's sound, unless the player has gone to another zone since the fight began
func _brawl_hit(gen: int, n: String, pos: Vector2, db: float) -> void:
	if gen == zone_gen:
		Sfx.play_at(n, world, pos, db, 0.14)

## the fight itself, as everyone sees it: a dust cloud over the two, punches, then who won
func _brawl_show(a: Avatar, b: Avatar, a_wins: bool) -> void:
	var gen := zone_gen      # the fight belongs to this zone: if the player moves on, it does not follow them
	b.say("มาดิ!", 1.0)
	await get_tree().create_timer(0.6).timeout
	if gen != zone_gen or not is_instance_valid(a) or not is_instance_valid(b):
		return
	var mid := (a.position + b.position) / 2.0
	a.visible = false
	b.visible = false
	var cloud := AnimatedSprite2D.new()
	var frames := SpriteFrames.new()
	var sheet := Catalog.tex(S + "fx/fx_brawl_cloud_loop.png")
	frames.set_animation_speed("default", 12)
	for i in 8:
		var at := AtlasTexture.new()
		at.atlas = sheet
		at.region = Rect2(i * 96, 0, 96, 64)
		frames.add_frame("default", at)
	cloud.sprite_frames = frames
	cloud.position = mid + Vector2(0, -28)
	world.add_child(cloud)
	_brawl_clouds.append(cloud)
	cloud.play()
	_brawl_sounds(mid)
	await get_tree().create_timer(2.4).timeout
	if is_instance_valid(cloud):      # (gone already if the zone was left: it went with the zone)
		_brawl_clouds.erase(cloud)
		cloud.queue_free()
	if gen != zone_gen or not is_instance_valid(a) or not is_instance_valid(b):
		# someone left mid-fight, or we are in another zone now: whoever is still here shows up again, and
		# nothing of this fight (who won, the faces, the lumps) plays out where it did not happen
		for v in [a, b]:
			if is_instance_valid(v):
				v.visible = true
		return
	a.visible = true
	b.visible = true
	a.position = mid + Vector2(-22, 0)
	b.position = mid + Vector2(22, 0)
	a.set_motion("east", false)
	b.set_motion("west", false)
	var hurt := ["bump", "nosebleed"]
	(b if a_wins else a).show_fx(hurt.pick_random(), 3.5)
	(a if a_wins else b).show_fx("angry", 3.5)
	(a if a_wins else b).say("ชนะแล้ว!")
	for v in [a, b]:
		npc_hold(v, 4.0, false)
		v.lump = true     # both heads get a lump; the player's own stays until the doctor

## another player started a fight: with me (I take part, no aggression for being hit) or between two others
func _on_peer_brawl(id: String, to: String, attacker_wins: bool) -> void:
	if not peers.has(id):
		return
	var att: Avatar = peers[id]
	if to == Net.my_id:
		if brawling or fishing or Game.fainted:
			return
		brawling = true
		target = null
		hud.close_panels()
		Game.bumps = mini(Game.BUMPS_MAX, Game.bumps + 1)   # the server gave me the lump too (synced below)
		Game.changed.emit()
		await _brawl_show(att, player, attacker_wins)
		brawling = false
		Net.refresh()
	elif peers.has(to):
		_brawl_show(att, peers[to], attacker_wins)
	elif to.begins_with("npc:"):
		var i := int(to.substr(4))
		if i >= 0 and i < npcs.size() and npcs[i].visible:
			_brawl_show(att, npcs[i], attacker_wins)

const TRASH := ["trash_paper", "trash_can", "trash_bottle"]

func _spawn_trash() -> void:
	var s := Sprite2D.new()
	s.texture = Catalog.tex(S + "items/item_%s.png" % TRASH.pick_random())
	s.position = Vector2(randf_range(40, world_w - 40), randf_range(WALK_MIN_Y + 6, walk_max))
	s.offset = Vector2(0, -8)
	floor_layer.add_child(s)
	_trash.append(s)

const SERVICE_ZONE := "park"

## the jail's "community service" button: out to the park with a guard's list of trash to pick up
func start_service() -> void:
	if not Game.is_jailed() or serving or zone != "jail":
		return
	if Game.trash_needed() <= 0:
		_wait_release()
		return
	serving = true
	hud.show_toast("ไปเก็บขยะในสวน %d ชิ้น เดินไปทับขยะเพื่อเก็บ" % Game.trash_needed())
	travel(SERVICE_ZONE)

## community service: walk over a piece of trash to pick it up
func _check_trash() -> void:
	for t in _trash.duplicate():
		if is_instance_valid(t) and t.position.distance_to(player.position) < 16.0:
			_trash.erase(t)
			t.queue_free()
			Sfx.play("harvest")
			Game.pick_trash()
			if _trash.is_empty():
				serving = false
				hud.show_toast("เก็บครบแล้ว! กลับเข้ากรง รออีก %d วินาทีได้ออก" % int(RELEASE_WAIT))
				await travel("jail")
				_wait_release()
			else:
				hud.show_toast("เก็บขยะแล้ว เหลืออีก %d ชิ้น" % _trash.size())

func _wait_release() -> void:
	release_at = Time.get_ticks_msec() + int(RELEASE_WAIT * 1000.0)

func _on_jail_changed() -> void:
	if not Game.is_jailed():
		serving = false
		release_at = 0
		if zone == "jail" or zone == SERVICE_ZONE:
			hud.show_toast("พ้นโทษแล้ว อย่าทะเลาะอีกนะ")
			travel("downtown")

func save_player() -> void:
	Game.player = {"sex": player.sex, "outfit": player.outfit.duplicate(), "name": player.display_name,
		"tint": maxi(0, Catalog.HAIR_TINTS.find(player.hair_tint)), "top_tint": maxi(0, Catalog.TOP_TINTS.find(player.top_tint))}
	Net.act("profile", Game.player)
	Game.save_game()
	Net.look(_net_look())

# ================================================================ the island
const SURF_Y := 330.0                       # out on the waves: the sea strip in front of the island's beach
## the sun loungers in the island's picture (in its own pixels), all side-on with the backrest up on the left and the
## seat sloping down to the foot end: where the feet of the reclined frame go on each (the body turned
## Avatar.RECLINE_TILT about them lies along it). The place at the left end (spot 38) has one, the middle place
## (spot 272) two side by side. In the world they are lower by the picture's own place (lounger_at): the island's
## picture stands on main_bottom, 17 px lower than its pixels (22 Dec: everyone floated over the loungers)
const LOUNGERS := {38: [Vector2(42, 180)], 272: [Vector2(245, 181), Vector2(308, 181)]}

## a lounger's place in the world (LOUNGERS are in the island picture's pixels)
func lounger_at(p: Vector2) -> Vector2:
	return p + (_day_sprite.position if _day_sprite else Vector2.ZERO)

## the lounger to lie on from where we stand: of this place's, the nearest nobody here is lying on
func free_lounger() -> Vector2:
	var at: Array = LOUNGERS.get(int(spot[0]), []) if spot.size() > 1 else []
	var best := Vector2.ZERO
	var bd := INF
	for p in at:
		var l := lounger_at(p)
		var taken := false
		for a in peers.values():
			if a.lying and a.position.distance_to(l) < 8.0:
				taken = true
		var d: float = absf(l.x - player.position.x) + (1000.0 if taken else 0.0)
		if d < bd:
			bd = d
			best = l
	return best

## lie in the sun on a lounger: free, for as long as you like (owner: "นอนฟรีนะ ไม่ต้องคิดตัง"); walking gets you up
func sunbathe() -> void:
	if player.lying or player.surfing or not Game.on_island or Game.fainted:
		return
	stop_fishing()
	target = null
	var at := free_lounger()
	if at != Vector2.ZERO and not player.has_meta("stand_at"):
		player.set_meta("stand_at", player.position)
		player.position = at
	player.lying = true
	_show_pose("lie")
	player.say("แดดดีจัง")
	hud.on_spot_changed(spot)     # its button gets up now

## ride a surfboard on the waves (rented for Game.SURF_SECS): out on the sea in front, back on the sand after
func go_surf() -> void:
	if player.lying or player.surfing or not Game.beach("surf"):
		return
	stop_fishing()
	target = null
	if not player.has_meta("stand_at"):
		player.set_meta("stand_at", player.position)
	player.position = Vector2(player.position.x, SURF_Y)
	player.surfing = true
	player.play_action("surf")
	_show_pose("surf")
	hud.on_spot_changed(spot)     # no button over the rider
	_island_timer(Game.beach_left("surf"), "surf")

## a drink at the beach bar: a sip, the glass over the head
func drink(id: String) -> void:
	if not Game.beach("drink", id):
		return
	_get_up()
	player.play_action("drink", 7.0 / Avatar.ACTION_FPS_OF["drink"])
	player.pop_item(Catalog.tex(S + "items/item_%s.png" % id))
	Net.emote("drink")

## people here see us lie down / surf right where we are (the spot first, so they do not glide off the pose)
func _show_pose(k: String) -> void:
	if Net.in_zone():
		Net.move(player.position.x, player.position.y, player.dir, false)
		Net.emote(k)

func _island_timer(secs: float, what: String) -> void:
	var gen := zone_gen
	await get_tree().create_timer(secs).timeout
	if gen == zone_gen and ((what == "lie" and player.lying) or (what == "surf" and player.surfing)):
		_get_up()

## off the lounger / out of the sea: back where they were standing
func _get_up() -> void:
	var was := player.lying or player.surfing
	player.lying = false
	player.surfing = false
	if player.has_meta("stand_at"):
		player.position = player.get_meta("stand_at")
		player.remove_meta("stand_at")
	if was and Net.in_zone():
		Net.emote("up")
	if was:
		hud.on_spot_changed(spot)     # the button says what getting back on costs now (free in the time paid for)

# ================================================================ fishing

var _bobber: Sprite2D
var _line: Line2D
var _rod: Sprite2D
## the rod held while fishing (generated, 48x48: cork grip and reel at the bottom left, tip at the top right): the
## grip in the hand at the side, the rod out over the water, the line hanging from its tip to the bobber
const ROD_GRIP := Vector2(12, 38)     # where the hand holds it, in the picture's own pixels
const ROD_TIP := Vector2(47, 1)
const ROD_HAND := Vector2(11, -12)    # the standing body's right hand, from the feet
const BOBBER_Y := 336.0                # out on the sea; never nearer the pier than BOBBER_Y_MIN
const BOBBER_Y_MIN := 312.0
var _bob_dip := 0.0
var _bob_x := 0.0                      # under the rod's tip

func start_fishing() -> bool:
	if fishing or not can_fish():
		return false
	if Game.count("rod") <= 0:
		hud.show_toast("ต้องมีเบ็ดก่อน ซื้อได้ที่ร้านเหยื่อ (เขตตกปลา)")
		return false
	if not Game.use_item("bait"):
		return false
	player.lying = false
	player.surfing = false
	Net.act("fish_cast", {"sea": zone == "island"})    # off the island's beach: the sea fish
	fishing = true
	target = null
	player.set_motion("south", false)
	# the rod in the hand, held out at the side over the water: to the left, away from the buttons at the bottom
	# right that would hide the bobber, but to the right at the left end of the pier (the line stays in the
	# picture); the bobber under its tip, the line from the tip down to the bobber
	var side := 1.0 if player.position.x - 56.0 < 0.0 else -1.0
	_rod = Sprite2D.new()
	_rod.texture = Catalog.tex(S + "fish/fish_rod_held.png")
	var half: Vector2 = _rod.texture.get_size() / 2.0 if _rod.texture else Vector2(24, 24)
	_rod.flip_h = side < 0.0
	_rod.position = Vector2((ROD_HAND.x - (ROD_GRIP.x - half.x)) * side, ROD_HAND.y - (ROD_GRIP.y - half.y))
	player.add_child(_rod)
	var tip := _rod.position + Vector2((ROD_TIP.x - half.x) * side, ROD_TIP.y - half.y)
	_bobber = Sprite2D.new()
	_bobber.texture = Catalog.tex(S + "fish/fish_bobber.png")
	_bob_x = player.position.x + tip.x
	_bobber.position = Vector2(_bob_x, BOBBER_Y)
	add_child(_bobber)
	_line = Line2D.new()
	var lt := Catalog.tex(S + "fish/fish_line.png")
	_line.texture = lt
	_line.texture_mode = Line2D.LINE_TEXTURE_TILE
	_line.width = lt.get_height()
	_line.points = [player.position + tip, _bobber.position + Vector2(0, -3)]
	add_child(_line)
	_bob_dip = 0.0
	_place_bobber()
	return true

## where the rod can be cast: anywhere on the fishing pier, and on the island at its fishing place by the pier
func can_fish() -> bool:
	if zone == "fishing":
		return true
	return zone == "island" and spot.size() > 1 and spot[1] == "sea_fish"

func bobber_bite(on: bool) -> void:
	_bob_dip = 4.0 if on else 0.0
	_place_bobber()

## the bobber floats out on the sea under the rod's tip (its dip is the bite), so it must not be under a button at
## the bottom of the screen: nearer the pier, or failing that cast a little towards the middle of the screen; the
## line goes from the tip to it
func _place_bobber() -> void:
	if not _bobber:
		return
	var inv := get_viewport().get_canvas_transform().affine_inverse()     # screen -> world
	var rects := []
	for c in [hud.bar, hud.action_box, hud.fish_box]:
		if c is Control and is_instance_valid(c) and c.is_visible_in_tree():
			rects.append(inv * ((c as Control).get_global_transform_with_canvas() * Rect2(Vector2.ZERO, (c as Control).size)))
	var mid: float = (inv * get_viewport().get_visible_rect().get_center()).x
	var step := 8.0 if mid > _bob_x else -8.0
	var x := _bob_x
	var y := -1.0
	for k in 9:
		y = _bobber_y_at(_bob_x + step * k, rects)
		if y >= 0.0:
			x = _bob_x + step * k
			break
	if y < 0.0:
		x = _bob_x
		y = BOBBER_Y_MIN
	_bobber.position = Vector2(x, y + _bob_dip)
	if _line and _line.get_point_count() > 1:     # the line goes down with it
		_line.set_point_position(1, _bobber.position + Vector2(0, -3))

## how far out a bobber at x floats with no button over it (rects: the buttons, in the world): BOBBER_Y, or lifted
## towards the pier; -1 if even by the pier one would be over it
func _bobber_y_at(x: float, rects: Array) -> float:
	var y := BOBBER_Y
	for i in 3:              # lifting it over one button can bring it under another
		var moved := false
		for r: Rect2 in rects:
			if r.position.x < x + 4.0 and r.end.x > x - 4.0 and r.position.y < y + 11.0 and r.end.y > y - 6.0:
				y = r.position.y - 11.0
				moved = true
		if not moved:
			break
	return y if y >= BOBBER_Y_MIN else -1.0

func stop_fishing() -> void:
	fishing = false
	if _bobber:
		_bobber.queue_free()
		_bobber = null
	if _line:
		_line.queue_free()
		_line = null
	if _rod:
		_rod.queue_free()
		_rod = null

# ================================================================ screen

## Portrait phone -> 360x640 base, landscape -> 640x360 base, scaled to fill the whole screen (no black bars)
## portrait or landscape layout: the player's choice, or the window's shape when set to auto
func is_portrait() -> bool:
	if Prefs.orientation != "auto":
		return Prefs.orientation == "portrait"
	var s := get_window().size
	return s.y > s.x

func _on_window_resized() -> void:
	_sharp_text.call_deferred()      # first in line, so whatever lays itself out after a resize measures the right letters
	var w := get_window()
	var portrait := is_portrait()
	w.content_scale_size = Vector2i(360, 640) if portrait else Vector2i(640, 360)
	# a chosen orientation that does not match the window keeps its shape with bars at the sides
	var matches := Prefs.orientation == "auto" or portrait == (w.size.y > w.size.x)
	w.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_EXPAND if matches else Window.CONTENT_SCALE_ASPECT_KEEP
	if Prefs.orientation != "auto" and OS.has_feature("mobile"):
		DisplayServer.screen_set_orientation(DisplayServer.SCREEN_SENSOR_PORTRAIT if portrait else DisplayServer.SCREEN_SENSOR_LANDSCAPE)
	# zoom: auto draws the world 2x in portrait so the street fills the tall screen (pixels stay square)
	var z := Prefs.zoom if Prefs.zoom > 0 else (2 if portrait else 1)
	cam.zoom = Vector2(z, z)
	if pinch_zoom > 0.0:
		_set_zoom(pinch_zoom)
	_fit_zoom()

## the letters are drawn at the screen's own size (the engine's font oversampling). Turning the phone changes the base
## size above in the middle of the engine's own resize: it then finishes with the size it had worked out before that, and
## every letter was drawn at about half size and blown up, blurry until the next resize. Setting the scale (to what it
## is already) once the resize is over makes the engine work it out again
func _sharp_text() -> void:
	var w := get_window()
	if w:
		w.content_scale_factor = w.content_scale_factor

# ================================================================ free zoom: two-finger pinch, mouse wheel, trackpad

const ZOOM_MAX := 4.0
var pinch_zoom := 0.0             # the zoom the player picked with their fingers (0 = the settings' zoom)
var _touches := {}                # finger index -> screen position
var _pinch_d0 := 0.0
var _pinch_z0 := 1.0
var pinching := false

## the farthest out you may zoom: the whole street height still fills the screen
func _zoom_min() -> float:
	# ... and the screen never shows more than the zone is wide (no repeated buildings, no empty sky)
	var vs := get_viewport().get_visible_rect().size
	return maxf(vs.y / 360.0, vs.x / float(world_w))

## after a resize or a zone change: keep the zoom inside what this zone allows
func _fit_zoom() -> void:
	if cam.zoom.x < _zoom_min():
		cam.zoom = Vector2(_zoom_min(), _zoom_min())

func _set_zoom(z: float) -> void:
	z = clampf(z, _zoom_min(), ZOOM_MAX)
	pinch_zoom = z
	cam.zoom = Vector2(z, z)

func _input(e: InputEvent) -> void:
	if not started:
		return
	if e is InputEventScreenTouch:
		if e.pressed:
			_touches[e.index] = e.position
		else:
			_touches.erase(e.index)
		if _touches.size() == 2:
			var pts: Array = _touches.values()
			_pinch_d0 = maxf(8.0, pts[0].distance_to(pts[1]))
			_pinch_z0 = cam.zoom.x
			pinching = true
			hud.joystick.release()       # the first finger was walking: stop, this is a zoom
		elif _touches.is_empty():
			pinching = false
	elif e is InputEventScreenDrag and _touches.has(e.index):
		_touches[e.index] = e.position
		if pinching and _touches.size() >= 2:
			var pts: Array = _touches.values()
			_set_zoom(_pinch_z0 * pts[0].distance_to(pts[1]) / _pinch_d0)
			get_viewport().set_input_as_handled()
	elif e is InputEventMagnifyGesture:
		_set_zoom(cam.zoom.x * e.factor)
	elif e is InputEventMouseButton and e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
		if hud.sheet.visible or hud.wardrobe.visible or hud.map_panel.visible or hud.boutique.visible:
			return   # the wheel scrolls lists in open windows
		_set_zoom(cam.zoom.x * (1.1 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 1.0 / 1.1))

# ================================================================ fainting (hunger 0)

func _on_faint_changed() -> void:
	player.fainted = Game.fainted
	if Game.fainted:
		stop_fishing()
		target = null
		hud.close_panels()
	if Net.ready_to_play:
		Net.update_hi(_net_hi())
		Net.look(_net_look())

## the ambulance drives in along the road, stops by the player, wakes them up and drives off
func call_ambulance() -> void:
	if not Game.fainted or _ambulance:
		return
	if not Game.can_pay("coins", Game.AMBULANCE_PRICE):
		hud.show_toast("เหรียญไม่พอเรียกรถพยาบาล (%d เหรียญ)" % Game.AMBULANCE_PRICE)
		Sfx.play("error")
		return
	_ambulance = Sprite2D.new()
	_ambulance.texture = Catalog.tex(S + "objects/obj_ambulance.png")
	_ambulance.centered = false
	_ambulance.offset = Vector2(-64, -70)
	var cam_r := cam.get_screen_center_position().x + 360.0
	_ambulance.position = Vector2(cam_r + 80, 350)
	_ambulance.z_index = 20
	add_child(_ambulance)
	Sfx.play("travel")
	# the wake-up is on this node's tween, so it happens even if the ambulance is gone by then; the ambulance
	# itself may be gone (the player went to another zone while it drove off)
	var amb := _ambulance
	var amb_id := amb.get_instance_id()
	var tw := create_tween()
	tw.tween_property(amb, "position:x", player.position.x + 40.0, 1.6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_interval(0.6)
	tw.tween_callback(func(): Game.revive("ambulance"))
	tw.tween_interval(0.5)
	tw.tween_property(amb, "position:x", player.position.x - 520.0, 1.6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_callback(func():
		var car := instance_from_id(amb_id)
		if car:
			car.queue_free()
		if is_instance_valid(_ambulance) and _ambulance.get_instance_id() == amb_id:
			_ambulance = null)

# ================================================================ online players

## the label over your own head: jail first, then the team, then last week's fashion title
func refresh_my_tag() -> void:
	var star := Game.star_rank()
	if zone == "jail" or serving:
		player.tag = "ผู้ต้องหา"
	elif Net.is_dev:
		player.tag = "ทีมงาน"
	elif star > 0:
		player.tag = STAR_TAGS[star - 1]
	else:
		player.tag = ""
	player.tag_outline = "#b07a12" if player.tag in STAR_TAGS else "#a8304a"

const STAR_TAGS := ["ดาวแฟชั่น อันดับ 1", "ดาวแฟชั่น อันดับ 2", "ดาวแฟชั่น อันดับ 3"]

## friends' names in mint (after the friend list is fetched again)
func _on_social_changed() -> void:
	var names: Array = Net.friend_names()
	for id in peers:
		peers[id].friend = peers[id].display_name in names

func _net_look() -> Dictionary:
	return {"sex": player.sex, "outfit": player.outfit, "name": player.display_name,
		"tint": maxi(0, Catalog.HAIR_TINTS.find(player.hair_tint)), "top_tint": maxi(0, Catalog.TOP_TINTS.find(player.top_tint)),
		"faint": Game.fainted, "bump": Game.bumps > 0}

func _net_hi() -> Dictionary:
	return {"x": player.position.x, "y": player.position.y, "dir": player.dir, "look": _net_look()}

## another device (or tab) of this account came into the zone: the people here go, and the game asks
func _on_net_replaced() -> void:
	for id in peers.keys():
		_remove_peer(id)
	hud.show_replaced()

func _on_peers_welcome(list: Array) -> void:
	for id in peers.keys():
		_remove_peer(id)
	for p in list:
		_on_peer_join(p)
	var here: Array = []
	for id in peers:
		if peers[id].friend:
			here.append(peers[id].display_name)
	if not here.is_empty():
		hud.show_toast("เพื่อนอยู่ที่นี่: " + ", ".join(here.slice(0, 3)) + (" และอีก %d คน" % (here.size() - 3) if here.size() > 3 else ""))

func _on_peer_join(p: Dictionary) -> void:
	var id := str(p.get("id", ""))
	if id == "" or id == Net.my_id:
		return
	# names are one per account: someone here with my name is an old connection of mine, never draw a second me
	if Net.account_name != "" and str(p.get("name", "")) == Net.account_name:
		return
	if peers.has(id):
		_remove_peer(id)
	var a := Avatar.new()
	world.add_child(a)
	a.set_meta("peer", id)
	a.position = Vector2(float(p.get("x", 330)), float(p.get("y", 262)))
	peers[id] = a
	_peer_target[id] = a.position
	_on_peer_look(id, p.get("look", {}))
	if bool(p.get("dev", false)):
		a.tag = "ทีมงาน"          # set by the server from the account, players cannot fake it
	elif int(p.get("star", 0)) in [1, 2, 3]:
		a.tag = STAR_TAGS[int(p.star) - 1]     # last week's fashion top 3 (from the server)
		a.tag_outline = "#b07a12"
	a.friend = str(p.get("name", "")) in Net.friend_names()
	# already sitting, lying on a lounger or out on the waves when we came: shown so at once, not standing
	if str(p.get("pose", "")) in ["sit", "lie", "surf"]:
		_on_peer_emo(id, str(p.pose))

func _on_peer_emo(id: String, k: String) -> void:
	if k == "love" and id == Net.my_id:     # someone liked our outfit: everyone here sees the hearts
		player.hearts()
		return
	if not peers.has(id):
		return
	if k == "love":
		peers[id].hearts()
		return
	if k == "wave":
		peers[id].play_action("wave", 1.4)
	elif k == "sit":
		peers[id].play_action("sit")
	elif k == "mine":
		peers[id].play_action("mine", 0.7)
	elif k in ["lie", "surf", "drink", "up"]:
		var a: Avatar = peers[id]
		a.position = _peer_target.get(id, a.position)     # at the lounger / out on the waves already
		a.set_motion(a.dir, false)
		a.lying = k == "lie"
		a.surfing = k == "surf"
		if k == "surf":
			a.play_action("surf")
		elif k == "drink":
			a.play_action("drink", 7.0 / Avatar.ACTION_FPS_OF["drink"])
	else:
		peers[id].show_fx(k)

func _on_peer_look(id: String, l: Dictionary) -> void:
	if not peers.has(id):
		return
	var a: Avatar = peers[id]
	var sx := "female" if str(l.get("sex", "male")) == "female" else "male"
	var o: Dictionary = l.get("outfit", {}) if typeof(l.get("outfit")) == TYPE_DICTIONARY else {}
	a.setup(sx, o if not o.is_empty() else Catalog.default_outfit(sx), str(l.get("name", "?")).substr(0, 16),
		Catalog.HAIR_TINTS[clampi(int(l.get("tint", 0)), 0, Catalog.HAIR_TINTS.size() - 1)],
		Catalog.TOP_TINTS[clampi(int(l.get("top_tint", 0)), 0, Catalog.TOP_TINTS.size() - 1)])
	a.fainted = bool(l.get("faint", false))
	a.lump = bool(l.get("bump", false))
	a.barefoot = zone == "island"

func _on_peer_move(id: String, x: float, y: float, dir: String, walking: bool) -> void:
	if not peers.has(id):
		return
	_peer_target[id] = Vector2(x, y)
	if not walking:
		peers[id].set_motion(dir, false)

func _remove_peer(id: String) -> void:
	if peers.has(id):
		peers[id].queue_free()
		peers.erase(id)
		_peer_target.erase(id)

## other players glide toward their last reported spot; we report ours about 8 times a second
func _update_peers(delta: float) -> void:
	for id in peers:
		var a: Avatar = peers[id]
		var t: Vector2 = _peer_target.get(id, a.position)
		var d := t - a.position
		if d.length() > 160.0:
			a.position = t
		elif d.length() > 1.5:
			a.position += d.normalized() * minf(d.length(), SPEED * 1.15 * delta)
			a.set_motion(_dir_of(d), true)
		elif a.walking:
			a.set_motion(a.dir, false)
	if not Net.in_zone():
		return
	_net_cd -= delta
	if _net_cd <= 0.0:
		_net_cd = 0.125
		Net.move(player.position.x, player.position.y, player.dir, player.walking)

## give food from the bag to a fainted player (online)
func feed_peer(a: Avatar, item: String) -> void:
	if not a.has_meta("peer") or not Game.is_food(item):
		return
	if Game.use_item(item, 1):
		Net.feed(a.get_meta("peer"), item, Game.ITEMS[item].food)
		player.say("เอานี่ไปกินนะ")
		a.fainted = false
