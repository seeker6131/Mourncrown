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
