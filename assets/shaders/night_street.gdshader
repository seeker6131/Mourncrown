shader_type canvas_item;
// The foreground row at night: the picture takes the night colour (the sprite's modulate) except the lit glass
// of its two lamp posts (lamp_a, lamp_b: their heads, in the picture's pixels), which was drawn glowing and stays
// as bright as drawn. Nothing is drawn.
uniform float px_w = 640.0;
uniform float px_h = 150.0;
uniform vec2 lamp_a = vec2(-100.0);
uniform vec2 lamp_b = vec2(-100.0);
varying vec4 m;
void vertex() {
	m = COLOR;
}
void fragment() {
	vec4 t = texture(TEXTURE, UV);
	vec2 px = UV * vec2(px_w, px_h);
	float near = max(step(distance(px, lamp_a), 11.0), step(distance(px, lamp_b), 11.0));
	float warm = near * smoothstep(0.78, 0.9, t.r) * smoothstep(0.35, 0.5, t.g) * smoothstep(0.15, 0.3, t.r - t.b);
	COLOR = vec4(t.rgb * mix(m.rgb, vec3(1.0), warm), t.a * m.a);
}
