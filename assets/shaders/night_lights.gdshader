shader_type canvas_item;
// The night picture of a zone (generated): its warm lights (windows, lamps) breathe a little, each small patch
// of the picture in its own time, as if the lights inside were candles and lamps. Nothing is drawn: the
// picture's own warm pixels get a little brighter and dimmer.
uniform float px_w = 640.0;
uniform float px_h = 216.0;
uniform float strength = 0.14;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void fragment() {
	vec4 t = texture(TEXTURE, UV);
	float warm = smoothstep(0.6, 0.85, t.r) * smoothstep(0.45, 0.7, t.g) * smoothstep(0.12, 0.3, t.r - t.b);
	vec2 cell = floor(UV * vec2(px_w, px_h) / vec2(12.0, 10.0));
	float h = hash(cell);
	float f = 0.5 + 0.5 * sin(TIME * (0.5 + h * 1.1) + h * 6.2831);
	COLOR.rgb *= 1.0 + warm * strength * (f - 0.35);
}
