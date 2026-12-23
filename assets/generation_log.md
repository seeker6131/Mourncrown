# Generation log (PixelLab MCP)

Every generated asset with the tool, prompt and parameters used, so it can be regenerated in the same style.

Shared palette: `assets/palette.json` (40 colours, name "Mourncrown Bright 40").

---

## characters_male_proto_idle (style prototype, awaiting approval)

- Date: 2026-12-17
- Tool: `create_character_pro_flash`
- PixelLab character_id: `ef2b4f45-704f-48a7-998a-0e6050ffe600`
- Cost: 6 generations
- Parameters:
  - description: `cute chibi boy, big round head and small body (head about 40% of height), short messy dark brown hair, big friendly eyes, plain white t-shirt, blue jeans shorts, simple red sneakers, bright cheerful colors, clean 1px dark outline, game sprite`
  - name: `proto_male_basic`
  - view: `side`, n_directions: `8`, template_id: `mannequin`, seed: `1234`
  - width: `48`, height: `64` (PixelLab stored it on a 64x64 canvas)
  - palette: `assets/palette.json`, palette_name: `Mourncrown Bright 40`, max_colors: `40`
- Post-processing: `set_canvas_size(asset_id, 48, 64)` (free; only trims transparent margin, no scaling)
- Files: `characters_male_proto_idle_{south,west,north}.png`
- Note: the `east` rotation PixelLab returned also faces left, so it was not used; facing right = west flipped horizontally

---

## Prototype status

The style prototype was approved by the user on 2026-12-17. Every later piece uses the same palette and size, and copies the style from the prototype character.

Billing note: 1 generation costs about $0.0045 in credits (charged after the monthly quota runs out).

## characters_base_male (bare paperdoll base)

- Tool: `create_character_state(character_id=ef2b4f45-704f-48a7-998a-0e6050ffe600, edit_description="", paperdoll_base=true, state_name="Paperdoll", palette=assets/palette.json, palette_name="Mourncrown Bright 40")`
- PixelLab character_id: `52385f22-778a-4910-9c0d-d4c1f48ecc85`
- Cost: 10 (base) + ~26 (outfit split into items automatically)
- Files: `characters/characters_base_male_idle_{south,west,north}.png`

## characters_base_male_walk

- Tool: `animate_character(character_id=52385f22-…, template_animation_id="walking-6-frames", animation_name="walk", directions=["south","west","north"])` (mode skeleton-v3)
- animation_group_id: `d3e9b52b-dd76-4f84-8f2b-46bb3dd2dc25`
- Cost: 9 (3 per direction)
- PixelLab returns 64x64 frames; the centre 48x64 is cropped out (x 8..56) so it matches the idle rotation exactly
- Files: `characters/characters_base_male_walk_{south,west,north}.png` (6 frames x 48x64 in one row)
- Facing right = west flipped horizontally (the user chose 4 walk directions to save credits)

## outfit (swappable layers, character_equipment on the male base)

Items split from the prototype (take_apart, automatic): `hair_messy_brown`, `top_tshirt_white`, `bottom_shorts_jeans`, `shoes_sneakers_red`.

New items, made with `character_equipment(action="make_item")`, 6 generations each:

| file | slot | description |
|---|---|---|
| top_hoodie_yellow | top | a cozy pastel yellow hoodie with a small green leaf patch on the chest |
| bottom_cargo_brown | bottoms | long loose brown cargo pants rolled up at the ankles |
| hair_bowlcut | hair | fluffy rounded bowl cut hair with soft bangs |

Item ids: hoodie `6287036b-83e4-450c-a43b-ae238e35f638`, cargo `6945d40e-8ea6-4818-93e8-ce64d81f4827`, bowlcut `2a7cf9d7-a013-4b7e-97df-b2033257bf81`, split items `e4e70384-7d3d-436b-a169-55a42be78877:{hair,top,bottoms,shoes}:item`.
Hair colour can be changed for free with `character_equipment(action="recolour", item_id, colour)`.
Files: `outfit/<item>_idle_{south,west,north}.png` (idle only; the walk layers are waiting on dress_animation).
Layer order: base → bottom → shoes → top → hair → face fx.

## fx_face_* (expression overlays, south only)

- Tool: `edit_image_pro_flash(image_url=<base south rotation>, method="text", no_background=true, seed=77)`, 5 generations each
- angry: "change only the face: furious cartoon angry face, sharp slanted eyebrows, narrowed glaring glowing green eyes, gritted teeth, red cross-shaped anger vein mark on the forehead. keep body, pose, size and outline exactly the same"
- bump: "add only a big funny swollen pink-red bump sticking up from the top of the head with a small shine, dizzy swirly eyes, keep body, pose, size and outline exactly the same"
- nosebleed: "change only the face: funny cartoon nosebleed, two thin red blood streams running down from the nose, flushed red cheeks, wide embarrassed eyes, keep body, pose, size and outline exactly the same"
- Post-processing: compare against the base and keep only pixels that changed (y ≤ 36), snap them to the palette, and drop isolated stray pixels
- Files: `fx/fx_face_{angry,bump,nosebleed}_south.png` (48x64, laid over the character directly)

## fx_brawl_cloud_loop

- Step 1: `create_image_pro_flash(96x64, no_background=true, seed=99, palette, max_colors=24)`, description: "funny cartoon brawl fight cloud effect: a big round puffy white-grey dust cloud with cartoon fists and sneaker feet poking out of it, small yellow stars and white impact sparks flying around, comic chaos, cute bright pixel art game effect, 1px dark outline"
- Step 2: `animate_image(first_frame=step 1, last_frame=step 1, frame_count=8, seed=6)`, action: "cartoon brawl loop: the dust cloud bounces and churns, fists and sneakers jab in and out, yellow stars spin and twinkle around the cloud the whole time" (the first try without last_frame lost its stars and did not loop, so it was dropped)
- Post-processing: snap to the palette, set alpha to 0 or 255; use frames 0-7
- File: `fx/fx_brawl_cloud_loop.png` (8 frames x 96x64)

## characters_base_female (bare paperdoll base)

- Tool: `create_character_pro_flash`, 6 generations
- PixelLab character_id: `2eddd3ec-4acf-493d-ac7d-c74caf09fedd`
- description: `cute chibi girl, big round head and small body, same proportions and art style as the reference boy, big friendly eyes, bright cheerful colors, clean 1px dark outline, game sprite`
- view `side`, n_directions 8, template `mannequin`, seed 4321, 48x64, paperdoll_base=true, palette `assets/palette.json`, max_colors 40
- style_image: base64 of `characters_base_male_idle_south.png`, usage: "match this exact chibi body proportions, outline, shading and colours"
- PixelLab returned a 64x64 canvas; the centre 48x64 is cropped out (x 8..56)
- On this character the east rotation really does face right, so it is saved as its own file

## outfit on walk (dress_animation)

- Male: `character_equipment(character_id=52385f22-…, action="dress_animation", animation_group_id=d3e9b52b-…, item_ids=[all 7 items])` = 46 generations
- Female: `animate_character(character_id=2eddd3ec-…, template_animation_id="walking-6-frames", directions=[south,west,north])` = 9 (group `0636246d-37d7-4926-aa6e-2d29d9bb89e5`), then `dress_animation` with 3 items = 20
- Files: `outfit/<item>_walk_{south,west,north}.png` (6 frames x 48x64), from the `/mcp/characters/<id>/outfit` ZIP

## female items (make_item, 6 generations each)

| file | slot | description | item_id |
|---|---|---|---|
| hair_pigtails_brown | hair | long dark brown hair tied in two cute pigtails with small red hair ties | 5054a86b-6461-41ca-b927-7765a541bdae |
| top_blouse_pink | top | a pastel pink short-sleeve blouse with a round white collar | d32a93b8-7969-41fe-af0b-7be733793757 |
| bottom_skirt_blue | bottoms | a short pleated sky-blue skirt | a5e98e9b-3675-4f7b-8fe4-96ba3eca24f0 |

- The pigtails made PixelLab grow the female canvas to 68x68 (rotations) and 80x80 (walk). Every file was re-centred back to 48x64, with the feet at y=54 and the body's centre at x=24, the same as the male; the alpha pixel counts were checked and no file lost a pixel.
- The female idle files from the previous commit were replaced with ones aligned to the new canvas.

## Fixes (round 3)

- Female walk south: the left eye was smudged in frames 1 and 6. Fixed by copying the eye area (x 16..34, y 22..30) from frame 4, whose head sits at the same height. Free, done by hand.
- hair_pigtails_brown: the bangs had stray teal pixels (#2fa89a, #16463a) that landed on the eyes. Recoloured them to brown (#6a4630, #42291f).
- fx_face_bump_south: removed 19 bald-head skin pixels that covered the hair (y < 21).
- Female shoes: `make_item(slot="shoes", description="cute red mary jane shoes with white ankle socks")` = 6 generations, item `4756aa0c-fc28-44a8-9e78-f68aad2e710f`, then `dress_animation` on walk = 10
- Side-facing faces: `edit_image_pro_flash(image_url=<male base west rotation>, seed=77)`, 5 each × 3, using the same prompts as the front-facing ones with "side view facing left … in profile" added. Cut out with the same method → `fx/fx_face_{angry,bump,nosebleed}_west.png`. The face layers work on both the male and the female (the head sits in the same place).

## street (main street scene, 3 parallax layers)

Every piece uses `create_image_pro_flash`, palette, max_colors 32, seed 2024, style_image = the dressed male prototype (south). Afterwards it is snapped to the palette, alpha set to 0/255, and cropped to its bbox.

| file | size | no_background | description |
|---|---|---|---|
| street_far_skyline_tile | 192x128 → cut to 157x81 | yes | distant city skyline for a side-scrolling game background: a row of simple pale blue and lavender silhouettes of tall office towers and apartment blocks with tiny lit windows, soft and low contrast so it sits far behind the main street, flat front view, the buildings run off both the left and right edges, cute bright pixel art |
| street_ground_tile | 192x96 → 192x84 | no | side view street ground strip for a side-scrolling town game, flat front view: top part is a light beige-grey paved sidewalk with a simple brick tile pattern, then a grey curb line, then a dark grey asphalt road with a dashed white center lane line at the bottom, the pattern continues off the left and right edges, cute bright pixel art |
| street_obj_shop_clothes | 176x160 | yes | front view of a small cute two-storey clothing boutique … pastel pink walls, big glass display window with two mannequins … striped awning, hanger-shaped sign with no text … |
| street_obj_shop_hair | 176x160 | yes | front view of a small cute hair salon building … mint green walls … barber pole … scissors and comb shaped sign with no text … |
| street_obj_atm | 48x80 | yes | a standalone street ATM cash machine kiosk, front view, sky blue casing, small screen, keypad, card slot and a small canopy on top, no text |
| street_obj_bus_stop | 112x80 | yes | a city bus stop shelter, front view … curved glass roof, wooden bench, round bus stop sign with a simple bus icon and no text |

Making the ground tile seamless:
1. Wrap (offset) the image by 96 px, then `inpaint_image_pro_flash(mask x=64 y=12 w=64 h=84, seed=11)`, prompt: "continue the paved beige brick sidewalk, grey curb and dark asphalt road with dashed white lane line seamlessly across this area, plain pavement only, no lamp post, no planter, no objects" (6)
2. Remove the lamp post that got cut off at the top edge: `inpaint_image_pro_flash(mask x=32 y=0 w=36 h=48, seed=12)`, prompt: "plain beige brick paved sidewalk continuing the same brick pattern, white sky above, no lamp post, no objects" (6; my parsing broke so it was sent twice, 6 generations wasted)
3. Make the white strip at the top (y 0..11) transparent, then crop away 12 rows

The far skyline is cropped to its bbox, so the buildings touch both edges and tile side by side.
street_main_layer.png = a transparent 640 px wide strip with the 4 objects placed in it (positions in manifest `objects`); the edges are empty, so it tiles seamlessly.
Suggested placement in Godot (640x360 landscape): ground at y = 276 (the bottom of the screen), characters' feet on the sidewalk at y ≈ 290-300, skyline and buildings standing on the ground line, sky colour #a8e4ff.

## Wide plaza (round 4)

- An AI plaza tile (`create_image_pro_flash` 64x64, seed 31) came out with crooked grout lines and stray dots, so it was dropped
- `street_plaza_floor_tile.png` (64x48) was drawn by hand in code instead: 16x16 stones laid in a running bond, base #ffe0c8 with about 25% of stones in #f2ece8, grout #f6bfa0, a white highlight along the top edge of each stone, random seed 3. Seamless both ways
- `street_plaza_ground_tile.png` (192x147) = 3x2 plaza floor tiles (96 px tall) + rows 33..84 of the old ground tile (curb + road)

## Maps

`create_image_pro_flash` 256x256, no_background=false, palette, max_colors 32, seed 2024, style anchor = the prototype character, 9 each.
- v1 (dropped, the user said it had too much forest and mountain and should be a metropolis): fantasy island / small town
- map_country (v2): "cute pixel art overview map of a modern fictional country seen from above, mostly urban: a huge bright metropolis in the centre packed with tall glass skyscrapers, office towers, a big TV tower and neon colourful rooftops, wide highways and a ring road around it, four smaller modern cities around it with apartment blocks and shops, connected by grey highways and a railway line, a harbour city with container port and ferries on the east coast, a beach resort town on the south coast, only small parks and a little green between cities, blue sea around the coast, no castles, no medieval buildings, no text, no labels, cheerful bright game world map"
- map_city (v2): "cute pixel art top-down map of a busy modern metropolis district for a social game, seen from above: a dense downtown in the middle with tall glass skyscrapers, colourful shopping malls and a big open plaza with a fountain, a luxury VIP district of shiny towers and a rooftop helipad on the right, a green public park with a pond on the left, a lake with a wooden fishing pier in the top right, apartment towers and townhouses in the top left, a bus terminal and train station in the bottom left, a city farm with neat crop fields and greenhouses in the bottom right, wide grey avenues with crosswalks and cars connecting every district, a canal crossing the city with bridges, no text, no labels, bright cheerful game map"
- Clickable spots for every zone and city: `assets/map_zones.json` (rect = x,y,w,h in 256 px map coordinates). Names are drawn as text in Godot, not baked into the image.

## UI kit

- `create_ui_asset(256x256, palette, style_image = the clothes shop + the prototype character, seed 8, name "mourncrown_ui_kit")` = 10 generations
- description: "cute bright pastel game UI kit for a cozy social town game: cream panels with soft pink and mint trim, rounded chunky shapes, 1px dark plum outline, round icon buttons with simple clear pictograms, no text"
- pieces: window, 2 long buttons, speech bubble, name tag, bar, 10 round icons (coin, gold bar, chat, friends, bag, map, shop, emote, settings, close)
- `update_ui_asset(split=true)` → 16 elements
- `create_ui_states(pressed)` = 25 generations → **not used**: it came out the wrong size and changed the art (the coin warped, the bag gained a $), with white fringes
- Replaced with free, code-made pressed states: the face inside the outline is shifted down 1 px with the original colours. Godot should modulate it to 0.85 while pressed
- The icons are 46x46 (round button plus a frame), not 32x32 as the spec said; the pictogram inside is about 26-30 px

## Big outfit batch (36 pieces, make_item 6 generations each)

All of these use `character_equipment(action="make_item")` on the paperdoll base: they turn in all 8 directions and there are idle files for south/west/north (the female also has east).
**They have no walk layers yet**: putting them on walk (`dress_animation`) costs 142 generations (male) + 150 (female), and the credit ran out ($0.68 left).
Actual cost: the 36 pieces took $1.82 → about $0.0084 per generation (more than the earlier ~$0.0045 estimate).

| file | sex | slot | description | item_id |
|---|---|---|---|---|
| top_biker_black | male | top | a black leather biker jacket over a white t-shirt | 8de83add-12db-44fa-b412-a577f4684f6c |
| top_flannel_red | male | top | a red and black plaid flannel shirt | d1a3c8b6-c207-4e39-9e5e-3858822b575b |
| top_blazer_navy | male | top | a navy blue school blazer with a white shirt and red tie | 422ad31c-14bd-4d41-b8ef-4e7aa3a78b44 |
| top_varsity_white | male | top | a white varsity jacket with blue sleeves | 64c2ff5e-3c79-40b1-9ed5-8d97478d2147 |
| top_hoodie_camo | male | top | a green camo hoodie | 85ad88df-28d8-4b0b-b884-b8722b9e4aa1 |
| top_sweater_lavender | male | top | a pastel lavender oversized knit sweater | eee13926-8e3b-46b5-88e9-2dcefaf169ca |
| top_hawaii_orange | male | top | an orange hawaiian shirt with white flowers | 89142877-9ff8-4613-8910-06da2ec03a17 |
| top_tuxedo_black | male | top | a black tuxedo jacket with a white shirt and bow tie | 0e9852d5-38aa-4e21-b5e1-6d67433007fc |
| bottom_jeans_black | male | bottoms | black skinny jeans | 7bbf31e3-65c0-458c-a652-28ecccc3dbaf |
| bottom_chino_khaki | male | bottoms | khaki chino pants | d5db97dd-1ea1-4c1f-b0b2-2f4c3832c6b6 |
| bottom_jogger_pink | female | bottoms | pink jogger sweatpants | 9559d378-6922-4ff4-9c6f-2227651bbb98 |
| bottom_plaid_brown | female | bottoms | a brown plaid mini skirt | 4df17f53-357b-4b27-94d1-88b02bdd0a7a |
| hair_long_black | female | hair | long straight black hair with blunt bangs | 82d46d97-146d-47b5-ac68-9b0117a09357 |
| hair_bob_pink | female | hair | a short pastel pink bob | 92554906-52f1-4967-b1d2-ac1aac61b1ed |
| hair_ponytail_blonde | female | hair | a high blonde ponytail | b09f1c53-eed9-42fd-9500-88342a956e07 |
| bottom_jogger_grey | male | bottoms | grey jogger sweatpants | 562954db-18c2-4fc4-ad3b-b2faea2d97dd |
| bottom_jeans_ripped | male | bottoms | light blue ripped jeans | 00aec5db-3e34-4117-a0a2-9b023786b787 |
| bottom_suit_black | male | bottoms | black formal suit trousers | 0d3ab9e3-dd6b-4998-b82c-17a61e6856e3 |
| hair_spiky_blonde | male | hair | spiky golden blonde hair | 1750a384-5cbe-4287-8dfb-e68d5dd4c1ba |
| hair_slick_black | male | hair | neat slicked back black hair | e86608fc-256c-41d4-865c-e6a67d0b39b5 |
| hair_silver_emo | male | hair | messy silver white hair covering one eye | 43a67089-6403-4132-b968-6c440de16b1a |
| shoes_sneakers_white | male | shoes | white chunky sneakers | 831341b8-c368-49db-8312-23988e0d9e9b |
| shoes_dress_black | male | shoes | black shiny leather dress shoes | 45ead463-9ad1-401a-87c1-8b927d4ceb71 |
| top_sailor_white | female | top | a white sailor school uniform top with a red ribbon | c44687e4-966b-4099-b0a4-0ae2916e6d4f |
| top_sundress_yellow | female | top | a yellow summer sundress with small white flowers | 137ba787-b377-4cde-b70a-d3f9a092d213 |
| top_crophoodie_black | female | top | a black cropped hoodie | e67dbd9e-5e53-4daf-b2c5-8d3c0e9bafe4 |
| top_cardigan_lavender | female | top | a lavender knit cardigan over a white blouse | 077500f7-c5d2-4fc0-b65c-8369e08c053d |
| top_eveningdress_red | female | top | an elegant red evening dress | ed95fbc9-b65e-425a-992b-cbb8830c8877 |
| top_denimjacket | female | top | a denim jacket over a striped t-shirt | dbe16d90-b4ad-44df-9918-3568c09a7a5d |
| top_frilly_pink | female | top | a pink frilly dress with lace and a bow | 779a353a-ecff-4bc7-b9e6-bc236408ba1f |
| bottom_skirt_black | female | bottoms | a black pleated school skirt | db2a3ac9-2456-42ae-a3a8-f062a44f50b1 |
| bottom_jeans_blue | female | bottoms | high-waisted blue jeans | 2ade7817-2bff-463a-9b8a-1e3240b27c28 |
| bottom_tennis_white | female | bottoms | a white tennis skirt | ebb826fc-263e-47ea-81c2-8e4e67c17453 |
| shoes_sneakers_white_f | female | shoes | white sneakers | 510da74a-7757-44aa-bc36-3cd13a63a743 |
| shoes_boots_black | female | shoes | black knee-high boots | 02814792-cb4a-4d2e-8627-51e6d1b1c94b |
| shoes_flats_pink | female | shoes | pink ballet flats | 64b310dd-a246-4b02-a3dc-1fce683e1efb |

## ภาพชั่วคราววาดด้วยโค้ด (ไม่ใช้เครดิต)

เครดิต PixelLab เหลือไม่พอ จึงวาดภาพของระบบใหม่ด้วย `tools/gen_placeholder_art.py` (Pillow) ใช้สีจาก `assets/palette.json` ทุกพิกเซล และมีเส้นขอบเข้ม 1 px
- `farm/`: แปลงดิน (แห้ง/เปียก/ล็อก), ผัก 4 ชนิด x 5 ระยะ (เมล็ด, งอก, โต, พร้อมเก็บ, เหี่ยว), แมลง, สารพิษ, หยดน้ำ, รั้ว, คราบสกปรก
- `animals/`: ไก่ หมู วัว สุนัข ท่าเดิน 2 เฟรม หันซ้าย
- `fish/`: ปลา 5 ชนิด + รองเท้าเก่า + ทุ่นตกปลา
- `items/`: ไอคอน 16x16 ของในกระเป๋าทั้งหมด
- `zones/`: พื้นและฉากหลังของสวนสาธารณะ ท่าเรือตกปลา ฟาร์ม ย่าน VIP ชานเมือง และห้องกรง (+ ลูกกรง)

ทุกชิ้นติดป้าย `"placeholder": true` ใน manifest เมื่อมีเครดิตแล้วให้เจนด้วย PixelLab ขนาดเท่าเดิมมาแทนได้เลย โค้ดไม่ต้องแก้

## รอบเจนด้วย create_image_pixen (1 generation ต่อภาพ)

เครดิตก่อนเริ่ม $0.68 ใช้ไปประมาณ $0.56 สำหรับ 84 ภาพ (~$0.0067 ต่อภาพ)
- รอบแรก 63 ภาพ: สัตว์ 4, ผัก (เมล็ด, งอก, โต/พร้อมเก็บ x4 ชนิด), ไอคอนของ 27, ของในฉาก 21 (ต้นไม้ ม้านั่ง โคมไฟ ซุ้มหวย โต๊ะ OX พุ่มไม้ โรงนา ไซโล เรือนกระจก แผงผัก ร้านเหยื่อ เรือใบ บูติก VIP ต้นปาล์ม เชือกกั้น บ้าน 3 หลัง ป้าย หน้าต่างกรง นาฬิกา)
- ภาพเสีย 17 ภาพ (ไอคอนเล็กกลายเป็นตัวการ์ตูน, โคมไฟ/หน้าต่างกรง/เชือกกั้นมีคนติดมา, ร้านเหยื่อเป็นเกาะ, แปลงดินลายแปลก) เจนใหม่ด้วยคำสั่ง "single object only, no people, no characters, no face" ได้ครบ
- แปลงดิน 1 ภาพ (48x32) ทำเป็นแห้ง/เปียก/ล็อกด้วยโค้ด
- พื้นฉาก 3 ภาพ (640x148): ฟาร์มและท่าเรือใช้ได้ สวนสาธารณะเลย์เอาต์ไม่ตรง (ไม่ได้ใช้ เก็บไว้ใน `_src_pixen/ground_park_unused.png`)
- ภาพดิบอยู่ที่ `assets/sprites/_src_pixen/` พร้อม job id ใน `pixen_job_ids.json` แปลงเป็นภาพเกมด้วย `tools/build_pixen_art.py` (ล็อกสีตามพาเลตต์, ตัดขอบ, ทำชีต, ประกอบฉาก 640x118)
- ไก่ หมู สุนัข ย่อลงครึ่งหนึ่งให้สัดส่วนเข้ากับคน ผักเหี่ยวทำจากภาพ "โต" เปลี่ยนสีเป็นเหลืองน้ำตาล
- ยังเป็นภาพวาดด้วยโค้ด: พื้นสวน/VIP/ชานเมือง/ห้องกรง, ลูกกรง, แมลง, สารพิษ, หยดน้ำ, รั้วคอก, ทุ่นตกปลา

## รอบเติมเครดิต (2026-12-17)

- **ชุดใส่ท่าเดิน** `dress_animation` บนกลุ่ม walk: ชาย 18 ชิ้น (job 375cdf12, 142 gens), หญิง 18 ชิ้น (job a3c7f73e, 150 gens)
  - ส่งออกด้วย export_items.py → `outfit/<ชิ้น>_walk_{south,west,north}.png` (6 เฟรม 48x64)
  - ตรวจครบทุกไฟล์: ไม่มีเฟรมว่าง ไม่มีพิกเซลหลุดกรอบ
- **ท่าพื้นฐานตัวเปล่า** (ยังไม่ได้ใส่ในเกม เพราะชุดยังไม่ได้ใส่บนท่าพวกนี้):
  - idle (breathing-idle 3 ทิศ 4 เฟรม): ใช้ได้ทั้ง 2 เพศ
  - wave (v3 หันหน้า 6 เฟรม): ใช้ได้ทั้ง 2 เพศ
  - sit (v3 หน้า+ข้าง 4 เฟรม):
    - หญิง: พอใช้ได้
    - ชาย: **เสีย** (หน้าไม่นั่ง ส่วนข้างล้มลงนอน) → เจนใหม่เป็น sit2 ด้านข้างได้ท่านั่งยองๆ พอใช้ แต่ด้านหน้ายังยืนอยู่ **ยังไม่ผ่าน**
- **pixen ของแต่ง** 14 ชิ้น:
  - ใช้ได้: รั้ว ทุ่น และแมลงศัตรูพืช
  - เสีย (ไม่ใช้):
    - หยดน้ำ สารพิษ และคราบดิน ออกมาเป็นตัวการ์ตูน
    - ลูกกรงมีตัวการ์ตูนอยู่ข้างใน
    - texture พื้นทั้ง 7 ลายรกเกินไป ไม่เข้ากับพื้นเมือง
  - ชิ้นที่เสียวาดแทนด้วย `tools/build_extra_art.py` (ไม่ใช้เครดิต): หยดน้ำ สารพิษ คราบดิน ลูกกรง และพื้นสวน/VIP/ชานเมือง/คุก (ใส่แสงเงา ใบหญ้า ดอกไม้ รอยร้าว)
- placeholder เหลือชิ้นเดียว: `item_fishing_rod`

## รอบฉากหน้าตรง + ของแต่ง + ฟองแชท (2026-12-17 ต่อ)

- **กฎใหม่จากผู้ใช้**: ฉากและของตกแต่งต้องเป็น 2D หน้าตรงเท่านั้น (ห้ามเฉียง/2.5D/ไอโซ) และห้ามมีภาพที่วาดด้วยโค้ดในเกม
  - ภาพที่เคยวาดด้วยโค้ด (หยดน้ำ สารพิษ คราบดิน ลูกกรง พื้นฉาก จอยสติ๊ก เบ็ด) เจนใหม่ด้วย pixen ทั้งหมด `tools/build_extra_art.py` เหลือแค่ตัด/คัดลอก
  - UI ที่เคยเป็น StyleBoxFlat เปลี่ยนเป็นภาพ UI ที่เจนแล้วทั้งหมด
- **ฉาก** (`tools/build_scenes.py`, ภาพดิบใน `_src_pixen/scene/`):
  - ชั้นความลึก: ตึกไกล (0.3) → แถวกลาง b_* (0.6) → แถวหลัก m_* → พื้น g_* → ของหน้าฟุตบาท f_* (ทับตัวละคร)
  - สเกล: ตัวละคร 64, ประตู ≥64, ตึก 1 ชั้น ~150, 2 ชั้น ~180, โคมไฟ ~96
  - เจนซ้ำเพราะเฉียง/มีหลังคาด้านบน: ร้านเสื้อผ้า ATM ป้ายรถเมล์ ร้านหวย โต๊ะ OX(2 รอบ) เรือนกระจก แผงผัก เรือใบ ม้านั่ง พุ่มไม้ ร้านเพชร ต้นไม้ริมทาง ถังไม้ กระถาง รั้วพุ่ม
  - ไม่ใช้: เนินเขา (เสีย 2 รอบ), m_greenhouse ใหม่ (เฉียง; ใช้เวอร์ชันหน้าตรงเดิม), พื้นเมือง/ชานเมืองที่เจนใหม่ (ออกมาเหมือนกำแพง → ใช้วิธีซ้อนแถวฟุตบาทเดิมให้กว้างขึ้น)
  - เรือ: เดิมลอยบนรั้ว → เจนแถบทะเลไม่มีเสา แล้ววางเรือลงน้ำ
- **ของแต่ง** 24 ชิ้น (หมวก แว่น ผ้าคลุม ปีก; ชาย 12 หญิง 12) `make_item` 6 gens/ชิ้น + `dress_animation` ท่าเดิน (53 + 52 gens)
- **ฟองแชท** 10 แบบ + อนุภาคฟุ้งฟิ้ง 10 แบบ (`tools/build_bubbles.py` → `assets/bubbles.json`)
- **ตกปลา**: เบ็ด (pixen) ถือติดตัวละคร, สายเบ็ด, แถบมิเตอร์/โซน/ตัวชี้ (pixen), ปลากระโดด `animate_image` 64x64 9 เฟรม (job c6ced41c) → `fish/fish_jump.png`
- **เสียง**: ยังไม่มี — `create_sound_effect` ต้องใช้ tier 2, Kenney บล็อกการดาวน์โหลดอัตโนมัติ (403)

## เสียง (2026-12-17)

- PixelLab ทำเสียงไม่ได้ (ต้องใช้ Tier 2) และ kenney.nl บล็อกการดาวน์โหลดอัตโนมัติ (403)
- ใช้แพ็กเสียง CC0 2 ชุดจาก npm แทน 26 เสียง (ดู `assets/audio/CREDITS.md`)
- ระบบเสียงอยู่ที่ `scripts/sfx.gd` (autoload `Sfx`):
  - ทุกปุ่มมีเสียงกดอัตโนมัติ
  - เปิด/ปิดเสียงและปรับความดังได้ในหน้าตั้งค่า

## รอบบัตรประชาชน / คุก / ฉากตกปลา (2026-12-17)

- **บัตรประชาชนในเกม**: เจน 3 ครั้ง ใช้ภาพที่ 3 (`ui_id_card_normal`, job d0ac4282, 114x78 แสดงขยาย 2 เท่า)
  - ภาพที่ 1: ขอบล่างของบัตรขาด
  - ภาพที่ 2: ไม่มีเส้นขอบ และขอบซ้ายขวาขาด
- **ขยะสำหรับบำเพ็ญประโยชน์**: เจน 4 ครั้ง ได้ กระดาษ ขวด กระป๋อง
  - กระป๋องรอบแรกออกมาเป็นตัวการ์ตูนมีหน้า เลยเจนใหม่
- **แถบสีแดงสำหรับความก้าวร้าว**: เจน 2 ครั้ง (ครั้งแรกขนาดไม่ผ่านเงื่อนไข ระบบไม่คิดเครดิต)
  - ปลายขวาของภาพเป็นสีเข้ม เลยประกอบใหม่จากพิกเซลของภาพเอง: ส่วนกลาง + ปลายซ้ายกลับด้าน
- **ภาพย่อแมพ** (`ui/zone_thumbs`): ประกอบจากชั้นฉากเดิมของแต่ละแมพแล้วย่อ ด้วย `tools/build_thumbs.py` (ไม่ใช้เครดิต)
- **ร้านเหยื่อ**: ภาพเดิมมีของเล็กๆ หลุดอยู่ใต้ตัวร้าน ทำให้ร้านลอยอยู่บนทะเล
  - เพิ่มขั้นตอนตัดเศษใต้ภาพใน build_scenes
  - เจนร้านใหม่หน้าตรง สูงขึ้น ประตูสูงกว่าตัวละคร (job 1495bd01)
- **เรือนกระจก** เจนใหม่หน้าตรง (job 74115dd6)

## ท่าเดินใหม่ 8 เฟรม (แก้ขาไม่ขยับตอนเดินหน้า/หลัง) — 2026-12-17

- ปัญหาเดิม: `walking-6-frames` ท่าเดินหันหน้า/หลังขาขยับแค่ 1–2 px, ท่าข้างขาเป็นก้อน แขนแทบไม่แกว่ง
- ลอง 2 แบบบนตัวชาย (south/north/west):
  - `template_action="walking"` (pixminimax) = 3 gens → **ไม่ใช้**: เท้าด้านข้างเป็นสีน้ำตาลเข้มผิดสี
  - `template_animation_id="walking-8-frames"`, `motion_adjustments={stride:1.5, arm_swing:1.5}` (skeleton-v3) = 9 gens → **ใช้** ก้าวขาชัดทุกทิศ แขนแกว่ง
- หญิง: แบบเดียวกัน = 9 gens (group `27b6bac2-8f35-4f5a-b1d9-83148454c90d`); ชาย group `4fbef81c-c462-4e83-a9de-7acb0382ba26`
- ใส่ชุดทุกชิ้นบนท่าใหม่ `character_equipment(action="dress_animation")`: ชาย 33 ชิ้น 242 gens (job 519230d1), หญิง 34 ชิ้น 265 gens (job c13e766f)
  - ตกหล่น: ชุดเริ่มต้นชาย 4 ชิ้น (item id แบบ `e4e70384-…:<slot>:item` สคริปต์ดึงรายชื่อไม่เจอ) → เพิ่มอีก 33 gens; หญิง `hair_bob_pink`, `glasses_round_gold` ไม่ได้ลง → สั่งใหม่ 0 gens (คัดลอก layer)
- ส่งออก: `outfit/<ชิ้น>_walk_{south,north,west}.png` และ `characters/characters_base_<เพศ>_walk_*.png` = 8 เฟรม x 48x64, เท้าที่ y=54 กลาง x=24, ไม่มีพิกเซลหลุด
- เฟรมเสียที่แก้มือ (ฟรี, ทำทั้งตัวและทุกชิ้นชุดให้ตรงกัน):
  - ชาย south เฟรม 2: หัวหด มีจุดดำบนหัว → ใช้เฟรม 6 กลับซ้ายขวาแทน
  - หญิง south เฟรม 6: รอยดำเลอะที่แขน → ใช้เฟรม 2 กลับซ้ายขวาแทน
  - เหลือ: ชาย south เฟรม 5–6 มีจุดเล็กคล้ายคิ้วบนหัว (ชุดผม/หมวกบังเกือบทุกชุด)
- เกม: `WALK_FPS` 10 → 13 ให้รอบก้าวเร็วเท่าเดิม
- รวมรอบนี้ ~554 gens (≈ $2.5 จากเครดิต)

## ฉากหลังใหม่ทุกแมพ (ภาพเดียวทั้งแถว หน้าตรง) — 2026-12-17

- ปัญหาเดิม: แถวอาคารเป็นชิ้นๆ วางเรียงกัน ดูไม่ต่อเนื่อง ขนาดไม่เข้ากัน ผู้ใช้บอก "ฉากกระจอก ดูไม่ออก เลย์เอาต์แปลก"
- ลองแบบ (ไม่ใช้):
  - ฉากเต็มจอ 640x360 / 640x256 = พื้นเป็นมุมมองจากด้านบน มีแถบดำ
  - แถว 640x216 = มีโครงเวทีละคร ตัวอักษรมั่ว ก้อนดำ (z_*, z2_*, scn_*, imm2/3, plaza2/3 ≈ 24 gens)
- แบบที่ใช้: `create_image_pixen` 320x216 ทีละครึ่ง (seed 41) แล้ววางต่อกัน — ได้หน้าตรงจริง ไม่มีตัวอักษร ประตูใหญ่
  - ครึ่งละ 1 gen: ใจกลางเมือง สวน ตกปลา ฟาร์ม VIP ชานเมือง ห้องกรง ตม. = 2 ครึ่ง, ลานกลางเมือง = 4 ครึ่ง (กว้าง 1280) → 20 gens
  - job id อยู่ใน `_src_pixen/scene` (ไฟล์ `bd_<แมพ>_<a-d>.png`), ภาพต้นฉบับ `h_*` ไม่ได้แก้ยกเว้น ตม.
- ตม.: ภาพมีธงเล็กบนหลังคา 2 ผืน (ผู้ใช้สั่งไม่เอาธง) → ลบออกโดยคัดลอกพิกเซลท้องฟ้าข้างๆ มาแทน (ไม่ได้วาดใหม่)
  - ข้อสังเกต: ครึ่งขวา ตรงที่ลบธงเมฆแบนลงเล็กน้อย
- ห้องกรง: 2 ครึ่งแสงไม่เท่ากัน รอยต่อกลางจอเห็นได้
- ชั้น mid (ตึกไกล/แนวต้นไม้) และ skyline ไกลถูกเอาออก เพราะฉากใหม่มีท้องฟ้าในตัว
- ภาพย่อแมพทำใหม่ด้วย `tools/build_thumbs.py` (เพิ่ม ตม. และลานกลางเมือง)

## ปุ่มตกปลา ปุ่มเต็มจอ คลื่นทะเล — 2026-12-18

- ปุ่มตกปลา 3 ปุ่ม (โยนเบ็ด / ดึง / ขายปลา): `create_image_pixen` 176x64 ภาพเดียว 1 gen (job 135257a6) ตัดเป็น `ui_fish_cast/pull/sell_normal.png` 47x47
- ปุ่มเต็มจอ `ui_icon_fullscreen_normal/pressed.png` 46x46: pixen 48x48 2 ครั้ง (ครั้งแรก 0f7089b7 เป็นสี่เหลี่ยมเฉยๆ ดูไม่ออก ไม่ใช้, ครั้งที่สอง fdca2575 ใช้)
- คลื่น `fish/sea_wave.png` 9 เฟรม 64x32: pixen ภาพยอดคลื่น (ab75700a) + `animate_image` 8 เฟรม ล็อกเฟรมสุดท้ายเท่าเฟรมแรกให้วนได้ (1b5ec5ed) = 2 gens
  - เปลี่ยนสีเขียวอมฟ้าเป็นโทนน้ำทะเลของฉากตกปลา (ไล่ตามความสว่าง ฟองสีขาวไม่แตะ) ไม่ได้วาดเพิ่ม
- น้ำทะเลใต้สะพานขยับ: `zones/zone_fishing_water.png` = ตัดแถวน้ำจากภาพพื้นที่เจนไว้ (ตัดเสาออกให้โปร่งใส) + shader `water.gdshader` เลื่อนพิกเซลเดิมทีละแถวซ้ายขวา 1-2 px
- เสียงคลื่น `sfx_waves`, `sfx_waves2`: earshot (MIT) จาก npm `@storytype/sounds-earshot` — PixelLab ทำเสียงไม่ได้ในแพ็กเกจนี้ (ต้อง tier 2)
- ฟองแชท: เพิ่ม `tip` (ตำแหน่งปลายแหลม) ใน `bubbles.json` คำนวณจากภาพ ฟองปกติขยายขอบซ้าย 9-slice เป็น 30 ไม่ให้หางถูกยืด

## ปกเปิดเกม หน้าล็อกอิน หน้าโหลด (ภาพจาก GPT ที่ผู้ใช้เจนมา) — 2026-12-18

- ผู้ใช้เจนเองด้วย GPT จากพรอมต์ที่ให้ไป 3 ภาพ ขนาด 1672x941: ปก (มีโลโก้ City Life), ลานน้ำพุ (ไม่มีตัวอักษร), ชิ้นส่วนแถบโหลด (พื้นโปร่งใส)
- ปก → `server/web/load_land.webp` 1280x720 และ `load_port.webp` 720x1560
  - แนวตั้ง: ตัดช่วง x 545-1130 (โลโก้ครบ + เด็ก 3 คนกลาง) แล้วต่อท้องฟ้าด้านบนโดยคัดลอกแถวบนสุดของภาพลงมา 327 แถว ไม่ได้วาดเพิ่ม
- ลานน้ำพุ → `assets/sprites/ui/title/login_land.png` 1280x720 และ `login_port.png` 720x1280 (ตัดกลาง x 571-1100)
- แถบโหลด → `server/web/load_frame/fill/runner/heart.png` ตัดแยกชิ้น ตั้งค่าโปร่งใสเป็น 0/255 ลบขอบสีแดง/เขียวที่ติดมา 8 พิกเซล ย่อด้วย Lanczos
- ลองตัดโลโก้แยกออกจากปกอัตโนมัติ: ตัวอักษรหายเป็นช่องๆ ไม่ได้ใช้
- ภาพเหล่านี้ไม่ใช่พิกเซลจริง (ขยายมาแล้ว) จึงแสดงแบบเกลี่ยเรียบ (linear) ไม่ใช่ nearest

## หน้าโหลดใหม่ "Life City" และโลโก้ (ภาพจาก GPT ที่ผู้ใช้เจนมา) — 2026-12-20

- ผู้ใช้เจนเองจากพรอมต์ที่ให้ไป 3 ภาพ: ปกแนวตั้ง 941x1672 และปกแนวนอน 1672x941 (มีโลโก้ Life City ทั้งสองภาพ)
  กับโลโก้อย่างเดียวบนพื้นบานเย็น 1672x941 (แทนปก City Life ชื่อเก่า)
- ตรวจทุกภาพก่อนใช้: สะกด Life City ถูก ไม่มีตัวอักษรอื่น (ป้ายร้านเป็นไอคอน) มือ เท้า ปีก เบ็ดไม่เพี้ยน ไม่มีธง
- ปกแนวนอน → `server/web/load_land.webp` ขนาดเดิม 1672x941 (webp q86) ปกแนวตั้ง → `load_port.webp` 941x1672 ไม่ได้ต่อเติม
- ขอบข้างสำหรับจอที่กว้างกว่าภาพ (มือถือแนวนอน แท็บเล็ตแนวตั้ง) → `load_land_bg.webp` 96x54 และ `load_port_bg.webp` 54x96
  = ภาพเดียวกันย่อ เบลอ และหรี่ลง 14% (ไม่ได้วาดเพิ่ม) หน้าเว็บโชว์ภาพเต็มทับขอบเบลอนี้
- โลโก้ → `assets/sprites/ui/title/logo.png` 720x201: ลบพื้นบานเย็นตามระยะสี (โปร่งใสเมื่อห่างจากบานเย็นไม่ถึง 30 ทึบเมื่อเกิน 110)
  ถอดสีบานเย็นที่ผสมอยู่ตามขอบออก ตัดพิกเซลหลง 1 จุด ย่อด้วย Lanczos แบบ premultiplied
  ใช้แทนข้อความ "Life City" บนหน้าเริ่มเกม
- ภาพเหล่านี้ไม่ใช่พิกเซลจริง (ขยายมาแล้ว) จึงแสดงแบบเกลี่ยเรียบ (linear)
- รูปแชร์ลิงก์ `server/web/og.jpg` 1200x630: ปกแนวนอนเต็มความกว้าง (ตัดพื้นด้านล่างออก 45 px ไม่แตะโลโก้)
  + ป้าย "CBT 25 ธ.ค. 2026 · lifecityth.com" จากแม่แบบ `tools/og/og.html` (สร้างใหม่: `node tools/og/render.js`)
  ลิงก์รูปใน og:image เปลี่ยนเป็น `og.jpg?v=20261220` ให้ LINE/Facebook ดึงรูปใหม่

## อาหารร้านค้า (ลานกลางเมือง)
- `items/item_food_*.png` 13 ชิ้น (ลูกอม ขนมปัง กล้วยทอด ลูกชิ้นปิ้ง ชานมไข่มุก ไอศกรีม ครัวซองต์ หมูปิ้งข้าวเหนียว ข้าวมันไก่ ผัดไทย เค้ก พิซซ่า สเต๊ก) เจนจาก PixelLab ขนาด 32x32 ตัดขอบโปร่งแสงให้เป็น 0/255 และจัดกลาง
- ไอศกรีมรอบแรกออกมาเป็นหน้าคน และกล้วยทอดรอบแรกดูเป็นผัก จึงเจนใหม่ทั้งสองชิ้น
- ร้านใช้หน้าร้านที่มีอยู่แล้วในฉากลาน (เบเกอรี่ x890, ไอศกรีม x1053, ร้านอาหาร x1170) ไม่ได้วาดเพิ่ม

## ภาพโปรโมท "เบื้องหลังการทำเกม" (promo/)
- ไอคอน 6 ชิ้น `promo/icons/` (หลอดไฟ หุ่นยนต์พิมพ์โน้ตบุ๊ก จานสี มือถือ จรวด จอกราฟ) เจนจาก PixelLab 64x64
- ภาพรวม `promo/city_life_workflow.png` 2160x2700 จัดหน้าด้วย HTML จากภาพหน้าจอเกมจริง ไอคอนอาหาร ภาพหน้าหลังบ้าน และภาพหน้าโหลด (ไม่ได้ใช้ในเกม)

## ปุ่ม UI ชุดใหม่ ป้ายร้าน ตู้เสื้อผ้าแบบตาราง — 2026-12-18
- กรอบปุ่ม `ui/ui_tile_normal.png` 32x32 (PixelLab pixen) ใช้แบบ 9-slice กับทุกปุ่มในแถบล่างและแถบฟาร์ม ตอนกดใช้กรอบเดียวกันแต่ย้อมเข้มขึ้นเล็กน้อย
  - กรอบ "ตอนกด" ที่เจนแยก (ออกมาเป็นสีแดงมีจุดกลาง) และกรอบยาว "pill" (ออกมาเป็นวงรีมีตัว O) ดูไม่เข้ากัน ไม่ได้ใช้
- ไอคอนปุ่ม `ui/ui_glyph_*_normal.png` 24x24 12 ชิ้น (แชท อีโมต เพื่อน กระเป๋า แผนที่ ตั้งค่า แต่งตัว ดู รดน้ำ เก็บผัก ทำทุกแปลง ซื้อแปลง) เครื่องมือฟาร์มที่เหลือใช้ไอคอนไอเทมเดิม (เมล็ด ยาฆ่าแมลง น้ำยาล้างพิษ ปุ๋ย)
- ป้ายร้าน `ui/ui_sign_*.png` 32x32 14 ชิ้น (เสื้อผ้า ATM ทำผม เค้ก ไอศกรีม ร้านอาหาร หวย OX เหยื่อ เมล็ดพันธุ์ คอกสัตว์ VIP บ้าน รถเมล์) ลอยเหนือหน้าร้านแต่ละร้าน และใช้เป็นไอคอนบนปุ่มใหญ่ตอนยืนหน้าร้าน (ป้ายม้านั่งเจนมาแต่ไม่ได้ใช้)
- ตู้เสื้อผ้าใช้ไอคอนเสื้อผ้าจากสไปรต์ชุดที่มีอยู่ ขยาย 2 เท่าแบบ nearest ไม่ได้วาดเพิ่ม

## ลบรอยต่อกลางฉาก (inpaint) — 2026-12-18
- ฉากแต่ละแมพประกอบจากภาพครึ่งซ้าย/ขวาที่เจนแยกกัน (`objects/obj_bd_<zone>_a/b`) จึงมีรอยต่อที่ x=320
- ใช้ PixelLab `inpaint_image` ทีละรอย: ตัดภาพ 256x216 รอบรอยต่อ ให้เจนใหม่เฉพาะแถบกว้าง 40 px ตรงรอย (นอกแถบคงพิกเซลเดิม) แล้ววางแถบ 48 px กลับลงภาพเดิม (10 gens ต่อรอย)
- แก้แล้ว: ใจกลางเมือง, ฟาร์ม, เขตตกปลา, ด่าน ตม., ห้องกรง, ลานกลางเมือง (รอยกลาง x=640)
- รอบ 2 (2026-12-18 หลังเติมเครดิต): ย่าน VIP, สวนสาธารณะ, ชานเมือง, ลานกลางเมือง x=320 และ x=960, โรงพยาบาล — ส่งทีละงาน ครบทุกแมพแล้ว (job: vip 2d450c5d, park 5ee4c799, suburb 7e34e413, plaza320 ae571717, hospital 62a7c941)
- ภาพย่อแผนที่ทำใหม่ด้วย `tools/build_thumbs.py`

## โรงพยาบาล หัวปูด หลอดอิ่ม/ก้าวร้าว — 2026-12-18
- แมพโรงพยาบาล `zones/zone_hospital_main.png` 640x216: `create_image_pixen` 320x216 สองครึ่ง seed 41 พรอมต์ชุดเดียวกับแมพอื่น (job 237db04b ซ้าย, 3d17e3a8 ขวา) ต้นฉบับ `_src_pixen/scene/bd_hospital_a/b.png`
  - ครึ่งขวามีธงแดงเล็กบนปล่องหลังคา (ผู้ใช้สั่งไม่เอาธง) → ลบโดยคัดลอกท้องฟ้าข้างๆ 22 px มาแทน ไม่ได้วาดใหม่
  - รอยต่อกลาง x=320 แก้ด้วย inpaint แบบเดียวกับแมพอื่น
  - พื้น `zone_hospital_ground.png` ใช้ภาพทางเท้าใจกลางเมืองเดิม (เหมือนด่าน ตม.)
- หัวปูดติดหัว `fx/fx_face_lump_south/west.png`: ตัดจาก `fx_face_bump_*` เดิม (เก็บเฉพาะแถว 0-19 = ลูกปูด ลบตาลายออก) ไม่ได้วาดเพิ่ม
- หลอดสถานะ (pixen, 5+2 gens):
  - กรอบ `ui/ui_meter_frame_normal.png` 128x32 (9b985824)
  - เติม `ui_meter_fill_hunger_normal.png` 124x16 (ccde76dc; ภาพเดิมสูง 22 แถว ตัดแถวกลางของไล่สีออก 6 แถว ไม่ได้วาดเพิ่ม)
  - เติม `ui_meter_fill_aggro_normal.png` 124x16 (9dc6ccd1; รอบแรก eb75a918 ออกมาเป็นหลอดเต็มครึ่งเดียว ไม่ใช้)
  - ไอคอน `ui_icon_hunger_normal.png` ชามข้าว (87d91bc7), `ui_icon_aggro_normal.png` หน้าโกรธมีเส้นเลือด (a58d4321; รอบแรก bec256a3 ออกมาเป็นตัวประหลาด ไม่ใช้) — ตั้งความโปร่งใสเป็น 0/255
  - ในเกมแสดงครึ่งขนาด (1 พิกเซลภาพ = 1 พิกเซลจอบนจอ 2 เท่า)

## รอบท่าโบกมือที่ขาด + ท่านั่ง + ป้าย (2026-12-18)

- **ท่าโบกมือ 13 ชิ้นที่ขาด** (ชุดเริ่มต้นทั้งหมด, hair_bowlcut, hair_pigtails_brown, หมวก 4, แว่น 2, บูท): ชิ้นพวกนี้ใส่บนกลุ่ม wave ไว้บน PixelLab แล้วตั้งแต่รอบก่อน แต่ตอนดึงไฟล์ยังไม่เสร็จ → ดึงใหม่ด้วย export_anim.py (ไม่เสียเครดิต) ตรวจภาพประกอบตัวแล้วครบ 6 เฟรมทุกชิ้น
- **ป้ายโรงพยาบาล** `ui/ui_sign_hospital.png` (pixen 32x32 seed 2: กล่องปฐมพยาบาลหัวใจชมพู + หูฟังหมอ; seed 1 ไม่ใช้ เพราะกรอบเบี้ยว)
- **ไอคอนแท็กซี่** `ui/ui_sign_taxi.png` (pixen 32x32 seed 1: รถแท็กซี่สีเหลือง; seed 2 ไม่ใช้ เพราะเป็นรถตู้สีส้ม) ใช้แทนไอคอนแผนที่บนปุ่มเรียกแท็กซี่
- **ท่านั่ง (sit)** ด้านข้าง 7 เฟรม (นั่งลงต่อเนื่อง แล้วค้างท่านั่ง):
  - ท่าจบ: `edit_image_pro_flash` จากภาพหันซ้ายของตัวเปล่า สั่งให้นั่งหลังตรง เข่างอฉาก เท้าวางพื้น (seed 5 ทั้ง 2 เพศ)
  - ลองด้านหน้า 6 ภาพแล้ว ไม่ใช้ เพราะดูเหมือนยืนย่อเข่า
  - แอนิเมชัน: `animate_character` v3 ทิศ west 6 เฟรม + end_frame = ท่าจบ (ชาย sitdown2 d6d2d062, หญิง sitdown3 cb3a8e6e)
  - รอบแรกมีม้านั่ง/เก้าอี้ติดมาในภาพ จึงไม่ใช้ ส่วนผู้หญิงรอบสองทรุดต่ำเกินไป จึงไม่ใช้
  - ใส่ชุดครบ 71 ชิ้น: dress_animation ชาย 198 gens, หญิง 150 gens; แว่น 2 ชิ้นที่ตกไปใส่ซ้ำได้ฟรี
  - ส่งออก `characters_base_<เพศ>_sit_west.png` และ `outfit/<ชิ้น>_sit_west.png` ตรวจแล้วครบ 7 เฟรมทุกไฟล์
  - ในเกม: กดนั่งแล้วตัวละครขยับขึ้นไปนั่งบนเบาะจริง (`main.SEATS`) ได้แก่ ม้านั่งสวน เก้าอี้คาเฟ่ ขอบน้ำพุ และขอบเวที พอเดินจะลุกกลับมาที่เดิม
- เครดิตก่อนเริ่ม $4.44 เหลือประมาณ $1.21

## รอบเสื้อพรีเมียม + เอฟเฟกต์ (2026-12-18)

- **เสื้อพรีเมียม 4 ชิ้น** `make_item` 6 gens/ชิ้น, แล้ว dress_animation บนท่าเดิน 8 เฟรม (22+22) โบกมือ (12+12) นั่ง (12+12):
  - ชาย: `top_royal_crimson` เสื้อคลุมราชันย์แดงทอง (กำมะหยี่แดง ปักทอง อินทรธนู ปกขนขาว), `top_starlight_navy` ทักซิโด้ดวงดาว
  - หญิง: `top_crystal_gown` ชุดราตรีคริสตัล (ม่วงอ่อนขาว ประดับคริสตัล), `top_phoenix_gown` ชุดราตรีฟีนิกซ์ (ขนนกแดงส้มทอง)
- **เอฟเฟกต์รอบตัว** `fx/fx_aura_gold.png`, `fx/fx_aura_flame.png` (48x64 x 8 เฟรมวน) วาดอยู่หลังตัวละคร:
  - รอบแรก pixen ออกมาเป็นวงแหวนใหญ่ มีตัวคนเล็กๆ ติดมาด้วย และแบบที่ประกายแน่นเกินไป → ไม่ใช้
  - ใช้ pixen seed 8 (ประกายห่างๆ) + `animate_image` 8 เฟรม (ล็อกเฟรมแรก=เฟรมสุดท้ายให้วน) ลบพิกเซลสีดำที่ติดมา
  - ทอง: ราชันย์ ดวงดาว คริสตัล / ไฟ: ฟีนิกซ์ (`Catalog.AURA`)
- เครดิตเหลือประมาณ $0.2 (ยังไม่ได้ทำทรงผมพรีเมียม)

## 2026-12-19 fishing junk icons
- item_fish_junk_can / _bottle / _paper: pixel copies of the generated item_trash_can / _bottle / _paper (no new generation)

## ไอคอนแอป (ติดตั้งเกมและหลังบ้านเป็นแอป) — 2026-12-20
- ไม่ได้เจนใหม่ ใช้ภาพที่เจนไว้แล้ว: `assets/icon.png` (หน้าน้องผู้หญิง 256x256) และ `ui_icon_settings_normal.png` (ปุ่มฟันเฟือง) สคริปต์ `tools/app_icons.py`
- เกม: `server/web/app_icon_512.png` (ขยาย 2 เท่าแบบ nearest), `app_icon_192.png` (ย่อ), `app_icon_maskable_512.png`
  (ย่อเหลือ 80% ชิดขอบล่าง เติมสีพื้นชมพูเดิมรอบๆ ให้หน้าอยู่ในวงกลมที่ Android อาจตัดไอคอน)
- หลังบ้าน: `server/admin/app_icon_{180,192,512,maskable_512}.png` ภาพเดียวกัน เปลี่ยนเฉพาะสีพื้นหลังเป็นมิ้นต์
  (เติมจากขอบภาพ เฉดที่ห่างจากสีพื้นไม่เกิน 12 นับเป็นพื้น ส่วนขอบนุ่มระหว่างผมกับพื้นแยกสีชมพูเดิมออกแล้วใส่สีมิ้นต์)
  แล้ววางปุ่มฟันเฟืองมุมขวาบน (บนผมและพื้น ไม่ทับหน้า) ตรวจภาพแล้วไม่มีขอบชมพูเหลือ

## ภาพโปรโมทระบบในเกม 9 ภาพ + roadmap ใหม่ — 2026-12-20
- `promo/systems/01_overview.jpg` … `09_life.jpg` (1080x1350 สำหรับฟีด) ภาพเกมทุกภาพเป็นหน้าจอเกมจริง ไม่ได้วาดเพิ่ม:
  - ถ่ายจาก `tests/systemshots.tscn` (ร้านเสื้อผ้า ร้านทำผม ตกปลา ฟาร์ม คอกสัตว์ OX ร้านอาหาร ธนาคาร แท็กซี่ เป็นลม รถพยาบาล กรง)
    และเทสออนไลน์ `socialui` (เพื่อน แชท บอร์ดประกวดชุด จำนวนคนบนแผนที่) และ `promoshot` (ลานกลางเมืองคนเต็ม)
  - จัดหน้าด้วย HTML `tools/promo/promo.html` เรนเดอร์และตรวจเลย์เอาต์ด้วย `tools/promo/render.js` (ตัดภาพหน้าจอได้อย่างเดียว ไม่ย้อมหรือแต่งพิกเซล)
  - พื้นหลังคือภาพปกที่เจนไว้ (`server/web/load_port.webp`) เบลอ 16px, ไอคอนกลมคือป้ายร้านในเกม (`ui_sign_*`), โลโก้ `promo/lifecity_logo.png`
- **roadmap ใหม่** `promo/systems/10_roadmap.jpg` แทน `docs/roadmap/roadmap.png` เดิม (ข้อมูลบางข้อของภาพเดิมไม่ตรงกับเกมแล้ว เช่น หวยไม่ได้ออกทุกสัปดาห์ และไอคอนบางอันเป็นตัวอักษร)
  - ภาพในการ์ด: CBT = ลานกลางเมืองคนเต็ม (`promo_plaza.png`), OBT = แผงหวยในสวนตอนตั้งเวลาเกมเป็น 1 ม.ค. 2027 (`sys_rm_lotto`), หมู่บ้าน = บ้านในชานเมือง (`sys_rm_suburb`)
  - ไอคอนใหม่ 4 ชิ้น `promo/icons/roadmap_*.png` 32x32 (PixelLab `create-image-pixen`, no_background) พรอมต์ให้เข้าชุดกับป้ายร้าน:
    "a round shop sign badge with a thick pink ring frame and a cream circle inside, in the middle <ของ>, cute cozy game icon"
    - หุ้น `roadmap_stocks` กระดานกราฟลูกศรเขียวขึ้นกับเหรียญทอง (seed 1); seed 2 ไม่ใช้ เพราะดูไม่ออกว่าเป็นหุ้น
    - ขุดเหมือง `roadmap_mining` จอบบนก้อนหินมีแร่สีฟ้าและทอง (seed 1); seed 2 ไม่ใช้ เพราะกรอบเป็นสีส้มไม่เข้าชุด
    - แต่งบ้าน `roadmap_decor` เก้าอี้นวมไม้หมอนชมพูกับต้นไม้ในกระถาง (seed 3); โซฟา seed 1, 2 ไม่ใช้ (ดูเป็นก้อนสีชมพู), เก้าอี้ seed 4 กับเตียง seed 1 ไม่ใช้ (เล็กไป / ไม่สื่อการแต่งบ้าน)
    - แต่งงาน `roadmap_rings` แหวนทองสองวงกับหัวใจชมพู (seed 1); seed 2 ไม่ใช้ เพราะกรอบสีทองไม่เข้าชุด
  - รวม 11 gens ประมาณ $0.068 เครดิตเหลือประมาณ $0.14

## อัปเดตภาพโปรโมท 02 แฟชั่น และ 07 เที่ยวทั่วเมือง — 2026-12-20
- ไม่ได้เจนภาพใหม่ ใช้หน้าจอเกมจริงที่ถ่ายใหม่เท่านั้น
- 02: ภาพร้านทำผม `sys_salon_tint` ถ่ายใหม่หลังแก้สีผม (ชิ้นเดิมถ่ายตอนสีผมยังเพี้ยน) เลือกสีชมพู ช่องที่เลือกไอคอนเล็กลงให้เห็น
- 07: เลิกการ์ด "เดินออกขอบถนน เลือกที่ไปได้ฟรี" (ไม่มีหน้าเลือกแล้ว) เปลี่ยนเป็น "เดินสุดถนนซ้าย-ขวา ไปแมพที่ติดกัน"
  ภาพเล็กเป็นป้ายสุดถนนของลานกลางเมือง `sys_edge_sign` (ป้ายชื่อ "สวนสาธารณะ" กับลูกศร ใช้ `ui_nametag_pink_normal` และ `ui_arrow_normal` ที่เจนไว้แล้ว)
  ภาพใหญ่หน้าแท็กซี่ `social_09_taxi_counts_land` ถ่ายใหม่จาก `socialui` (ฉากหลังของชิ้นเดิมยังเป็นลูกศร "ไปที่อื่น" แบบเก่า)
- 05 ตกปลา (อัปเดตหลังได้เบ็ดใหม่): ไม่ได้เจนภาพใหม่ ถ่ายหน้าจอเกมใหม่จาก `systemshots` ให้เห็นเบ็ดยาวในมือ สายลงน้ำ และทุ่น
  ตอนถ่ายให้ชาวเมืองยืนห่างตัวเราอย่างน้อย 90px (ชิ้นแรกที่ถ่ายมีคนยืนทับเบ็ดจนมองไม่เห็น)
  ภาพเล็กเปลี่ยนเป็น `sys_fish_junk_z1` ตัดให้เห็นตัวเรากับคำพูด "ได้รองเท้าข้างเดียว..." ป้าย "บางทีก็ได้ของแปลก" ย้ายไปไว้ด้านบนไม่ให้บังตัวเรา

## เบ็ดตกปลาใหม่ (ผู้ใช้: "เบ็ดมันไม่สมจริง" / "เบ็ดที่คนถือ") — 2026-12-20
- ของเดิม `items/item_fishing_rod.png` 16x16 เป็น placeholder ใช้ทั้งเป็นเบ็ดในมือตอนตกปลาและไอคอนในร้าน ในมือเลยเหลือแค่แท่งสั้นเท่ามือ ดูคล้ายธนู
- PixelLab `create_image_pixen` no_background, outline "single color black outline" 4 gens (ประมาณ $0.025):
  - เบ็ดในมือ 48x48 พรอมต์ "a long thin fishing rod lying diagonally from the bottom left corner to the top right corner,
    cork grip and a small silver spinning reel at the bottom left end, slim dark brown rod tapering to a thin tip at the top right,
    no fishing line, simple game item sprite"
    - **ใช้ seed 1** (job 2117730f) → `fish/fish_rod_held.png`: คันเรียวยาว ด้ามไม้ก๊อก รอกเงินเล็ก สะอาดตา
    - seed 2 (job 6c4b175f) ไม่ใช้: มีสายเบ็ดวาดติดมาด้วย (เกมวาดสายเองจากปลายคันถึงทุ่น)
  - ไอคอน 32x32 พรอมต์ "a fishing rod with a silver spinning reel, drawn diagonally, brown rod, a red and white bobber hanging from
    the tip on a thin line, cute cozy game item icon"
    - **ใช้ seed 1** (job fbcf1ec5) → `items/item_fishing_rod.png` (ร้านเหยื่อ กระเป๋า การ์ดของเริ่มต้น)
    - seed 2 (job ec3ef266) ไม่ใช้: สายมีสีเขียวแปลกๆ ทุ่นใหญ่เกิน
  - ต้นฉบับทั้ง 4 ชิ้นเก็บไว้ที่ `_src_pixen/rod/` (ไม่ถูก export)
- ในเกม: มือจับที่ด้ามเหนือรอก (`ROD_GRIP` 12,38) ถือเฉียงยื่นไปทางซ้าย (สุดสะพานซ้ายสลับเป็นมือขวา) ปลายคันสูงกว่าหัว
  สายห้อยจากปลายคัน (`ROD_TIP` 47,1) ลงถึงทุ่นในน้ำ ถ้าปุ่มด้านล่างจะบังทุ่น ทุ่นจะลอยเข้ามาใกล้สะพานหรือเหวี่ยงเฉียงไปกลางจอ
  ซูมใกล้แล้วกล้องเลื่อนลงให้เห็นทุ่น ตรวจด้วย `tests/rodcheck.tscn`


## ไอคอนปุ่มเต็มจอบนหน้าเกม (ผู้ใช้: "ทำปุ่มกดเต็มจอไว้ด้านบนเกม ใส่คำว่าเต็มจอเล็กๆ") — 2026-12-20
- PixelLab `create_image_pixen` 24x24 no_background 7 gens (ประมาณ $0.04) หา glyph "เต็มจอ" ให้เข้าชุดกับไอคอนแถบล่าง `ui_glyph_*`
  - **ใช้ fs4** (job 7a16bb95) → `ui/ui_glyph_fullscreen_normal.png`: กรอบสี่เหลี่ยมดำ ลูกศรสี่ทิศชี้ออกไปที่มุม อ่านออกว่าขยายจอ
    ย้อมเฉพาะพิกเซลสีขาวของรูปที่เจนมาเป็นชมพู (202,57,105) ให้เข้ากับกรอบปุ่ม (ไม่ได้วาดเพิ่ม)
  - ไม่ใช้: fs1 (ac0430ca) สี่เหลี่ยมทึบมีเส้นแผ่ออก ดูไม่ออก, fs2 (7ba50b50) เหมือนกล้องถ่ายรูป, fs3 (7d0fd4f9) เหมือนหมอนเล็ก,
    fs5 (3f7d0f1a) สี่เหลี่ยมว่าง, fs6 (7e3cb942) เป็นกากบาท, fs7 (8e976628) กลายเป็นหน้าหมี
- ในเกม: กรอบปุ่ม `_tile_box` 36x36 (กรอบเดิมของแถบไอคอน) + glyph + คำว่า "เต็มจอ" ตัวเล็กใต้ปุ่ม (กดแล้วเป็น "ย่อจอ")
  มุมขวาบนข้างชื่อโซน/นาฬิกา จอแคบมากย้ายลงใต้นาฬิกา ตรวจด้วย `tests/fullscreenbtn.tscn`

## แจ้งปัญหาแนบรูปได้ (ผู้ใช้: "ช่องทางแจ้งบัคต้องแนบรูปได้ แจ้งได้ละเอียด") — 2026-12-20
- ไม่ได้เจนภาพใหม่ ฟอร์มใช้กรอบ/ปุ่มที่เจนไว้แล้ว (`ui_nametag_pink_normal` เป็นกรอบช่องพิมพ์หลายบรรทัด, `ui_panel_window_normal` เป็นกรอบแถบถ่ายภาพ)
- หลังบ้านแท็บ "ผู้เล่นแจ้งปัญหา" ใช้ไอคอนแว่นขยาย `ui_glyph_look_normal` ที่เจนไว้แล้ว (deploy ขึ้นเป็น `admin/img/look.png`)
- รูปที่ผู้เล่นแนบ = ภาพหน้าจอเกมจริงที่ผู้เล่นถ่าย หรือรูปจากเครื่องผู้เล่น (ไม่ใช่ asset ของเกม)

## เติมโกลด์ + ฟอร์มจัดเทียร์ชุดในหลังบ้าน (ผู้ใช้: "ทำฟอร์ม เดวจัดเทียให้ใหม่ ว่าอะไรอยู่ไร") — 2026-12-20
- ไม่ได้เจนภาพใหม่ หน้าต่างเติมโกลด์ในเกมใช้ไอคอนโกลด์ `ui_icon_gold_normal` และกรอบ/ปุ่มที่เจนไว้แล้ว
- รูปชุดในหลังบ้าน `server/admin_icons/<id>.png` (85 ชิ้น, deploy เป็น `admin/img/c/<id>.png`) = ไอคอนร้านเดิมของเกม
  ตัดจาก sprite ชุดที่เจนไว้ (`outfit/<id>_idle_south.png`, กรอบแชทจาก `ui/bubbles/`) ขยาย 2 เท่าแบบ nearest
  ทรงผมย้อมสีน้ำตาลด้วยฟังก์ชันย้อมสีผมของเกม (sprite ผมวาดเป็นสีกลางไว้ให้ย้อม) ไม่ได้วาดเพิ่ม สร้างใหม่ด้วย `tests/adminicons.tscn`

## เติมโกลด์ด้วย QR พร้อมเพย์ (ผู้ใช้: "ต้อง ระบบ qr นะ") — 2026-12-20
- ไม่ได้เจนภาพใหม่ QR เป็นข้อมูลการจ่ายเงิน ไม่ใช่ภาพประกอบ: เซิร์ฟเวอร์สร้างข้อความพร้อมเพย์ (EMVCo) แล้วแปลงเป็นตาราง 0/1
  ด้วย `server/qrcode.js` (qrcode-generator 2.0.4, MIT) เกมและหลังบ้านแค่ระบายช่องดำบนพื้นขาวตามตารางนั้น (`hud.qr_image`, `drawQr`)
- หน้าต่างและปุ่มใช้กรอบ/ปุ่มที่เจนไว้แล้ว (`cl_panel.png`, `cl_btn.png` บนหน้าเว็บ, กรอบหน้าต่างเดิมในเกม)

## เหมืองแร่ (ระบบขุดเหมือง เปิดพร้อม OBT 1 ม.ค. 2027) — 2026-12-21
- PixelLab API v2 `create-image-pixen` (เรียกตรงผ่าน HTTP) 5 gens รวมประมาณ $0.034 เครดิตเหลือประมาณ $0.10
  ต้นฉบับทั้ง 5 ชิ้นเก็บไว้ที่ `assets/sprites/_src_pixen/mine/` (ไม่ถูก export) แปลงเป็นภาพเกมด้วย `tools/build_mine_art.py`
  (ตัด/ย้าย/ขยายแบบ nearest เท่านั้น ไม่ได้วาดเพิ่ม alpha เป็น 0/255)
  - ฉากโซน `bd_mine_s41.png` 640x216 seed 41 ($0.0074) → `zones/zone_mine_main.png` ใช้ทั้งภาพ (ชิ้นเดียว ไม่มีรอยต่อ)
    พรอมต์ "flat 2D front view side-scrolling game background, a row along a street at the edge of a mining town: on the left
    a grey rocky cliff with a big mine tunnel entrance framed by thick wooden beams, rail tracks going into the tunnel with a small
    mine cart full of ore, a wooden mining tools shop with a striped awning and a lantern, wooden crates, barrels and piles of
    rocks, pine trees and rocky mountains behind, bright daytime blue sky with small white clouds, cozy cute pixel art, no text,
    no letters, no people"
    ได้อุโมงค์ 2 ช่อง (x 20-135 มีราง, x 320-410 มีรถแร่) ร้าน 2 หลัง (หลังขวา x 425-515 แขวนเครื่องมือ = ร้านอุปกรณ์เหมือง)
  - พื้น `g_mine_s41.png` 640x148 seed 41 ($0.0064) → `zones/zone_mine_ground.png`
    พรอมต์ "flat 2D side-scrolling game ground strip seen from the front at a slight top-down angle, a wide packed light brown
    dirt road of a mining camp with small grey pebbles, gravel and a few small flat stones, subtle cracks, even daylight, evenly
    repeating texture across the whole width, no objects, no rails, no plants, no text"
  - แร่ `ores_sheet_s1.png` 224x32 seed 1 no_background outline "single color black outline" ($0.0072)
    พรอมต์ "a horizontal row of exactly 7 separate small mining ore chunk icons, evenly spaced, each centered in its own square:
    plain grey stone, black coal lump, rock with orange copper ore, rock with grey iron ore, rock with shiny white silver ore,
    rock with yellow gold nuggets, sparkling light blue diamond gem, cute cozy game item icons"
    ได้ 11 ก้อน (ไม่ใช่ 7) เลือกใช้ ก้อนที่ 5 = หิน, 0 = ถ่านหิน, 7 = ทองแดง, 3 = เหล็ก, 8 = เงิน, 9 = ทอง, 10 = เพชร
    → `items/item_ore_<ชนิด>.png` (วางกลาง 24x24) และ `mine/mine_rock_<ชนิด>.png` (ขยาย 3 เท่าบน 72x72 ใช้เป็นก้อนหินให้แตะทุบ)
    ก้อนที่ 1, 2, 4, 6 ไม่ใช้ (ซ้ำสีกับที่เลือก)
  - อีเต้อ `pickaxe_s1.png` 32x32 seed 1 no_background outline ดำ ($0.0065) → `items/item_pickaxe.png`
    พรอมต์ "a mining pickaxe with a light brown wooden handle and a grey iron double pointed head, drawn diagonally, cute cozy
    game item icon"
  - ป้ายอุโมงค์ `sign_cart_s1.png` 32x32 seed 1 no_background ($0.0068) → `ui/ui_sign_mine.png`
    พรอมต์ "a round shop sign badge with a thick pink ring frame and a cream circle inside, in the middle a small mine cart full
    of grey rocks and gold ore, cute cozy game icon" (รถแร่ดูออกยากนิดหน่อยแต่เข้าชุดกับป้ายร้านอื่น)
- ใช้ของที่เจนไว้แล้ว ไม่ได้เจนใหม่: ป้ายร้านอุปกรณ์เหมือง `ui/ui_sign_mineshop.png` = `promo/icons/roadmap_mining.png`,
  ป้าย/ไอคอนตลาดหุ้น `ui/ui_sign_stocks.png` = `promo/icons/roadmap_stocks.png`, ไอคอนบริษัทในตลาดหุ้นใช้ป้ายร้านเดิม
  (`ui_sign_farmshop`, `ui_sign_bait`, `ui_sign_clothes`, `ui_sign_taxi`, `ui_sign_restaurant`, `ui_sign_mineshop`)
- ภาพย่อแท็กซี่ `ui/zone_thumbs/zone_thumb_mine(_small).png` ทำด้วย `tools/build_thumbs.py` จากฉาก+พื้นที่เจนข้างบน
- กราฟราคาหุ้นในเกมเป็นเส้นข้อมูล (Line2D จากราคาจริงของเซิร์ฟเวอร์) ไม่ใช่ภาพประกอบ

## ชุดหรู SSS / SSSS + ออร่า + ชุด Secret คริสต์มาส + เงาใต้ตัวละคร — 2026-12-21
งบที่เจ้าของให้ $6 (เครดิต PixelLab ก่อนเริ่ม $10.10 หลังจบ $6.14 = ใช้ไปประมาณ $3.96 รวมของที่ลองแล้วไม่ได้ใช้)
ทุกชิ้นเจนด้วย PixelLab MCP `character_equipment` (make_item บนตัวเปล่า แล้ว dress_animation ลงท่าเดิน/โบกมือ/นั่งของตัวนั้น)
ตัวชาย `52385f22-778a-4910-9c0d-d4c1f48ecc85` (เดิน walk_t_skel `4fbef81c`, โบกมือ `c544cd02`, นั่ง sitdown2 `d6d2d062`)
ตัวหญิง `2eddd3ec-4acf-493d-ac7d-c74caf09fedd` (เดิน walk8 `27b6bac2`, โบกมือ `a3771052`, นั่ง sitdown3 `cb3a8e6e`)
ดาวน์โหลดทุกชั้นจาก `https://api.pixellab.ai/mcp/characters/<id>/outfit` แล้ววางลงกรอบเกมด้วย `tools/outfit_export.py`
(เท้าอยู่กลาง สูงจากขอบล่าง 10 px) ติดตั้ง + เขียน manifest ด้วย `tools/outfit_install.py` ดูทุกท่าด้วย `tools/outfit_sheet.py`
ชิ้นที่กว้าง/สูงกว่า 48x64 ใช้กรอบใหญ่ขึ้น (ปีก 80x64, ผมไฟนรก/เขาจอมมาร 48x72, มงกุฎวงแหวน 48x72, หมวกคริสต์มาส 48x68)
make_item ชิ้นละ 6 gens (use_palette false), dress_animation ตามที่ระบบคิด (ท่าเดิน 3 ทิศ ~11 gens ต่อชิ้น)

ชาย SSS อัศวินศักดิ์สิทธิ์ (slot ใน PixelLab: hair / head / top / back)
- `hair_silver_long` "long flowing platinum silver hair tied in a low ponytail, with loose strands framing the face"
- `hat_halo_crown` "an ornate golden laurel crown with a glowing golden halo ring floating above the head"
- `top_holy_paladin` "radiant white and gold holy paladin armor with golden trim, round golden shoulder plates, a flowing white tabard and a glowing blue gem on the chest"
- `wings_seraph_gold` "huge majestic white feathered angel wings spread wide behind the back, with shining golden feather tips"
ชาย SSSS จอมมาร
- `hair_hellfire` "wild spiky jet black hair with blazing crimson red flame shaped tips sweeping upward"
- `hat_demon_horns` "a pair of large curved black demon horns with glowing red cracks, rising from the top of the head"
- `top_demon_lord` "a menacing black obsidian demon lord armor with huge jagged spiked shoulder plates, glowing red runes on the chest, a high dark crimson collar and a tattered black cloth skirt at the waist"
- `wings_shadow_dragon` "enormous black dragon wings spread wide behind the back, with torn dark crimson membranes and sharp bone claws"
หญิง SSS เทพธิดาจันทรา
- `hair_starlight_wave` "very long wavy silvery lavender hair with tiny sparkling star clips"
- `hat_moon_tiara` "an ornate silver crescent moon tiara with sparkling blue crystals"
- `top_moon_goddess` "an elegant flowing white and silver celestial gown with crescent moon and star embroidery, sheer pale blue sleeves and pearl beads"
- `wings_moon_butterfly` "huge translucent glowing pale blue and lavender butterfly wings with silver star patterns"
หญิง SSSS ราชินีแวมไพร์
- `hair_vampire_raven` "very long flowing raven black hair with blood red streaks and blunt bangs"
- `hat_blood_tiara` "a dark iron crown of thorns set with glowing blood red rubies and small bat wing ornaments"
- `top_vampire_queen` "a gothic black and blood red vampire queen ball gown with a tall lace collar, ruby jewels and a long flowing skirt"
- `wings_bat_queen` "enormous dark purple and black bat wings with glowing blood red veins, spread wide"
- ปีกใหญ่ 3 ชิ้น (`wings_shadow_dragon`, `wings_seraph_gold`, `wings_moon_butterfly`) dress_animation ท่าเดินแล้วได้ปีกขาด/พับครึ่ง/เฟรมว่าง
  (ลองซ้ำอีกรอบ ชิ้นละ 11 gens ก็ยังพัง) จึงใช้ภาพปีกตอนยืนของแต่ละทิศ (ที่เจนมา) เลื่อนตามจังหวะตัวในท่าเดิน
  (`tools/outfit_rigid_walk.py`: จับคู่หัว/อกของท่าเดินกับท่ายืน เลื่อนได้ไม่เกิน 3 px ไม่ได้วาดพิกเซลใหม่)
  ท่าโบกมือและนั่งของปีกทั้ง 3 ชิ้นใช้ของที่ PixelLab แต่งให้ตามปกติ `wings_bat_queen` ใช้ท่าเดินของ PixelLab ได้ตามปกติ

ชุด Secret คริสต์มาส (แจกผู้สมัคร CBT ไม่ขาย)
- ชาย `top_xmas_santa` "a festive red velvet Santa coat with fluffy white fur trim, a black belt with a shiny gold buckle and a small green holly brooch"
- ชาย `bottom_xmas_santa` (slot bottoms) "red velvet Christmas trousers with fluffy white fur cuffs at the ankles"
- ชาย `hat_xmas_santa` "a red Santa hat with thick white fur trim and a fluffy white pom-pom, slightly tilted"
- หญิง `top_xmas_dress` "a cute red velvet Christmas party dress with fluffy white fur trim, a green satin ribbon bow at the chest and tiny gold bells"
- หญิง `bottom_xmas_skirt` "a short flared red velvet Christmas skirt with a fluffy white fur hem"
- หญิง `hat_xmas_beret` "a cute red velvet Santa beret with white fur trim, a fluffy white pom-pom and a sprig of green holly with red berries"

ออร่า (เสื้อและปีกชุดหรู) ประกายเล็กๆ `fx/fx_aura_{dark,blood,holy,moon}.png` 384x64 (8 เฟรม 48x64)
- `create_image_pixen` 48x64 no_background (seed 8 และ 13 ต่อสี) แล้ว `animate_image` 8 เฟรม (ภาพแรก = ภาพสุดท้าย, seed 8)
  - dark (seed 8) "a few tiny dark purple flame wisps and tiny glowing crimson embers floating, very sparse, scattered near the left and right edges, empty middle, no person"
    ขยับ "the small dark flames flickering and drifting slowly upward, the embers floating up, seamless loop"
  - blood (seed 13) "a few tiny glowing blood red sparks and small red light droplets floating upward, very sparse, scattered near the left and right edges, empty middle, no person"
    ขยับ "the red sparks pulsing and twinkling, tiny red droplets drifting upward, seamless loop"
  - holy (seed 8) "a few tiny golden sparkles and two small white feathers floating, very sparse, scattered near the left and right edges, empty middle, no person"
    ขยับ "the golden sparkles twinkling and the feathers floating gently, seamless loop" (ลบจุดสีเข้มและฝุ่นที่พื้น y>=47 ออก)
  - moon (seed 8) "a few tiny pale blue and lavender star sparkles twinkling, very sparse, scattered near the left and right edges, empty middle, no person"
    ขยับ "the tiny stars twinkling on and off gently, seamless loop"
- แสงตามขอบตัวละครเป็น shader (`assets/shaders/aura_rim.gdshader`) ระบายสีบางๆ 1-2 px รอบขอบภาพที่เจนมา ไม่ได้วาดรูปใหม่
- ไม่ได้ใช้ (เจ้าของบอกว่าวงใหญ่เกะกะเมื่อคน 100 คนอยู่ในแมพ): ออร่าวงรีใหญ่ 72x88 `create_image_pixen` 3 seed x 4 สี
  พร้อม animate ของ dark seed 8, blood seed 3, holy seed 3, moon seed 3 (prompt ใน `aura_gen.py` ของ session นี้: "dark magic aura vfx,
  tall column of black and deep purple flames ...", "sinister vampire aura vfx ...", "holy divine aura vfx ...", "celestial moonlight aura vfx ...")

เงาใต้ตัวละคร `fx/fx_shadow.png` 22x6 (ต้นฉบับ `_src_pixen/fx_shadow_src.png`)
- `create_image_pixflux` 64x32 no_background view "high top-down" outline "lineless" shading "detailed shading" detail "low detail" seed 27
  "a soft blurry oval ground shadow seen from above, smooth gradient from dark grey centre to very light grey edges, concentric rings of shading, wide flat ellipse filling the canvas, nothing else"
  ย่อเป็น 22x6 แล้วแปลงความเข้มของสีเทาที่เจนมาเป็นความโปร่ง 4 ระดับ (กลางเข้ม ขอบจาง) เกมวาดจางลงอีก 42%
- ลองแล้วไม่ใช้: pixen 32x32 seed 2/5/9/14 "a small flat dark oval drop shadow ..." (ได้ตัวละคร/ฉากติดมา),
  pixflux 64x32 seed 1/7/21 "a flat solid dark grey oval drop shadow ..." (seed 21 วงรีเรียบไม่ไล่ระดับ, seed 7 มีจุดรอบๆ, seed 1 ภาพว่าง ไม่คิดเงิน),
  seed 3/11 ของ prompt ไล่ระดับ (สีเดียว ไม่มีวงไล่ระดับ)

## กลางวัน / กลางคืน (ภาพกลางคืนของทุกโซน + แสงไฟ) — 2026-12-21
- เครดิตก่อนเริ่ม $5.82 (รวมภาพถ้ำข้างล่าง) เหลือ $5.65 ภาพกลางคืนทั้งหมดประมาณ $0.33
- ภาพกลางคืน 10 โซน `zones/zone_<z>_night.png` (ขนาดเท่าภาพกลางวัน 640x216, ลานกลางเมือง 1280x216) ไม่มีห้องกรง (ในร่ม)
  - PixelLab MCP `edit_image_pixen` ทีละช่อง 216x216 ซ้อนกัน 4 ช่องต่อ 640 px (x 0, 141, 283, 424), ลาน 8 ช่อง, 1 gen ต่อช่อง
    รวม 46 gens (40 ช่อง + ลองใหม่ 3 + ทดลองใจกลางเมืองรอบแรก 3) seed 5 ทุกช่อง ยกเว้นที่บอกไว้
  - พรอมต์ "the same scene at night: deep navy blue night sky with a few small stars, everything darker and bluish in moonlight,
    warm yellow light glowing in every window and shop window, lanterns and lamps lit with a warm glow, keep every building,
    sign, tree and shape exactly where it is"
  - ต้นฉบับทุกช่องเก็บที่ `assets/sprites/_src_pixen/night/<z>_t<i>.png` ต่อเป็นภาพด้วย `tools/night_stitch.py`
    (ปรับสีแต่ละช่องให้เข้ากับช่องก่อนหน้าตรงที่ซ้อนกัน แล้วตัดต่อตรงแนวที่ต่างกันน้อยที่สุด ไม่ได้วาดเพิ่ม)
  - เหมือง ช่องสุดท้าย seed 5 ฟ้าสีอ่อนกว่าช่องอื่น → เจนใหม่ seed 9 (ใช้)
  - ด่าน ตม. ช่องสุดท้าย seed 5 และ seed 9 ทำตึกขาวเป็นสีเทาสว่าง (ไม่เปิดไฟ) ขณะที่ช่องข้างๆ เปิดไฟ → ย้ายช่องที่ 3 ไปที่ x 344
    ให้ตึกขาวอยู่ในช่องเดียว (seed 5, ใช้) ช่องสุดท้ายใช้ seed 9 ตัดต่อตรงช่องว่างขวาตึก
  - ทดลองรอบแรก (ไม่ใช้): ใจกลางเมือง 3 ช่องไม่ซ้อนกัน (x 0, 212, 424) เห็นรอยต่อชัด
- แสงไฟ `fx/fx_glow.png` 24x24 และแอ่งแสงบนพื้น `fx/fx_lightpool.png` 40x12 (ต้นฉบับ `_src_pixen/night/glow_src.png`, `lightpool_src.png`)
  - `create_image_pixflux` no_background outline "lineless" shading "detailed shading" detail "low detail"
  - แสง 64x64 seed 11 (ใช้) "a soft round warm yellow lamp light glow, smooth gradient from bright pale yellow centre to faint orange edges, concentric rings of light, nothing else"
  - แอ่งแสง 64x32 seed 11 (ใช้) "a soft warm yellow oval pool of lamplight on the ground seen from above, smooth gradient from bright centre to faint edges, concentric rings, wide flat ellipse filling the canvas, nothing else"
  - ตัดขอบแล้วย่อแบบ nearest ทำวงสีที่เจนมา 3 วงเป็นความโปร่ง 3 ระดับ (นอก 30% กลาง 60% ใน 95%) เกมวาดแบบบวกแสง
  - ลองแล้วไม่ใช้: แสง seed 23 (สีเหลืองจัด 6 สี ไล่วงไม่เป็นระเบียบ), แอ่งแสง seed 27 (ขอบน้ำตาลเข้ม)
- ตำแหน่งตะเกียง/เสาไฟในภาพกลางคืนเลือกด้วยตาจากภาพ (`tools/night_lights.py` ตาราง LAMPS) และหัวเสาไฟแถวหน้า (FORE_LAMPS)
  สีพื้นตอนกลางคืนคำนวณจากภาพที่เจน (ขอบบนของพื้นให้มืดเท่าทางเท้าในภาพกลางคืน) → `assets/night_lights.json`
- เอฟเฟกต์ที่เป็น shader บนภาพที่เจน ไม่ได้วาดใหม่: หน้าต่าง/ตะเกียงสีอุ่นในภาพกลางคืนสว่างหรี่เบาๆ (`night_lights.gdshader`),
  แก้วตะเกียงของเสาไฟแถวหน้าคงสีเดิมตอนกลางคืน (`night_street.gdshader`)

## เหมืองในถ้ำ — 2026-12-21 (ใส่ในเกมแล้ว: `zone_mine_cave_main.png` = cave_main_s8, `zone_mine_cave_ground.png` = cave_ground_s3)
ต้นฉบับเก็บที่ `assets/sprites/_src_pixen/cave/` (PixelLab MCP `create_image_pixen`, 1 gen ต่อภาพ)
- ฉากในถ้ำ 640x216 seed 3 และ seed 8 "flat 2D front view side-scrolling game background, inside a deep underground mine cave:
  dark brown and grey rocky cave walls, sturdy wooden support beams and planks holding up the rocky ceiling, warm hanging oil
  lanterns glowing on the beams, glittering veins of gold, silver and blue gems in the rock walls, a rail track along the back
  with a small mine cart full of ore, wooden crates and a ladder, cozy cute pixel art, warm lantern light, no text, no letters,
  no people" (จะใช้ seed 8)
- พื้นถ้ำ 640x148 seed 3 และ seed 8 "flat 2D side-scrolling game ground strip seen from the front at a slight top-down angle,
  the dusty dark brown rocky floor of an underground mine cave with small pebbles, gravel and a few flat stones, dim warm
  lantern light, evenly repeating texture across the whole width, no objects, no rails, no plants, no text" (จะใช้ seed 3;
  seed 8 มีแถวกำแพงหินด้านบนทับที่เดิน)
- ก้อนหินแร่ 48x48 no_background seed 4 ทั้ง 7 ชนิด: "a single large rough rock boulder to mine, <ชนิด>,
  sitting on the ground, cute cozy pixel art game sprite, side view, nothing else" ชนิด: plain grey stone / grey stone with big
  black coal lumps / ... orange copper ore chunks / ... rusty reddish brown iron ore chunks / ... shiny white silver ore veins /
  ... shiny yellow gold nuggets / ... sparkling light blue diamond crystals
  **ไม่ใช้แล้ว**: ออกมาเหมือนตัวโกเลมมีตามีปาก (ผู้เล่นจะนึกว่าเป็นมอนสเตอร์) เจนใหม่ข้างล่าง
- ก้อนหินแร่ชุดที่ใช้ (`_src_pixen/cave/rock_<ชนิด>.png` = `mine/cave_rock_<ชนิด>.png`) 48x48 no_background:
  "a pile of rough mineral rocks to mine: <ชนิด>, an inanimate lifeless stone object, no face, no eyes, no mouth, not a creature,
  not a golem, pixel art game sprite, side view, lying on the ground, nothing else"
  ชนิด: stone "plain grey stone boulders" seed 11, coal "grey stone with big black coal lumps" seed 11,
  copper "grey stone with orange copper ore chunks" seed 11, gem "grey stone with sparkling light blue diamond crystals" seed 11
  เงิน/ทอง seed 11 ยังมีหน้า, เหล็ก seed 11 สีเหมือนทองแดง → เจนใหม่ด้วย "a low wide flat heap of rough mineral rocks ..." (ที่เหลือเหมือนเดิม)
  silver "grey stone with shiny white silver ore veins" seed 23, gold "grey stone with shiny yellow gold nuggets" seed 23,
  iron "dark bluish grey stone with dark metallic iron ore chunks and deep red rust streaks" seed 23
  ลองแล้วไม่ใช้: stone/copper seed 5 (ทองแดงมีหม้อทองแดงแปลกๆ), silver/gold/iron seed 7 (ตัวคล้ายช้าง/คนมีสายรัด) รวม 17 gens
- ลองแล้วไม่ใช้: ก้อนหิน 32x32 seed 4 สองรอบ (รอบแรกมีหญ้าเขียวที่ฐาน, รอบสองใส่ "no grass" แล้วยังมีดิน/หญ้าที่ฐาน) 14 gens

## ท่าเหวี่ยงอีเต้อในถ้ำ (mine) — 2026-12-21
- ท่าต้นทางจาก `edit_image_pixen` บนภาพตัวเปล่าหันซ้าย (1 gen ต่อภาพ): ท่าฟาดลง "down" และท่าง้างข้างหลัง "up2" ชายหญิง seed 3 และ 7
  เลือก seed 7 ทั้งคู่ (ชาย "up" seed 3/7 หันหน้าตรง ไม่ใช้ เลยทำ up2 จากท่าฟาด)
- อนิเมชัน: `animate_character` v3 custom ทิศ west 7 เฟรม 68x88 ต้น = ท่าง้าง ท้าย = ท่าฟาด คำสั่ง "swinging a pickaxe down hard ..."
  1 gen ต่อตัว ชายกลุ่ม `c1355119-90d3-45ca-ba3f-c99e8a4dfd6a` หญิงกลุ่ม `d040b1ad-d9de-40b9-8771-11fbb84d6534` (ชื่อ mine_swing)
  ออกมามีเส้นวงสวิงสีขาวและเศษดินตอนฟาด ใช้ทั้ง 7 เฟรม
- ใส่ชุดด้วย `character_equipment(action="dress_animation")` 6 gen ต่อชิ้น: ชาย top_tshirt_white, top_hoodie_yellow, top_flannel_red,
  bottom_shorts_jeans, shoes_sneakers_red / หญิง top_blouse_pink, top_sundress_yellow, top_sailor_white, bottom_skirt_blue,
  shoes_maryjane_red (10 ชิ้น 60 gens) ชิ้นอื่นในร้านยังไม่ได้ใส่ (รอโควต้ารีเซ็ต 8 ม.ค. 2027)
- เข้าเกมด้วย `tools/mine_pose.py <repo> <เพศ> <outfit.zip จาก /mcp/characters/<id>/outfit> <กลุ่ม 8 ตัวแรก> <out> key=โฟลเดอร์ ...`:
  วางเฟรมลงกรอบ 48x64 ตามที่ภาพหมุนหันซ้ายของ PixelLab ตรงกับภาพยืนของเกม, ชิ้นที่ PixelLab ใส่ให้ใช้ layer ของมัน,
  ผม/หมวก/แว่น/ปีก/ผ้าคลุมทุกชิ้นใช้ภาพยืนหันซ้ายที่เจนไว้ เลื่อนตามตำแหน่งหัวในแต่ละเฟรม (ไม่วาดใหม่)
- ค่าใช้จ่ายงานถ้ำทั้งหมดราว $0.6 (เครดิตเหลือ $4.98)

## ท่าเรือและเกาะกลางทะเล — 2026-12-21/22
ต้นฉบับเก็บที่ `assets/sprites/_src_pixen/island/` (PixelLab MCP `create_image_pixen`, 1 gen ต่อภาพ) แปลงเข้าเกมด้วย
`tools/build_island_art.py` (ตัด/จัดกลาง/ความโปร่งใส 0-255 เท่านั้น ไม่วาด)
- ฉากท่าเรือ 640x216 seed 3, 8, 41 "flat 2D front view side-scrolling game background, a row along a sunny seaside harbour
  street: on the left a small ferry ticket office with a blue roof and a timetable board, a wooden pier going out to the sea with
  a white passenger ferry boat moored at it, in the middle a colourful beach shop with a striped awning, swim rings, beach balls,
  flip-flops and sun hats on display, on the right a white lighthouse and palm trees, turquoise sea and a far tropical island on
  the horizon, bright daytime blue sky with small white clouds, cozy cute pixel art, no text, no letters, no people" ใช้ seed 8
- พื้นท่าเรือ 640x148 seed 3, 41 "flat 2D side-scrolling game ground strip seen from the front at a slight top-down angle, a sunny
  harbour quay of light grey stone paving with a yellow painted safety line and mooring bollards along the front edge, turquoise
  sea water with small waves below it at the bottom, evenly repeating texture across the whole width, no boats, no people,
  no text" ใช้ seed 41
- ฉากเกาะ 640x216 seed 3, 8, 41 "flat 2D front view side-scrolling game background, a sunny tropical island beach: tall coconut
  palm trees, a cute thatched roof beach bar hut with bamboo stools and colourful fruit drinks on the counter, colourful beach
  umbrellas and wooden sun loungers on the sand, a small wooden pier on the right with a moored white ferry boat, turquoise sea
  and gentle waves behind, bright daytime blue sky with small white clouds, cozy cute pixel art, no text, no letters, no people"
  ใช้ seed 8 (วางต่ำลง 16 px ในเกม แถบทะเลใต้ชายหาดของภาพจึงอยู่ใต้พื้นทราย)
- พื้นเกาะ 640x148 seed 3, 5, 9, 41 "flat 2D side-scrolling game ground strip seen from the front at a slight top-down angle,
  soft light golden beach sand with small shells in the upper two thirds, clear turquoise shallow sea water with white foamy
  waves along the bottom third, evenly repeating across the whole width, no objects, no people, no text" ใช้ seed 9
  (seed 3/5 สีทรายไม่เข้ากับฉาก)
- ป้าย 32x32 no_background outline ดำ "a round shop sign badge with a thick pink ring frame and a cream circle inside, in the
  middle <ภาพ>, cute cozy game icon": ร้านชุดว่ายน้ำ "a colourful striped swim ring and a small beach ball" seed 1-3 ใช้ seed 2,
  เรือ "a small white passenger ferry boat with a blue stripe on blue waves" seed 1, บาร์ "a tropical fruit drink in a tall glass
  with a straw, a small paper umbrella and an orange slice" seed 1, โต้คลื่น "a bright surfboard standing upright with a curling
  blue wave behind it" seed 1, อาบแดด "a striped beach umbrella over a wooden sun lounger with a smiling yellow sun" seed 1
- เครื่องดื่ม 128x32 seed 1 "a horizontal row of exactly 4 separate small tropical drink icons, evenly spaced, each centered in
  its own square: a green coconut with a straw, a tall glass of orange mango smoothie, a glass of red and yellow fruit punch with a
  lemon slice, a tall glass of bright blue fruit cocktail with a paper umbrella, cute cozy game item icons" ออกมา 5 แก้ว
  ใช้ทั้ง 5 (น้ำส้ม มะพร้าว มะม่วง พันช์ ค็อกเทลฟ้า) ไม่มียี่ห้อ
- ปลาทะเล 128x32 seed 1 "a horizontal row of exactly 4 separate small sea fish icons seen from the side, evenly spaced, each
  centered in its own square: a blue and silver tuna, a red grouper with dark spots, a yellow and blue striped parrotfish, a small
  pink squid, cute cozy game item icons" (ทูน่า เก๋าแดง นกแก้ว หมึกสาย)
- กระดานโต้คลื่น 64x32 seed 1-3 "a single bright surfboard perfectly horizontal, lying level from the left edge to the right
  edge, seen exactly from the side, very long thin flat rounded shape, white with a red and yellow stripe along its length, cute
  cozy game item, nothing else" ใช้ seed 3 (seed 1 เอียง) ลอง 64x16 ไม่ได้ (ต่ำกว่า 32 ต้องเป็นสี่เหลี่ยมจัตุรัส)
- ชุดว่ายน้ำ `character_equipment(action="make_item", use_palette=false)` บนตัวเปล่า (ร่างพื้นฐานใส่เสื้อกล้าม ชายจึงไม่ถอดเสื้อ):
  ชาย top "swim-aloha-blue" "an open short sleeve hawaiian beach shirt in sky blue with a white hibiscus flower print, worn
  unbuttoned over a white tank top", bottoms "swim-boardshorts-orange" "knee length surf board shorts in bright orange with a white
  stripe down each side and a drawstring waist" / หญิง top "swim-tankini-coral" "a cute modest sporty swimsuit top: a coral pink
  tankini top with ruffled edges and wide shoulder straps, covering the tummy", bottoms "swim-skirt-coral" "cute coral pink swim
  shorts with a short ruffled swim skirt over them, matching a swimsuit" — ตั้งใจให้เป็นชุดเล่นน้ำทั่วไป ไม่โป๊
  (ตัวละครหน้าเด็ก) ใส่บนท่า walk/wave/sit (`dress_animation`) แล้วเข้าเกมด้วย `tools/outfit_export.py` + `outfit_install.py`
- สีที่ 2 ใช้ `recolour` (ฟรี ใส่ทุกท่าที่ชิ้นนั้นมีให้เอง): เสื้อชายหาดเขียวน้ำทะเล (top_swim_aloha_teal #3fae5a), กางเกงเซิร์ฟ
  น้ำเงิน (#3a7bd5), แทงกินีฟ้า และกระโปรงว่ายน้ำฟ้า (#3a9ad5) ทำหลังใส่ชุดครบทุกท่าแล้ว
- ท่าใหม่ `animate_character` v3 1 gen ต่อท่าต่อตัว: โต้คลื่น west 7 เฟรม "surfing on a board: crouched low with knees bent and
  both arms stretched out to the sides for balance, swaying forward and back" (ชาย `844f65a2-8724-4efc-ab13-57c541ddad8e`,
  หญิง `19436b14-677e-49e7-9a4f-6dae71c25fd6`) ใช้เฟรม 3,4,5,6,5,4 วนไปมา, ดื่ม south 7 เฟรม "standing relaxed, raising one
  hand up to the mouth to take a sip of a drink, then lowering the hand again" (ชาย `1cf903f6-33d6-4f66-9976-fa852f5ad734`,
  หญิง `47cb3515-7feb-4aa3-b65e-41b04e0c5abe`) ไม่มีแก้วในมือ เกมแสดงรูปแก้วที่ซื้อลอยเหนือหัวแทน
- ใส่ชุดว่ายน้ำบนท่าโต้คลื่น/ดื่ม (`dress_animation` 4 ชิ้น 48 gens) แล้วเข้าเกมด้วย `tools/island_pose.py` (แบบเดียวกับ
  `mine_pose.py`: ผม หมวก แว่น ปีก ผ้าคลุมใช้ภาพยืนเลื่อนตามหัว) นอนอาบแดด = ท่าเป็นลมกลับซ้ายขวา (ไม่ต้องเจน)
- ภาพกลางคืนท่าเรือ/เกาะ: `edit_image_pixen` 4 ชิ้น 216x216 ต่อฉาก seed 5 คำสั่งเดียวกับฉากอื่น ต่อด้วย `tools/night_stitch.py`
  (8 gens) โคมไฟใน `tools/night_lights.py`
- ค่าใช้จ่ายงานท่าเรือ+เกาะทั้งหมดราว $1.5 (เครดิตเหลือ $3.43, โควต้ารายเดือนรีเซ็ต 8 ม.ค. 2027)

## ทุกท่า ทุกชุด: ท่าเหวี่ยงอีเต้อครบทุกชิ้น + เชิ้ตฮาวายบนเกาะ — 2026-12-22
เจ้าของสั่ง "ทุกท่า ทุกกิจกรรม ขอเนียบๆ เสื้อ หมวก แฟชั่นต่างๆ ต้องเป๊ะ เเม้ทำท่ายุ" ตรวจทุกชิ้นทุกท่าแล้วเจอ 2 อย่างที่ขาด:
- ท่าเหวี่ยงอีเต้อ: เสื้อ/ท่อนล่าง/รองเท้าในร้านยังไม่มี (ใส่แล้วยืนโน้มตัวแทน) ใส่ด้วย PixelLab MCP
  `character_equipment(action="dress_animation")` บนกลุ่ม mine_swing: ชาย 25 ชิ้น 150 gens (job e923f0c5, ตัว 52385f22 กลุ่ม c1355119)
  หญิง 23 ชิ้น 138 gens (job 49ac861b, ตัว 2eddd3ec กลุ่ม d040b1ad) รวมชุดว่ายน้ำ ชุดหรู และชุดคริสต์มาส
  เข้าเกมด้วย `tools/mine_pose.py` (ตัวและตำแหน่งหัวออกมาเหมือนเดิมทุกพิกเซล ลงเฉพาะชิ้นที่เพิ่งใส่)
- เชิ้ตฮาวายส้ม (นับเป็นเสื้อว่ายน้ำ) ยังไม่มีท่าโต้คลื่น/ดื่ม: dress_animation บนกลุ่ม surf 844f65a2 (6 gens, job dc09aded)
  และ drink 1cf903f6 (6 gens, job c915589d) เข้าเกมด้วย `tools/island_pose.py`
- ตอนยกอีเต้อเหนือหัว (เฟรม 0-1) ผม/หมวก/แว่นที่เลื่อนตามหัวไปทับแขนกับด้าม: `tools/pose_front.py` ลบพิกเซลของชิ้นบนหัว
  ตรงที่แขน/ด้ามอยู่ข้างหน้า (หาจากพิกเซลตัวที่ไม่ใช่หัวยืนเดิม เหนือคอ) ไม่ได้วาดอะไรเพิ่ม
- ท่าอื่นตรวจด้วยตาแล้ว (ยืน เดิน โบกมือ นั่ง โต้คลื่น ดื่ม ทุกชิ้น) ไม่มีชิ้นเบี้ยว
- เครดิตก่อนเริ่ม $3.43 เหลือ $0.93 (300 gens ราว $2.5 แพงกว่าที่ประเมิน)


## เตียงอาบแดดบนเกาะ: ท่านอนเอน + เตียงหันข้าง + ลบเปลือกหอยที่ดูเหมือนแร่ — 2026-12-22
เจ้าของแจ้ง "ในแมพเกาะ นอนไม่ได้ ขึ้นรอสักครู่ แถมมีแร่" และ "ท่านอนขอดีๆ นอนบนเตียง เจนรูปเพิ่มได้เลย"
- ท่านอนเอน `animate_character` v3 west 7 เฟรม ชื่อท่า "recline" (ชาย กลุ่ม `e87c6846-8ed2-4a6a-b409-048c1af360fd`,
  หญิง `a08852ff-f3b1-4c8c-980b-8f2836bd9c8e`) คำสั่งแนวนั่งเอนบนเตียงชายหาด หลังพิงพนัก หัวตั้ง ขาเหยียด ใช้เฟรม 4,5,6
  (ท่าเอนเสร็จแล้ว หายใจช้าๆ) ลองแล้วไม่ใช้: "lounge" west+south (ชายหัวเอียง หญิงนอนราบ south ยืนเอามือไว้หลังหัว) และ
  "recline_front" south (ยืนเฉยๆ) รวมท่า 8 gens
- ใส่ชุดว่ายน้ำบนท่า recline `dress_animation`: ชาย 5 ชิ้น (เสื้อชายหาด 2 สี กางเกงเซิร์ฟ 2 สี เชิ้ตฮาวาย) 30 gens
  หญิง 4 ชิ้น (แทงกินี 2 สี กระโปรงว่ายน้ำ 2 สี) 24 gens เข้าเกมด้วย `tools/island_pose.py` ตัวใหม่ `GROW=24,16`
  (เฟรมท่านี้กว้างกว่าชิ้นเดิม 24 สูงกว่า 16 ด้านล่าง ผม ปีก ผ้าคลุมที่เลื่อนตามหัวไม่โดนตัด เกมอ่านด้วย `Avatar.POSE_GROW`)
  ผม หมวก แว่น ปีก ผ้าคลุมเลื่อนภาพยืนตามหัวเหมือนท่าอื่น ตรวจด้วยตาทุกชิ้นแล้ว
- ฉากเกาะ `inpaint_image` (ภาพเดิมนอก mask ไม่เปลี่ยนสักพิกเซล ตัดเป็นชิ้น 256 px เพราะ Tier 1 แก้ได้ไม่เกิน 256):
  เตียง 2 ตัวใต้ร่มกลางที่หันหน้าเข้ากล้อง เปลี่ยนเป็นหันข้างแบบเตียงซ้ายสุด "a wooden beach sun lounger seen from the side,
  its slatted backrest raised up at the left end..." seed 1 (กลางวัน) และภาพกลางคืนใช้คำสั่ง "two dark unlit wooden beach sun
  loungers ... deep night shadow ... no warm light" seed 7 (ครั้งแรก seed 1 ออกมาสีกลางวันสว่างเกิน ไม่ใช้)
  เปลือกหอยมีขอบ 3 อันบนพื้นทรายที่ดูเหมือนแร่ "plain smooth light golden beach sand with a few soft footprints, no shells,
  no stones, no objects" seed 1 สองชิ้น ไฟล์ต้นฉบับ `_src_pixen/island/island_main_beds_inpaint.png`,
  `island_night_beds_inpaint.png`, `island_ground_shells_a.png`, `_b.png` ประกอบด้วย `tools/build_island_art.py` และ
  `tools/night_stitch.py` (PATCH) inpaint 5 ครั้ง $0.40
- เครดิตก่อนเริ่ม $4.93 (เจ้าของเติม) เหลือ $4.06

## ละอองน้ำตอนกระโดดโต้คลื่น — 2026-12-22
เจ้าของ: "ท่าโต้คลื่น ต้องขยับ โดดๆลอยๆไปมาตามคลื่นด้วย" (การขยับเป็นโค้ดเคลื่อนตำแหน่ง/เอียงภาพเดิม ไม่ได้วาดอะไรใหม่)
- `island/island_surf_splash.png` 10 เฟรม 40x33 (เรียงเป็นแถวเดียว 400x33, 14 fps): เครื่องมือเอฟเฟกต์ของ PixelLab (`vfx_workbench`)
  ชิ้น `water_splash` size 0.6, amount 1.4, height 0.8, สีตามทะเลเกาะ #3f8f8a #6cc3b4 #bdeee2 #ffffff
  บันทึกใน My effects ของบัญชี PixelLab ชื่อ "surf landing splash" (effect 53001fde-f246-4296-be8a-49ba76407fd6) ปรับต่อบนเว็บได้
  ฟรีสำหรับสมาชิก ไม่ใช้เครดิต (เครดิตยังเหลือ $4.06)
- ท่านอน: ไม่ได้เจนใหม่ แก้ที่วาง (ภาพเกาะวางต่ำกว่าที่คิด 17 px ทุกคนเลยลอยเหนือเตียง) + เอียงทั้งตัว 12 องศาตามเบาะ

## โปสเตอร์เปิด CBT ก่อนกำหนด "เปิดเมืองแล้ว!" — 2026-12-23
- `promo/cbt_open_feed.jpg` 1080x1350 และ `promo/cbt_open_story.jpg` 1080x1920 ไม่ได้เจนภาพใหม่ (ไม่ใช้เครดิต)
- ภาพเกมเป็นหน้าจอเกมจริงจาก `tests/cbtposter.tscn` (ลานน้ำพุกลางคืน ท่าตกปลา ฟาร์ม) จัดตัวละครให้ยืนถ่าย ไม่ใช่ผู้เล่นจริง ซ่อนปุ่มและเกล็ดในฟองคำพูด
- จัดหน้า `tools/promo/cbt.html` เรนเดอร์ `tools/promo/cbt.js` ฟอนต์หัวเรื่อง Mitr (OFL, `tools/promo/fonts/`) โลโก้ `promo/lifecity_logo.png`
- ภาพแชร์ลิงก์ `server/web/og.jpg` เปลี่ยนข้อความเป็น "CBT เปิดแล้ว เล่นฟรี" (ภาพพื้นเดิม)
