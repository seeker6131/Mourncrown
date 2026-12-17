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
